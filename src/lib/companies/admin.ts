import { z } from "zod";
import type { ServerGateways } from "@/lib/adapters/firebase/types";
import type { ServiceEnv } from "@/lib/http/handler";
import {
  AppError,
  ErrorCode,
  NotFoundError,
  ForbiddenError,
} from "@/lib/errors";
import { hasPermission } from "@/lib/auth/rbac";
import type { AuthenticatedContext } from "@/lib/auth/session";
import type { CompanyRecord } from "@/types/company";
import type { UserProfile } from "@/types/user";

// ---------------------------------------------------------------------------
// handleReviewCompany
// ---------------------------------------------------------------------------
const reviewCompanyBodySchema = z.object({
  decision: z.enum(["approved", "rejected"]),
  notes: z.string().max(1000).optional(),
});

export async function handleReviewCompany(
  ctx: AuthenticatedContext,
  companyId: string,
  body: unknown,
  gateways: ServerGateways,
  _env: ServiceEnv,
): Promise<{ company: CompanyRecord }> {
  if (!hasPermission(ctx.user.role, "admin:companies:review")) {
    throw new ForbiddenError("Only platform admins can review companies");
  }

  const parsed = reviewCompanyBodySchema.safeParse(body);
  if (!parsed.success) {
    throw new AppError("Invalid review data", ErrorCode.VALIDATION_ERROR, 400, parsed.error.flatten());
  }

  const company = await gateways.companies.getCompanyById(companyId);
  if (!company) {
    throw new NotFoundError("Company not found");
  }

  if (company.status !== "pending") {
    throw new AppError(
      `Company is already ${company.status}`,
      ErrorCode.CONFLICT,
      409,
    );
  }

  const updated = await gateways.companies.updateCompany(companyId, {
    status: parsed.data.decision,
    reviewedByUid: ctx.user.uid,
    reviewedAt: new Date().toISOString(),
    reviewNotes: parsed.data.notes,
  });

  // Notify company admin
  if (updated.adminUid) {
    await gateways.notifications.createNotification({
      uid: updated.adminUid,
      type: "company_reviewed",
      title: `Company application ${parsed.data.decision}`,
      body: `Your company ${updated.name} has been ${parsed.data.decision}.`,
      relatedId: companyId,
      read: false,
    });
  }

  return { company: updated };
}

// ---------------------------------------------------------------------------
// handleProvisionCompanyAdmin
// ---------------------------------------------------------------------------
const provisionAdminBodySchema = z.object({
  targetUid: z.string().min(1),
  companyId: z.string().min(1),
});

export async function handleProvisionCompanyAdmin(
  ctx: AuthenticatedContext,
  body: unknown,
  gateways: ServerGateways,
  _env: ServiceEnv,
): Promise<{ success: boolean }> {
  if (!hasPermission(ctx.user.role, "admin:users:provision")) {
    throw new ForbiddenError("Only platform admins can provision company admins");
  }

  const parsed = provisionAdminBodySchema.safeParse(body);
  if (!parsed.success) {
    throw new AppError("Invalid request", ErrorCode.VALIDATION_ERROR, 400, parsed.error.flatten());
  }

  const targetUser = await gateways.users.getUserById(parsed.data.targetUid);
  if (!targetUser) {
    throw new NotFoundError("Target user not found");
  }

  const company = await gateways.companies.getCompanyById(parsed.data.companyId);
  if (!company) {
    throw new NotFoundError("Company not found");
  }

  if (company.status !== "approved") {
    throw new AppError(
      "Company must be approved before provisioning an admin",
      ErrorCode.FORBIDDEN,
      403,
    );
  }

  await gateways.users.updateUserProfile(parsed.data.targetUid, {
    role: "company_admin",
    companyId: parsed.data.companyId,
  });

  await gateways.companies.updateCompany(parsed.data.companyId, {
    adminUid: parsed.data.targetUid,
  });

  return { success: true };
}

// ---------------------------------------------------------------------------
// handleListAdminUsers
// ---------------------------------------------------------------------------
const listAdminUsersQuerySchema = z.object({
  role: z
    .enum(["candidate", "hr", "company_admin", "coordinator", "platform_admin"])
    .optional(),
  status: z.enum(["active", "suspended", "blacklisted"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export async function handleListAdminUsers(
  ctx: AuthenticatedContext,
  query: Record<string, string>,
  gateways: ServerGateways,
  _env: ServiceEnv,
): Promise<{ users: UserProfile[]; total: number }> {
  if (!hasPermission(ctx.user.role, "admin:users:list")) {
    throw new ForbiddenError("Only platform admins can list users");
  }

  const parsed = listAdminUsersQuerySchema.safeParse(query);
  if (!parsed.success) {
    throw new AppError("Invalid query parameters", ErrorCode.VALIDATION_ERROR, 400);
  }

  const { role, status, page, limit } = parsed.data;
  const offset = (page - 1) * limit;

  const result = await gateways.users.listUsers({ role, status, limit, offset });
  return result;
}

// ---------------------------------------------------------------------------
// handleUpdateAdminUserStatus
// ---------------------------------------------------------------------------
const updateUserStatusBodySchema = z.object({
  status: z.enum(["active", "suspended"]),
  reason: z.string().min(10).max(500),
});

export async function handleUpdateAdminUserStatus(
  ctx: AuthenticatedContext,
  targetUid: string,
  body: unknown,
  gateways: ServerGateways,
  _env: ServiceEnv,
): Promise<{ success: boolean }> {
  if (!hasPermission(ctx.user.role, "admin:users:update-status")) {
    throw new ForbiddenError("Only platform admins can update user status");
  }

  if (targetUid === ctx.user.uid) {
    throw new ForbiddenError("You cannot change your own account status");
  }

  const parsed = updateUserStatusBodySchema.safeParse(body);
  if (!parsed.success) {
    throw new AppError("Invalid status update", ErrorCode.VALIDATION_ERROR, 400, parsed.error.flatten());
  }

  const targetUser = await gateways.users.getUserById(targetUid);
  if (!targetUser) {
    throw new NotFoundError("User not found");
  }

  if (targetUser.role === "platform_admin") {
    throw new ForbiddenError("Cannot change status of another platform admin");
  }

  await gateways.users.updateUserProfile(targetUid, {
    accountStatus: parsed.data.status,
  });

  if (parsed.data.status === "suspended") {
    await gateways.auth.revokeRefreshTokens(targetUid);
  }

  await gateways.auditLog.createAuditLog({
    actorUid: ctx.user.uid,
    action: "admin:user-status-updated",
    targetUid,
    details: { status: parsed.data.status, reason: parsed.data.reason },
    timestamp: new Date().toISOString(),
  });

  return { success: true };
}
