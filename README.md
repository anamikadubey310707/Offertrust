# OfferTrust — Transparent & Verified Recruitment Offer Portal

> **Hackathon Solution Blueprint:** Complete architecture, product specification, security design, UI/accessibility guidelines, test strategy, and 8-wave one-go implementation plan for **PromptWars 2026 — Problem Statement: OfferTrust** ([PromptWars_2026_Problem_Statement_OfferTrust.pdf](./PromptWars_2026_Problem_Statement_OfferTrust.pdf)).

---

## Documentation Suite (`docs/`)

Start here when building the entire application in one pass:

| Document | Purpose |
| --- | --- |
| **[BRAIN.md](./docs/BRAIN.md)** | Engineering system memory: non-negotiable invariants, state machines, role matrix, evaluation optimization targets, and modularity ceilings. |
| **[PRD.md](./docs/PRD.md)** | Full Product Requirements Document mapped 1:1 to every module and optional innovation opportunity in the problem statement. |
| **[ARCHITECTURE.md](./docs/ARCHITECTURE.md)** | Next.js 16 + Firebase + Gemini + Cloud Vision architecture, modular file tree (`<= 300` lines/file), `createApiHandler`, 8-stage pipeline, digital signatures, and hash-chained ledger. |
| **[DATA_AND_API.md](./docs/DATA_AND_API.md)** | Complete TypeScript/Zod `.strict()` schemas, 15 Firestore collections, `firestore.rules`/`storage.rules` policies, and all 42 API route files (53 HTTP handlers). |
| **[DESIGN.md](./docs/DESIGN.md)** | WCAG 2.1 AA color contrast tokens, layout shell, route map, component decomposition, accessible charts/tables, and UI state matrix. |
| **[SECURITY.md](./docs/SECURITY.md)** | 12-layer defense-in-depth blueprint, PDF & `.eml` forensics, deterministic CTC math, prompt-injection hardening, and separation-of-duties blacklisting. |
| **[TESTING_AND_A11Y.md](./docs/TESTING_AND_A11Y.md)** | Vitest + Testing Library + `axe-core` strategy targeting `>= 90%` coverage across `lib/`, `api/`, and `components/`, plus 14 negative security tests & CI/CD pipeline. |
| **[IMPLEMENTATION_PLAN.md](./docs/IMPLEMENTATION_PLAN.md)** | Phased 8-wave one-go build playbook with exact file paths, verification commands, and quality gates. |

---

## Problem Statement Coverage & Innovation Highlights

- **Candidate Portal:** Verified onboarding, PDF vault, 8-stage forensic & CTC verification, Unique Offer ID (`OT-YYYY-XXXXXXXX`), lifecycle status tracking (`OFFERED`, `ACCEPTED`, `DECLINED`, `WITHDRAWN`, `JOINED`), granular 6-scope consent control, access audit log, and notifications.
- **HR & Company Portal:** DNS TXT domain ownership verification, Platform Admin approval, expiring HR invites, official company offer issuance, public/HR Unique Offer ID lookup, consent-gated **Multi-Offer Holding Check**, and status updates.
- **Offer Verification System:** `pdf-lib` + `pdfjs-dist` structural forensics, bounded Google Cloud Vision OCR, prompt-hardened Gemini 2.5 Flash extraction w/ 7-day TTL cache, SHA-256 + 4-gram Jaccard duplicate detection, deterministic CTC arithmetic, and `VERIFIED` / `PENDING_VERIFICATION` / `REJECTED` / `EXPIRED` statuses.
- **Transparency Dashboard:** Aggregated k-anonymous verified offers by company and role, candidate side-by-side offer comparison calculator, and `PLACEMENT_COORDINATOR` / `PLATFORM_ADMIN` placement analytics with zero PII exposure.
- **Blacklist & Fraud Governance:** Multi-entity fraud reporting (`CANDIDATE`, `HR`, `COMPANY`), `.eml` SPF/DKIM/DMARC forensics, SHA-256 locked Evidence Bundles, strict separation-of-duties blacklisting, and formal appeals (`UPHELD` / `OVERTURNED`).
- **Cryptographic Innovation:** HMAC-SHA256 signed Offer Verification Certificates (`/verify/[offerId]`) backed by an append-only hash-chained `verificationLedger`.

---

## Quick Verification Gate (Target Build Loop)

Once code scaffolding begins per [IMPLEMENTATION_PLAN.md](./docs/IMPLEMENTATION_PLAN.md), every wave finishes cleanly when:

```bash
npm run format:check
npm run lint
npm run typecheck
npm run test:coverage
npm run build
```
