import type { Firestore } from "firebase-admin/firestore";
import type { LedgerRepository } from "@/lib/adapters/firebase/types";
import type { VerificationLedgerEntry } from "@/types/ledger";

export function createLedgerRepository(db: Firestore): LedgerRepository {
  return {
    async getLatestBlock(): Promise<VerificationLedgerEntry | null> {
      const snap = await db
        .collection("verificationLedger")
        .orderBy("blockIndex", "desc")
        .limit(1)
        .get();
      const doc = snap.docs[0];
      return doc ? (doc.data() as VerificationLedgerEntry) : null;
    },
    async appendBlock(entry: VerificationLedgerEntry): Promise<void> {
      await db.collection("verificationLedger").doc(entry.id).create(entry);
    },
    async listBlocksOrdered(): Promise<VerificationLedgerEntry[]> {
      const snap = await db
        .collection("verificationLedger")
        .orderBy("blockIndex", "asc")
        .get();
      return snap.docs.map((d) => d.data() as VerificationLedgerEntry);
    },
  };
}
