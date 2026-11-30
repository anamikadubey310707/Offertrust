import type { Firestore } from "firebase-admin/firestore";
import type { CompaniesRepository } from "@/lib/adapters/firebase/types";
import type { CompanyRecord, CompanyStatus, HrInvitationRecord } from "@/types/company";
import type { UserProfile } from "@/types/user";

export function createCompaniesRepository(db: Firestore): CompaniesRepository {
  return {
    async getCompanyById(id: string): Promise<CompanyRecord | null> {
      const snap = await db.collection("companies").doc(id).get();
      return snap.exists ? (snap.data() as CompanyRecord) : null;
    },
    async getCompanyByDomain(officialDomain: string): Promise<CompanyRecord | null> {
      const snap = await db
        .collection("companies")
        .where("officialDomain", "==", officialDomain.trim().toLowerCase())
        .limit(1)
        .get();
      const doc = snap.docs[0];
      return doc ? (doc.data() as CompanyRecord) : null;
    },
    async listCompanies(status?: CompanyStatus): Promise<CompanyRecord[]> {
      const col = db.collection("companies");
      const query = status ? col.where("status", "==", status) : col;
      const snap = await query.orderBy("createdAt", "desc").get();
      return snap.docs.map((d) => d.data() as CompanyRecord);
    },
    async createCompany(company: CompanyRecord): Promise<void> {
      await db.collection("companies").doc(company.id).create(company);
    },
    async updateCompany(id: string, patch: Partial<CompanyRecord>): Promise<void> {
      await db.collection("companies").doc(id).update(patch);
    },
    async createHrInvitation(invite: HrInvitationRecord): Promise<void> {
      await db.collection("hrInvitations").doc(invite.id).create(invite);
    },
    async getHrInvitationByTokenHash(tokenHash: string): Promise<HrInvitationRecord | null> {
      const snap = await db
        .collection("hrInvitations")
        .where("tokenHash", "==", tokenHash)
        .limit(1)
        .get();
      const doc = snap.docs[0];
      return doc ? (doc.data() as HrInvitationRecord) : null;
    },
    async listHrInvitationsByCompany(companyId: string): Promise<HrInvitationRecord[]> {
      const snap = await db
        .collection("hrInvitations")
        .where("companyId", "==", companyId)
        .orderBy("createdAt", "desc")
        .get();
      return snap.docs.map((d) => d.data() as HrInvitationRecord);
    },
    async updateHrInvitation(id: string, patch: Partial<HrInvitationRecord>): Promise<void> {
      await db.collection("hrInvitations").doc(id).update(patch);
    },
    async listCompanyMembers(companyId: string): Promise<UserProfile[]> {
      const snap = await db.collection("users").where("companyId", "==", companyId).get();
      return snap.docs.map((d) => d.data() as UserProfile);
    },
  };
}
