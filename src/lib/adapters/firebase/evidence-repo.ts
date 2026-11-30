import type { Firestore } from "firebase-admin/firestore";
import type { EvidenceRepository } from "@/lib/adapters/firebase/types";
import type {
  BlacklistAppealRecord,
  BlacklistRecord,
  EvidenceBundleRecord,
  FraudReportRecord,
} from "@/types/evidence";

export function createEvidenceRepository(db: Firestore): EvidenceRepository {
  return {
    async createFraudReport(record: FraudReportRecord): Promise<void> {
      await db.collection("fraudReports").doc(record.id).create(record);
    },
    async getFraudReportById(id: string): Promise<FraudReportRecord | null> {
      const snap = await db.collection("fraudReports").doc(id).get();
      return snap.exists ? (snap.data() as FraudReportRecord) : null;
    },
    async updateFraudReport(id: string, patch: Partial<FraudReportRecord>): Promise<void> {
      await db.collection("fraudReports").doc(id).update(patch);
    },
    async listFraudReportsByReporter(reporterUid: string): Promise<FraudReportRecord[]> {
      const snap = await db
        .collection("fraudReports")
        .where("reporterUid", "==", reporterUid)
        .orderBy("createdAt", "desc")
        .get();
      return snap.docs.map((d) => d.data() as FraudReportRecord);
    },
    async listAllFraudReports(): Promise<FraudReportRecord[]> {
      const snap = await db.collection("fraudReports").orderBy("createdAt", "desc").get();
      return snap.docs.map((d) => d.data() as FraudReportRecord);
    },
    async createEvidenceBundle(record: EvidenceBundleRecord): Promise<void> {
      await db.collection("evidenceBundles").doc(record.id).create(record);
    },
    async getEvidenceBundleById(id: string): Promise<EvidenceBundleRecord | null> {
      const snap = await db.collection("evidenceBundles").doc(id).get();
      return snap.exists ? (snap.data() as EvidenceBundleRecord) : null;
    },
    async updateEvidenceBundle(id: string, patch: Partial<EvidenceBundleRecord>): Promise<void> {
      await db.collection("evidenceBundles").doc(id).update(patch);
    },
    async listAllEvidenceBundles(): Promise<EvidenceBundleRecord[]> {
      const snap = await db.collection("evidenceBundles").orderBy("createdAt", "desc").get();
      return snap.docs.map((d) => d.data() as EvidenceBundleRecord);
    },
    async createBlacklistRecord(record: BlacklistRecord): Promise<void> {
      await db.collection("blacklistRecords").doc(record.id).create(record);
    },
    async getBlacklistRecordById(id: string): Promise<BlacklistRecord | null> {
      const snap = await db.collection("blacklistRecords").doc(id).get();
      return snap.exists ? (snap.data() as BlacklistRecord) : null;
    },
    async getActiveBlacklistByTarget(targetId: string): Promise<BlacklistRecord | null> {
      const snap = await db
        .collection("blacklistRecords")
        .where("targetId", "==", targetId)
        .get();
      const active = snap.docs
        .map((d) => d.data() as BlacklistRecord)
        .find((r) => r.status === "ACTIVE" || r.status === "UNDER_APPEAL" || r.status === "UPHELD");
      return active ?? null;
    },
    async updateBlacklistRecord(id: string, patch: Partial<BlacklistRecord>): Promise<void> {
      await db.collection("blacklistRecords").doc(id).update(patch);
    },
    async listAllBlacklistRecords(): Promise<BlacklistRecord[]> {
      const snap = await db.collection("blacklistRecords").orderBy("createdAt", "desc").get();
      return snap.docs.map((d) => d.data() as BlacklistRecord);
    },
    async createAppeal(record: BlacklistAppealRecord): Promise<void> {
      await db.collection("blacklistAppeals").doc(record.id).create(record);
    },
    async getAppealById(id: string): Promise<BlacklistAppealRecord | null> {
      const snap = await db.collection("blacklistAppeals").doc(id).get();
      return snap.exists ? (snap.data() as BlacklistAppealRecord) : null;
    },
    async updateAppeal(id: string, patch: Partial<BlacklistAppealRecord>): Promise<void> {
      await db.collection("blacklistAppeals").doc(id).update(patch);
    },
    async listAppealsByAppellant(appellantUid: string): Promise<BlacklistAppealRecord[]> {
      const snap = await db
        .collection("blacklistAppeals")
        .where("appellantUid", "==", appellantUid)
        .orderBy("createdAt", "desc")
        .get();
      return snap.docs.map((d) => d.data() as BlacklistAppealRecord);
    },
    async listAllAppeals(): Promise<BlacklistAppealRecord[]> {
      const snap = await db.collection("blacklistAppeals").orderBy("createdAt", "desc").get();
      return snap.docs.map((d) => d.data() as BlacklistAppealRecord);
    },
  };
}
