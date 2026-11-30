# OfferTrust — One-Go Implementation Playbook (`IMPLEMENTATION_PLAN.md`)

> **Execution Guide:** Follow these 8 sequential waves to build the complete OfferTrust platform from scratch in one continuous pass, keeping every file modular (`<= 300` lines), type-safe, accessible, and test-verified at every milestone.

---

## Wave 1: Project Scaffold, Tooling & Environment Foundation

1. **Initialize Next.js 16 + TypeScript + Tailwind CSS 4 workspace** in `d:\workplace\hackathon\`:
   - Configure `package.json` dependencies: `next`, `react`, `react-dom`, `zod`, `firebase`, `firebase-admin`, `@google/genai`, `@google-cloud/vision`, `pdf-lib`, `pdfjs-dist`, `lucide-react`.
   - Configure `devDependencies`: `typescript`, `@types/node`, `@types/react`, `@types/react-dom`, `tailwindcss`, `@tailwindcss/postcss`, `eslint`, `eslint-config-next`, `eslint-config-prettier`, `prettier`, `vitest`, `@vitest/coverage-v8`, `@vitejs/plugin-react`, `@testing-library/react`, `@testing-library/jest-dom`, `jsdom`, `axe-core`.
2. **Core configs:**
   - `tsconfig.json` (`strict: true`, `noUncheckedIndexedAccess: true`, `@/*` -> `./src/*`)
   - `next.config.ts` (CSP, HSTS, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `poweredByHeader: false`, `serverExternalPackages`)
   - `eslint.config.mjs`, `.prettierrc`, `.prettierignore`, `.gitignore`, `.env.example`, `vitest.config.mts`, `.github/workflows/ci.yml`
   - `firestore.rules`, `storage.rules`
3. **Foundation libraries (`src/lib/`):**
   - `src/lib/env.ts` (validated server/client env + placeholder detection + `OFFER_SIGNING_SECRET`)
   - `src/lib/errors.ts` (`AppError` subclasses + `toErrorResponse`)
   - `src/lib/rate-limit.ts` (LRU-bounded sliding-window limiter across 8 buckets)
   - `src/lib/http/parse.ts` & `src/lib/http/handler.ts` (`createApiHandler`)
   - `src/lib/client/api-client.ts` (shared typed fetch + Firebase ID token injector)
4. **Domain Types (`src/types/`):**
   - `user.ts`, `company.ts`, `offer.ts`, `consent.ts`, `evidence.ts`, `ledger.ts`, `transparency.ts`

**Wave 1 Verification:** `npm run typecheck` passes with 0 errors.

---

## Wave 2: Gateway Adapters, Auth, RBAC & In-Memory Test Harness

1. **Adapters (`src/lib/adapters/`):**
   - Split Firebase Admin gateway into focused repository modules (`firebase/types.ts`, `admin-init.ts`, `users-repo.ts`, `companies-repo.ts`, `offers-repo.ts`, `consent-repo.ts`, `evidence-repo.ts`, `ledger-repo.ts`, `index.ts`).
   - Implement `firebase-client.ts`, `dns.ts`, `gemini.ts`, `vision-ocr.ts`.
2. **Auth & RBAC (`src/lib/auth/`):**
   - `csrf.ts`, `rbac.ts` (28 permissions across 5 roles), `session.ts`, `service.ts` (privileged field injection blocking + audit log).
3. **Auth & Health Routes:**
   - `/api/health`, `/api/auth/client-config`, `/api/auth/register`, `/api/auth/session`, `/api/auth/logout`, `/api/auth/me`, `/api/users/[uid]`, `/api/notifications`.
4. **Test Harness (`tests/`):**
   - `tests/setup.ts`, modular `tests/helpers/fake-server-gateways.ts`, `tests/unit/env-and-security.test.ts`, `tests/integration/auth-api.test.ts`.

**Wave 2 Verification:** Auth & security unit + integration tests pass.

---

## Wave 3: Company Verification, HR Invites & Platform Admin Governance

1. **Company Services (`src/lib/companies/`):**
   - `onboarding.ts` (apply + DNS TXT challenge verification)
   - `invites.ts` (create expiring invite, accept w/ corporate email match, revoke HR + refresh token revocation)
   - `admin.ts` (Platform Admin review company, provision `COMPANY_ADMIN`, manage user status & `PLACEMENT_COORDINATOR` provisioning, self-suspension guard)
2. **API Routes:**
   - `/api/companies`, `/api/companies/[id]/verify-domain`, `/api/companies/[id]/invites`, `/api/invites/accept`, `/api/companies/[id]/members`, `/api/companies/[id]/members/[uid]`, `/api/hr/workspace`, `/api/admin/companies/[id]/review`, `/api/admin/companies/[id]/admins`, `/api/admin/users`, `/api/admin/users/[uid]/status`.
3. **Tests:** `tests/integration/rbac-and-companies.test.ts`.

**Wave 3 Verification:** Company onboarding + DNS + HR invite + Admin provisioning integration tests pass.

---

## Wave 4: 8-Stage Offer Forensics, Certificates, Ledger & Official Issuance

1. **Forensics (`src/lib/forensics/`):** `validation.ts`, `pdf-analyzer.ts`, `duplicates.ts`.
2. **Verification & Crypto (`src/lib/verification/`, `src/lib/ledger/`):**
   - `ctc-verifier.ts`, `verdict-engine.ts`, `certificate.ts` (Unique Offer ID `OT-YYYY-XXXXXXXX` + HMAC-SHA256 signing & verification), `ledger/service.ts` (hash-chained append & `verifyLedgerChain`).
3. **Offer Services (`src/lib/offers/`):**
   - `upload-pipeline.ts` (8-stage pipeline + 7-day `analysisCache` + PDF stream download)
   - `company-offers.ts` (official HR/Company offer issuance + ground-truth registry + candidate auto-notification)
   - `status-service.ts` (lifecycle status transitions: `OFFERED -> ACCEPTED | DECLINED | WITHDRAWN | JOINED` + `EXPIRED`)
   - `public-verify.ts` (zero-PII public verification by Unique Offer ID)
4. **API Routes:**
   - `/api/offers`, `/api/offers/[id]`, `/api/offers/[id]/status`, `/api/offers/[id]/download`, `/api/company-offers`, `/api/company-offers/[id]/status`, `/api/verify/[offerId]`, `/api/ledger/verify`.
5. **Tests:** `tests/unit/forensics-and-ctc.test.ts`, `tests/unit/google-adapters.test.ts`, `tests/integration/offers-and-verify-api.test.ts`.

**Wave 4 Verification:** Forensics, CTC math, caching, issuance, lifecycle, certificates, and ledger tests pass.

---

## Wave 5: Consent Engine, Multi-Offer Check & Transparency Analytics

1. **Consent Services (`src/lib/consent/`):**
   - `requests.ts` (request, respond `APPROVED`/`PARTIAL`/`DENIED`, expiry, instant revoke)
   - `projection.ts` (field-level projection + `otherOfferHolding` multi-offer check)
   - `audit.ts` (fail-closed `ConsentAccessLog` writer & candidate audit history)
2. **Transparency Service (`src/lib/transparency/service.ts`):**
   - K-anonymous company & role benchmarks, candidate offer comparison calculator, placement coordinator & admin analytics + anonymized export.
3. **API Routes:**
   - `/api/consent/requests`, `/api/consent/requests/[id]/respond`, `/api/consent/requests/[id]/revoke`, `/api/consent/access-history`, `/api/hr/offers/[offerId]/consented`, `/api/hr/candidate-holding`, `/api/transparency/benchmarks`, `/api/transparency/compare`, `/api/transparency/coordinator`.
4. **Tests:** `tests/unit/transparency-logic.test.ts`, `tests/integration/consent-api.test.ts`, `tests/integration/transparency-api.test.ts`.

**Wave 5 Verification:** Fail-closed consent, multi-offer check, and k-anonymous transparency tests pass.

---

## Wave 6: Fraud Reporting, `.eml` Forensics, Evidence Bundles, Blacklist & Appeals

1. **Evidence Modules (`src/lib/evidence/`):**
   - `eml-parser.ts`, `bundle.ts`, `reports.ts` (Candidate/HR/Company target types), `blacklist.ts` (locked manifest + qualifying proof + separation-of-duties), `appeals.ts` (`UPHELD` / `OVERTURNED`).
2. **API Routes:**
   - `/api/fraud-reports`, `/api/evidence-bundles`, `/api/evidence-bundles/[id]/lock`, `/api/blacklist`, `/api/appeals`, `/api/appeals/[id]/resolve`.
3. **Tests:** `tests/unit/eml-and-evidence.test.ts`, `tests/integration/evidence-and-blacklist.test.ts`.

**Wave 6 Verification:** Evidence locking, tampering detection (`409`), separation-of-duties (`403`), and appeals pass.

---

## Wave 7: Frontend UI, Accessible Components & Role Portals

1. **Design System & Shell (`src/app/globals.css`, `src/app/layout.tsx`, `src/components/ui/`, `src/components/layout/`):**
   - `AppShell`, `NotificationBell`, `AlertBanner`, `StatusBadge`, `StatCard`, `DataTable`, `AccessibleModal`, `LoadingState`, `EmptyState`.
2. **Pages & Modular Role Panels (`src/app/**`, `src/components/**`):**
   - Public `/` landing + `/verify/[offerId]` verification certificate view
   - Auth pages (`/login`, `/register`, `/forgot-password`, `/reset-password`)
   - Candidate pages (`/dashboard`, `/offers`, `/consent`, `/appeals`, `/transparency`)
   - HR & Company pages (`/company-verification`, `/hr-review`, `/company-admin`)
   - Coordinator & Admin pages (`/transparency`, `/fraud-reports`, `/admin`)
3. **Component & A11y Tests:** `tests/components/*.test.tsx`, `tests/a11y/*.a11y.test.tsx`.

**Wave 7 Verification:** Zero `axe-core` violations across all pages, forms, panels, and loading/empty/error/success states.

---

## Wave 8: Negative Security Suite, Full E2E Journey, Coverage & Final Build

1. **Security & Rules Tests:** `tests/security/security-invariants.test.ts` (all 14+ negative invariants), `tests/security/firestore-rules.test.ts`.
2. **Full Multi-Role E2E Test:** `tests/e2e/full-platform-journey.test.ts`.
3. **Pre-Submission Quality Gate (must exit `0` cleanly):**
   - `npm run format:check`
   - `npm run lint`
   - `npm run typecheck`
   - `npm run test:coverage` (verify `>= 85–90%` statements/lines/functions across `lib`, `api`, and `components`)
   - `npm run build`
4. **File-Size Audit:** Confirm no source file violates modularity (`<= 350` lines) and zero `any` types exist.
