# OfferTrust — Security, Forensics & Governance Specification (`SECURITY.md`)

> **Security Objective:** Zero client-trusted privilege checks, fail-closed privacy, deterministic cryptographic evidence, and verifiable defense-in-depth targeting **99–100 / 100** across automated and manual security audits.

---

## 1. Twelve-Layer Defense-in-Depth Architecture

| Layer | Control | Implementation Reference |
| --- | --- | --- |
| **1. Authentication** | Firebase Admin `verifySessionCookie` / `verifyIdToken` on every protected route; rejects unverified email accounts (`403 EMAIL_NOT_VERIFIED`) and suspended/blacklisted accounts (`403 ACCOUNT_SUSPENDED` / `403 ACCOUNT_BLACKLISTED`). | `src/lib/auth/session.ts` |
| **2. Session Cookies** | `HttpOnly`, `SameSite=Lax`, `Secure` (production), `Path=/`, max age configurable (`432000s`). | `src/lib/auth/service.ts` |
| **3. CSRF Protection** | `assertTrustedOrigin()` validates `Origin` (or `Referer` fallback) against strict `ALLOWED_ORIGINS` allowlist on all state-changing HTTP methods (`POST`, `PATCH`, `PUT`, `DELETE`). | `src/lib/auth/csrf.ts` |
| **4. Server RBAC** | 28 granular permissions mapped strictly to 5 roles (`CANDIDATE`, `HR`, `COMPANY_ADMIN`, `PLACEMENT_COORDINATOR`, `PLATFORM_ADMIN`), plus `assertResourceOwner()`, `assertTrustedCompany()`, and `assertCompanyMembership()`. | `src/lib/auth/rbac.ts` |
| **5. Injection Defense** | Registration rejects any non-self-assignable role (`PLATFORM_ADMIN`, `COMPANY_ADMIN`, `PLACEMENT_COORDINATOR`) and any privileged field injection (`companyId`, `status`, `emailVerified`, `membershipStatus`) with `403 ROLE_SELF_ASSIGNMENT_FORBIDDEN` + audit log. | `src/lib/auth/service.ts` |
| **6. Rate Limiting** | Sliding-window limiter with `MAX_BUCKETS = 10,000` LRU eviction across 8 named buckets (`register`, `session`, `logout`, `me`, `consent-request`, `fraud-report`, `appeal`, `public-verify`), emitting HTTP `429` + `Retry-After`. | `src/lib/rate-limit.ts` |
| **7. Strict Input Validation** | Every API input uses Zod `.strict()` schemas rejecting unknown fields (`400 VALIDATION_ERROR`). Uploads enforce strict MIME + magic bytes (`%PDF-` for offers, RFC headers for `.eml`) and byte ceilings (`10 MB` PDF, `2 MB` `.eml`). | `src/types/*.ts`, `src/lib/forensics/validation.ts` |
| **8. Error Sanitization** | `toErrorResponse()` maps `AppError`, `ZodError`, and `SyntaxError` into structured `{ error: { code, message } }`. Unknown exceptions log server-side and return generic `500 INTERNAL_ERROR` with zero stack traces or file paths. | `src/lib/errors.ts` |
| **9. Cloud Rules Lockdown** | `firestore.rules` denies all client creates/updates/deletes (`if false`); `storage.rules` denies all direct client reads & writes (`allow read, write: if false`). | `firestore.rules`, `storage.rules` |
| **10. HTTP Security Headers** | `next.config.ts` sets `Content-Security-Policy` (restricted `connect-src`, `frame-ancestors 'none'`, `object-src 'none'`), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `Strict-Transport-Security` (prod), `poweredByHeader: false`. PDF downloads set `Content-Disposition: attachment` + `X-Content-Type-Options: nosniff`. | `next.config.ts`, `src/lib/offers/` |
| **11. Token Revocation** | Suspending a user or revoking an HR member invokes `firebaseAdmin.auth.revokeRefreshTokens(uid)` immediately. Platform Admin self-suspension returns `409 CONFLICT`. | `src/lib/companies/invites.ts`, `admin.ts` |
| **12. AI Prompt-Injection Defense** | Document text is sanitized (`</?UNTRUSTED_DOCUMENT_TEXT>` stripped, null bytes removed, capped at `24,000` chars) and wrapped in `<UNTRUSTED_DOCUMENT_TEXT>` tags; system prompt explicitly forbids following document instructions; Gemini output validated with `.strict()` schema. | `src/lib/adapters/gemini.ts` |

---

## 2. Deterministic Forensic & CTC Verification Rules

### 2.1 PDF Structural Forensics (`src/lib/forensics/pdf-analyzer.ts`)
Inspects uploaded PDFs without executing active content:
- **Design Editor Metadata (`METADATA_DESIGN_TOOL`):** Flags producer/creator strings matching `Canva`, `Photoshop`, `Illustrator`, `Figma`, `GIMP`, `iLovePDF`, `Smallpdf`, `Sejda`, `PDFescape`, `Foxit PhantomPDF`.
- **Post-Creation Modification (`METADATA_MODIFIED_AFTER_CREATE`):** `modDate > creationDate` delta.
- **Incremental Updates (`INCREMENTAL_UPDATES_DETECTED`):** Multiple `%%EOF` markers (`> 1`) or `/Prev` references indicating post-generation edits.
- **Layout Forensics (per horizontal row within `3.2pt` Y-tolerance containing digits):**
  - `MIXED_FONT_FAMILIES`: `>= 2` distinct font families on a numeric line.
  - `FONT_SIZE_ANOMALY`: `maxSize - minSize >= 1.8pt` on a numeric line.
  - `BASELINE_MISALIGNMENT`: `0.9pt <= ySpread <= 3.2pt` on a numeric line.
- **Whiteout Overlays (`OVERLAY_WHITEOUT_SUSPECT`):** Scans `pdfjs-dist` operator list for near-white (`>= 0.95` RGB/Gray) filled rectangles covering text-like regions (`width 15..450`, `height 8..80`).
- **Active Content (`ACTIVE_CONTENT_DETECTED`) & Rasterization (`RASTERIZED_IMAGE_ONLY_PDF`):** Detects `/JavaScript`, `/JS`, `/Launch`; routes image-only PDFs to bounded OCR.
- **Invariant:** Every signal carries `isConclusiveProof: false` — structural anomalies trigger review (`SUSPICIOUS`), never automatic blacklisting.

### 2.2 Deterministic CTC Verification (`src/lib/verification/ctc-verifier.ts`)
- **Component Sum Check:**
  - `fixedTotal = statedFixedCtc ?? sum(baseSalary, hra, allowances, employerPf)`
  - `componentSum = fixedTotal + variableCompensation + annualizedEquity`
  - Tolerance: `Math.max(100, Math.max(|a|, |b|) * 0.01)` (1% or 100 units).
- **Multi-Year Equity Inflation Guard:** Detects when `statedTotalCtc` matches `fixed + variable + equityTotalGrant` (4-year grant counted in 1-year CTC) rather than `annualizedEquity` (`equityTotalGrant / equityVestingYears`).
- **Words vs Numbers Parser:** Parses Indian (`Lakhs`/`Lacs`, `Crores`) and International (`Thousand`, `Million`, `Billion`) written amounts and checks tolerance against `statedTotalCtc`.
- **Statutory INR Employer PF Check:** Flags anomalies when Indian annual base salary has implausible Employer PF ratios (`> 25%` of base when base > 0).
- **Ground-Truth Matching:** Hashes candidate email (`SHA-256`) and matches against `VERIFIED` company `companyOffers` records; records exact field-by-field `GroundTruthDiff` items (`roleTitle`, `baseSalary`, `fixedCtc`, `variableCtc`, `equityAnnualized`, `totalCtc`).

### 2.3 Verdict & Verification Status Mapping
- Ground truth mismatch -> `verdict: "MISMATCH"`, `verificationStatus: "REJECTED"`.
- Deterministic CTC math mismatch or words-vs-numbers mismatch or conflicting cross-owner duplicate -> `verdict: "MISMATCH"`, `verificationStatus: "REJECTED"`.
- Ground truth matches OR clean CTC math + zero high-risk tampering -> `verdict: "VERIFIED"`, `verificationStatus: "VERIFIED"`.
- High/multiple forensic anomalies without ground-truth proof -> `verdict: "SUSPICIOUS"`, `verificationStatus: "PENDING_VERIFICATION"`.
- Missing AI extraction & no ground truth -> `verdict: "UNVERIFIABLE"`, `verificationStatus: "PENDING_VERIFICATION"`.
- Any offer past `expiresAt` -> `verificationStatus: "EXPIRED"`.

---

## 3. Email (`.eml`) Forensics & Blacklist Due Process

### 3.1 `.eml` Parsing (`src/lib/evidence/eml-parser.ts`)
- Bounded size `<= 2 MB`, no HTML rendering/script execution.
- Extracts `From`, `Return-Path`, `Reply-To`, `Subject`, `Date`, `Message-ID`, `Received` hop count, and `Authentication-Results` (`SPF`, `DKIM`, `DMARC`).
- Flags domain mismatches (`From` vs `Reply-To` or `Return-Path`), `SPF/DKIM/DMARC` failures, and lookalike/freemail spoofing patterns.

### 3.2 Blacklist Governance Invariants
1. **Multi-Entity Coverage:** Supports `CANDIDATE`, `HR`, and `COMPANY` blacklist targets.
2. **Evidence Bundle Locking:** `canonicalStringify(manifest)` -> `SHA-256` stored as `manifestSha256`. Any modification after lock causes `verifyLockedEvidenceBundle()` to throw `409 EVIDENCE_HASH_MISMATCH`.
3. **Qualification Gate:** Cannot blacklist on `AI_SUSPICION_ONLY`, `METADATA_ANOMALY_ONLY`, `OCR_LOW_CONFIDENCE`, or `UNVERIFIED_COMPANY_ATTESTATION`. Requires at least one deterministic or verified-company-attested `QualifyingEvidenceGround`.
4. **Separation of Duties:** `report.reporterUid === actor.uid` is strictly forbidden (`403 FORBIDDEN`) and logged to `auditLogs`.
5. **Due-Process Appeals:** Only the blacklisted subject (or verified `COMPANY_ADMIN` for a company target) can appeal; Platform Admin resolves `UPHELD` or `OVERTURNED` (restoring `ACTIVE` status on overturn), recorded on `verificationLedger`.

---

## 4. Cryptographic Signatures & Hash-Chained Ledger

- **Signing Secret:** `OFFER_SIGNING_SECRET` (validated server-side via `env.ts`; deterministic ephemeral fallback only in `NODE_ENV=test` / unconfigured local dev with explicit warning flag).
- **Certificate Verification:** `HMAC-SHA256` over canonical `{ uniqueOfferId, offerRecordId, companyId, verdict, verificationStatus, sha256, issuedAt, expiresAt }`.
- **Ledger Integrity:** `verificationLedger` blocks chain `prevHash` -> `entryHash = SHA256(...)`. `/api/ledger/verify` validates the entire chain from `GENESIS` to head and reports broken indices immediately if any record is tampered with.
