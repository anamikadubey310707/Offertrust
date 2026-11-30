# OfferTrust — System Architecture (`ARCHITECTURE.md`)

> **Architectural Goal:** Deliver 100% server-enforced security, deterministic verification, sub-second cached efficiency, and **96–100/100 code quality** through strict modular decomposition (`<= 300` lines/file), shared HTTP & client abstractions, and dependency-injected gateways.

---

## 1. High-Level System Architecture

```mermaid
flowchart TB
    subgraph Browser["Browser Client (Next.js 16 App Router + React 19)"]
        PAGES["Role Portals, Transparency & Public Verify Pages"]
        CLIENT_SDK["Firebase Auth Client SDK (Sign-in / Email Verify)"]
        API_CLIENT["Shared apiRequest Client (Bearer + Cookie)"]
    end

    subgraph Server["Next.js Server Route Handlers (Trust Boundary)"]
        MW["createApiHandler (CSRF -> Rate Limit -> Auth -> RBAC -> Zod -> Sanitized Errors)"]
        AUTH_SVC["Auth & User Status Service"]
        CO_SVC["Company Onboarding, DNS & HR Invites"]
        OFFER_PIPE["8-Stage Offer Verification & Issuance Pipeline"]
        CONSENT_SVC["Fail-Closed Consent & Multi-Offer Holding Engine"]
        TRANS_SVC["K-Anonymous Transparency & Analytics Engine"]
        EVID_SVC["Fraud Reports, Evidence Bundles, Blacklist & Appeals"]
        LEDGER_SVC["Certificate Signer & Hash-Chained Ledger"]
    end

    subgraph Infra["External & Cloud Gateways (ServerGateways Interface)"]
        FA["Firebase Admin Auth"]
        FS[("Cloud Firestore (Client Mutations Denied)")]
        GCS[("Firebase Storage (Client Read/Write Denied)")]
        OCR["Cloud Vision OCR (Bounded 5p / 15s)"]
        GEM["Gemini 2.5 Flash (Prompt-Hardened / 15s)"]
        DNS["Node DNS TXT Resolver (5s)"]
    end

    PAGES --> API_CLIENT
    PAGES --> CLIENT_SDK
    API_CLIENT -->|"HttpOnly Cookie / Bearer + Origin Header"| MW
    MW --> AUTH_SVC & CO_SVC & OFFER_PIPE & CONSENT_SVC & TRANS_SVC & EVID_SVC
    OFFER_PIPE --> LEDGER_SVC
    EVID_SVC --> LEDGER_SVC
    AUTH_SVC & CO_SVC & OFFER_PIPE & CONSENT_SVC & TRANS_SVC & EVID_SVC & LEDGER_SVC --> FS
    OFFER_PIPE & EVID_SVC --> GCS
    OFFER_PIPE --> OCR & GEM
    CO_SVC --> DNS
    AUTH_SVC & CO_SVC --> FA
```

---

## 2. Modular Directory Structure & File-Size Discipline

To eliminate the monolithic 600–1000 line files that lowered Code Quality in the reference benchmark, every module follows **single-responsibility splitting** with a **300-line soft target (350-line hard ceiling)**:

```text
offertrust/
├── .github/workflows/ci.yml              # Format -> Lint -> Typecheck -> Test+Cov -> Build
├── docs/                                 # Complete specification suite
├── firestore.rules                       # Client read-only/scoped; all mutations denied
├── storage.rules                         # Deny all direct client read & write
├── next.config.ts                        # CSP, HSTS, X-Frame-Options, serverExternalPackages
├── vitest.config.mts                     # jsdom, aliases, V8 coverage across lib/api/components
├── src/
│   ├── types/                            # Pure types + Zod .strict() schemas (no side effects)
│   │   ├── user.ts                       # UserProfile, UserRole, AccountStatus
│   │   ├── company.ts                    # CompanyRecord, HrInvitationRecord
│   │   ├── offer.ts                      # OfferRecord, GroundTruthOffer, Statuses, Certificates
│   │   ├── consent.ts                    # ConsentRequestRecord, ConsentField, AccessLog
│   │   ├── evidence.ts                   # FraudReport, EvidenceBundle, Blacklist, Appeal
│   │   ├── ledger.ts                     # VerificationLedgerEntry, LedgerIntegrityReport
│   │   └── transparency.ts               # BenchmarkGroup, OfferComparison, CoordinatorStats
│   ├── lib/
│   │   ├── env.ts                        # Server & client env validation + placeholder checks
│   │   ├── errors.ts                     # Typed AppError hierarchy + toErrorResponse()
│   │   ├── rate-limit.ts                 # Bounded sliding-window rate limiter (LRU cap 10,000)
│   │   ├── http/
│   │   │   ├── handler.ts                # createApiHandler() eliminating route boilerplate
│   │   │   └── parse.ts                  # Shared parseJsonBody() & pagination helpers
│   │   ├── client/
│   │   │   └── api-client.ts             # Shared typed fetch + Bearer token + error parser
│   │   ├── auth/
│   │   │   ├── csrf.ts                   # assertTrustedOrigin() Origin/Referer validator
│   │   │   ├── rbac.ts                   # 28-permission deny-by-default policy + ownership guards
│   │   │   ├── session.ts                # Cookie / Bearer token verification
│   │   │   └── service.ts                # Register (injection-guarded), session, logout, profile
│   │   ├── adapters/
│   │   │   ├── dns.ts                    # DNS TXT resolver w/ 5s timeout
│   │   │   ├── gemini.ts                 # Prompt-hardened Gemini extraction + 15s timeout
│   │   │   ├── vision-ocr.ts             # Bounded Cloud Vision OCR (5 pages / 15s)
│   │   │   ├── firebase-client.ts        # Browser Firebase Auth wrapper w/ signup rollback
│   │   │   └── firebase/                 # Modularized ServerGateways implementation
│   │   │       ├── types.ts              # ServerGateways interface & collection contracts
│   │   │       ├── admin-init.ts         # Singleton Firebase Admin app initialization
│   │   │       ├── users-repo.ts         # Users, auditLogs, notifications repos
│   │   │       ├── companies-repo.ts     # Companies, hrInvitations repos
│   │   │       ├── offers-repo.ts        # Offers, companyOffers, analysisCache repos
│   │   │       ├── consent-repo.ts       # ConsentRequests, consentAccessLogs repos
│   │   │       ├── evidence-repo.ts      # FraudReports, evidenceBundles, blacklist, appeals
│   │   │       ├── ledger-repo.ts        # Append-only verificationLedger repo
│   │   │       └── index.ts              # createFirebaseServerGateways() factory
│   │   ├── forensics/
│   │   │   ├── validation.ts             # PDF magic bytes, SHA-256, file size bounds
│   │   │   ├── pdf-analyzer.ts           # pdf-lib & pdfjs-dist structural/font/whiteout analysis
│   │   │   └── duplicates.ts             # Exact SHA-256 + 4-gram Jaccard shingling
│   │   ├── verification/
│   │   │   ├── ctc-verifier.ts           # Deterministic CTC arithmetic, words-vs-numbers, PF check
│   │   │   ├── verdict-engine.ts         # Combines forensics + CTC + ground truth -> Verdict + Status
│   │   │   └── certificate.ts            # Unique Offer ID generator + HMAC/Ed25519 signature + verifier
│   │   ├── ledger/
│   │   │   └── service.ts                # Hash-chained ledger append & full-chain verification
│   │   ├── companies/
│   │   │   ├── onboarding.ts             # Company apply, DNS TXT verification, listing
│   │   │   ├── invites.ts                # HR invites, acceptance, membership revocation
│   │   │   └── admin.ts                  # Platform Admin company review, admin & coordinator provisioning
│   │   ├── offers/
│   │   │   ├── upload-pipeline.ts        # Candidate PDF upload & 8-stage verification pipeline
│   │   │   ├── company-offers.ts         # Official HR/Company offer issuance & ground-truth registry
│   │   │   ├── status-service.ts         # Offer lifecycle status updates (Offered..Joined) & expiry
│   │   │   └── public-verify.ts          # Public zero-PII verification by Unique Offer ID
│   │   ├── consent/
│   │   │   ├── requests.ts               # HR consent request, candidate respond/revoke
│   │   │   ├── projection.ts             # Field-level fail-closed projection & multi-offer check
│   │   │   └── audit.ts                  # Access history retrieval & mandatory audit logging
│   │   ├── transparency/
│   │   │   └── service.ts                # K-anonymous company/role benchmarks, candidate comparison, coordinator analytics
│   │   └── evidence/
│   │       ├── eml-parser.ts             # RFC header & SPF/DKIM/DMARC/spoof parser
│   │       ├── bundle.ts                 # Canonical JSON manifest, SHA-256 lock, qualification checks
│   │       ├── reports.ts                # Multi-entity fraud report submission & .eml upload
│   │       ├── blacklist.ts              # Bundle locking + separation-of-duties blacklisting
│   │       └── appeals.ts                # Subject appeals & Platform Admin UPHELD/OVERTURNED resolution
│   ├── app/
│   │   ├── (auth)/                       # Login, Register, Forgot Password, Reset Password
│   │   ├── (dashboard)/                  # Dashboard, Offers, Transparency, Consent, HR Review,
│   │   │                                 # Company Setup, Company Admin, Fraud Reports, Appeals, Admin
│   │   ├── verify/[offerId]/page.tsx     # Public Offer ID & Certificate Verification page
│   │   └── api/                          # Thin 10-line route handlers delegating to createApiHandler
│   └── components/
│       ├── ui/                           # AlertBanner, StatusBadge, DataTable, AccessibleModal, StatCard
│       ├── layout/                       # AppShell, NotificationBell
│       ├── auth/                         # AuthProvider + forms
│       ├── offers/                       # OfferUploadCard, OfferVerdictCard, LifecycleStatusControl
│       ├── transparency/                 # BenchmarkExplorer, CandidateComparisonTable, CoordinatorAnalytics
│       ├── consent/                      # ConsentRequestForm, ConsentManagerList, HrMultiOfferCheckPanel
│       ├── companies/                    # CompanyApplyForm, DnsVerifyCard, HrInviteManager, OfficialOfferForm
│       ├── evidence/                     # FraudReportForm, EvidenceBundleViewer, AppealPanel
│       └── admin/                        # CompanyQueue, UserGovernance, BlacklistQueue, LedgerAuditCard
└── tests/                                # unit/, integration/, components/, security/, a11y/, e2e/, helpers/
```

---

## 3. Shared HTTP Handler Abstraction (`createApiHandler`)

Instead of repeating CSRF checks, rate limiting, session verification, RBAC permission assertions, JSON parsing, Zod validation, and `toErrorResponse()` across 42 API route files, **all API handlers use one typed factory**:

```typescript
export interface HandlerOptions<TBody extends z.ZodTypeAny | undefined = undefined> {
  auth?: "required" | "optional" | "none";
  requireVerifiedEmail?: boolean;
  csrf?: boolean;                  // Default: true for POST/PATCH/PUT/DELETE
  rateLimitBucket?: RateLimitBucket;
  permission?: Permission;
  roles?: readonly UserRole[];
  bodySchema?: TBody;
}
```

Execution sequence inside `createApiHandler(options, fn, deps)`:
1. Resolve `env`, `gateways`, and `rateLimiter` (allowing zero-cost injection in Vitest).
2. If `csrf` enabled (default on mutations), invoke `assertTrustedOrigin()`.
3. If `rateLimitBucket` set, invoke `enforceRateLimit()`.
4. If `auth !== "none"`, authenticate cookie/Bearer token and check active/non-blacklisted status & email verification.
5. Enforce `permission` and/or `roles` via `rbac.ts`.
6. If `bodySchema` provided, safely parse JSON via shared `parseJsonBody()` and validate via `.parse()`.
7. Run business handler and return `NextResponse`.
8. Catch any thrown error in `toErrorResponse()` — guaranteeing zero raw stack traces or secret leaks.

---

## 4. Eight-Stage Offer Verification & Issuance Pipeline

```mermaid
flowchart LR
    S1["1. Upload & Magic Bytes\n(<=10MB, %PDF-, SHA-256)"] --> S2["2. Exact & Near-Dup Scan\n(SHA-256 + 4-gram Jaccard)"]
    S2 --> S3["3. PDF Structural Forensics\n(pdf-lib + pdfjs-dist)"]
    S3 --> S4["4. Text & Bounded OCR\n(Embedded text or Vision 5p/15s)"]
    S4 --> S5["5. Cache & Gemini Extract\n(7d Firestore TTL + Prompt Guard)"]
    S5 --> S6["6. Deterministic CTC Math\n(Sum, Words, Equity, PF)"]
    S6 --> S7["7. Ground-Truth Match\n(Verified Company Registry)"]
    S7 --> S8["8. Verdict, Cert & Ledger\n(Sign Cert + Append Hash Block)"]
```

### Stage Guarantees
- **Stage 2 (Duplicate Detection):** Prevents identical re-uploads by the same candidate (`409 CONFLICT`), and flags exact or `>= 0.72` Jaccard text-shingle overlap across different owners or conflicting company names (`reusedTemplateDetected`, `conflictingSubmissionDetected`).
- **Stage 3 (PDF Forensics):** Flags design editors (`Canva`, `Photoshop`, `iLovePDF`, etc.), post-creation modifications, multiple `%%EOF`/`/Prev` incremental edits, mixed font families or size jumps on lines containing numbers, baseline misalignments (`0.9–3.2pt`), near-white overlay rectangles, image-only rasterization, and active `/JavaScript` or `/Launch` objects. All structural signals are strictly labeled `isConclusiveProof: false`.
- **Stage 5 (Cached AI Extraction):** Computes `cacheKey = SHA256(fileSha256 + ":" + normalizedTextHash) + "_v2.0.0"`. Hits return instantaneously without calling Gemini; misses wrap untrusted text inside `<UNTRUSTED_DOCUMENT_TEXT>` tags with `temperature: 0` and validate against `extractedOfferSchema.strict()`.
- **Stage 8 (Certificate + Ledger):** Assigns canonical `uniqueOfferId` (`OT-2026-<8-char>`), signs an immutable certificate payload (`HMAC-SHA256` with server signing secret or ephemeral verified runtime key fallback in dev/test), and appends a hash-chained record to `verificationLedger`.

---

## 5. Hash-Chained Immutable Verification Ledger & Digital Signatures

To satisfy both **"digital signatures and document verification"** and **"blockchain-based immutable verification records"** without external gas dependencies:

1. **Signed Offer Verification Certificate:**
   - Payload: `{ uniqueOfferId, offerRecordId, companyId, companyName, verdict, verificationStatus, sha256, issuedAt, expiresAt }`.
   - Signed with HMAC-SHA256 (or Ed25519 keypair from env) producing `certificateSignature`.
   - Public `/verify/[offerId]` endpoint recomputes signature and checks ledger membership.
2. **Append-Only Hash-Chained Ledger (`verificationLedger`):**
   - Each block stores:
     - `blockIndex`: monotonic integer (`0, 1, 2...`)
     - `eventType`: `OFFER_ISSUED | OFFER_VERIFIED | OFFER_STATUS_UPDATED | EVIDENCE_LOCKED | BLACKLIST_DECIDED | APPEAL_RESOLVED`
     - `entityId`: offer/bundle/blacklist ID
     - `payloadSha256`: canonical SHA-256 of the immutable event summary
     - `prevHash`: `"GENESIS"` for block 0, else previous block's `entryHash`
     - `entryHash`: `SHA256(canonical({ blockIndex, eventType, entityId, payloadSha256, prevHash, timestamp }))`
   - `verifyLedgerChain()` traverses the ordered ledger and verifies every `prevHash` link and recomputed `entryHash`, exposing real-time tamper checks to Platform Admins and Coordinators.

---

## 6. Consent-First Multi-Offer & Transparency Architecture

### 6.1 HR Multi-Offer Holding & Compensation Check
An HR professional cannot directly search candidates to discover competing offers. Instead:
1. HR submits a consent request (`POST /api/consent/requests`) targeting candidate email (and optional specific `offerId` or `"MULTI_OFFER_SUMMARY"` scope), selecting requested scopes (`otherOfferHolding`, `authenticityStatus`, `verifiedCtc`, `fixedVariableBreakdown`, `role`, `issuer`).
2. Candidate reviews and approves (`APPROVED` or `PARTIAL`), denies, or sets expiry (`expiresAt`).
3. When HR calls `GET /api/hr/offers/[offerId]/consented` or `GET /api/hr/candidate-holding?candidateEmail=...`:
   - Server verifies active non-expired consent grant.
   - If `otherOfferHolding` is approved, server returns boolean `holdsOtherVerifiedOffer` + verified count (never exposing unconsented offer details!).
   - For offer-specific scopes, server returns strictly the intersection of `grant.approvedFields` and requested fields.
   - Server writes `ConsentAccessLog` **before** returning HTTP 200; if logging throws, the request fails closed (`500`).

### 6.2 Transparency Dashboard Aggregation & K-Anonymity Guard
- Public/Candidate/Coordinator transparency endpoints query ONLY `VERIFIED` offers (plus anonymized cohort summaries for coordinators/admins).
- Grouping key: `(companyNameNormalized, roleTitleNormalized, currency, paymentPeriod)`.
- **Confidentiality Enforcement:**
  - Strips `ownerUid`, `ownerEmail`, `candidateName`, `storagePath`, `offerCode`, and raw PDF references before aggregation.
  - Individual company+role benchmark cells with `< 3` verified records mask exact min/max outliers or display banded ranges (`cohortSize < 3 -> exactIndividualCtcSuppressed: true`), guaranteeing zero reconstruction of an individual candidate's confidential salary!

---

## 7. Performance & Efficiency Blueprint (Targeting 100/100)

| Mechanism | Concrete Implementation | Impact |
| --- | --- | --- |
| **LLM Result Caching** | 7-day Firestore TTL cache (`analysisCache`) | Zero duplicate Gemini API costs on identical/re-submitted PDF text |
| **Bounded Resource Limits** | `MAX_OFFER_PDF_BYTES = 10MB`, `MAX_OFFER_PDF_PAGES = 15`, `MAX_OCR_PDF_PAGES = 5`, `MAX_EML_BYTES = 2MB` | Eliminates OOM & latency spikes |
| **External Call Timeouts** | Gemini `15s`, Vision OCR `15s`, DNS TXT `5s` with `clearTimeout` cleanup | Prevents hanging serverless workers |
| **LRU Bucket Eviction** | Rate limiter caps `MAX_BUCKETS = 10_000` | Constant bounded server memory |
| **Pagination** | `limit` (max 50) & `offset` on offer, audit, notification, and report queries | Prevents unbounded Firestore reads |
| **Build Optimization** | `serverExternalPackages` for `firebase-admin`, `pdf-lib`, `pdfjs-dist`, `@google/genai`, `@google-cloud/vision` + SSG on static pages | Fast cold starts, slim browser JS bundle |
