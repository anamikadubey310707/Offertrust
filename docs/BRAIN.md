# OfferTrust — Engineering Brain & System Memory (`BRAIN.md`)

> **Purpose:** Single source of truth for architectural invariants, domain rules, evaluation optimization targets, code-quality constraints, and pitfall guards so the entire OfferTrust platform can be implemented cleanly in a single continuous pass.

---

## 1. Mission & Evaluation Scorecard Targets

OfferTrust is a **Transparent and Verified Recruitment Offer Portal** built for the **PromptWars 2026 (OfferTrust)** problem statement. It protects candidates, HR professionals, companies, and placement coordinators against forged offer letters, inflated compensation claims, unauthorized salary disclosure, and unverified blacklisting.

### Benchmark & Target Quality Matrix

Inspired by top-performing reference implementations while closing identified code-quality and feature-completeness gaps:

| Criterion | Target Score | Non-Negotiable Engineering Mechanisms |
| --- | :---: | --- |
| **Problem Statement Alignment** | **100 / 100** | Covers 100% of all 5 required modules + all 6 innovation opportunities (Candidate Portal w/ lifecycle statuses, HR/Company Portal w/ official offer issuance & multi-offer holding checks, Verification System w/ Unique Offer ID & digital signatures, Transparency Dashboard w/ Placement Coordinator role & anonymized benchmarks, Blacklist & Fraud Reporting w/ multi-entity support & due-process appeals, plus Hash-Chained Immutable Ledger). |
| **Security** | **99–100 / 100** | Server-side Firebase Admin auth + HttpOnly session cookies, origin CSRF checks, 28-permission deny-by-default RBAC, privileged field injection blocking, Zod `.strict()` schemas, sliding-window rate limiting, Firestore & Storage client deny-all mutations, strict CSP/HSTS/X-Frame-Options headers, prompt-injection delimiters (`<UNTRUSTED_DOCUMENT_TEXT>`), sanitized errors, signed certificates, hash-chained audit ledger. |
| **Efficiency** | **100 / 100** | 7-day Firestore TTL cache (`analysisCache`) keyed by document+text SHA-256 + pipeline version, bounded PDF (10 MB / 15 pages), bounded OCR (5 pages / 15s timeout), Gemini 15s timeout, DNS 5s timeout, LRU-capped rate-limiter buckets (`MAX_BUCKETS = 10_000`), cursor/offset pagination, `serverExternalPackages`, React memoization & SSG landing/auth routes. |
| **Code Quality** | **96–100 / 100** | Strict TypeScript (`noImplicitAny`, `noUncheckedIndexedAccess`), **max 300 lines per file** (hard cap 350), **shared `createApiHandler` wrapper** (zero repeated auth/CSRF/Zod/error boilerplate across routes), **shared `apiClient` hook** (zero repeated fetch/token boilerplate in UI), modular repository adapters, ESLint + Prettier zero warnings. |
| **Testing** | **98–100 / 100** | Vitest + Testing Library + `axe-core` + `@vitest/coverage-v8` covering **services, API routes, AND UI components** (`>= 90%` statement/line coverage), in-memory `ServerGateways` fake factory, unit + integration + component + negative security + Firestore rules + full-journey E2E tests. |
| **Accessibility** | **99–100 / 100** | Semantic HTML5 landmarks (`header`, `nav`, `main`, `section`, `article`), skip-to-content link, `focus-visible` outlines, associated `<label>` + `aria-describedby` errors, `role="alert"` banners, `aria-live="polite"` notifications, accessible data tables paired with visual charts, **zero `axe-core` WCAG 2.1 AA violations** across every route and UI state. |

---

## 2. Core Architectural Invariants (Never Violate)

1. **Deterministic Over Probabilistic:**
   AI/OCR (`Gemini 2.5 Flash`, `Cloud Vision`) extracts structured fields ONLY; it **never** decides authenticity or triggers blacklists. Final verdicts (`VERIFIED`, `SUSPICIOUS`, `MISMATCH`, `UNVERIFIABLE`) and blacklist qualification rely strictly on deterministic arithmetic, structural PDF forensics, ground-truth company comparison, and verified attestations.
2. **Server-Mediated Trust Boundary:**
   Browser clients NEVER write directly to Firestore or Firebase Storage (`allow create, update, delete: if false` in `firestore.rules`; `allow read, write: if false` in `storage.rules`). All state mutations, offer downloads, `.eml` inspections, and consented HR views flow exclusively through Next.js Route Handlers.
3. **Consent-First & Fail-Closed Privacy:**
   HR professionals and external companies have **zero default visibility** into any candidate's offers, count of held offers, or compensation. Every HR view requires an active, non-expired, non-revoked `ConsentRequestRecord`, projects ONLY explicitly approved field scopes, and **denies access (`500`/`403` fail-closed)** if the immutable `ConsentAccessLog` write fails.
4. **Zero Public Leakage of Confidential Data:**
   - Public `/verify/[offerId]` checks return ONLY authenticity metadata (Unique Offer ID, verification status, company name & verified badge, role category or masked verification status, issued timestamp, cryptographic signature status) — **never** candidate PII, email, or raw CTC numbers.
   - Transparency Dashboard APIs enforce strict aggregation & **k-anonymity suppression** (`minSampleSize = 3` for granular group cells or strict anonymized percentile buckets with zero candidate UIDs, emails, or offer PDFs).
5. **Due-Process & Separation-of-Duties Governance:**
   - Blacklisting requires: (a) a Fraud Report, (b) an assembled **Evidence Bundle** containing at least one **Qualifying Deterministic/Company-Attested Proof**, (c) cryptographic manifest locking (`manifestSha256`), and (d) adjudication by a `PLATFORM_ADMIN` whose UID **strictly differs** from the fraud report filer (`reporterUid !== decidedByUid`).
   - Supports blacklisting **Candidates, HR Professionals, AND Companies**, each with explicit appeal rights and resolution (`UPHELD` / `OVERTURNED`).
6. **Privilege Escalation Prevention:**
   - Self-registration permits ONLY `CANDIDATE` or `HR`.
   - `COMPANY_ADMIN`, `PLACEMENT_COORDINATOR`, and `PLATFORM_ADMIN` are never self-assignable.
   - Registration and profile endpoints inspect raw payloads for privileged fields (`role`, `companyId`, `status`, `emailVerified`, `membershipStatus`, `blacklistStatus`) and reject + audit-log injection attempts with `403 ROLE_SELF_ASSIGNMENT_FORBIDDEN`.
7. **Tamper-Evident Immutable Verification Ledger:**
   - Every critical trust event (`OFFER_ISSUED`, `OFFER_VERIFIED`, `OFFER_STATUS_CHANGED`, `EVIDENCE_LOCKED`, `BLACKLIST_DECIDED`, `APPEAL_RESOLVED`) appends an entry to `verificationLedger` chained via `entryHash = SHA256(canonical({ index, eventType, entityId, payloadHash, prevHash, timestamp }))` plus an HMAC-SHA256 / Ed25519 signature on issued/verified Offer Certificates.
8. **Modular File Discipline (Avoid Reference Repo's 89/100 Code Quality Trap):**
   - No monolithic 800-line service files or 600-line React panels.
   - Every API route uses a single centralized `createApiHandler()` middleware.
   - Every frontend panel uses a single centralized `apiRequest()` client and decomposed subcomponents (`< 220` lines each).

---

## 3. Domain State Machines

### 3.1 Offer Verification & Lifecycle States

Each offer carries **three distinct, non-overlapping dimensions** so problem-statement semantics stay unambiguous:

1. **Forensic Verdict (`OfferVerdict`):** `VERIFIED` | `SUSPICIOUS` | `MISMATCH` | `UNVERIFIABLE`
2. **Verification Status (`VerificationStatus`):** `PENDING_VERIFICATION` | `VERIFIED` | `REJECTED` | `EXPIRED`
3. **Candidate/HR Lifecycle Status (`OfferLifecycleStatus`):** `OFFERED` | `ACCEPTED` | `DECLINED` | `WITHDRAWN` | `JOINED`

| Actor | Allowed Lifecycle Transitions |
| --- | --- |
| **Candidate (Owner)** | `OFFERED -> ACCEPTED`, `OFFERED -> DECLINED`, `ACCEPTED -> JOINED` (with company confirmation or self-attestation), `ACCEPTED -> DECLINED` (withdrew acceptance) |
| **Verified HR / Company Admin (Issuer)** | `OFFERED -> WITHDRAWN`, `ACCEPTED -> WITHDRAWN` (rescinded), `ACCEPTED -> JOINED` |
| **System / Expiry Rule** | `VerificationStatus -> EXPIRED` when `expiresAt <= now` |

### 3.2 Consent Grant Lifecycle

`PENDING` -> `APPROVED` (all requested fields) | `PARTIAL` (subset of fields) | `DENIED`  
`APPROVED` / `PARTIAL` -> `REVOKED` (by candidate at any time) | `EXPIRED` (automatic when `expiresAt <= now`)

### 3.3 Fraud -> Evidence -> Blacklist -> Appeal Lifecycle

`FraudReport (OPEN)` -> `EvidenceBundle (DRAFT -> LOCKED)` -> `Qualification Check (QUALIFIED vs NON_QUALIFYING)` -> `BlacklistRecord (ACTIVE)` -> `BlacklistAppeal (OPEN -> UNDER_REVIEW -> UPHELD | OVERTURNED)`

---

## 4. Roles & Capabilities Matrix

| Role | Self-Register? | Primary Responsibilities |
| --- | :---: | --- |
| `CANDIDATE` | Yes | Upload offer PDFs, view forensic breakdown & Unique Offer ID, download verified certificate/PDF, compare own offers vs market benchmarks, track/update offer lifecycle status, manage field-level HR consent & audit logs, view notifications, file fraud reports, appeal blacklists. |
| `HR` | Yes | Apply for company onboarding (or accept company invite), issue official offer letters (when company verified & permitted), check whether candidate holds another offer (consent-gated), request & view consented offer details, update issued offer statuses, file fraud reports. |
| `COMPANY_ADMIN` | Provisioned | Verify company corporate domain via DNS TXT, invite/revoke HR recruiters, register & issue official ground-truth offers, view company audit/offer status metrics, file company fraud attestations. |
| `PLACEMENT_COORDINATOR` | Provisioned | View anonymized campus/cohort Transparency Dashboard (offers by company & role, CTC percentiles, acceptance/decline trends, anomaly summary) with zero access to raw private offer PDFs or individual unconsented salaries. |
| `PLATFORM_ADMIN` | Provisioned | Approve/suspend companies, provision `COMPANY_ADMIN` & `PLACEMENT_COORDINATOR` accounts, manage user suspension (self-suspension blocked), assemble/lock Evidence Bundles, adjudicate blacklists (separation-of-duties enforced), resolve appeals, verify ledger chain integrity. |

---

## 5. Key Decisions & Trade-offs Log

| Decision | Choice | Rationale |
| --- | --- | --- |
| **Framework** | Next.js 16 (App Router) + React 19 + TypeScript Strict | Unified SSR/SSG UI + server-side API route handlers + effortless Vercel/Cloud Run deployment. |
| **Database & Auth** | Firebase Auth + Firestore + Firebase Storage (Server Admin Gateway) | Rapid real-time persistence + strict client deny-all security rules + clean repository interface (`ServerGateways`) for 100% deterministic in-memory Vitest execution. |
| **AI & OCR** | `@google/genai` (`gemini-2.5-flash`) + `@google-cloud/vision` | Structured JSON extraction with prompt hardening (`<UNTRUSTED_DOCUMENT_TEXT>`) + bounded OCR fallback for scanned PDFs; falls back gracefully to `UNAVAILABLE` if unconfigured. |
| **Digital Signatures & Blockchain-Style Ledger** | HMAC-SHA256 / Ed25519 Signed Certificates + Hash-Chained `verificationLedger` in Firestore | Delivers cryptographic verifiability and tamper-evident append-only auditability ("blockchain-based immutable verification records") with zero gas fees, zero latency spikes, and 100% unit testability. |
| **Testing & A11y** | Vitest + Testing Library + `axe-core` + V8 coverage | Fast single-command test runner covering unit, integration, API, UI components, security negative tests, and WCAG 2.1 AA audits. |

---

## 6. Document Map

- Product Requirements: [PRD.md](./PRD.md)
- System Architecture: [ARCHITECTURE.md](./ARCHITECTURE.md)
- Data Models & API Contracts: [DATA_AND_API.md](./DATA_AND_API.md)
- UI/UX & Accessibility Design: [DESIGN.md](./DESIGN.md)
- Security, Forensics & Governance: [SECURITY.md](./SECURITY.md)
- Testing & Accessibility Strategy: [TESTING_AND_A11Y.md](./TESTING_AND_A11Y.md)
- One-Go Implementation Plan: [IMPLEMENTATION_PLAN.md](./IMPLEMENTATION_PLAN.md)
