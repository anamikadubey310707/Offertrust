# OfferTrust — Testing, Coverage & Accessibility Plan (`TESTING_AND_A11Y.md`)

> **Verification Target:** `98–100 / 100` Testing & `99–100 / 100` Accessibility by covering **domain libraries, all API routes, AND UI components** under Vitest V8 coverage (`>= 90%`) plus `axe-core` WCAG 2.1 AA audits across every page and UI state.

---

## 1. Testing Architecture & Isolation Strategy

All automated tests execute deterministically with **zero live Firebase, Gemini, Cloud Vision, or DNS network calls** via:
- `tests/helpers/fake-server-gateways.ts` (modularized with per-domain stores in `tests/helpers/stores/`) implementing the exact `ServerGateways` contract in memory.
- Mocked `GeminiExtractionGateway`, `OcrGateway`, and `DnsResolverGateway` passed cleanly via `deps` to `createApiHandler` / domain services.
- `vitest.config.mts` configured with `jsdom`, `@/` path alias, V8 coverage (`text`, `json-summary`, `html`), and explicit coverage scope:
  - `include: ["src/lib/**/*.ts", "src/app/api/**/*.ts", "src/components/**/*.tsx"]`
  - `thresholds: { lines: 85, statements: 85, functions: 85 }` (target `90%+` in practice).

---

## 2. Comprehensive Test Matrix (Target: 110+ Tests Across 6 Categories)

### 2.1 Unit Tests (`tests/unit/`)
| Test File | Scope | Key Assertions |
| --- | --- | --- |
| `env-and-security.test.ts` | `env.ts`, `errors.ts`, `csrf.ts`, `rate-limit.ts`, `certificate.ts` | Placeholder rejection, sanitized error JSON without stack traces, Origin/Referer CSRF validation, LRU bucket eviction & 429 `Retry-After`, HMAC certificate sign/verify & tamper failure |
| `forensics-and-ctc.test.ts` | `validation.ts`, `pdf-analyzer.ts`, `duplicates.ts`, `ctc-verifier.ts`, `verdict-engine.ts` | PDF magic bytes, Canva/incremental/mixed-font/whiteout signals, 4-gram Jaccard similarity, Indian Lakhs/Crores & Million words parser, multi-year equity inflation catch, INR PF anomaly |
| `eml-and-evidence.test.ts` | `eml-parser.ts`, `bundle.ts`, `ledger/service.ts` | SPF/DKIM/DMARC header extraction, Reply-To domain spoof warning, canonical JSON manifest SHA-256 lock & mismatch rejection, ledger hash-chain verification & tamper detection |
| `google-adapters.test.ts` | `gemini.ts`, `vision-ocr.ts`, `dns.ts` | `<UNTRUSTED_DOCUMENT_TEXT>` injection sanitization, strict Zod output validation, OCR 5-page cap & timeout handling, DNS TXT timeout guard |
| `transparency-logic.test.ts` | `transparency/service.ts` | Anonymized aggregation math (min/median/p75/max), k-anonymity suppression (`cohortSize < 3`), zero PII fields in outputs |

### 2.2 Integration Tests (`tests/integration/`)
| Test File | Scope | Key Assertions |
| --- | --- | --- |
| `auth-api.test.ts` | `/api/auth/*`, `/api/users/[uid]` | Register `CANDIDATE`/`HR`, session cookie flags (`HttpOnly`, `SameSite=Lax`), profile update, email verification gate |
| `rbac-and-companies.test.ts` | `/api/companies/*`, `/api/invites/*`, `/api/admin/*` | Company application, DNS TXT check, Platform Admin approval, Admin provisioning, HR invite creation & acceptance, HR revocation w/ refresh token revocation |
| `offers-and-verify-api.test.ts` | `/api/offers/*`, `/api/company-offers/*`, `/api/verify/[offerId]` | PDF upload 8-stage pipeline, 7-day cache hit on repeat text, official company offer issuance + Unique Offer ID, lifecycle status transitions (`OFFERED -> ACCEPTED -> JOINED` & `WITHDRAWN`), public zero-PII `/api/verify/[offerId]` |
| `consent-api.test.ts` | `/api/consent/*`, `/api/hr/*` | Pending -> Partial/Approved -> Revoked -> Expired, `otherOfferHolding` multi-offer holding check, mandatory `ConsentAccessLog` fail-closed test (simulated audit write error blocks data return) |
| `transparency-api.test.ts` | `/api/transparency/*` | Company/role benchmarks, candidate side-by-side comparison, `PLACEMENT_COORDINATOR` & `PLATFORM_ADMIN` analytics export without confidential leakage |
| `evidence-and-blacklist.test.ts` | `/api/fraud-reports`, `/api/evidence-bundles/*`, `/api/blacklist`, `/api/appeals/*` | Multi-entity reports (Candidate, HR, Company), `.eml` attachment, bundle locking, separation-of-duties enforcement, appeal `UPHELD` & `OVERTURNED` |

### 2.3 Component Interaction Tests (`tests/components/`)
| Test File | Scope | Key Assertions |
| --- | --- | --- |
| `auth-flow.test.tsx` | `RegisterForm`, `LoginForm`, `AuthProvider` | Signup rollback if profile creation fails, role selection validation, accessible error state display |
| `offers-and-transparency.test.tsx` | `CandidateOffersPanel`, `BenchmarkExplorer`, `CandidateComparisonPanel` | PDF upload trigger, lifecycle status update submission, comparison table & filter controls |
| `consent-and-governance.test.tsx` | `CandidateConsentPanel`, `HrMultiOfferChecker`, `PlatformAdminPanel` | Field checkbox toggles, instant revoke update, bundle lock & blacklist UI error handling |

### 2.4 Negative Security Invariant Tests (`tests/security/`)
| Test File | Key Assertions Verified |
| --- | --- |
| `security-invariants.test.ts` | 1. Self-registration of `PLATFORM_ADMIN`, `COMPANY_ADMIN`, `PLACEMENT_COORDINATOR` rejected (`403`) + audit logged.<br>2. Privileged field injection (`companyId`, `status`, `emailVerified`) rejected (`403`).<br>3. Unauthenticated requests rejected (`401`).<br>4. Unverified email rejected (`403`).<br>5. Suspended & blacklisted users blocked (`403`).<br>6. Platform Admin self-suspension blocked (`409`).<br>7. Candidate cannot request HR consent or list ground-truth offers (`403`).<br>8. HR cannot access unconsented/revoked/expired offer or holding check (`403`).<br>9. Reporter cannot approve blacklist on their own fraud report (`403` separation of duties).<br>10. Unlocked or hash-tampered evidence bundle cannot trigger blacklist (`409`).<br>11. Non-subject cannot submit appeal for another user (`403`).<br>12. Malformed JSON returns sanitized `400` without stack trace.<br>13. Rate limiting enforces `429` + `Retry-After`.<br>14. Security headers (`CSP`, `X-Frame-Options`, `X-Content-Type-Options`) & `Content-Disposition: attachment` verified. |
| `firestore-rules.test.ts` | Static & structural verification of `firestore.rules` and `storage.rules`: deny-all default, zero direct client writes, HR denied direct `offers` read, Storage `allow read, write: if false`. |

### 2.5 End-to-End Multi-Role Journey (`tests/e2e/full-platform-journey.test.ts`)
Simulates the complete lifecycle across **all 5 roles** in a single end-to-end test:
1. Platform Admin & Placement Coordinator setup -> Company applies -> DNS TXT verified -> Platform Admin approves -> `COMPANY_ADMIN` provisioned.
2. `COMPANY_ADMIN` invites HR -> HR accepts invite -> Company issues official offer (`OT-2026-...`, signed cert, ledger block 1).
3. Candidate uploads offer PDF -> 8-stage verification confirms `VERIFIED` + ground-truth match -> Public `/api/verify/[offerId]` confirms authenticity with zero PII -> Candidate updates status `OFFERED -> ACCEPTED`.
4. Second HR checks if candidate holds another offer -> Requests `otherOfferHolding` + `verifiedCtc` consent -> Candidate approves -> HR reads consented holding & CTC -> Audit log recorded -> Candidate revokes -> HR blocked (`403`).
5. Placement Coordinator inspects `/api/transparency/coordinator` & Candidate compares offers -> Zero confidential leak confirmed.
6. Fraudulent offer reported -> Evidence Bundle assembled & SHA-256 locked -> Second Platform Admin issues Blacklist -> Subject files Appeal -> Appeal resolved `OVERTURNED` -> `/api/ledger/verify` confirms unbroken hash chain across all blocks.

### 2.6 Accessibility Audits (`tests/a11y/`)
Using `axe-core` (`axe.run(container)` expecting `results.violations.length === 0`):
- `landing-and-shell.a11y.test.tsx`: Landing page, public `/verify/[offerId]`, `AppShell` navigation & skip-link.
- `auth-forms.a11y.test.tsx`: Login, Register, Forgot Password, Reset Password.
- `candidate-portals.a11y.test.tsx`: Offers panel, Consent & Audit panel, Appeals panel.
- `hr-and-company-panels.a11y.test.tsx`: Company Verification, Company Admin, HR Review & Multi-Offer Checker.
- `transparency-and-admin.a11y.test.tsx`: Benchmarks, Candidate Comparison, Coordinator Analytics, Platform Admin Panel.
- `ui-states.a11y.test.tsx`: Loading (`aria-busy`), Empty, Error (`AlertBanner`), Success, and `AccessibleModal` states.

---

## 3. Automated CI/CD Pipeline (`.github/workflows/ci.yml`)

Every push / PR executes sequentially and fails fast on any error:
1. `npm ci`
2. `npm run format:check` (`prettier --check .`)
3. `npm run lint` (`eslint .` — zero warnings/errors)
4. `npm run typecheck` (`tsc --noEmit`)
5. `npm run test:coverage` (`vitest run --coverage` — enforces zero failures & coverage thresholds)
6. `npm run build` (`next build --webpack`)
