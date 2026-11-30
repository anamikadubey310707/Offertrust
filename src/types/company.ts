import { z } from "zod";
import { ACCOUNT_STATUSES } from "@/types/user";

export const COMPANY_STATUSES = [
  "PENDING_VERIFICATION",
  "DOMAIN_VERIFIED",
  "VERIFIED",
  "REJECTED",
  "SUSPENDED",
  "BLACKLISTED",
] as const;

export type CompanyStatus = (typeof COMPANY_STATUSES)[number];

export interface CompanyRecord {
  id: string;
  name: string;
  officialDomain: string;
  registrationNumber: string | null;
  applicantUid: string;
  dnsTxtToken: string;
  dnsVerifiedAt: string | null;
  status: CompanyStatus;
  reviewedByUid: string | null;
  reviewNotes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface HrInvitationRecord {
  id: string;
  companyId: string;
  companyName: string;
  invitedEmail: string;
  tokenHash: string;
  invitedByUid: string;
  status: "PENDING" | "ACCEPTED" | "REVOKED" | "EXPIRED";
  expiresAt: string;
  createdAt: string;
  acceptedAt: string | null;
}

const DOMAIN_REGEX = /^(?!-)[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i;

export const companyApplicationSchema = z
  .object({
    name: z.string().trim().min(2).max(160),
    officialDomain: z
      .string()
      .trim()
      .toLowerCase()
      .regex(DOMAIN_REGEX, "Provide a valid corporate domain such as acme.com."),
    registrationNumber: z.string().trim().min(2).max(80).optional(),
  })
  .strict();

export const companyReviewSchema = z
  .object({
    decision: z.enum(["VERIFIED", "REJECTED", "SUSPENDED"]),
    notes: z.string().trim().min(2).max(500).optional(),
  })
  .strict();

export const provisionAdminSchema = z
  .object({
    email: z.string().trim().email().toLowerCase(),
  })
  .strict();

export const createInviteSchema = z
  .object({
    email: z.string().trim().email().toLowerCase(),
  })
  .strict();

export const acceptInviteSchema = z
  .object({
    token: z.string().trim().min(12).max(200),
  })
  .strict();

export const userStatusUpdateSchema = z
  .object({
    status: z.enum(ACCOUNT_STATUSES).optional(),
    role: z.enum(["PLACEMENT_COORDINATOR"]).optional(),
    reason: z.string().trim().min(3).max(400).optional(),
  })
  .strict()
  .refine((data) => data.status !== undefined || data.role !== undefined, {
    message: "Provide either status or role update.",
  });
