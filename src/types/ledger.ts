export const LEDGER_EVENT_TYPES = [
  "OFFER_ISSUED",
  "OFFER_VERIFIED",
  "OFFER_STATUS_UPDATED",
  "EVIDENCE_LOCKED",
  "BLACKLIST_DECIDED",
  "APPEAL_RESOLVED",
] as const;

export type LedgerEventType = (typeof LEDGER_EVENT_TYPES)[number];

export interface VerificationLedgerEntry {
  id: string;
  blockIndex: number;
  eventType: LedgerEventType;
  entityType: "OFFER" | "COMPANY_OFFER" | "EVIDENCE_BUNDLE" | "BLACKLIST" | "APPEAL";
  entityId: string;
  actorUid: string;
  payloadSha256: string;
  prevHash: string;
  entryHash: string;
  timestamp: string;
}

export interface LedgerIntegrityReport {
  valid: boolean;
  totalBlocks: number;
  brokenAtIndex: number | null;
  reason: string | null;
  headHash: string | null;
}
