import { z } from "zod";

export const ALL_USER_ROLES = [
  "CANDIDATE",
  "HR",
  "COMPANY_ADMIN",
  "PLACEMENT_COORDINATOR",
  "PLATFORM_ADMIN",
] as const;

export type UserRole = (typeof ALL_USER_ROLES)[number];

export const SELF_ASSIGNABLE_ROLES = ["CANDIDATE", "HR"] as const;
export type SelfAssignableRole = (typeof SELF_ASSIGNABLE_ROLES)[number];

export const ACCOUNT_STATUSES = ["ACTIVE", "SUSPENDED", "BLACKLISTED"] as const;
export type AccountStatus = (typeof ACCOUNT_STATUSES)[number];

export const MEMBERSHIP_STATUSES = ["NONE", "PENDING", "ACTIVE", "REVOKED"] as const;
export type MembershipStatus = (typeof MEMBERSHIP_STATUSES)[number];

export interface UserProfile {
  uid: string;
  email: string;
  name: string;
  role: UserRole;
  status: AccountStatus;
  emailVerified: boolean;
  companyId: string | null;
  membershipStatus: MembershipStatus;
  blacklistRecordId: string | null;
  createdAt: string;
  updatedAt: string;
}

export const registerBodySchema = z
  .object({
    name: z.string().trim().min(2).max(100),
    role: z.enum(SELF_ASSIGNABLE_ROLES),
  })
  .strict();

export const updateProfileSchema = z
  .object({
    name: z.string().trim().min(2).max(100),
  })
  .strict();

export const PRIVILEGED_REGISTRATION_FIELDS = [
  "companyId",
  "status",
  "emailVerified",
  "membershipStatus",
  "blacklistRecordId",
] as const;

export interface NotificationRecord {
  id: string;
  recipientUid: string;
  title: string;
  message: string;
  category: "OFFER" | "CONSENT" | "COMPANY" | "FRAUD" | "APPEAL";
  read: boolean;
  relatedId: string | null;
  createdAt: string;
}

export interface AuditLogRecord {
  id: string;
  actorUid: string;
  action: string;
  targetType: string;
  targetId: string;
  metadata: Record<string, string | number | boolean | null>;
  createdAt: string;
}
