# OfferTrust — UI/UX & Accessibility Design Specification (`DESIGN.md`)

> **Design Objective:** High-trust institutional interface ("Cryptographic Clarity") engineered for zero `axe-core` WCAG 2.1 AA violations, intuitive multi-role workflows, and modular React components (`<= 220` lines per component).

---

## 1. Visual Identity & Accessible Design Tokens

### 1.1 Color Palette & Contrast Guarantees (`>= 4.5:1` Text / `>= 3:1` UI)

| Token Role | Hex / Tailwind | Usage | Contrast Check |
| --- | --- | --- | --- |
| **Brand Chrome (Dark)** | `#020617` (`slate-950`) + `#1e1b4b` (`indigo-950`) | Sticky header, hero backdrop, footer | White (`#ffffff`) on `#020617` = `19.9:1` |
| **Primary Accent (Dark Bg)** | `#22d3ee` (`cyan-400`) | Primary CTA buttons on dark hero/nav (`text-slate-950`) | `#020617` on `#22d3ee` = `10.8:1` |
| **Primary Action (Light Bg)** | `#4338ca` (`indigo-700`) | Form submit buttons, active tabs (`text-white`) | `#ffffff` on `#4338ca` = `8.6:1` |
| **Page Canvas & Surface** | `#f8fafc` (`slate-50`) / `#ffffff` | Main canvas & elevated cards (`border-slate-200`) | `#0f172a` on `#ffffff` = `17.9:1` |
| **Verified / Positive** | `bg-emerald-50` + `text-emerald-900` + `border-emerald-300` | `VERIFIED`, `APPROVED`, `ACTIVE`, `JOINED` badges | `#064e3b` on `#ecfdf5` = `10.1:1` |
| **Pending / Suspicious** | `bg-amber-50` + `text-amber-950` + `border-amber-300` | `PENDING_VERIFICATION`, `SUSPICIOUS`, `UNDER_APPEAL` | `#451a03` on `#fffbeb` = `13.8:1` |
| **Mismatch / Danger** | `bg-rose-50` + `text-rose-900` + `border-rose-300` | `MISMATCH`, `REJECTED`, `REVOKED`, `BLACKLISTED` | `#881337` on `#fff1f2` = `9.5:1` |
| **Neutral / Info** | `bg-slate-100` + `text-slate-800` + `border-slate-300` | `UNVERIFIABLE`, `EXPIRED`, `DECLINED` | `#1e293b` on `#f1f5f9` = `11.7:1` |

### 1.2 Typography & Layout Grid
- **Font Stack:** `Inter` / system sans for UI copy; `JetBrains Mono` / monospace for Unique Offer IDs (`OT-2026-XXXXXXXX`), SHA-256 prefixes, DNS TXT tokens, and CTC numeric columns (`tabular-nums`).
- **Layout Shell (`AppShell.tsx`):**
  - Sticky skip link (`<a href="#main-content" className="skip-link">Skip to main content</a>`) visible on focus.
  - Top `<header>` with brand logo, role-filtered `<nav aria-label="Primary navigation">`, unread `NotificationBell` menu, role pill, and sign-out button.
  - `<main id="main-content" tabIndex={-1}>` centered at `max-w-6xl` with `px-4 sm:px-6 py-8`.
  - Accessible `<footer>` summarizing trust guarantees.

---

## 2. Page Route Map & Role Navigation

| Route | Access | Primary Features |
| --- | --- | --- |
| `/` | Public (SSG) | Hero explaining 8-stage pipeline, Unique Offer ID verification lookup box, role capabilities overview, CTAs to Register / Sign In / Transparency |
| `/verify/[offerId]` | Public (Dynamic SSR) | Zero-PII Offer Authenticity Certificate viewer (Verification status, Company Verified badge, Signature check, Ledger block hash) |
| `/login`, `/register`, `/forgot-password`, `/reset-password` | Public (SSG) | Accessible auth forms w/ `CANDIDATE` / `HR` role selector on sign-up and clear password/email verification feedback |
| `/dashboard` | Authenticated | Role-tailored action cards, profile name editor (`PATCH /api/auth/me`), verification notice, notification center |
| `/offers` | `CANDIDATE` | PDF Offer Upload dropzone, Verified Offers & Official Company Offers list, Forensic & CTC breakdown drawer/panel, Lifecycle status selector (`OFFERED` -> `ACCEPTED`/`DECLINED`/`JOINED`), PDF download & Shareable Verification Link copy |
| `/transparency` | Authenticated (All Verified Roles) | Tab 1: **Verified Company & Role Benchmarks** (filterable aggregated table + bar chart); Tab 2 (`CANDIDATE`): **Offer Comparison Calculator**; Tab 3 (`PLACEMENT_COORDINATOR`, `PLATFORM_ADMIN`): **Placement Cohort Analytics & Anonymized Export** |
| `/consent` | `CANDIDATE` | Pending HR consent requests (field checkboxes incl. `otherOfferHolding`, expiry selector), active grants w/ instant Revoke, immutable HR Access Audit Log table |
| `/company-verification` | `HR`, `COMPANY_ADMIN` | Company onboarding form, live DNS TXT token instructions & Verify Domain trigger, status banner |
| `/hr-review` | `HR`, `COMPANY_ADMIN` | Multi-Offer Holding & Compensation Check request form, Consented Offer Projection viewer, Official Offer Issuance & Lifecycle tracking (`WITHDRAWN`, `JOINED`, `EXPIRED`) |
| `/company-admin` | `COMPANY_ADMIN` | HR invitation creator (displays raw invite token once), team members list w/ instant Revoke HR button |
| `/fraud-reports` | All Verified Roles | Multi-entity Fraud Report wizard (target: `CANDIDATE`, `HR`, `COMPANY`), `.eml` header upload & SPF/DKIM/DMARC preview, company ground-truth attestation selector, report status history |
| `/appeals` | `CANDIDATE`, `HR`, `COMPANY_ADMIN` | Active blacklist banner (if subject), formal Appeal submission form, appeal decision & rationale timeline |
| `/admin` | `PLATFORM_ADMIN` | Company approval queue, Company Admin & Placement Coordinator provisioning, User status controls, Evidence Bundle assembler & SHA-256 Lock action, Separation-of-duties Blacklist adjudicator, Appeal resolver (`UPHELD`/`OVERTURNED`), Ledger Chain Integrity verifier |

---

## 3. Component Decomposition Rules (`<= 220` Lines Each)

Every complex panel is broken into focused subcomponents + custom hooks:

| Domain | Components (`src/components/...`) |
| --- | --- |
| **Shared UI (`ui/`)** | `AlertBanner.tsx`, `StatusBadge.tsx`, `StatCard.tsx`, `DataTable.tsx`, `AccessibleModal.tsx`, `LoadingState.tsx`, `EmptyState.tsx` |
| **Offers (`offers/`)** | `CandidateOffersPanel.tsx` (container), `OfferUploadCard.tsx`, `OfferListCard.tsx`, `OfferForensicDetails.tsx`, `LifecycleStatusControl.tsx` |
| **Transparency (`transparency/`)** | `TransparencyShell.tsx`, `BenchmarkExplorer.tsx`, `CandidateComparisonPanel.tsx`, `CoordinatorAnalyticsPanel.tsx` |
| **Consent (`consent/`)** | `CandidateConsentPanel.tsx`, `ConsentRequestCard.tsx`, `ConsentAuditTable.tsx`, `HrReviewPanel.tsx`, `HrMultiOfferChecker.tsx` |
| **Companies (`companies/`)** | `CompanyVerificationPanel.tsx`, `CompanyAdminPanel.tsx`, `OfficialOfferIssuanceCard.tsx` |
| **Evidence (`evidence/`)** | `FraudReportsPanel.tsx`, `FraudReportForm.tsx`, `EmlForensicsPreview.tsx`, `CandidateAppealsPanel.tsx` |
| **Admin (`admin/`)** | `PlatformAdminPanel.tsx` (tabs), `AdminCompanyQueue.tsx`, `AdminGovernanceQueue.tsx`, `AdminUsersAndLedger.tsx` |

---

## 4. WCAG 2.1 AA Accessibility Requirements

1. **Heading Hierarchy:** Exactly one `<h1>` per page; sections use `<h2>` and cards use `<h3>` without skipping levels.
2. **Form Labeling & Errors:** Every `<input>`, `<select>`, `<textarea>` has a programmatic `<label htmlFor="...">`. Validation hints and errors connect via `aria-describedby` and `aria-invalid="true"`.
3. **Interactive Controls:**
   - No clickable `<div>` or `<span>` — all actions use `<button type="button|submit">` or `<Link href>`.
   - Decorative `lucide-react` icons strictly include `aria-hidden="true"`.
   - Icon-only buttons include explicit `aria-label`.
4. **Live Regions & Modals:**
   - Async loading renders `<section aria-busy="true"><p role="status" aria-live="polite">...</p></section>`.
   - Error/success banners render `AlertBanner` with `role="alert"` (for errors/warnings) or `role="status"` (for confirmations).
   - Confirmation modals (`AccessibleModal`) use `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, `Escape` dismissal, and restore focus to trigger button on close.
5. **Accessible Data Visualization (Transparency Dashboard):**
   - Visual comparison bars / distribution charts include `aria-hidden="true"` alongside an **equivalent semantic `<table>`** (`<caption>`, `<th scope="col">`, `<th scope="row">`) so screen-reader and keyboard users get 100% identical compensation analytics.
6. **Focus Visibility:** Global `globals.css` defines `:focus-visible { outline: 2px solid #0284c7; outline-offset: 2px; }` — never `outline: none`.

---

## 5. Standard UI State Matrix (Required on Every Panel)

| State | Visual & ARIA Behavior |
| --- | --- |
| **Loading** | Skeleton or spinner container with `aria-busy="true"` and `role="status"` text ("Loading verified offers..."). |
| **Empty** | Friendly bordered card explaining zero records yet + clear primary CTA button (e.g., "Upload your first offer letter"). |
| **Error** | Dismissible/clear `AlertBanner` (`tone="error"`, `role="alert"`) displaying sanitized API message — never silent failures. |
| **Success** | `AlertBanner` (`tone="success"`, `role="status"`) summarizing the outcome (e.g., Unique Offer ID created, consent granted, bundle locked). |
| **Disabled / Submitted** | Submit buttons set `disabled={isSubmitting}` with dynamic label ("Verifying PDF...", "Locking Bundle...") to prevent double submission. |
