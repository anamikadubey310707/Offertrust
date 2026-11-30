import type { z } from "zod";
import { createFirebaseServerGateways, type ServerGateways } from "@/lib/adapters/firebase";
import { assertTrustedOrigin } from "@/lib/auth/csrf";
import { requirePermission, requireRole, type Permission } from "@/lib/auth/rbac";
import { authenticateRequest, type AuthenticatedContext } from "@/lib/auth/session";
import { getServerEnv, type ServerEnv } from "@/lib/env";
import { toErrorResponse } from "@/lib/errors";
import { parseJsonBody } from "@/lib/http/parse";
import {
  authRateLimiter,
  enforceRateLimit,
  type RateLimitBucket,
  type SlidingWindowRateLimiter,
} from "@/lib/rate-limit";
import type { UserRole } from "@/types/user";

export type ServiceEnv = Pick<
  ServerEnv,
  "AUTH_SESSION_COOKIE_NAME" | "AUTH_SESSION_MAX_AGE_SECONDS" | "ALLOWED_ORIGINS" | "NODE_ENV"
> & {
  OFFER_SIGNING_SECRET?: string;
};

export interface BaseServiceDeps {
  gateways?: ServerGateways;
  env?: ServiceEnv;
  rateLimiter?: SlidingWindowRateLimiter;
}

export interface ApiHandlerOptions<TBody extends z.ZodTypeAny | undefined = undefined> {
  auth?: "required" | "none";
  requireVerifiedEmail?: boolean;
  allowBlacklisted?: boolean;
  csrf?: boolean;
  rateLimitBucket?: RateLimitBucket;
  permission?: Permission;
  roles?: readonly UserRole[];
  bodySchema?: TBody;
}

export interface ApiHandlerContext<TBodyData> {
  request: Request;
  env: ServiceEnv;
  gateways: ServerGateways;
  auth: AuthenticatedContext | null;
  body: TBodyData;
}

type InferBody<TBody extends z.ZodTypeAny | undefined> =
  TBody extends z.ZodTypeAny ? z.infer<TBody> : undefined;

const MUTATION_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export async function executeApiHandler<TBody extends z.ZodTypeAny | undefined = undefined>(
  request: Request,
  options: ApiHandlerOptions<TBody>,
  handler: (ctx: ApiHandlerContext<InferBody<TBody>>) => Promise<Response>,
  deps: BaseServiceDeps = {},
): Promise<Response> {
  try {
    const env: ServiceEnv = deps.env ?? getServerEnv();
    const gateways = deps.gateways ?? createFirebaseServerGateways();
    const limiter = deps.rateLimiter ?? authRateLimiter;

    const enableCsrf = options.csrf ?? MUTATION_METHODS.has(request.method.toUpperCase());
    if (enableCsrf) {
      assertTrustedOrigin(request, env.ALLOWED_ORIGINS, env.AUTH_SESSION_COOKIE_NAME);
    }

    if (options.rateLimitBucket) {
      enforceRateLimit(request, options.rateLimitBucket, limiter);
    }

    let auth: AuthenticatedContext | null = null;
    if ((options.auth ?? "required") === "required") {
      auth = await authenticateRequest(
        request,
        {
          requireVerifiedEmail: options.requireVerifiedEmail ?? true,
          allowBlacklisted: options.allowBlacklisted ?? false,
        },
        { env, gateways },
      );

      if (options.permission) {
        requirePermission(auth.user, options.permission);
      }
      if (options.roles) {
        requireRole(auth.user, options.roles);
      }
    }

    let body = undefined as InferBody<TBody>;
    if (options.bodySchema) {
      const rawJson = await parseJsonBody(request);
      body = options.bodySchema.parse(rawJson) as InferBody<TBody>;
    }

    return await handler({ request, env, gateways, auth, body });
  } catch (error) {
    return toErrorResponse(error);
  }
}
