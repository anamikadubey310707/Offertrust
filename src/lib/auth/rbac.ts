import { ForbiddenError } from "@/lib/errors";
import type { CompanyRecord } from "@/types/company";
import type { UserProfile, UserRole } from "@/types/user";

export type Permission =
  | "USER_READ_SELF"
  | "USER_UPDATE_SELF"
  | "OFFER_UPLOAD_SELF"
  | "OFFER_READ_SELF"
  | "OFFER_UPDATE_STATUS_SELF"
  | "CANDIDATE_MANAGE_CONSENT"
  | "COMPANY_APPLY"
  | "COMPANY_VERIFY_DOMAIN"
  | "COMPANY_REVIEW"
  | "COMPANY_PROVISION_ADMIN"
  | "COMPANY_INVITE_HR"
  | "COMPANY_REVOKE_HR"
  | "COMPANY_VIEW_MEMBERS"
  | "COMPANY_ANCHOR_OFFERS"
  | "HR_ACCESS_WORKSPACE"
  | "HR_REQUEST_CONSENT"
  | "HR_READ_CONSENTED_OFFER"
  | "TRANSPARENCY_READ"
  | "TRANSPARENCY_COORDINATOR_VIEW"
  | "FRAUD_REPORT_SUBMIT"
  | "FRAUD_REPORT_VIEW"
  | "EVIDENCE_BUNDLE_MANAGE"
  | "BLACKLIST_DECIDE"
  | "APPEAL_SUBMIT"
  | "APPEAL_RESOLVE"
  | "INVITE_ACCEPT"
  | "ADMIN_MANAGE_USERS"
  | "LEDGER_VERIFY";

const ROLE_PERMISSION_POLICY: Record<UserRole, ReadonlySet<Permission>> = {
  CANDIDATE: new Set<Permission>([
    "USER_READ_SELF",
    "USER_UPDATE_SELF",
    "OFFER_UPLOAD_SELF",
    "OFFER_READ_SELF",
    "OFFER_UPDATE_STATUS_SELF",
    "CANDIDATE_MANAGE_CONSENT",
    "TRANSPARENCY_READ",
    "FRAUD_REPORT_SUBMIT",
    "FRAUD_REPORT_VIEW",
    "APPEAL_SUBMIT",
  ]),
  HR: new Set<Permission>([
    "USER_READ_SELF",
    "USER_UPDATE_SELF",
    "COMPANY_APPLY",
    "COMPANY_VERIFY_DOMAIN",
    "INVITE_ACCEPT",
    "HR_ACCESS_WORKSPACE",
    "HR_REQUEST_CONSENT",
    "HR_READ_CONSENTED_OFFER",
    "TRANSPARENCY_READ",
    "FRAUD_REPORT_SUBMIT",
    "FRAUD_REPORT_VIEW",
    "APPEAL_SUBMIT",
  ]),
  COMPANY_ADMIN: new Set<Permission>([
    "USER_READ_SELF",
    "USER_UPDATE_SELF",
    "COMPANY_APPLY",
    "COMPANY_VERIFY_DOMAIN",
    "INVITE_ACCEPT",
    "COMPANY_INVITE_HR",
    "COMPANY_REVOKE_HR",
    "COMPANY_VIEW_MEMBERS",
    "COMPANY_ANCHOR_OFFERS",
    "HR_ACCESS_WORKSPACE",
    "HR_REQUEST_CONSENT",
    "HR_READ_CONSENTED_OFFER",
    "TRANSPARENCY_READ",
    "FRAUD_REPORT_SUBMIT",
    "FRAUD_REPORT_VIEW",
    "APPEAL_SUBMIT",
  ]),
  PLACEMENT_COORDINATOR: new Set<Permission>([
    "USER_READ_SELF",
    "USER_UPDATE_SELF",
    "TRANSPARENCY_READ",
    "TRANSPARENCY_COORDINATOR_VIEW",
    "FRAUD_REPORT_SUBMIT",
    "FRAUD_REPORT_VIEW",
    "LEDGER_VERIFY",
  ]),
  PLATFORM_ADMIN: new Set<Permission>([
    "USER_READ_SELF",
    "USER_UPDATE_SELF",
    "COMPANY_REVIEW",
    "COMPANY_PROVISION_ADMIN",
    "COMPANY_VIEW_MEMBERS",
    "ADMIN_MANAGE_USERS",
    "TRANSPARENCY_READ",
    "TRANSPARENCY_COORDINATOR_VIEW",
    "FRAUD_REPORT_SUBMIT",
    "FRAUD_REPORT_VIEW",
    "EVIDENCE_BUNDLE_MANAGE",
    "BLACKLIST_DECIDE",
    "APPEAL_RESOLVE",
    "LEDGER_VERIFY",
  ]),
};

export function hasPermission(user: UserProfile, permission: Permission): boolean {
  if (user.status !== "ACTIVE" || !user.emailVerified) {
    return false;
  }
  return ROLE_PERMISSION_POLICY[user.role]?.has(permission) ?? false;
}

export function requirePermission(user: UserProfile, permission: Permission): void {
  if (!hasPermission(user, permission)) {
    throw new ForbiddenError(
      "FORBIDDEN",
      `Role ${user.role} is not authorized to perform ${permission}.`,
    );
  }
}

export function requireRole(user: UserProfile, allowedRoles: readonly UserRole[]): void {
  if (user.status !== "ACTIVE" || !user.emailVerified) {
    throw new ForbiddenError("FORBIDDEN", "Active email-verified account required.");
  }
  if (!allowedRoles.includes(user.role)) {
    throw new ForbiddenError(
      "FORBIDDEN",
      `Access denied. Required role: ${allowedRoles.join(" or ")}.`,
    );
  }
}

export function assertResourceOwner(actor: UserProfile, ownerUid: string): void {
  if (actor.uid !== ownerUid) {
    throw new ForbiddenError("FORBIDDEN", "Access denied: resource belongs to another user.");
  }
}

export function assertTrustedCompany(
  company: CompanyRecord | null,
): asserts company is CompanyRecord {
  if (!company) {
    throw new ForbiddenError("FORBIDDEN", "Company record does not exist.");
  }
  if (company.status !== "VERIFIED") {
    throw new ForbiddenError(
      "FORBIDDEN",
      `Company "${company.name}" is ${company.status} and is not verified.`,
    );
  }
}

export function assertCompanyMembership(
  actor: UserProfile,
  targetCompanyId: string,
  company: CompanyRecord | null,
): asserts company is CompanyRecord {
  if (actor.role !== "HR" && actor.role !== "COMPANY_ADMIN") {
    throw new ForbiddenError("FORBIDDEN", "Company membership requires HR or Company Admin role.");
  }
  if (actor.membershipStatus !== "ACTIVE" || actor.companyId !== targetCompanyId) {
    throw new ForbiddenError("FORBIDDEN", "You are not an active member of this company.");
  }
  assertTrustedCompany(company);
}
