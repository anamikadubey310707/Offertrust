import crypto from "crypto";
import { z } from "zod";
import type { ServerGateways } from "@/lib/adapters/firebase/types";
import type { ServiceEnv } from "@/lib/http/handler";
import {
  AppError,
  ErrorCode,
  NotFoundError,
  ForbiddenError,
  ConflictError,
} from "@/lib/errors";
import { hasPermission } from "@/lib/auth/rbac";
import type { AuthenticatedContext } from "@/lib/auth/session";
import {
  createHrInviteSchema,
  type HrInvitationRecord,
  type CompanyMemberSummary,
} from "@/types/company";

const INVITE_TTL_MS = 72 * 60 * 60 * 1000; // 72 hours

function hashToken(raw: string): string {
  return crypto.createHash("sha256").update(raw).digest("hex");
}

// ---------------------------------------------------------------------------
// handleCreateHrInvite
// ---------------------------------------------------------------------------
export async function handleCreateHrInvite(
  ctx: AuthenticatedContext,
  companyId: string,
  body: unknown,
  gateways: ServerGateways,
  _env: ServiceEnv,
): Promise<{ invite: HrInvitationRecord; token: string }> {
  if (!hasPermission(ctx.user.role, "hr:invites:create")) {
    throw new ForbiddenError("Insufficient permissions to create invites");
  }

  if (ctx.user.companyId !== companyId && ctx.user.role !== "platform_admin") {
    throw new ForbiddenError("You can only create invites for your own company");
  }

  const parsed = createHrInviteSchema.safeParse(body);
  if (!parsed.success) {
    throw new AppError("Invalid invite data", ErrorCode.VALIDATION_ERROR, 400, parsed.error.flatten());
  }

  const company = await gateways.companies.getCompanyById(companyId);
  if (!company) {
    throw new NotFoundError("Company not found");
  }

  // Validate invitee email domain matches company domain
  const emailDomain = parsed.data.email.split("@")[1]?.toLowerCase();
  if (emailDomain !== company.domain.toLowerCase()) {
    throw new AppError(
      `Invitee email must belong to company domain: ${company.domain}`,
      ErrorCode.VALIDATION_ERROR,
      400,
    );
  }

  // Check for existing pending invite
  const existing = await gateways.companies.findPendingInviteByEmail(
    companyId,
    parsed.data.email,
  );
  if (existing) {
    throw new ConflictError("A pending invite already exists for this email");
  }

  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + INVITE_TTL_MS).toISOString();

  const invite = await gateways.companies.createHrInvite({
    companyId,
    email: parsed.data.email,
    role: parsed.data.role ?? "hr",
    tokenHash,
    expiresAt,
    createdByUid: ctx.user.uid,
    status: "pending",
  });

  return { invite, token: rawToken };
}

// ---------------------------------------------------------------------------
// handleListHrInvites
// ---------------------------------------------------------------------------
export async function handleListHrInvites(
  ctx: AuthenticatedContext,
  companyId: string,
  gateways: ServerGateways,
  _env: ServiceEnv,
): Promise<{ invites: HrInvitationRecord[] }> {
  if (!hasPermission(ctx.user.role, "hr:invites:list")) {
    throw new ForbiddenError("Insufficient permissions to list invites");
  }

  if (ctx.user.companyId !== companyId && ctx.user.role !== "platform_admin") {
    throw new ForbiddenError("You can only view invites for your own company");
  }

  const invites = await gateways.companies.listHrInvites(companyId);
  return { invites };
}

// ---------------------------------------------------------------------------
// handleAcceptHrInvite
// ---------------------------------------------------------------------------
const acceptInviteBodySchema = z.object({
  token: z.string().min(60).max(70),
  companyId: z.string().min(1),
});

export async function handleAcceptHrInvite(
  ctx: AuthenticatedContext,
  body: unknown,
  gateways: ServerGateways,
  _env: ServiceEnv,
): Promise<{ success: boolean }> {
  const parsed = acceptInviteBodySchema.safeParse(body);
  if (!parsed.success) {
    throw new AppError("Invalid invite token", ErrorCode.VALIDATION_ERROR, 400);
  }

  const tokenHash = hashToken(parsed.data.token);
  const invite = await gateways.companies.findInviteByTokenHash(tokenHash);

  if (!invite) {
    throw new NotFoundError("Invite not found or already used");
  }

  if (invite.status !== "pending") {
    throw new ConflictError("This invite has already been accepted or expired");
  }

  if (new Date(invite.expiresAt) < new Date()) {
    await gateways.companies.updateInviteStatus(invite.id, "expired");
    throw new AppError("Invite has expired", ErrorCode.FORBIDDEN, 403);
  }

  if (invite.email.toLowerCase() !== ctx.user.email?.toLowerCase()) {
    throw new ForbiddenError("This invite is not for your email address");
  }

  // Validate domain match
  const company = await gateways.companies.getCompanyById(invite.companyId);
  if (!company) {
    throw new NotFoundError("Associated company not found");
  }

  const emailDomain = ctx.user.email?.split("@")[1]?.toLowerCase();
  if (emailDomain !== company.domain.toLowerCase()) {
    throw new ForbiddenError("Your email domain does not match the company domain");
  }

  // Link user to company
  await gateways.users.updateUserProfile(ctx.user.uid, {
    companyId: invite.companyId,
    role: invite.role,
  });

  await gateways.companies.updateInviteStatus(invite.id, "accepted");

  return { success: true };
}

// ---------------------------------------------------------------------------
// handleListCompanyMembers
// ---------------------------------------------------------------------------
export async function handleListCompanyMembers(
  ctx: AuthenticatedContext,
  companyId: string,
  gateways: ServerGateways,
  _env: ServiceEnv,
): Promise<{ members: CompanyMemberSummary[] }> {
  if (!hasPermission(ctx.user.role, "hr:members:list")) {
    throw new ForbiddenError("Insufficient permissions to list members");
  }

  if (ctx.user.companyId !== companyId && ctx.user.role !== "platform_admin") {
    throw new ForbiddenError("You can only view members of your own company");
  }

  const members = await gateways.companies.listCompanyMembers(companyId);
  return { members };
}

// ---------------------------------------------------------------------------
// handleRevokeCompanyMember
// ---------------------------------------------------------------------------
export async function handleRevokeCompanyMember(
  ctx: AuthenticatedContext,
  companyId: string,
  targetUid: string,
  gateways: ServerGateways,
  _env: ServiceEnv,
): Promise<{ success: boolean }> {
  if (!hasPermission(ctx.user.role, "hr:members:revoke")) {
    throw new ForbiddenError("Insufficient permissions to revoke member access");
  }

  if (ctx.user.companyId !== companyId && ctx.user.role !== "platform_admin") {
    throw new ForbiddenError("You can only revoke members from your own company");
  }

  if (targetUid === ctx.user.uid) {
    throw new ForbiddenError("You cannot revoke your own company membership");
  }

  const targetUser = await gateways.users.getUserById(targetUid);
  if (!targetUser || targetUser.companyId !== companyId) {
    throw new NotFoundError("Member not found in this company");
  }

  // Revoke Firebase refresh tokens (force re-auth)
  await gateways.auth.revokeRefreshTokens(targetUid);

  // Remove company association
  await gateways.users.updateUserProfile(targetUid, {
    companyId: null,
  });

  return { success: true };
}
