import type { Firestore } from "firebase-admin/firestore";
import type { ConsentRepository } from "@/lib/adapters/firebase/types";
import type { ConsentAccessLog, ConsentRequestRecord } from "@/types/consent";

function isActiveGrant(grant: ConsentRequestRecord): boolean {
  const isApproved = grant.status === "APPROVED" || grant.status === "PARTIAL";
  return isApproved && new Date(grant.expiresAt).getTime() > Date.now();
}

export function createConsentRepository(db: Firestore): ConsentRepository {
  return {
    async createConsentRequest(record: ConsentRequestRecord): Promise<void> {
      await db.collection("consentRequests").doc(record.id).create(record);
    },
    async getConsentRequestById(id: string): Promise<ConsentRequestRecord | null> {
      const snap = await db.collection("consentRequests").doc(id).get();
      return snap.exists ? (snap.data() as ConsentRequestRecord) : null;
    },
    async updateConsentRequest(id: string, patch: Partial<ConsentRequestRecord>): Promise<void> {
      await db.collection("consentRequests").doc(id).update(patch);
    },
    async listConsentRequestsByCandidate(candidateUid: string): Promise<ConsentRequestRecord[]> {
      const snap = await db
        .collection("consentRequests")
        .where("candidateUid", "==", candidateUid)
        .orderBy("createdAt", "desc")
        .get();
      return snap.docs.map((d) => d.data() as ConsentRequestRecord);
    },
    async listConsentRequestsByCompany(companyId: string): Promise<ConsentRequestRecord[]> {
      const snap = await db
        .collection("consentRequests")
        .where("companyId", "==", companyId)
        .orderBy("createdAt", "desc")
        .get();
      return snap.docs.map((d) => d.data() as ConsentRequestRecord);
    },
    async findActiveConsentForOffer(
      hrUid: string,
      companyId: string,
      offerId: string,
    ): Promise<ConsentRequestRecord | null> {
      const snap = await db
        .collection("consentRequests")
        .where("hrUid", "==", hrUid)
        .where("companyId", "==", companyId)
        .where("offerId", "==", offerId)
        .get();
      const active = snap.docs
        .map((d) => d.data() as ConsentRequestRecord)
        .filter(isActiveGrant)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      return active[0] ?? null;
    },
    async findActiveConsentForCandidateHolding(
      hrUid: string,
      companyId: string,
      candidateUid: string,
    ): Promise<ConsentRequestRecord | null> {
      const snap = await db
        .collection("consentRequests")
        .where("hrUid", "==", hrUid)
        .where("companyId", "==", companyId)
        .where("candidateUid", "==", candidateUid)
        .get();
      const active = snap.docs
        .map((d) => d.data() as ConsentRequestRecord)
        .filter((g) => isActiveGrant(g) && g.approvedFields.includes("otherOfferHolding"))
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      return active[0] ?? null;
    },
    async appendConsentAccessLog(log: ConsentAccessLog): Promise<void> {
      await db.collection("consentAccessLogs").doc(log.id).create(log);
    },
    async listConsentAccessLogsByCandidate(candidateUid: string): Promise<ConsentAccessLog[]> {
      const snap = await db
        .collection("consentAccessLogs")
        .where("candidateUid", "==", candidateUid)
        .orderBy("accessedAt", "desc")
        .get();
      return snap.docs.map((d) => d.data() as ConsentAccessLog);
    },
  };
}
