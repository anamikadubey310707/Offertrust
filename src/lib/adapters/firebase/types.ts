import type { CompanyRecord, CompanyStatus, HrInvitationRecord } from "@/types/company";
import type { ConsentAccessLog, ConsentRequestRecord } from "@/types/consent";
import type {
  BlacklistAppealRecord,
  BlacklistRecord,
  EvidenceBundleRecord,
  FraudReportRecord,
} from "@/types/evidence";
import type { VerificationLedgerEntry } from "@/types/ledger";
import type {
  CompanyGroundTruthOffer,
  ExtractedOfferData,
  OfferRecord,
} from "@/types/offer";
import type { AuditLogRecord, NotificationRecord, UserProfile } from "@/types/user";

export interface DecodedAuthToken {
  uid: string;
  email: string | null;
  emailVerified: boolean;
  name: string | null;
}

export interface AuthUserRecord {
  uid: string;
  email: string | null;
  emailVerified: boolean;
  disabled: boolean;
  displayName: string | null;
}

export interface CachedExtractionRecord {
  cacheKey: string;
  pipelineVersion: string;
  extractedData: ExtractedOfferData;
  createdAt: string;
  expiresAtMs: number;
}

export interface AuthGateway {
  verifyIdToken(idToken: string, checkRevoked?: boolean): Promise<DecodedAuthToken>;
  verifySessionCookie(sessionCookie: string, checkRevoked?: boolean): Promise<DecodedAuthToken>;
  createSessionCookie(idToken: string, expiresInMs: number): Promise<string>;
  getAuthUser(uid: string): Promise<AuthUserRecord>;
  getAuthUserByEmail(email: string): Promise<AuthUserRecord | null>;
  setUserDisabled(uid: string, disabled: boolean): Promise<void>;
  revokeRefreshTokens(uid: string): Promise<void>;
}

export interface UsersRepository {
  getUserProfile(uid: string): Promise<UserProfile | null>;
  getUserByEmail(email: string): Promise<UserProfile | null>;
  listUsers(): Promise<UserProfile[]>;
  createUserProfile(profile: UserProfile): Promise<void>;
  updateUserProfile(uid: string, patch: Partial<UserProfile>): Promise<void>;
}

export interface CompaniesRepository {
  getCompanyById(id: string): Promise<CompanyRecord | null>;
  getCompanyByDomain(officialDomain: string): Promise<CompanyRecord | null>;
  listCompanies(status?: CompanyStatus): Promise<CompanyRecord[]>;
  createCompany(company: CompanyRecord): Promise<void>;
  updateCompany(id: string, patch: Partial<CompanyRecord>): Promise<void>;
  createHrInvitation(invite: HrInvitationRecord): Promise<void>;
  getHrInvitationByTokenHash(tokenHash: string): Promise<HrInvitationRecord | null>;
  listHrInvitationsByCompany(companyId: string): Promise<HrInvitationRecord[]>;
  updateHrInvitation(id: string, patch: Partial<HrInvitationRecord>): Promise<void>;
  listCompanyMembers(companyId: string): Promise<UserProfile[]>;
}

export interface OffersRepository {
  createOffer(offer: OfferRecord): Promise<void>;
  getOfferById(offerId: string): Promise<OfferRecord | null>;
  getOfferByUniqueId(uniqueOfferId: string): Promise<OfferRecord | null>;
  updateOffer(offerId: string, patch: Partial<OfferRecord>): Promise<void>;
  listOffersByOwner(ownerUid: string, limit?: number, offset?: number): Promise<OfferRecord[]>;
  listAllOffers(limit?: number): Promise<OfferRecord[]>;
  findOffersBySha256(sha256: string): Promise<OfferRecord[]>;
  findOffersByNormalizedTextHash(normalizedTextHash: string): Promise<OfferRecord[]>;
  listRecentOffersForShingleComparison(limit?: number): Promise<OfferRecord[]>;
  createCompanyGroundTruthOffer(record: CompanyGroundTruthOffer): Promise<void>;
  getCompanyGroundTruthOfferById(id: string): Promise<CompanyGroundTruthOffer | null>;
  getCompanyGroundTruthByUniqueId(uniqueOfferId: string): Promise<CompanyGroundTruthOffer | null>;
  updateCompanyGroundTruthOffer(
    id: string,
    patch: Partial<CompanyGroundTruthOffer>,
  ): Promise<void>;
  listCompanyGroundTruthOffers(companyId: string): Promise<CompanyGroundTruthOffer[]>;
  findGroundTruthMatches(
    companyId: string,
    candidateEmailHash: string,
  ): Promise<CompanyGroundTruthOffer[]>;
  getAnalysisCache(cacheKey: string): Promise<CachedExtractionRecord | null>;
  setAnalysisCache(record: CachedExtractionRecord): Promise<void>;
}

export interface ConsentRepository {
  createConsentRequest(record: ConsentRequestRecord): Promise<void>;
  getConsentRequestById(id: string): Promise<ConsentRequestRecord | null>;
  updateConsentRequest(id: string, patch: Partial<ConsentRequestRecord>): Promise<void>;
  listConsentRequestsByCandidate(candidateUid: string): Promise<ConsentRequestRecord[]>;
  listConsentRequestsByCompany(companyId: string): Promise<ConsentRequestRecord[]>;
  findActiveConsentForOffer(
    hrUid: string,
    companyId: string,
    offerId: string,
  ): Promise<ConsentRequestRecord | null>;
  findActiveConsentForCandidateHolding(
    hrUid: string,
    companyId: string,
    candidateUid: string,
  ): Promise<ConsentRequestRecord | null>;
  appendConsentAccessLog(log: ConsentAccessLog): Promise<void>;
  listConsentAccessLogsByCandidate(candidateUid: string): Promise<ConsentAccessLog[]>;
}

export interface EvidenceRepository {
  createFraudReport(record: FraudReportRecord): Promise<void>;
  getFraudReportById(id: string): Promise<FraudReportRecord | null>;
  updateFraudReport(id: string, patch: Partial<FraudReportRecord>): Promise<void>;
  listFraudReportsByReporter(reporterUid: string): Promise<FraudReportRecord[]>;
  listAllFraudReports(): Promise<FraudReportRecord[]>;
  createEvidenceBundle(record: EvidenceBundleRecord): Promise<void>;
  getEvidenceBundleById(id: string): Promise<EvidenceBundleRecord | null>;
  updateEvidenceBundle(id: string, patch: Partial<EvidenceBundleRecord>): Promise<void>;
  listAllEvidenceBundles(): Promise<EvidenceBundleRecord[]>;
  createBlacklistRecord(record: BlacklistRecord): Promise<void>;
  getBlacklistRecordById(id: string): Promise<BlacklistRecord | null>;
  getActiveBlacklistByTarget(targetId: string): Promise<BlacklistRecord | null>;
  updateBlacklistRecord(id: string, patch: Partial<BlacklistRecord>): Promise<void>;
  listAllBlacklistRecords(): Promise<BlacklistRecord[]>;
  createAppeal(record: BlacklistAppealRecord): Promise<void>;
  getAppealById(id: string): Promise<BlacklistAppealRecord | null>;
  updateAppeal(id: string, patch: Partial<BlacklistAppealRecord>): Promise<void>;
  listAppealsByAppellant(appellantUid: string): Promise<BlacklistAppealRecord[]>;
  listAllAppeals(): Promise<BlacklistAppealRecord[]>;
}

export interface LedgerRepository {
  getLatestBlock(): Promise<VerificationLedgerEntry | null>;
  appendBlock(entry: VerificationLedgerEntry): Promise<void>;
  listBlocksOrdered(): Promise<VerificationLedgerEntry[]>;
}

export interface StorageGateway {
  uploadPrivateFile(
    storagePath: string,
    bytes: Buffer,
    contentType: string,
    metadata?: Record<string, string>,
  ): Promise<void>;
  downloadPrivateFile(storagePath: string): Promise<Buffer>;
}

export interface AuditAndNotificationsRepository {
  appendAuditLog(log: AuditLogRecord): Promise<void>;
  createNotification(notification: NotificationRecord): Promise<void>;
  listNotificationsByUser(recipientUid: string): Promise<NotificationRecord[]>;
  markNotificationRead(id: string, recipientUid: string): Promise<void>;
}

export interface ServerGateways {
  auth: AuthGateway;
  users: UsersRepository;
  companies: CompaniesRepository;
  offers: OffersRepository;
  consent: ConsentRepository;
  evidence: EvidenceRepository;
  ledger: LedgerRepository;
  storage: StorageGateway;
  auditLogs: { appendAuditLog: AuditAndNotificationsRepository["appendAuditLog"] };
  notifications: {
    createNotification: AuditAndNotificationsRepository["createNotification"];
    listNotificationsByUser: AuditAndNotificationsRepository["listNotificationsByUser"];
    markNotificationRead: AuditAndNotificationsRepository["markNotificationRead"];
  };
}
