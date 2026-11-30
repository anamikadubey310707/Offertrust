import type { Storage } from "firebase-admin/storage";
import {
  getAdminAuth,
  getAdminFirestore,
  getAdminStorage,
} from "@/lib/adapters/firebase/admin-init";
import { createCompaniesRepository } from "@/lib/adapters/firebase/companies-repo";
import { createConsentRepository } from "@/lib/adapters/firebase/consent-repo";
import { createEvidenceRepository } from "@/lib/adapters/firebase/evidence-repo";
import { createLedgerRepository } from "@/lib/adapters/firebase/ledger-repo";
import { createOffersRepository } from "@/lib/adapters/firebase/offers-repo";
import type { ServerGateways, StorageGateway } from "@/lib/adapters/firebase/types";
import {
  createAuditAndNotificationRepos,
  createAuthGateway,
  createUsersRepository,
} from "@/lib/adapters/firebase/users-repo";

export * from "@/lib/adapters/firebase/types";

function createStorageGateway(storage: Storage): StorageGateway {
  return {
    async uploadPrivateFile(storagePath, bytes, contentType, metadata): Promise<void> {
      const bucket = storage.bucket();
      await bucket.file(storagePath).save(bytes, {
        resumable: false,
        contentType,
        metadata: {
          cacheControl: "private, no-store",
          metadata,
        },
      });
    },
    async downloadPrivateFile(storagePath: string): Promise<Buffer> {
      const [bytes] = await storage.bucket().file(storagePath).download();
      return bytes;
    },
  };
}

export function createFirebaseServerGateways(): ServerGateways {
  const auth = getAdminAuth();
  const db = getAdminFirestore();
  const storage = getAdminStorage();
  const { auditLogs, notifications } = createAuditAndNotificationRepos(db);

  return {
    auth: createAuthGateway(auth),
    users: createUsersRepository(db),
    companies: createCompaniesRepository(db),
    offers: createOffersRepository(db),
    consent: createConsentRepository(db),
    evidence: createEvidenceRepository(db),
    ledger: createLedgerRepository(db),
    storage: createStorageGateway(storage),
    auditLogs,
    notifications,
  };
}
