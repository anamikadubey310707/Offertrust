import type { CompanyRecord, HrInvitationRecord } from "@/types/company";
import type { ConsentAccessLog, ConsentRequestRecord } from "@/types/consent";
import type {
  BlacklistAppealRecord,
  BlacklistRecord,
  EvidenceBundleRecord,
  FraudReportRecord,
} from "@/types/evidence";
import type { VerificationLedgerEntry } from "@/types/ledger";
import type { CompanyGroundTruthOffer, OfferRecord } from "@/types/offer";
import type { AuditLogRecord, NotificationRecord, UserProfile } from "@/types/user";
import type {
  AuthUserRecord,
  CachedExtractionRecord,
  DecodedAuthToken,
} from "@/lib/adapters/firebase";

export interface FakeDbState {
  authUsers: Map<string, AuthUserRecord>;
  idTokens: Map<string, DecodedAuthToken>;
  sessionCookies: Map<string, DecodedAuthToken>;
  revokedTokensAfter: Set<string>;
  users: Map<string, UserProfile>;
  companies: Map<string, CompanyRecord>;
  invites: Map<string, HrInvitationRecord>;
  offers: Map<string, OfferRecord>;
  companyOffers: Map<string, CompanyGroundTruthOffer>;
  analysisCache: Map<string, CachedExtractionRecord>;
  consentRequests: Map<string, ConsentRequestRecord>;
  consentAccessLogs: ConsentAccessLog[];
  fraudReports: Map<string, FraudReportRecord>;
  evidenceBundles: Map<string, EvidenceBundleRecord>;
  blacklistRecords: Map<string, BlacklistRecord>;
  appeals: Map<string, BlacklistAppealRecord>;
  ledger: VerificationLedgerEntry[];
  storage: Map<string, Buffer>;
  auditLogs: AuditLogRecord[];
  notifications: NotificationRecord[];
  failConsentAuditLogWrite: boolean;
}

export function createInitialFakeState(): FakeDbState {
  return {
    authUsers: new Map(),
    idTokens: new Map(),
    sessionCookies: new Map(),
    revokedTokensAfter: new Set(),
    users: new Map(),
    companies: new Map(),
    invites: new Map(),
    offers: new Map(),
    companyOffers: new Map(),
    analysisCache: new Map(),
    consentRequests: new Map(),
    consentAccessLogs: [],
    fraudReports: new Map(),
    evidenceBundles: new Map(),
    blacklistRecords: new Map(),
    appeals: new Map(),
    ledger: [],
    storage: new Map(),
    auditLogs: [],
    notifications: [],
    failConsentAuditLogWrite: false,
  };
}
