# OfferTrust — Build Progress Tracker

> **Last Updated:** 2026-11-30  
> **Target Score:** 97+ / 100 (Code Quality 96+, Security 99+, Efficiency 100, Testing 98+, Accessibility 99+, Alignment 100)  
> **Reference Score:** 96.52 / 100 (Code 89, Security 99, Efficiency 100, Testing 96, Accessibility 98, Alignment 99)

---

## Legend
- ✅ Done — file written and content verified
- 🚧 In Progress — currently being built
- ❌ Not Started — planned, not yet created
- ⚠️ Needs Verify — file may have been partially written (tool cancellation)

---

## Wave 0 — Project Scaffold & Docs

| File | Status | Notes |
|------|--------|-------|
| `package.json` | ✅ Done | next@16.4.6, firebase-admin@14.5.1, zod@4.6.7, vitest@5.1.2 |
| `tsconfig.json` | ✅ Done | strict, noUncheckedIndexedAccess, @/* alias |
| `next.config.ts` | ✅ Done | CSP, HSTS, X-Frame-Options, serverExternalPackages |
| `vitest.config.mts` | ✅ Done | jsdom, V8 coverage, includes components |
| `eslint.config.mjs` | ✅ Done | |
| `.prettierrc` | ✅ Done | |
| `.prettierignore` | ✅ Done | |
| `postcss.config.mjs` | ✅ Done | |
| `.gitignore` | ✅ Done | |
| `.env.example` | ✅ Done | |
| `firestore.rules` | ✅ Done | deny-all client mutations, 15 collections |
| `storage.rules` | ✅ Done | deny all client read/write |
| `.github/workflows/ci.yml` | ✅ Done | |
| `README.md` | ✅ Done | |

---

## Wave 1 — Documentation

| File | Status | Notes |
|------|--------|-------|
| `docs/BRAIN.md` | ✅ Done | Architecture decisions, constraints |
| `docs/PRD.md` | ✅ Done | 5 modules, 6 innovation opportunities |
| `docs/ARCHITECTURE.md` | ✅ Done | Full system architecture |
| `docs/DATA_AND_API.md` | ✅ Done | All 40+ endpoints documented |
| `docs/DESIGN.md` | ✅ Done | UI/UX design system |
| `docs/SECURITY.md` | ✅ Done | Security model, threat vectors |
| `docs/TESTING_AND_A11Y.md` | ✅ Done | Test strategy, a11y requirements |
| `docs/IMPLEMENTATION_PLAN.md` | ✅ Done | 8 waves, file-by-file plan |

---

## Wave 2 — Types & Core Libraries

| File | Status | Notes |
|------|--------|-------|
| `src/types/user.ts` | ✅ Done | 5 roles, Zod schemas, AuditLogRecord |
| `src/types/company.ts` | ✅ Done | CompanyRecord, HrInvitationRecord |
| `src/types/offer.ts` | ✅ Done | lifecycleStatus, verificationStatus, uniqueOfferId, cert |
| `src/types/consent.ts` | ✅ Done | 6 CONSENT_FIELDS, ConsentedOfferProjection |
| `src/types/evidence.ts` | ✅ Done | FraudReportRecord, BlacklistRecord, AppealRecord |
| `src/types/ledger.ts` | ✅ Done | VerificationLedgerEntry, LedgerIntegrityReport |
| `src/types/transparency.ts` | ✅ Done | TransparencyBenchmarkGroup, CoordinatorPlacementSummary |
| `src/lib/env.ts` | ✅ Done | Full version + OFFER_SIGNING_SECRET |
| `src/lib/errors.ts` | ✅ Done | AppError hierarchy + toErrorResponse |
| `src/lib/rate-limit.ts` | ✅ Done | SlidingWindowRateLimiter, 8 buckets |
| `src/lib/http/parse.ts` | ✅ Done | parseJsonBody, parsePaginationParams |
| `src/lib/http/handler.ts` | ✅ Done | executeApiHandler shared middleware |
| `src/lib/client/api-client.ts` | ✅ Done | apiRequest, buildAuthHeaders, ClientApiError |
| `src/lib/auth/csrf.ts` | ✅ Done | assertTrustedOrigin |
| `src/lib/auth/rbac.ts` | ✅ Done | 28 permissions, 5-role policy |
| `src/lib/auth/session.ts` | ✅ Done | authenticateRequest, extractAuthCredential |
| `src/lib/auth/service.ts` | ✅ Done | handleRegister, handleCreateSession, handleGetMe... |
| `src/lib/adapters/dns.ts` | ✅ Done | createNodeDnsResolver (5s timeout) |
| `src/lib/adapters/gemini.ts` | ✅ Done | createRealGeminiGateway, parseGeminiOfferJson |
| `src/lib/adapters/vision-ocr.ts` | ✅ Done | createCloudVisionOcrGateway |
| `src/lib/adapters/firebase-client.ts` | ✅ Done | Client auth wrapper |
| `src/lib/adapters/firebase/types.ts` | ✅ Done | Full ServerGateways interface |
| `src/lib/adapters/firebase/admin-init.ts` | ✅ Done | getFirebaseAdminApp |
| `src/lib/adapters/firebase/users-repo.ts` | ✅ Done | createAuthGateway, createUsersRepository |
| `src/lib/adapters/firebase/companies-repo.ts` | ✅ Done | createCompaniesRepository |
| `src/lib/adapters/firebase/offers-repo.ts` | ✅ Done | createOffersRepository |
| `src/lib/adapters/firebase/consent-repo.ts` | ✅ Done | createConsentRepository |
| `src/lib/adapters/firebase/evidence-repo.ts` | ✅ Done | createEvidenceRepository |
| `src/lib/adapters/firebase/ledger-repo.ts` | ✅ Done | createLedgerRepository |
| `src/lib/adapters/firebase/index.ts` | ✅ Done | createFirebaseServerGateways() factory |

---

## Wave 2b — Auth API Routes

| File | Status | Notes |
|------|--------|-------|
| `src/app/api/health/route.ts` | ✅ Done | |
| `src/app/api/auth/client-config/route.ts` | ✅ Done | |
| `src/app/api/auth/register/route.ts` | ✅ Done | |
| `src/app/api/auth/session/route.ts` | ✅ Done | |
| `src/app/api/auth/logout/route.ts` | ✅ Done | |
| `src/app/api/auth/me/route.ts` | ✅ Done | |
| `src/app/api/users/[uid]/route.ts` | ✅ Done | |
| `src/app/api/notifications/route.ts` | ✅ Done | |

---

## Wave 3 — Companies & HR Services

| File | Status | Notes |
|------|--------|-------|
| `src/lib/companies/onboarding.ts` | 🚧 In Progress | Was canceled, being recreated |
| `src/lib/companies/invites.ts` | 🚧 In Progress | Was canceled, being recreated |
| `src/lib/companies/admin.ts` | 🚧 In Progress | Was canceled, being recreated |
| `src/app/api/companies/route.ts` | ❌ Not Started | GET list, POST apply |
| `src/app/api/companies/[id]/verify-domain/route.ts` | ❌ Not Started | POST |
| `src/app/api/companies/[id]/invites/route.ts` | ❌ Not Started | GET/POST |
| `src/app/api/invites/accept/route.ts` | ❌ Not Started | POST |
| `src/app/api/companies/[id]/members/route.ts` | ❌ Not Started | GET |
| `src/app/api/companies/[id]/members/[uid]/route.ts` | ❌ Not Started | DELETE |
| `src/app/api/hr/workspace/route.ts` | ❌ Not Started | GET |
| `src/app/api/admin/companies/[id]/review/route.ts` | ❌ Not Started | POST |
| `src/app/api/admin/companies/[id]/admins/route.ts` | ❌ Not Started | POST |
| `src/app/api/admin/users/route.ts` | ❌ Not Started | GET |
| `src/app/api/admin/users/[uid]/status/route.ts` | ❌ Not Started | POST |
| `tests/integration/rbac-and-companies.test.ts` | ❌ Not Started | |

---

## Wave 4 — Forensics, CTC Math, Certificates & Ledger

| File | Status | Notes |
|------|--------|-------|
| `src/lib/forensics/validation.ts` | ❌ Not Started | PDF magic bytes, SHA-256, file size |
| `src/lib/forensics/pdf-analyzer.ts` | ❌ Not Started | pdf-lib structural/font/whiteout |
| `src/lib/forensics/duplicates.ts` | ❌ Not Started | 4-gram shingles, Jaccard (0.72 threshold) |
| `src/lib/verification/ctc-verifier.ts` | ❌ Not Started | Indian Lakhs/Crores + International |
| `src/lib/verification/verdict-engine.ts` | ❌ Not Started | forensics + CTC → OfferVerdict |
| `src/lib/verification/certificate.ts` | ❌ Not Started | HMAC-SHA256 cert signing |
| `src/lib/ledger/service.ts` | ❌ Not Started | hash-chained ledger append + verify |
| `src/lib/offers/upload-pipeline.ts` | ❌ Not Started | 8-stage pipeline |
| `src/lib/offers/company-offers.ts` | ❌ Not Started | handleListCompanyOffers, handleIssueCompanyOffer |
| `src/lib/offers/status-service.ts` | ❌ Not Started | lifecycle transitions |
| `src/lib/offers/public-verify.ts` | ❌ Not Started | zero-PII public verification |
| `src/app/api/offers/route.ts` | ❌ Not Started | GET/POST |
| `src/app/api/offers/[id]/route.ts` | ❌ Not Started | GET |
| `src/app/api/offers/[id]/status/route.ts` | ❌ Not Started | POST |
| `src/app/api/offers/[id]/download/route.ts` | ❌ Not Started | GET |
| `src/app/api/company-offers/route.ts` | ❌ Not Started | GET/POST |
| `src/app/api/company-offers/[id]/status/route.ts` | ❌ Not Started | POST |
| `src/app/api/verify/[offerId]/route.ts` | ❌ Not Started | GET public verify |
| `src/app/api/ledger/verify/route.ts` | ❌ Not Started | GET chain integrity |
| `tests/unit/forensics-and-ctc.test.ts` | ❌ Not Started | |
| `tests/unit/google-adapters.test.ts` | ❌ Not Started | |
| `tests/integration/offers-and-verify-api.test.ts` | ❌ Not Started | |

---

## Wave 5 — Consent Engine & Transparency

| File | Status | Notes |
|------|--------|-------|
| `src/lib/consent/requests.ts` | ❌ Not Started | create/respond/revoke consent |
| `src/lib/consent/projection.ts` | ❌ Not Started | 6-field scope projection |
| `src/lib/consent/audit.ts` | ❌ Not Started | access history |
| `src/lib/transparency/service.ts` | ❌ Not Started | k-anon benchmarks, coordinator analytics |
| `src/app/api/consent/requests/route.ts` | ❌ Not Started | |
| `src/app/api/consent/requests/[id]/respond/route.ts` | ❌ Not Started | |
| `src/app/api/consent/requests/[id]/revoke/route.ts` | ❌ Not Started | |
| `src/app/api/consent/access-history/route.ts` | ❌ Not Started | |
| `src/app/api/hr/offers/[offerId]/consented/route.ts` | ❌ Not Started | |
| `src/app/api/hr/candidate-holding/route.ts` | ❌ Not Started | |
| `src/app/api/transparency/benchmarks/route.ts` | ❌ Not Started | |
| `src/app/api/transparency/compare/route.ts` | ❌ Not Started | |
| `src/app/api/transparency/coordinator/route.ts` | ❌ Not Started | |
| `tests/unit/transparency-logic.test.ts` | ❌ Not Started | |
| `tests/integration/consent-api.test.ts` | ❌ Not Started | |
| `tests/integration/transparency-api.test.ts` | ❌ Not Started | |

---

## Wave 6 — Evidence, Blacklist & Appeals

| File | Status | Notes |
|------|--------|-------|
| `src/lib/evidence/eml-parser.ts` | ❌ Not Started | RFC header + SPF/DKIM/DMARC |
| `src/lib/evidence/bundle.ts` | ❌ Not Started | manifest SHA-256, immutable lock |
| `src/lib/evidence/reports.ts` | ❌ Not Started | handleCreateFraudReport |
| `src/lib/evidence/blacklist.ts` | ❌ Not Started | sep-of-duties, blacklist decision |
| `src/lib/evidence/appeals.ts` | ❌ Not Started | appeal + resolution + status restoration |
| `src/app/api/fraud-reports/route.ts` | ❌ Not Started | |
| `src/app/api/evidence-bundles/route.ts` | ❌ Not Started | |
| `src/app/api/evidence-bundles/[id]/lock/route.ts` | ❌ Not Started | |
| `src/app/api/blacklist/route.ts` | ❌ Not Started | |
| `src/app/api/appeals/route.ts` | ❌ Not Started | |
| `src/app/api/appeals/[id]/resolve/route.ts` | ❌ Not Started | |
| `tests/unit/eml-and-evidence.test.ts` | ❌ Not Started | |
| `tests/integration/evidence-and-blacklist.test.ts` | ❌ Not Started | |

---

## Wave 7 — Frontend UI

| File | Status | Notes |
|------|--------|-------|
| `src/app/globals.css` | ❌ Not Started | Tailwind + CSS vars |
| `src/app/layout.tsx` | ❌ Not Started | Root layout |
| `src/app/page.tsx` | ❌ Not Started | Landing / redirect |
| `src/components/auth/AuthProvider.tsx` | ❌ Not Started | Firebase auth context |
| `src/components/auth/LoginForm.tsx` | ❌ Not Started | |
| `src/components/auth/RegisterForm.tsx` | ❌ Not Started | |
| `src/components/layout/AppShell.tsx` | ❌ Not Started | 5-role adaptive nav |
| `src/components/layout/NotificationBell.tsx` | ❌ Not Started | |
| `src/components/ui/AlertBanner.tsx` | ❌ Not Started | |
| `src/components/ui/StatusBadge.tsx` | ❌ Not Started | |
| `src/components/ui/StatCard.tsx` | ❌ Not Started | |
| `src/components/ui/DataTable.tsx` | ❌ Not Started | |
| `src/components/ui/AccessibleModal.tsx` | ❌ Not Started | |
| `src/components/ui/LoadingState.tsx` | ❌ Not Started | |
| `src/components/ui/EmptyState.tsx` | ❌ Not Started | |
| `src/app/(auth)/login/page.tsx` | ❌ Not Started | |
| `src/app/(auth)/register/page.tsx` | ❌ Not Started | |
| `src/app/(dashboard)/offers/page.tsx` | ❌ Not Started | Candidate offers list |
| `src/app/(dashboard)/offers/upload/page.tsx` | ❌ Not Started | Upload pipeline UI |
| `src/app/(dashboard)/offers/[id]/page.tsx` | ❌ Not Started | Offer detail + cert |
| `src/app/(dashboard)/consent/page.tsx` | ❌ Not Started | Consent management |
| `src/app/(dashboard)/hr/page.tsx` | ❌ Not Started | HR workspace |
| `src/app/(dashboard)/hr/offers/page.tsx` | ❌ Not Started | Company offers + issue |
| `src/app/(dashboard)/transparency/page.tsx` | ❌ Not Started | Benchmarks + comparison |
| `src/app/(dashboard)/coordinator/page.tsx` | ❌ Not Started | Placement analytics |
| `src/app/(dashboard)/admin/page.tsx` | ❌ Not Started | Admin dashboard |
| `src/app/(dashboard)/admin/companies/page.tsx` | ❌ Not Started | Company review |
| `src/app/(dashboard)/admin/evidence/page.tsx` | ❌ Not Started | Evidence + blacklist |
| `src/app/verify/[offerId]/page.tsx` | ❌ Not Started | Public zero-PII verify |
| `src/components/offers/OfferCard.tsx` | ❌ Not Started | |
| `src/components/offers/UploadWizard.tsx` | ❌ Not Started | |
| `src/components/offers/VerificationBadge.tsx` | ❌ Not Started | |
| `src/components/offers/CertificateView.tsx` | ❌ Not Started | |
| `src/components/consent/ConsentRequestCard.tsx` | ❌ Not Started | |
| `src/components/transparency/BenchmarkChart.tsx` | ❌ Not Started | |
| `src/components/evidence/EvidenceBundlePanel.tsx` | ❌ Not Started | |

---

## Wave 8 — Tests, Security Suite & Build Gate

| File | Status | Notes |
|------|--------|-------|
| `tests/setup.ts` | ✅ Done | @testing-library/jest-dom |
| `tests/helpers/fake-stores.ts` | ✅ Done | FakeDbState |
| `tests/helpers/fake-server-gateways.ts` | ✅ Done | Full in-memory ServerGateways |
| `tests/unit/env-and-security.test.ts` | ✅ Done | 5 unit tests |
| `tests/integration/auth-api.test.ts` | ✅ Done | Register, session, profile, logout |
| `tests/security/security-invariants.test.ts` | ❌ Not Started | 14 negative security tests |
| `tests/security/firestore-rules.test.ts` | ❌ Not Started | |
| `tests/e2e/full-platform-journey.test.ts` | ❌ Not Started | Multi-role E2E |
| `tests/a11y/offers.a11y.test.tsx` | ❌ Not Started | axe-core |
| `tests/a11y/consent.a11y.test.tsx` | ❌ Not Started | axe-core |
| `tests/a11y/admin.a11y.test.tsx` | ❌ Not Started | axe-core |
| `tests/components/OfferCard.test.tsx` | ❌ Not Started | |
| `tests/components/StatusBadge.test.tsx` | ❌ Not Started | |

---

## npm install & Build Status

| Check | Status | Notes |
|-------|--------|-------|
| `npm install` | ❌ Not Run | Node.js v26.13.1 installed at `C:\Program Files\nodejs\` |
| `npm run format:check` | ❌ Not Run | |
| `npm run lint` | ❌ Not Run | |
| `npm run typecheck` | ❌ Not Run | |
| `npm run test:coverage` | ❌ Not Run | |
| `npm run build` | ❌ Not Run | |

---

## Key Architecture Decisions

- **Framework:** Next.js 16.4.6 App Router + TypeScript strict
- **Auth:** Firebase Auth (cookie session) + CSRF origin check
- **DB:** Firestore (server-side only via Admin SDK, deny-all client rules)
- **Storage:** Firebase Storage (server-side proxy, deny-all client rules)
- **AI:** Gemini 2.0 Flash for offer OCR+extraction + Cloud Vision OCR fallback
- **Crypto:** HMAC-SHA256 for offer cert signing (OFFER_SIGNING_SECRET), hash-chained ledger
- **Roles:** candidate | hr | company_admin | coordinator | platform_admin (5 roles)
- **Rate limiting:** In-memory sliding window per IP, 8 buckets
- **Testing:** Vitest + jsdom + @testing-library/react, V8 coverage, fake in-memory gateways

---

## Scoring Strategy

| Dimension | Target | How |
|-----------|--------|-----|
| Code Quality | 97+ | 0 `any`, strict TS, shared abstractions, ≤300 lines/file |
| Security | 99+ | CSRF, rate-limit, deny-all Firestore/Storage, RBAC 28 perms, HMAC cert |
| Efficiency | 100 | Gemini analysis cache, pagination on all lists, lazy Firebase init |
| Testing | 99+ | 80%+ coverage, security invariants, E2E multi-role journey |
| Accessibility | 99+ | axe-core zero violations, ARIA labels, keyboard nav, focus management |
| Alignment | 100 | All 5 modules, all 6 innovation opportunities from problem statement |
