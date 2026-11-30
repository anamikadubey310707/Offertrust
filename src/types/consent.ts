import { z } from "zod";
import type { OfferCurrency, OfferVerdict, PaymentPeriod, VerificationStatus } from "@/types/offer";

export const CONSENT_FIELDS = [
  "otherOfferHolding",
  "authenticityStatus",
  "verifiedCtc",
  "fixedVariableBreakdown",
  "role",
  "issuer",
] as const;

export type ConsentField = (typeof CONSENT_FIELDS)[number];

export const CONSENT_STATUSES = [
  "PENDING",
  "APPROVED",
  "PARTIAL",
  "DENIED",
  "REVOKED",
  "EXPIRED",
] as const;

export type ConsentStatus = (typeof CONSENT_STATUSES)[number];

export interface ConsentRequestRecord {
  id: string;
  candidateUid: string;
  candidateEmail: string;
  hrUid: string;
  companyId: string;
  companyName: string;
  offerId: string | null;
  purpose: string;
  requestedFields: ConsentField[];
  approvedFields: ConsentField[];
  status: ConsentStatus;
  expiresAt: string;
  respondedAt: string | null;
  revokedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ConsentAccessLog {
  id: string;
  consentRequestId: string;
  offerId: string | null;
  candidateUid: string;
  hrUid: string;
  companyId: string;
  companyName: string;
  accessedFields: ConsentField[];
  accessedAt: string;
}

export interface ConsentedOfferProjection {
  offerId: string | null;
  consentRequestId: string;
  approvedFields: ConsentField[];
  expiresAt: string;
  otherOfferHolding?: {
    holdsOtherVerifiedOffer: boolean;
    verifiedOfferCount: number;
  };
  authenticityStatus?: {
    verdict: OfferVerdict;
    verificationStatus: VerificationStatus;
    groundTruthStatus: string;
    sumCheckStatus: string;
    wordsVsNumbersStatus: string;
  };
  verifiedCtc?: {
    statedTotalCtc: number | null;
    currency: OfferCurrency;
    paymentPeriod: PaymentPeriod;
  };
  fixedVariableBreakdown?: {
    baseSalary: number | null;
    hra: number | null;
    allowances: number | null;
    employerPf: number | null;
    fixedTotal: number | null;
    variableCompensation: number | null;
    equityAnnualized: number | null;
  };
  role?: {
    roleTitle: string | null;
  };
  issuer?: {
    companyName: string | null;
    matchedCompanyId: string | null;
  };
}

export const createConsentRequestSchema = z
  .object({
    candidateEmail: z.string().trim().email().toLowerCase(),
    offerId: z.string().trim().min(3).max(80).nullable().optional(),
    purpose: z.string().trim().min(5).max(300),
    requestedFields: z.array(z.enum(CONSENT_FIELDS)).min(1).max(CONSENT_FIELDS.length),
    expiresInDays: z.number().int().min(1).max(90).default(14),
  })
  .strict();

export const respondConsentSchema = z
  .object({
    decision: z.enum(["APPROVE", "DENY"]),
    approvedFields: z.array(z.enum(CONSENT_FIELDS)).optional(),
    expiresInDays: z.number().int().min(1).max(90).optional(),
  })
  .strict();
