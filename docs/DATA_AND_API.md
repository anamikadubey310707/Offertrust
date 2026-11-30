# OfferTrust — Data Models, Security Rules & API Contracts (`DATA_AND_API.md`)

> **Purpose:** Complete schema, Firestore collection structure, Firestore/Storage security rules, and REST API specification so frontend, backend, and tests share exact contracts from line 1.

---

## 1. Canonical TypeScript & Zod Schemas

### 1.1 Identity & Roles (`src/types/user.ts`)
- `UserRole`: `"CANDIDATE" | "HR" | "COMPANY_ADMIN" | "PLACEMENT_COORDINATOR" | "PLATFORM_ADMIN"`
- `SelfAssignableRole`: `"CANDIDATE" | "HR"`
- `AccountStatus`: `"ACTIVE" | "SUSPENDED" | "BLACKLISTED"`
- `MembershipStatus`: `"NONE" | "PENDING" | "ACTIVE" | "REVOKED"`
- `UserProfile`:
  - `uid: string`, `email: string`, `name: string`, `role: UserRole`, `status: AccountStatus`, `emailVerified: boolean`
  - `companyId: string | null`, `membershipStatus: MembershipStatus`
  - `blacklistRecordId: string | null`
  - `createdAt: string`, `updatedAt: string`

### 1.2 Companies & Invitations (`src/types/company.ts`)
- `CompanyStatus`: `"PENDING_VERIFICATION" | "DOMAIN_VERIFIED" | "VERIFIED" | "REJECTED" | "SUSPENDED" | "BLACKLISTED"`
- `CompanyRecord`:
  - `id`, `name`, `officialDomain` (lowercase FQDN), `registrationNumber` (optional), `applicantUid`
  - `dnsTxtToken` (`offertrust-verify=<32-hex>`), `dnsVerifiedAt: string | null`
  - `status: CompanyStatus`, `reviewedByUid: string | null`, `reviewNotes: string | null`
  - `createdAt`, `updatedAt`
- `HrInvitationRecord`:
  - `id`, `companyId`, `companyName`, `invitedEmail`, `tokenHash` (SHA-256 only; raw token returned once on create), `invitedByUid`, `status` (`"PENDING" | "ACCEPTED" | "REVOKED" | "EXPIRED"`), `expiresAt`, `createdAt`

### 1.3 Offers, Verification & Lifecycle (`src/types/offer.ts`)
- `OfferVerdict`: `"VERIFIED" | "SUSPICIOUS" | "MISMATCH" | "UNVERIFIABLE"`
- `VerificationStatus`: `"VERIFIED" | "PENDING_VERIFICATION" | "REJECTED" | "EXPIRED"`
- `OfferLifecycleStatus`: `"OFFERED" | "ACCEPTED" | "DECLINED" | "WITHDRAWN" | "JOINED"`
- `OfferSourceType`: `"CANDIDATE_UPLOAD" | "COMPANY_ISSUED"`
- `ExtractedOfferData` (Zod `.strict()`):
  - `candidateName`, `candidateEmail`, `companyName`, `roleTitle`, `offerId`
  - `currency` (`"INR" | "USD" | "EUR" | "GBP" | "OTHER"`), `paymentPeriod` (`"ANNUAL" | "MONTHLY" | "MULTI_YEAR" | "UNKNOWN"`)
  - `baseSalary`, `hra`, `allowances`, `employerPf`, `variableCompensation`, `equityAnnualized`, `equityTotalGrant`, `equityVestingYears`, `statedTotalCtc`, `totalCtcInWords`, `statedFixedCtc`
- `CompanyGroundTruthOffer`:
  - `id`, `uniqueOfferId` (`OT-2026-XXXXXXXX`), `companyId`, `companyName`, `offerCode`
  - `candidateEmailHash` (SHA-256), `candidateName`, `roleTitle`, `currency`, `paymentPeriod`
  - `baseSalary`, `fixedCtc`, `variableCtc`, `equityAnnualized`, `totalCtc`
  - `issuedAt`, `expiresAt: string | null`, `verificationStatus: VerificationStatus`, `lifecycleStatus: OfferLifecycleStatus`, `certificateSignature: string`, `ledgerBlockHash: string`, `createdByUid`, `createdAt`, `updatedAt`
- `OfferRecord`:
  - `id`, `uniqueOfferId` (`OT-2026-XXXXXXXX`), `sourceType: OfferSourceType`, `ownerUid`, `ownerEmail`
  - `storagePath`, `originalFileName`, `fileSizeBytes`, `sha256`, `normalizedTextHash`, `textShingles: string[]`
  - `forensicReport: PdfForensicReport`, `duplicateCheck: DuplicateCheckResult`
  - `ocrUsed: boolean`, `ocrError: string | null`, `extractionSource: "GEMINI" | "CACHE" | "UNAVAILABLE"`, `extractionError: string | null`
  - `extractedData: ExtractedOfferData | null`, `ctcVerification: CtcVerificationResult`
  - `verdict: OfferVerdict`, `verdictReasons: string[]`
  - `verificationStatus: VerificationStatus`, `lifecycleStatus: OfferLifecycleStatus`
  - `lifecycleHistory: Array<{ status: OfferLifecycleStatus; changedByUid: string; actorRole: UserRole; note: string | null; changedAt: string }>`
  - `matchedCompanyId: string | null`, `matchedGroundTruthId: string | null`
  - `certificateSignature: string`, `ledgerBlockHash: string`, `expiresAt: string | null`
  - `createdAt`, `updatedAt`

### 1.4 Consent & Multi-Offer Holding (`src/types/consent.ts`)
- `CONSENT_FIELDS`: `["otherOfferHolding", "authenticityStatus", "verifiedCtc", "fixedVariableBreakdown", "role", "issuer"]`
- `ConsentStatus`: `"PENDING" | "APPROVED" | "PARTIAL" | "DENIED" | "REVOKED" | "EXPIRED"`
- `ConsentRequestRecord`:
  - `id`, `candidateUid`, `hrUid`, `companyId`, `companyName`, `offerId: string | null` (null allowed for candidate-wide multi-offer holding check), `purpose: string`
  - `requestedFields: ConsentField[]`, `approvedFields: ConsentField[]`, `status: ConsentStatus`
  - `expiresAt`, `respondedAt: string | null`, `revokedAt: string | null`, `createdAt`, `updatedAt`
- `ConsentAccessLog`:
  - `id`, `consentRequestId`, `offerId: string | null`, `candidateUid`, `hrUid`, `companyId`, `companyName`, `accessedFields: ConsentField[]`, `accessedAt`

### 1.5 Fraud, Evidence Bundles, Blacklist & Appeals (`src/types/evidence.ts`)
- `BlacklistTargetType`: `"CANDIDATE" | "HR" | "COMPANY"`
- `FraudReportType`: `"FORGED_CANDIDATE_OFFER" | "ALTERED_COMPENSATION" | "NON_ISSUED_OFFER" | "FAKE_RECRUITER_IDENTITY" | "IMPERSONATOR_HR" | "SUSPICIOUS_COMPANY_DOMAIN" | "FAKE_RECRUITER_EMAIL"`
- `QualifyingEvidenceGround`: `"VERIFIED_COMPANY_NON_ISSUED_OFFER" | "VERIFIED_COMPANY_ALTERED_COMPENSATION" | "VERIFIED_COMPANY_FORGED_DOCUMENT" | "CRYPTOGRAPHIC_DUPLICATE_WITH_ATTESTATION" | "VERIFIED_EMAIL_IMPERSONATION_WITH_ATTESTATION"`
- `FraudReportRecord`: supports `targetType: BlacklistTargetType`, `subjectCandidateUid`, `subjectHrUid`, `subjectCompanyId`, `offerId`, `emlStoragePath`, `emlSha256`, `emlAnalysis`, `companyAttestation`, `evidenceBundleId`, `status`
- `EvidenceBundleRecord`: canonical `EvidenceBundleManifest` + `manifestSha256`, `locked: boolean`, `lockedAt`, `lockedByUid`
- `BlacklistRecord`: `id`, `targetType`, `targetId` (UID or Company ID), `targetDisplayLabel`, `fraudReportId`, `evidenceBundleId`, `manifestSha256`, `qualifyingGrounds`, `reason`, `decidedByUid` (strictly `!== reporterUid`), `status: "ACTIVE" | "UNDER_APPEAL" | "UPHELD" | "OVERTURNED"`, `createdAt`, `updatedAt`
- `BlacklistAppealRecord`: `id`, `blacklistRecordId`, `targetType`, `appellantUid`, `explanation`, `supportingNotes`, `status: "OPEN" | "UNDER_REVIEW" | "UPHELD" | "OVERTURNED"`, `resolutionNotes`, `resolvedByUid`, `createdAt`, `resolvedAt`

### 1.6 Immutable Verification Ledger (`src/types/ledger.ts`)
- `VerificationLedgerEntry`:
  - `id`, `blockIndex: number`, `eventType`, `entityType`, `entityId`, `actorUid`, `payloadSha256`, `prevHash`, `entryHash`, `timestamp`

---

## 2. Firestore Collections & Security Rules

### 2.1 Collections List (15 Collections)
`users`, `companies`, `hrInvitations`, `offers`, `companyOffers`, `consentRequests`, `consentAccessLogs`, `fraudReports`, `evidenceBundles`, `blacklistRecords`, `blacklistAppeals`, `auditLogs`, `notifications`, `analysisCache`, `verificationLedger`.

### 2.2 `firestore.rules` Design Principles
- Default deny: `match /{document=**} { allow read, write: if false; }`
- **Zero direct client writes** on every collection (`allow create, update, delete: if false` everywhere except optional safe `users/{uid}` display-name update or **even stricter: 100% server-mediated writes across ALL collections including `users`**, so `allow create, update, delete: if false` on all 15 collections!).
- Scoped reads:
  - `users/{uid}`: owner or `PLATFORM_ADMIN`.
  - `offers/{offerId}`: owner (`resource.data.ownerUid == request.auth.uid`) or `PLATFORM_ADMIN` (never HR!).
  - `consentAccessLogs`, `blacklistRecords`, `blacklistAppeals`, `notifications`: subject/recipient or `PLATFORM_ADMIN`.
  - `auditLogs`, `analysisCache`, `evidenceBundles`: `allow read, write: if false` from clients (server Admin SDK only).
- `storage.rules`: `match /{allPaths=**} { allow read, write: if false; }` — all PDF and `.eml` downloads flow exclusively through authenticated Next.js API endpoints with `Content-Disposition: attachment` and `X-Content-Type-Options: nosniff`.

---

## 3. Complete REST API Specification (42 Route Files / 53 HTTP Handlers)

All endpoints follow standard envelope `{ ...data }` on `2xx` and `{ error: { code, message, issues? } }` on `4xx/5xx`.

### 3.1 Health & Auth (7 Route Files / 8 Handlers)
| Method & Path | Auth | RBAC / Rate Limit | Purpose |
| --- | --- | --- | --- |
| `GET /api/health` | None | Public | Liveness & config readiness check |
| `GET /api/auth/client-config` | None | Public | Public Firebase web config projection |
| `POST /api/auth/register` | Bearer ID Token | `register` bucket | Create user profile (`CANDIDATE` or `HR` only; blocks privileged fields) |
| `POST /api/auth/session` | Bearer ID Token | `session` bucket | Exchange verified Firebase token for `HttpOnly` session cookie |
| `POST /api/auth/logout` | Optional | `logout` bucket | Clear `HttpOnly` session cookie |
| `GET /api/auth/me` | Session/Bearer | `me` bucket | Fetch authenticated user profile & blacklist status |
| `PATCH /api/auth/me` | Verified User | `USER_UPDATE_SELF` | Update own display name (`name` only) |
| `GET /api/users/[uid]` | Verified User | Owner or `PLATFORM_ADMIN` | Fetch scoped user profile |

### 3.2 Companies, DNS Verification & HR Invites (7 Route Files / 9 Handlers)
| Method & Path | Auth / Permission | Purpose |
| --- | --- | --- |
| `GET /api/companies` | `HR`, `COMPANY_ADMIN`, `PLATFORM_ADMIN` | List visible or all companies |
| `POST /api/companies` | `COMPANY_APPLY` | Submit company onboarding application & generate DNS TXT token |
| `POST /api/companies/[id]/verify-domain` | `COMPANY_VERIFY_DOMAIN` | Execute live DNS TXT challenge check (`DOMAIN_VERIFIED`) |
| `GET /api/companies/[id]/invites` | `COMPANY_VIEW_MEMBERS` | List company HR invitations (sanitized, no `tokenHash`) |
| `POST /api/companies/[id]/invites` | `COMPANY_INVITE_HR` | Create 7-day expiring HR invite for corporate domain email |
| `POST /api/invites/accept` | `INVITE_ACCEPT` | Validate invite token hash & link HR to verified company |
| `GET /api/companies/[id]/members` | `COMPANY_VIEW_MEMBERS` | List active/revoked company members |
| `DELETE /api/companies/[id]/members/[uid]` | `COMPANY_REVOKE_HR` | Revoke HR membership & revoke Firebase refresh tokens |
| `GET /api/hr/workspace` | `HR_ACCESS_WORKSPACE` | Fetch HR's verified company workspace & issued offer summary |

### 3.3 Offers, Official Issuance, Lifecycle & Public Verification (7 Route Files / 9 Handlers)
| Method & Path | Auth / Permission | Purpose |
| --- | --- | --- |
| `GET /api/offers` | `OFFER_READ_SELF` | List candidate's uploaded & matched offers (paginated) |
| `POST /api/offers` | `OFFER_UPLOAD_SELF` + `register` bucket | Run 8-stage PDF verification pipeline, sign certificate, append ledger |
| `GET /api/offers/[id]` | `OFFER_READ_SELF` + owner | Fetch full forensic, CTC, duplicate & ledger breakdown |
| `PATCH /api/offers/[id]/status` | `OFFER_UPDATE_STATUS_SELF` + owner | Candidate updates lifecycle status (`ACCEPTED`, `DECLINED`, `JOINED`) |
| `GET /api/offers/[id]/download` | `OFFER_READ_SELF` + owner | Stream private PDF bytes w/ `Content-Disposition: attachment` |
| `GET /api/company-offers` | `COMPANY_ANCHOR_OFFERS` / `HR_ACCESS_WORKSPACE` | List company-issued official ground-truth offers |
| `POST /api/company-offers` | `COMPANY_ANCHOR_OFFERS` | Issue official offer w/ Unique Offer ID, signed cert & ledger block |
| `PATCH /api/company-offers/[id]/status` | `COMPANY_ANCHOR_OFFERS` / issuer HR | Update issued offer lifecycle (`WITHDRAWN`, `JOINED`) or `EXPIRED` |
| `GET /api/verify/[offerId]` | Public (rate-limited `public-verify`) | Zero-PII public authenticity, signature & ledger check by Unique Offer ID |

### 3.4 Consent, Multi-Offer Holding & Access Audit (6 Route Files / 7 Handlers)
| Method & Path | Auth / Permission | Purpose |
| --- | --- | --- |
| `GET /api/consent/requests` | Verified `CANDIDATE` / `HR` / `COMPANY_ADMIN` | List consent requests for candidate or issuing HR company |
| `POST /api/consent/requests` | `HR_REQUEST_CONSENT` + `consent-request` bucket | Request field-level consent (including `otherOfferHolding`) |
| `POST /api/consent/requests/[id]/respond` | `CANDIDATE_MANAGE_CONSENT` + owner | Approve (`APPROVED`/`PARTIAL`) or `DENIED` with expiry TTL |
| `POST /api/consent/requests/[id]/revoke` | `CANDIDATE_MANAGE_CONSENT` + owner | Instant fail-closed revocation |
| `GET /api/hr/offers/[offerId]/consented` | `HR_READ_CONSENTED_OFFER` | Return strictly consented fields + mandatory `ConsentAccessLog` |
| `GET /api/hr/candidate-holding` | `HR_READ_CONSENTED_OFFER` | Consent-gated check if candidate holds another verified offer |
| `GET /api/consent/access-history` | `CANDIDATE_MANAGE_CONSENT` | Return candidate's complete HR data access audit trail |

### 3.5 Transparency & Analytics (3 Route Files / 3 Handlers)
| Method & Path | Auth / Permission | Purpose |
| --- | --- | --- |
| `GET /api/transparency/benchmarks` | Verified User (`TRANSPARENCY_READ`) | Aggregated, k-anonymous verified offers by company, role & currency |
| `GET /api/transparency/compare` | `CANDIDATE` (`OFFER_READ_SELF`) | Candidate's own verified offers side-by-side + market percentile comparison |
| `GET /api/transparency/coordinator` | `PLACEMENT_COORDINATOR` or `PLATFORM_ADMIN` | Cohort funnel, verdict distribution, company participation & anonymized CSV/JSON summary |

### 3.6 Fraud Reports, Evidence Bundles, Blacklist, Appeals & Admin (12 Route Files / 17 Handlers)
| Method & Path | Auth / Permission | Purpose |
| --- | --- | --- |
| `GET /api/fraud-reports` | `FRAUD_REPORT_VIEW` | Scoped list (reporter's own, or all for `PLATFORM_ADMIN`) |
| `POST /api/fraud-reports` | `FRAUD_REPORT_SUBMIT` + `fraud-report` bucket | Submit fraud report against Candidate/HR/Company w/ optional `.eml` & company attestation |
| `GET /api/evidence-bundles` | `EVIDENCE_BUNDLE_MANAGE` | List evidence bundles (`PLATFORM_ADMIN`) |
| `POST /api/evidence-bundles` | `EVIDENCE_BUNDLE_MANAGE` | Assemble bundle from fraud report + offer + `.eml` + attestation |
| `POST /api/evidence-bundles/[id]/lock` | `EVIDENCE_BUNDLE_MANAGE` | Compute `manifestSha256`, lock bundle, append ledger block |
| `GET /api/blacklist` | Verified User (scoped) / `PLATFORM_ADMIN` | Subject sees own record; Admin sees all |
| `POST /api/blacklist` | `BLACKLIST_DECIDE` | Issue blacklist (enforces locked bundle + qualifying proof + `reporterUid !== actor.uid`) |
| `GET /api/appeals` | `APPEAL_SUBMIT` (scoped) / `APPEAL_RESOLVE` | List own appeals or admin review queue |
| `POST /api/appeals` | `APPEAL_SUBMIT` + `appeal` bucket | Subject (`CANDIDATE`/`HR`/`COMPANY_ADMIN`) files appeal on active blacklist |
| `POST /api/appeals/[id]/resolve` | `APPEAL_RESOLVE` | Resolve appeal (`UPHELD` / `OVERTURNED`) + restore or affirm status |
| `GET /api/notifications` / `PATCH /api/notifications` | Verified User | Fetch or mark notifications read |
| `POST /api/admin/companies/[id]/review` | `COMPANY_REVIEW` | Approve, reject, or suspend company |
| `POST /api/admin/companies/[id]/admins` | `COMPANY_PROVISION_ADMIN` | Provision `COMPANY_ADMIN` |
| `GET /api/admin/users` | `ADMIN_MANAGE_USERS` | List user accounts |
| `POST /api/admin/users/[uid]/status` | `ADMIN_MANAGE_USERS` | Suspend/activate or provision `PLACEMENT_COORDINATOR` (blocks self-suspension) |
| `GET /api/ledger/verify` | `PLATFORM_ADMIN` or `PLACEMENT_COORDINATOR` | Recompute and verify entire `verificationLedger` hash chain |
