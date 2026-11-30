import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createFirebaseServerGateways } from "@/lib/adapters/firebase";
import { assertTrustedOrigin } from "@/lib/auth/csrf";
import { extractAuthCredential } from "@/lib/auth/session";
import { getServerEnv } from "@/lib/env";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  toErrorResponse,
  UnauthorizedError,
  ValidationError,
} from "@/lib/errors";
import { executeApiHandler, type BaseServiceDeps } from "@/lib/http/handler";
import { parseJsonBody } from "@/lib/http/parse";
import { authRateLimiter, enforceRateLimit } from "@/lib/rate-limit";
import {
  PRIVILEGED_REGISTRATION_FIELDS,
  registerBodySchema,
  SELF_ASSIGNABLE_ROLES,
  updateProfileSchema,
  type UserProfile,
} from "@/types/user";

function buildSessionCookieString(
  name: string,
  value: string,
  maxAgeSeconds: number,
  isProd: boolean,
): string {
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    "Path=/",
    `Max-Age=${maxAgeSeconds}`,
    "HttpOnly",
    "SameSite=Lax",
  ];
  if (isProd) {
    parts.push("Secure");
  }
  return parts.join("; ");
}

function detectPrivilegedFieldAttempt(raw: unknown): string | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return null;
  }
  const obj = raw as Record<string, unknown>;
  if (
    "role" in obj &&
    typeof obj.role === "string" &&
    !(SELF_ASSIGNABLE_ROLES as readonly string[]).includes(obj.role)
  ) {
    return `Attempted privileged role assignment: ${obj.role}`;
  }
  for (const field of PRIVILEGED_REGISTRATION_FIELDS) {
    if (field in obj) {
      return `Attempted privileged field injection: ${field}`;
    }
  }
  return null;
}

export async function handleRegister(
  request: Request,
  deps: BaseServiceDeps = {},
): Promise<Response> {
  try {
    const env = deps.env ?? getServerEnv();
    const gateways = deps.gateways ?? createFirebaseServerGateways();
    const limiter = deps.rateLimiter ?? authRateLimiter;

    assertTrustedOrigin(request, env.ALLOWED_ORIGINS, env.AUTH_SESSION_COOKIE_NAME);
    enforceRateLimit(request, "register", limiter);

    const credential = extractAuthCredential(request, env.AUTH_SESSION_COOKIE_NAME);
    if (credential.method !== "bearer") {
      throw new UnauthorizedError(
        "UNAUTHENTICATED",
        "Registration requires a Firebase ID Bearer token.",
      );
    }

    const decoded = await gateways.auth.verifyIdToken(credential.value, true);
    const authUser = await gateways.auth.getAuthUser(decoded.uid);
    const email = (decoded.email ?? authUser.email ?? "").trim().toLowerCase();
    if (!email) {
      throw new ValidationError("Authenticated account has no email address.");
    }

    const rawBody = await parseJsonBody(request);
    const privilegedAttempt = detectPrivilegedFieldAttempt(rawBody);
    if (privilegedAttempt) {
      await gateways.auditLogs.appendAuditLog({
        id: `aud_${randomUUID()}`,
        actorUid: decoded.uid,
        action: "PRIVILEGED_REGISTRATION_BLOCKED",
        targetType: "USER",
        targetId: decoded.uid,
        metadata: { detail: privilegedAttempt },
        createdAt: new Date().toISOString(),
      });
      throw new ForbiddenError(
        "ROLE_SELF_ASSIGNMENT_FORBIDDEN",
        "Requested role or privileged field cannot be self-assigned.",
      );
    }

    const parsed = registerBodySchema.parse(rawBody);

    const existingByUid = await gateways.users.getUserProfile(decoded.uid);
    if (existingByUid) {
      throw new ConflictError("EMAIL_ALREADY_EXISTS", "User profile already registered.");
    }

    const now = new Date().toISOString();
    const profile: UserProfile = {
      uid: decoded.uid,
      email,
      name: parsed.name,
      role: parsed.role,
      status: "ACTIVE",
      emailVerified: Boolean(decoded.emailVerified || authUser.emailVerified),
      companyId: null,
      membershipStatus: "NONE",
      blacklistRecordId: null,
      createdAt: now,
      updatedAt: now,
    };

    await gateways.users.createUserProfile(profile);
    await gateways.auditLogs.appendAuditLog({
      id: `aud_${randomUUID()}`,
      actorUid: profile.uid,
      action: "USER_REGISTERED",
      targetType: "USER",
      targetId: profile.uid,
      metadata: { role: profile.role },
      createdAt: now,
    });

    return NextResponse.json({ user: profile }, { status: 201 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function handleCreateSession(
  request: Request,
  deps: BaseServiceDeps = {},
): Promise<Response> {
  return executeApiHandler(
    request,
    {
      auth: "required",
      requireVerifiedEmail: false,
      allowBlacklisted: true,
      rateLimitBucket: "session",
    },
    async ({ env, gateways, auth }) => {
      const credential = extractAuthCredential(request, env.AUTH_SESSION_COOKIE_NAME);
      if (credential.method !== "bearer") {
        throw new UnauthorizedError("UNAUTHENTICATED", "Bearer ID token required to start session.");
      }

      const maxAgeMs = env.AUTH_SESSION_MAX_AGE_SECONDS * 1000;
      const sessionCookie = await gateways.auth.createSessionCookie(credential.value, maxAgeMs);

      const response = NextResponse.json({ user: auth!.user }, { status: 200 });
      response.headers.set(
        "Set-Cookie",
        buildSessionCookieString(
          env.AUTH_SESSION_COOKIE_NAME,
          sessionCookie,
          env.AUTH_SESSION_MAX_AGE_SECONDS,
          env.NODE_ENV === "production",
        ),
      );
      return response;
    },
    deps,
  );
}

export async function handleLogout(
  request: Request,
  deps: BaseServiceDeps = {},
): Promise<Response> {
  return executeApiHandler(
    request,
    { auth: "none", rateLimitBucket: "logout" },
    async ({ env }) => {
      const response = NextResponse.json({ ok: true }, { status: 200 });
      response.headers.set(
        "Set-Cookie",
        buildSessionCookieString(
          env.AUTH_SESSION_COOKIE_NAME,
          "",
          0,
          env.NODE_ENV === "production",
        ),
      );
      return response;
    },
    deps,
  );
}

export async function handleGetMe(
  request: Request,
  deps: BaseServiceDeps = {},
): Promise<Response> {
  return executeApiHandler(
    request,
    {
      auth: "required",
      requireVerifiedEmail: false,
      allowBlacklisted: true,
      rateLimitBucket: "me",
    },
    async ({ auth }) => NextResponse.json({ user: auth!.user }, { status: 200 }),
    deps,
  );
}

export async function handleUpdateMe(
  request: Request,
  deps: BaseServiceDeps = {},
): Promise<Response> {
  return executeApiHandler(
    request,
    {
      auth: "required",
      requireVerifiedEmail: true,
      permission: "USER_UPDATE_SELF",
      bodySchema: updateProfileSchema,
      rateLimitBucket: "me",
    },
    async ({ gateways, auth, body }) => {
      const updatedAt = new Date().toISOString();
      await gateways.users.updateUserProfile(auth!.user.uid, {
        name: body.name,
        updatedAt,
      });
      const updated = { ...auth!.user, name: body.name, updatedAt };
      return NextResponse.json({ user: updated }, { status: 200 });
    },
    deps,
  );
}

export async function handleGetUserById(
  request: Request,
  targetUid: string,
  deps: BaseServiceDeps = {},
): Promise<Response> {
  return executeApiHandler(
    request,
    { auth: "required", requireVerifiedEmail: true, allowBlacklisted: true },
    async ({ gateways, auth }) => {
      const actor = auth!.user;
      if (actor.uid !== targetUid && actor.role !== "PLATFORM_ADMIN") {
        throw new ForbiddenError("FORBIDDEN", "Cannot inspect another user's profile.");
      }
      const target = await gateways.users.getUserProfile(targetUid);
      if (!target) {
        throw new NotFoundError("USER_NOT_FOUND", "User profile not found.");
      }
      return NextResponse.json({ user: target }, { status: 200 });
    },
    deps,
  );
}

const markNotificationSchema = z
  .object({
    notificationId: z.string().trim().min(3).max(100),
  })
  .strict();

export async function handleListNotifications(
  request: Request,
  deps: BaseServiceDeps = {},
): Promise<Response> {
  return executeApiHandler(
    request,
    { auth: "required", requireVerifiedEmail: true, allowBlacklisted: true },
    async ({ gateways, auth }) => {
      const notifications = await gateways.notifications.listNotificationsByUser(auth!.user.uid);
      return NextResponse.json({ notifications }, { status: 200 });
    },
    deps,
  );
}

export async function handleMarkNotificationRead(
  request: Request,
  deps: BaseServiceDeps = {},
): Promise<Response> {
  return executeApiHandler(
    request,
    {
      auth: "required",
      requireVerifiedEmail: true,
      allowBlacklisted: true,
      bodySchema: markNotificationSchema,
    },
    async ({ gateways, auth, body }) => {
      await gateways.notifications.markNotificationRead(body.notificationId, auth!.user.uid);
      return NextResponse.json({ ok: true }, { status: 200 });
    },
    deps,
  );
}
