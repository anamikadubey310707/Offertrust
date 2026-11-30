import type { Firestore } from "firebase-admin/firestore";
import type { CachedExtractionRecord, OffersRepository } from "@/lib/adapters/firebase/types";
import type { CompanyGroundTruthOffer, OfferRecord } from "@/types/offer";

export function createOffersRepository(db: Firestore): OffersRepository {
  return {
    async createOffer(offer: OfferRecord): Promise<void> {
      await db.collection("offers").doc(offer.id).create(offer);
    },
    async getOfferById(offerId: string): Promise<OfferRecord | null> {
      const snap = await db.collection("offers").doc(offerId).get();
      return snap.exists ? (snap.data() as OfferRecord) : null;
    },
    async getOfferByUniqueId(uniqueOfferId: string): Promise<OfferRecord | null> {
      const snap = await db
        .collection("offers")
        .where("uniqueOfferId", "==", uniqueOfferId)
        .limit(1)
        .get();
      const doc = snap.docs[0];
      return doc ? (doc.data() as OfferRecord) : null;
    },
    async updateOffer(offerId: string, patch: Partial<OfferRecord>): Promise<void> {
      await db.collection("offers").doc(offerId).update(patch);
    },
    async listOffersByOwner(ownerUid: string, limit = 25, offset = 0): Promise<OfferRecord[]> {
      const snap = await db
        .collection("offers")
        .where("ownerUid", "==", ownerUid)
        .orderBy("createdAt", "desc")
        .offset(offset)
        .limit(limit)
        .get();
      return snap.docs.map((d) => d.data() as OfferRecord);
    },
    async listAllOffers(limit = 500): Promise<OfferRecord[]> {
      const snap = await db.collection("offers").orderBy("createdAt", "desc").limit(limit).get();
      return snap.docs.map((d) => d.data() as OfferRecord);
    },
    async findOffersBySha256(sha256: string): Promise<OfferRecord[]> {
      const snap = await db.collection("offers").where("sha256", "==", sha256).get();
      return snap.docs.map((d) => d.data() as OfferRecord);
    },
    async findOffersByNormalizedTextHash(normalizedTextHash: string): Promise<OfferRecord[]> {
      const snap = await db
        .collection("offers")
        .where("normalizedTextHash", "==", normalizedTextHash)
        .get();
      return snap.docs.map((d) => d.data() as OfferRecord);
    },
    async listRecentOffersForShingleComparison(limit = 100): Promise<OfferRecord[]> {
      const snap = await db.collection("offers").orderBy("createdAt", "desc").limit(limit).get();
      return snap.docs.map((d) => d.data() as OfferRecord);
    },
    async createCompanyGroundTruthOffer(record: CompanyGroundTruthOffer): Promise<void> {
      await db.collection("companyOffers").doc(record.id).create(record);
    },
    async getCompanyGroundTruthOfferById(id: string): Promise<CompanyGroundTruthOffer | null> {
      const snap = await db.collection("companyOffers").doc(id).get();
      return snap.exists ? (snap.data() as CompanyGroundTruthOffer) : null;
    },
    async getCompanyGroundTruthByUniqueId(
      uniqueOfferId: string,
    ): Promise<CompanyGroundTruthOffer | null> {
      const snap = await db
        .collection("companyOffers")
        .where("uniqueOfferId", "==", uniqueOfferId)
        .limit(1)
        .get();
      const doc = snap.docs[0];
      return doc ? (doc.data() as CompanyGroundTruthOffer) : null;
    },
    async updateCompanyGroundTruthOffer(
      id: string,
      patch: Partial<CompanyGroundTruthOffer>,
    ): Promise<void> {
      await db.collection("companyOffers").doc(id).update(patch);
    },
    async listCompanyGroundTruthOffers(companyId: string): Promise<CompanyGroundTruthOffer[]> {
      const snap = await db
        .collection("companyOffers")
        .where("companyId", "==", companyId)
        .orderBy("createdAt", "desc")
        .get();
      return snap.docs.map((d) => d.data() as CompanyGroundTruthOffer);
    },
    async findGroundTruthMatches(
      companyId: string,
      candidateEmailHash: string,
    ): Promise<CompanyGroundTruthOffer[]> {
      const snap = await db
        .collection("companyOffers")
        .where("companyId", "==", companyId)
        .where("candidateEmailHash", "==", candidateEmailHash)
        .get();
      return snap.docs.map((d) => d.data() as CompanyGroundTruthOffer);
    },
    async getAnalysisCache(cacheKey: string): Promise<CachedExtractionRecord | null> {
      const snap = await db.collection("analysisCache").doc(cacheKey).get();
      if (!snap.exists) {
        return null;
      }
      const record = snap.data() as CachedExtractionRecord;
      return record.expiresAtMs <= Date.now() ? null : record;
    },
    async setAnalysisCache(record: CachedExtractionRecord): Promise<void> {
      await db.collection("analysisCache").doc(record.cacheKey).set(record);
    },
  };
}
