# OfferTrust — Product Requirements Document (`PRD.md`)

> **Problem Statement Reference:** Codex Monarch Community — PromptWars 2026 (`OfferTrust: A Transparent and Verified Recruitment Offer Portal`)

---

## 1. Executive Summary

Recruitment and campus placements suffer from a **bilateral trust deficit**:
- **Candidates / Students** receive fraudulent or impersonated offer letters, struggle to benchmark multi-offer compensation transparently, and have no privacy-preserving way to prove they hold legitimate competing offers.
- **HR Professionals & Companies** cannot reliably verify whether a candidate's competing offer letter is genuine, whether compensation figures were altered, or whether a candidate genuinely holds another active offer — without violating candidate confidentiality.
- **Placement Coordinators & Administrators** lack an accountable, evidence-backed ecosystem to monitor verified placement trends, prevent duplicate/template reuse fraud, and enforce fair blacklisting with due process.

**OfferTrust** solves this end-to-end by combining multi-layer PDF & email forensics, verified corporate domain identity, official company offer issuance with Unique Offer IDs, candidate-controlled field-level consent, anonymized transparency analytics, cryptographic certificates with a hash-chained immutable ledger, and due-process blacklist governance.

---

## 2. Target Users & Personas

1. **Candidate / Student (`CANDIDATE`)**
   - Uploads received PDF offer letters for forensic & ground-truth verification.
   - Views official offers issued directly by participating verified companies.
   - Tracks offer lifecycle statuses (`Offered`, `Accepted`, `Declined`, `Withdrawn`, `Joined`).
   - Compares own verified offers side-by-side and against anonymized market benchmarks.
   - Grants, partially approves, expires, or revokes HR field-level access; audits every HR view.
   - Reports fake recruiter emails/offers and submits appeals if unfairly flagged.
2. **HR Recruiter (`HR`)**
   - Operates under a DNS-verified, Platform-Admin-approved company.
   - Checks whether a candidate holds another verified offer and views consented compensation details.
   - Issues and tracks official company offers (`Offered`, `Accepted`, `Declined`, `Withdrawn`, `Joined`).
   - Files evidence-backed fraud reports (including `.eml` email headers and company attestations).
3. **Company Administrator (`COMPANY_ADMIN`)**
   - Registers organization, completes DNS TXT domain ownership verification, invites/revokes HR recruiters, manages official ground-truth offer records, and views company-wide offer metrics.
4. **Placement Coordinator (`PLACEMENT_COORDINATOR`)**
   - Monitors verified recruitment trends, company & role compensation distributions, verification verdict ratios, and offer acceptance funnel analytics across the Transparency Dashboard — strictly without seeing individual confidential files or unconsented salaries.
5. **Platform Administrator (`PLATFORM_ADMIN`)**
   - Reviews and approves/suspends companies, provisions Company Admins and Placement Coordinators, manages user account status, assembles and cryptographically locks Evidence Bundles, adjudicates blacklists (under separation-of-duties), resolves appeals, and verifies immutable ledger integrity.

---

## 3. Problem Statement Traceability Matrix

| Problem Statement Module | Required Capabilities | OfferTrust Implementation |
| --- | --- | --- |
| **Candidate Portal** | Registration & profile; upload offer letters; view verified offers (company, role, CTC, fixed, variable, status); track status (`Offered`, `Accepted`, `Declined`, `Withdrawn`, `Joined`); control what HR can see; notifications on verification or updates | Auth w/ verified email + profile management; PDF vault + forensics pipeline; Offer detail cards w/ Unique Offer ID & digital signature badge; Lifecycle status updater; 6-scope granular consent controller + audit log; In-app Notifications feed |
| **HR & Company Portal** | Organization verification; issue official offer letters; verify candidate-submitted letters; check if candidate holds another offer; view authorized compensation details; track & update offer status | DNS TXT + Platform Admin verification; Official Offer Issuance form & verifiable certificate; Public/HR Unique Offer ID lookup; Consent-gated "Multi-Offer Holding & Compensation Check" workflow; Offer lifecycle & ground-truth status tracker |
| **Offer Verification System** | Document authenticity & HR/company identity verification; unique offer ID; duplicate offer detection; statuses (`Verified`, `Pending Verification`, `Rejected`, `Expired`); digital audit trail | `pdf-lib` + `pdfjs-dist` structural forensics + Cloud Vision OCR + Gemini extraction + deterministic CTC math + ground-truth matching; Canonical `OT-YYYY-XXXXXXXX` Unique Offer ID; SHA-256 + 4-gram Jaccard shingling duplicate detection; Full `VerificationStatus` + `OfferVerdict` + `OfferLifecycleStatus`; Signed Certificates + Hash-Chained Ledger |
| **Transparency Dashboard** | Verified offers by company and role; compensation comparison for candidates; dashboard for placement coordinators and admins; no public exposure of confidential data | Aggregated anonymized benchmarks by company, role & currency (k-anonymity suppressed); Candidate side-by-side Offer Comparison calculator; Placement Coordinator & Admin analytics view; Zero PII / raw document leakage |
| **Blacklist & Fraud Reporting** | Report fake or misleading offers; investigation and review before blacklisting; appeals and explanations; records of decisions and reasons | Multi-entity fraud reporting (Candidate, HR, Company) w/ `.eml` SPF/DKIM/DMARC forensics & company attestation; Cryptographically locked Evidence Bundles (`manifestSha256`); Separation-of-duties blacklist gate; Formal appeal submission & `UPHELD`/`OVERTURNED` resolution history |
| **Optional Innovation Opportunities** | AI fraud detection; OCR salary/company extraction; digital signatures & document verification; blockchain-based immutable records; automated duplicate detection; recruitment trends & analytics | **All 6 included as first-class features:** Gemini 2.5 Flash extraction, Cloud Vision OCR, HMAC/Ed25519 signed Offer Certificates + `/verify/[offerId]`, Hash-Chained `verificationLedger` with integrity verifier, SHA-256 + Jaccard shingling, and Transparency Trends & Analytics |

---

## 4. Functional Requirements

### FR-1: Identity, Authentication & Role-Based Access Control
- **FR-1.1:** Email/password registration via Firebase Auth with mandatory email verification before accessing protected portals.
- **FR-1.2:** Role registration restricted exclusively to `CANDIDATE` and `HR`. Any payload containing `role` outside `{CANDIDATE, HR}` or privileged attributes (`companyId`, `status`, `emailVerified`, `membershipStatus`) is rejected (`403`) and logged.
- **FR-1.3:** HttpOnly `SameSite=Lax` session cookies backed by Firebase Admin session/ID token verification, with CSRF `Origin`/`Referer` validation on every mutation.
- **FR-1.4:** Account status enforcement (`ACTIVE`, `SUSPENDED`, `BLACKLISTED`) with refresh-token revocation on suspension or HR removal.

### FR-2: Organization Verification & Official Offer Issuance
- **FR-2.1:** HR or applicant submits company legal name, official corporate domain, and registration details (`PENDING_VERIFICATION`).
- **FR-2.2:** System issues a unique DNS TXT verification challenge (`offertrust-verify=<token>`). Real DNS resolution confirms domain control (`DOMAIN_VERIFIED`).
- **FR-2.3:** Platform Admin approves company (`VERIFIED`) and provisions initial `COMPANY_ADMIN`.
- **FR-2.4:** `COMPANY_ADMIN` invites HR recruiters via signed expiring invite tokens (7-day TTL, corporate domain email match enforced) and can revoke HR access anytime.
- **FR-2.5:** Verified `COMPANY_ADMIN` / authorized `HR` issues official ground-truth offers (`POST /api/company-offers`), generating:
  - Canonical **Unique Offer ID** (`OT-2026-XXXXXXXX`),
  - Cryptographically signed **Offer Verification Certificate**,
  - Hash-chained **Verification Ledger Entry**,
  - Automatic candidate notification if candidate account exists.

### FR-3: Multi-Layer Offer Verification Pipeline
- **FR-3.1:** Candidate uploads offer PDF (`<= 10 MB`, `<= 15 pages`, `%PDF-` magic-byte verified).
- **FR-3.2:** Exact SHA-256 hash prevents redundant self-reupload and flags cross-account exact file matches.
- **FR-3.3:** Structural PDF forensics inspect `%%EOF` / `/Prev` incremental updates, creator/producer software (Canva/Photoshop/iLovePDF), font family mixing on numeric lines, baseline misalignment (`0.9–3.2 pt`), near-white overlay/whiteout rectangles, rasterized image-only PDFs, and `/JavaScript`/`/Launch` active content.
- **FR-3.4:** Text extraction via `pdfjs-dist` with bounded Cloud Vision OCR fallback (`<= 5 pages`, `15s` timeout) for image-only PDFs.
- **FR-3.5:** Prompt-hardened Gemini 2.5 Flash extraction wraps document text in `<UNTRUSTED_DOCUMENT_TEXT>` delimiters and validates strict Zod schema output, backed by a 7-day Firestore TTL cache (`analysisCache`).
- **FR-3.6:** Deterministic CTC verifier validates:
  - Component arithmetic (`fixedTotal + variableCompensation + annualizedEquity` vs `statedTotalCtc`, `1%` or `100` tolerance),
  - Multi-year equity inflation detection (`equityTotalGrant` summed as 1-year CTC),
  - Written words vs numbers consistency (supporting Indian Lakhs/Crores & International Millions),
  - Statutory INR Employer PF ratio consistency,
  - Ground-truth match against verified company records (comparing candidate email hash, role, base, fixed, variable, equity, total CTC).
- **FR-3.7:** Near-duplicate shingling (4-word hashes, Jaccard `>= 0.72`) detects reused offer templates or conflicting multi-company submissions.
- **FR-3.8:** Outputs both **Forensic Verdict** (`VERIFIED` | `SUSPICIOUS` | `MISMATCH` | `UNVERIFIABLE`) and **Verification Status** (`VERIFIED` | `PENDING_VERIFICATION` | `REJECTED` | `EXPIRED`), signs verification certificate, appends immutable ledger block, and assigns a Unique Offer ID.

### FR-4: Offer Lifecycle Status Tracking & Public Verification
- **FR-4.1:** Every offer tracks lifecycle status: `OFFERED` -> `ACCEPTED` | `DECLINED` | `WITHDRAWN` | `JOINED`.
- **FR-4.2:** Candidate and issuing HR/Company Admin can update authorized lifecycle transitions (`PATCH /api/offers/[id]/status` or `PATCH /api/company-offers/[id]/status`), creating an audit trail entry and notification.
- **FR-4.3:** Public verification portal (`/verify/[offerId]` and `GET /api/verify/[offerId]`) verifies a Unique Offer ID or certificate signature, returning **only** authenticity status, verification status, verified issuer company name, cryptographic ledger check, and expiry — never candidate PII or private compensation.

### FR-5: Candidate Consent, Multi-Offer Check & Audit Trail
- **FR-5.1:** HR initiates a consent request targeting a candidate email + offer ID (or general multi-offer holding check), specifying requested scopes from 6 granular fields:
  - `otherOfferHolding` (boolean: holds another verified active offer),
  - `authenticityStatus`,
  - `verifiedCtc`,
  - `fixedVariableBreakdown`,
  - `role`,
  - `issuer`.
- **FR-5.2:** Candidate reviews pending requests, approves all or a custom subset (`APPROVED` / `PARTIAL` / `DENIED`), configures expiration window (default 14 days, max 90 days), or revokes active consent instantly.
- **FR-5.3:** HR accesses consented projection (`GET /api/hr/offers/[offerId]/consented` or `GET /api/hr/candidate-offers/check`). Server checks non-revoked & non-expired status, projects ONLY approved fields, writes an immutable `ConsentAccessLog`, and **fails closed** if logging fails.
- **FR-5.4:** Candidate inspects every HR access event in `Consent & Audit` (`GET /api/consent/access-history`).

### FR-6: Transparency Dashboard & Compensation Comparison
- **FR-6.1:** **Candidate Offer Comparison:** Candidates compare their own verified/issued offers side-by-side (Fixed, Variable, Equity, Total CTC, Verdict, Lifecycle Status) and benchmark them against anonymized platform medians for matching roles/companies.
- **FR-6.2:** **Verified Offers by Company & Role:** Searchable, filterable aggregated metrics (Company, Role Title, Currency, Verified Offer Count, Min/Median/P75/Max CTC, Avg Fixed %, Acceptance Rate).
- **FR-6.3:** **Placement Coordinator & Admin Analytics:** Cohort verification distribution (`VERIFIED` / `PENDING_VERIFICATION` / `REJECTED` / `EXPIRED`), lifecycle funnel (`OFFERED` -> `ACCEPTED` -> `JOINED`), fraud report volume, and anonymized summary export — strictly enforcing zero exposure of confidential individual offer documents or candidate names.

### FR-7: Fraud Reporting, Evidence Bundles, Blacklisting & Appeals
- **FR-7.1:** Candidates, HR, Company Admins, and Platform Admins can submit fraud reports targeting a **Candidate, HR Recruiter, or Company**, optionally uploading `.eml` email files (`<= 2 MB`) for SPF/DKIM/DMARC/domain-spoof parsing and verified company attestations.
- **FR-7.2:** Platform Admin assembles an Evidence Bundle linking original document hash, `.eml` forensic report, deterministic CTC diffs, and verified company attestation, then **cryptographically locks** the manifest (`manifestSha256`).
- **FR-7.3:** Blacklist issuance requires:
  - Locked Evidence Bundle with untampered `manifestSha256`,
  - At least one Qualifying Proof Ground (`VERIFIED_COMPANY_NON_ISSUED_OFFER`, `VERIFIED_COMPANY_ALTERED_COMPENSATION`, `VERIFIED_COMPANY_FORGED_DOCUMENT`, `CRYPTOGRAPHIC_DUPLICATE_WITH_ATTESTATION`, or `VERIFIED_EMAIL_IMPERSONATION_WITH_ATTESTATION`),
  - Strict separation of duties (`reporterUid !== decidedByUid`).
- **FR-7.4:** Blacklisted subject (`CANDIDATE`, `HR`, or `COMPANY` admin) can submit a formal appeal with rationale & evidence; an independent Platform Admin resolves as `UPHELD` or `OVERTURNED`, updating blacklist & user/company statuses and appending to the immutable ledger.

---

## 5. Non-Functional Requirements

- **Latency & Performance:** Static/SSG landing & auth routes (`< 100ms` TTFB); cached offer re-verification `< 500ms`; full PDF+Gemini+OCR pipeline bounded under `20s`.
- **Availability & Graceful Degradation:** If Gemini or Cloud Vision keys are absent or time out in local/offline environments, structural PDF forensics + deterministic CTC verification still run cleanly and report `UNVERIFIABLE` extraction source safely without crashing.
- **Security & Compliance:** Zero secrets in `NEXT_PUBLIC_*`, zero stack traces in API responses, CSP + HSTS + `X-Frame-Options: DENY`, encrypted-at-rest cloud storage, strict GDPR-aligned consent revocation & auditability.
- **Accessibility:** Full keyboard operability, screen-reader landmarks & live announcements, WCAG 2.1 Level AA color contrast (`>= 4.5:1`), zero `axe-core` violations.
- **Code Maintainability:** Strict modular separation (`<= 300` lines/file target), shared HTTP & client abstractions, `>= 90%` automated test coverage.
