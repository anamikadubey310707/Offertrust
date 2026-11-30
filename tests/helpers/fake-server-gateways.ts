import { NotFoundError, UnauthorizedError } from "@/lib/errors";
import type { AuthUserRecord, DecodedAuthToken, ServerGateways } from "@/lib/adapters/firebase";
import type { ServiceEnv } from "@/lib/http/handler";
import { createInitialFakeState, type FakeDbState } from "./fake-stores";

export type { FakeDbState } from "./fake-stores";

export const TEST_ENV: ServiceEnv = {
  AUTH_SESSION_COOKIE_NAME: "offertrust_session",
  AUTH_SESSION_MAX_AGE_SECONDS: 432_000,
  ALLOWED_ORIGINS: ["http://localhost:3000"],
  NODE_ENV: "test",
  OFFER_SIGNING_SECRET: "test-offertrust-hmac-signing-secret-2026",
};

export interface FakeHarness {
  state: FakeDbState;
  gateways: ServerGateways;
  seedAuthAccount(params: {
    uid: string;
    email: string;
    name: string;
    emailVerified?: boolean;
    disabled?: boolean;
    token?: string;
  }): string;
}

function isConsentActive(grant: { status: string; expiresAt: string }): boolean {
  return (
    (grant.status === "APPROVED" || grant.status === "PARTIAL") &&
    new Date(grant.expiresAt).getTime() > Date.now()
  );
}

export function createFakeHarness(): FakeHarness {
  const state = createInitialFakeState();

  const gateways: ServerGateways = {
    auth: {
      async verifyIdToken(idToken, checkRevoked = true) {
        const decoded = state.idTokens.get(idToken);
        if (!decoded || (checkRevoked && state.revokedTokensAfter.has(decoded.uid))) {
          throw new UnauthorizedError("INVALID_TOKEN", "Invalid or revoked token.");
        }
        return decoded;
      },
      async verifySessionCookie(cookie, checkRevoked = true) {
        const decoded = state.sessionCookies.get(cookie);
        if (!decoded || (checkRevoked && state.revokedTokensAfter.has(decoded.uid))) {
          throw new UnauthorizedError("SESSION_EXPIRED", "Expired session cookie.");
        }
        return decoded;
      },
      async createSessionCookie(idToken) {
        const decoded = state.idTokens.get(idToken);
        if (!decoded) {
          throw new UnauthorizedError("INVALID_TOKEN", "Invalid token.");
        }
        const cookieVal = `sess_${decoded.uid}_${Math.random().toString(36).slice(2, 10)}`;
        state.sessionCookies.set(cookieVal, decoded);
        return cookieVal;
      },
      async getAuthUser(uid) {
        const record = state.authUsers.get(uid);
        if (!record) {
          throw new NotFoundError("USER_NOT_FOUND", "Auth user missing.");
        }
        return record;
      },
      async getAuthUserByEmail(email) {
        const target = email.trim().toLowerCase();
        return [...state.authUsers.values()].find((u) => u.email === target) ?? null;
      },
      async setUserDisabled(uid, disabled) {
        const existing = state.authUsers.get(uid);
        if (existing) {
          state.authUsers.set(uid, { ...existing, disabled });
        }
      },
      async revokeRefreshTokens(uid) {
        state.revokedTokensAfter.add(uid);
      },
    },
    users: {
      async getUserProfile(uid) {
        return state.users.get(uid) ?? null;
      },
      async getUserByEmail(email) {
        const norm = email.trim().toLowerCase();
        return [...state.users.values()].find((u) => u.email === norm) ?? null;
      },
      async listUsers() {
        return [...state.users.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      },
      async createUserProfile(profile) {
        state.users.set(profile.uid, structuredClone(profile));
      },
      async updateUserProfile(uid, patch) {
        const existing = state.users.get(uid);
        if (existing) {
          state.users.set(uid, { ...existing, ...patch });
        }
      },
    },
    companies: {
      async getCompanyById(id) {
        return state.companies.get(id) ?? null;
      },
      async getCompanyByDomain(domain) {
        const norm = domain.trim().toLowerCase();
        return [...state.companies.values()].find((c) => c.officialDomain === norm) ?? null;
      },
      async listCompanies(status) {
        return [...state.companies.values()]
          .filter((c) => !status || c.status === status)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      },
      async createCompany(company) {
        state.companies.set(company.id, structuredClone(company));
      },
      async updateCompany(id, patch) {
        const existing = state.companies.get(id);
        if (existing) {
          state.companies.set(id, { ...existing, ...patch });
        }
      },
      async createHrInvitation(invite) {
        state.invites.set(invite.id, structuredClone(invite));
      },
      async getHrInvitationByTokenHash(tokenHash) {
        return [...state.invites.values()].find((i) => i.tokenHash === tokenHash) ?? null;
      },
      async listHrInvitationsByCompany(companyId) {
        return [...state.invites.values()].filter((i) => i.companyId === companyId);
      },
      async updateHrInvitation(id, patch) {
        const existing = state.invites.get(id);
        if (existing) {
          state.invites.set(id, { ...existing, ...patch });
        }
      },
      async listCompanyMembers(companyId) {
        return [...state.users.values()].filter((u) => u.companyId === companyId);
      },
    },
    offers: {
      async createOffer(offer) {
        state.offers.set(offer.id, structuredClone(offer));
      },
      async getOfferById(offerId) {
        return state.offers.get(offerId) ?? null;
      },
      async getOfferByUniqueId(uniqueOfferId) {
        return [...state.offers.values()].find((o) => o.uniqueOfferId === uniqueOfferId) ?? null;
      },
      async updateOffer(offerId, patch) {
        const existing = state.offers.get(offerId);
        if (existing) {
          state.offers.set(offerId, { ...existing, ...patch });
        }
      },
      async listOffersByOwner(ownerUid, limit = 25, offset = 0) {
        return [...state.offers.values()]
          .filter((o) => o.ownerUid === ownerUid)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
          .slice(offset, offset + limit);
      },
      async listAllOffers(limit = 500) {
        return [...state.offers.values()]
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
          .slice(0, limit);
      },
      async findOffersBySha256(sha256) {
        return [...state.offers.values()].filter((o) => o.sha256 === sha256);
      },
      async findOffersByNormalizedTextHash(hash) {
        return [...state.offers.values()].filter((o) => o.normalizedTextHash === hash);
      },
      async listRecentOffersForShingleComparison(limit = 100) {
        return [...state.offers.values()].slice(0, limit);
      },
      async createCompanyGroundTruthOffer(record) {
        state.companyOffers.set(record.id, structuredClone(record));
      },
      async getCompanyGroundTruthOfferById(id) {
        return state.companyOffers.get(id) ?? null;
      },
      async getCompanyGroundTruthByUniqueId(uniqueOfferId) {
        return (
          [...state.companyOffers.values()].find((o) => o.uniqueOfferId === uniqueOfferId) ?? null
        );
      },
      async updateCompanyGroundTruthOffer(id, patch) {
        const existing = state.companyOffers.get(id);
        if (existing) {
          state.companyOffers.set(id, { ...existing, ...patch });
        }
      },
      async listCompanyGroundTruthOffers(companyId) {
        return [...state.companyOffers.values()].filter((o) => o.companyId === companyId);
      },
      async findGroundTruthMatches(companyId, candidateEmailHash) {
        return [...state.companyOffers.values()].filter(
          (o) => o.companyId === companyId && o.candidateEmailHash === candidateEmailHash,
        );
      },
      async getAnalysisCache(cacheKey) {
        const item = state.analysisCache.get(cacheKey);
        if (!item || item.expiresAtMs <= Date.now()) {
          return null;
        }
        return item;
      },
      async setAnalysisCache(record) {
        state.analysisCache.set(record.cacheKey, structuredClone(record));
      },
    },
    consent: {
      async createConsentRequest(record) {
        state.consentRequests.set(record.id, structuredClone(record));
      },
      async getConsentRequestById(id) {
        return state.consentRequests.get(id) ?? null;
      },
      async updateConsentRequest(id, patch) {
        const existing = state.consentRequests.get(id);
        if (existing) {
          state.consentRequests.set(id, { ...existing, ...patch });
        }
      },
      async listConsentRequestsByCandidate(candidateUid) {
        return [...state.consentRequests.values()].filter((r) => r.candidateUid === candidateUid);
      },
      async listConsentRequestsByCompany(companyId) {
        return [...state.consentRequests.values()].filter((r) => r.companyId === companyId);
      },
      async findActiveConsentForOffer(hrUid, companyId, offerId) {
        const matches = [...state.consentRequests.values()].filter(
          (r) =>
            r.hrUid === hrUid &&
            r.companyId === companyId &&
            r.offerId === offerId &&
            isConsentActive(r),
        );
        matches.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
        return matches[0] ?? null;
      },
      async findActiveConsentForCandidateHolding(hrUid, companyId, candidateUid) {
        const matches = [...state.consentRequests.values()].filter(
          (r) =>
            r.hrUid === hrUid &&
            r.companyId === companyId &&
            r.candidateUid === candidateUid &&
            isConsentActive(r) &&
            r.approvedFields.includes("otherOfferHolding"),
        );
        matches.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
        return matches[0] ?? null;
      },
      async appendConsentAccessLog(log) {
        if (state.failConsentAuditLogWrite) {
          throw new Error("Simulated consent audit store failure.");
        }
        state.consentAccessLogs.push(structuredClone(log));
      },
      async listConsentAccessLogsByCandidate(candidateUid) {
        return state.consentAccessLogs.filter((l) => l.candidateUid === candidateUid);
      },
    },
    evidence: {
      async createFraudReport(record) {
        state.fraudReports.set(record.id, structuredClone(record));
      },
      async getFraudReportById(id) {
        return state.fraudReports.get(id) ?? null;
      },
      async updateFraudReport(id, patch) {
        const existing = state.fraudReports.get(id);
        if (existing) {
          state.fraudReports.set(id, { ...existing, ...patch });
        }
      },
      async listFraudReportsByReporter(reporterUid) {
        return [...state.fraudReports.values()].filter((r) => r.reporterUid === reporterUid);
      },
      async listAllFraudReports() {
        return [...state.fraudReports.values()];
      },
      async createEvidenceBundle(record) {
        state.evidenceBundles.set(record.id, structuredClone(record));
      },
      async getEvidenceBundleById(id) {
        return state.evidenceBundles.get(id) ?? null;
      },
      async updateEvidenceBundle(id, patch) {
        const existing = state.evidenceBundles.get(id);
        if (existing) {
          state.evidenceBundles.set(id, { ...existing, ...patch });
        }
      },
      async listAllEvidenceBundles() {
        return [...state.evidenceBundles.values()];
      },
      async createBlacklistRecord(record) {
        state.blacklistRecords.set(record.id, structuredClone(record));
      },
      async getBlacklistRecordById(id) {
        return state.blacklistRecords.get(id) ?? null;
      },
      async getActiveBlacklistByTarget(targetId) {
        return (
          [...state.blacklistRecords.values()].find(
            (r) =>
              r.targetId === targetId &&
              (r.status === "ACTIVE" || r.status === "UNDER_APPEAL" || r.status === "UPHELD"),
          ) ?? null
        );
      },
      async updateBlacklistRecord(id, patch) {
        const existing = state.blacklistRecords.get(id);
        if (existing) {
          state.blacklistRecords.set(id, { ...existing, ...patch });
        }
      },
      async listAllBlacklistRecords() {
        return [...state.blacklistRecords.values()];
      },
      async createAppeal(record) {
        state.appeals.set(record.id, structuredClone(record));
      },
      async getAppealById(id) {
        return state.appeals.get(id) ?? null;
      },
      async updateAppeal(id, patch) {
        const existing = state.appeals.get(id);
        if (existing) {
          state.appeals.set(id, { ...existing, ...patch });
        }
      },
      async listAppealsByAppellant(appellantUid) {
        return [...state.appeals.values()].filter((a) => a.appellantUid === appellantUid);
      },
      async listAllAppeals() {
        return [...state.appeals.values()];
      },
    },
    ledger: {
      async getLatestBlock() {
        return state.ledger.at(-1) ?? null;
      },
      async appendBlock(entry) {
        state.ledger.push(structuredClone(entry));
      },
      async listBlocksOrdered() {
        return [...state.ledger].sort((a, b) => a.blockIndex - b.blockIndex);
      },
    },
    storage: {
      async uploadPrivateFile(storagePath, bytes) {
        state.storage.set(storagePath, Buffer.from(bytes));
      },
      async downloadPrivateFile(storagePath) {
        const bytes = state.storage.get(storagePath);
        if (!bytes) {
          throw new NotFoundError("NOT_FOUND", "Stored file not found.");
        }
        return bytes;
      },
    },
    auditLogs: {
      async appendAuditLog(log) {
        state.auditLogs.push(structuredClone(log));
      },
    },
    notifications: {
      async createNotification(notification) {
        state.notifications.push(structuredClone(notification));
      },
      async listNotificationsByUser(recipientUid) {
        return state.notifications.filter((n) => n.recipientUid === recipientUid);
      },
      async markNotificationRead(id, recipientUid) {
        const idx = state.notifications.findIndex(
          (n) => n.id === id && n.recipientUid === recipientUid,
        );
        if (idx === -1) {
          throw new NotFoundError("NOT_FOUND", "Notification not found.");
        }
        const existing = state.notifications[idx];
        if (existing) {
          state.notifications[idx] = { ...existing, read: true };
        }
      },
    },
  };

  return {
    state,
    gateways,
    seedAuthAccount({ uid, email, name, emailVerified = true, disabled = false, token }) {
      const normalizedEmail = email.trim().toLowerCase();
      const idToken = token ?? `tok_${uid}`;
      const authRecord: AuthUserRecord = {
        uid,
        email: normalizedEmail,
        emailVerified,
        disabled,
        displayName: name,
      };
      const decoded: DecodedAuthToken = {
        uid,
        email: normalizedEmail,
        emailVerified,
        name,
      };
      state.authUsers.set(uid, authRecord);
      state.idTokens.set(idToken, decoded);
      return idToken;
    },
  };
}
