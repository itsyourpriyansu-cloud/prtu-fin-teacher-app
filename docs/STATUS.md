# PRTU Welfare — Project Status & Screen Readiness

> **Last Verified:** 2026-12-17  
> **Current Stage:** Interactive Client-Side Prototype — **Design System v2 ("Apple base") Mobile UI Redesign Complete**  
> **Build / Quality Gate:** `npm run build` PASS · `npm test` 12/12 PASS · `npx astryx doctor --built .` 26/26 PASS (0 failures) · `npx astryx doctor --built dist` 25/25 PASS (0 failures)
>
> **Mobile UX (2026-12-17):** all 36 audit findings (2 Critical, 11 High, 14 Medium, 9 Low) in [`06-AUDIT-REGISTER.md`](./design-system/06-AUDIT-REGISTER.md) are resolved across Phases 0–6 (`design-system-v2`). All 14 screen acceptance lists and the 4-viewport QA matrix (320 / 375 / 390 / 430 px, Extra text, dark mode, reduced motion & transparency, all 8 demo roles) pass. Functionality, domain rules, and desktop layouts are preserved.

---

## 1. Screen-by-Screen Readiness

| # | Screen / Surface | File | Visual & UX Polish | Responsive (Mobile + Desktop) | A11y & Astryx Purity | Status | Mobile UX v2 |
| :-: | :--- | :--- | :---: | :---: | :---: | :--- | :--- |
| 1 | **App Shell & Navigation** | `src/App.tsx`, `src/ui.tsx`, `src/main.tsx` | Complete | Complete | Clean | **Ready** | **Complete** — S00, C01, C02, C29, C33 (F-01, F-02, F-15, F-27) |
| 2 | **Login & OTP** | `src/screens/Login.tsx` | Complete | Complete | Clean | **Ready (Demo Auth)** | **Complete** — S01, S02, C26 (F-03, F-04, F-05, F-30) |
| 3 | **Home Dashboard** | `src/screens/Home.tsx` | Complete | Complete | Clean | **Ready** | **Complete** — S03, C03–C06, C13, C14, C17, C10 (F-06–F-10) |
| 4 | **Cases Directory** | `src/screens/Cases.tsx` | Complete | Complete | Clean | **Ready** | **Complete** — S04, C11, C17–C19 (F-12) |
| 5 | **New Case Form** | `src/screens/Cases.tsx` | Complete | Complete | Clean | **Ready** | **Complete** — S05, C21, C24, C26, C30 (F-13, F-14, F-36) |
| 6 | **Case Detail (8 Stages + 8 Sheets)** | `src/screens/CaseDetail.tsx` | Complete | Complete | Clean | **Ready** | **Complete** — S06 + S06a–h, C14, C21–C24, C27 (F-10, F-16, F-17, F-29) |
| 7 | **Open Financial Ledger & Receipt** | `src/screens/Ledger.tsx` | Complete | Complete | Clean | **Ready** | **Complete** — S07, S08, C05, C10, C17–C19, C25, C35 (F-18, F-19, F-21, F-35) |
| 8 | **Members Directory** | `src/screens/Members.tsx` | Complete | Complete | Clean | **Ready** | **Complete** — S09, C12, C18, C19 (F-35) |
| 9 | **Member Detail & Collect Dues** | `src/screens/Members.tsx` | Complete | Complete | Clean | **Ready** | **Complete** — S10, S11, C05, C07, C21–C24, C28 (F-22–F-24) |
| 10 | **Me (Account & Self-Pay)** | `src/screens/Me.tsx` | Complete | Complete | Clean | **Ready** | **Complete** — S12, C05, C07, C23, C28, C36 (F-25, F-26, F-32) |

---

## 2. Core Domain Rules & Feature Coverage

| Capability | Implemented In | Unit Tested | Status |
| :--- | :--- | :---: | :--- |
| ₹100/mo subscription + 12-month continuous streak + current-month grace rule | `src/domain.ts` (`memberStatus`) | Yes | **Complete** |
| Missed-month streak break & retroactive catch-up restoration | `src/domain.ts` (`memberStatus`, `pay`) | Yes | **Complete** |
| Double-payment & pre-joining month protection | `src/domain.ts` (`pay`) | Yes | **Complete** |
| Active-member gate, 1 open case cap, ₹1k–₹1L & fund-balance cap | `src/domain.ts` (`createCase`) | Yes | **Complete** |
| Case Master approval / rejection (President or Secretary, `notOwn`) | `src/domain.ts` (`approve`, `reject`) | Yes | **Complete** |
| 3-day poll, Yes/No/N/A voting, >50% Yes of Yes+No formula, auto-expiry, Admin-only result visibility | `src/domain.ts`, `src/store.ts` | Yes | **Complete** |
| Failed poll → Management review → Evidence request → Re-poll round | `src/domain.ts` | Yes | **Complete** |
| Dual co-sanction (BOTH President and Secretary required) | `src/domain.ts` (`sanction`) | Yes | **Complete** |
| Treasurer disbursement + reference + immutable Ledger debit | `src/domain.ts` (`disburse`) | Yes | **Complete** |
| Committee handover + mandatory photo proof + case closure | `src/domain.ts` (`handover`) | Yes | **Complete** |
| Admin-editable Fund Settings (`fee`, `activeAfter`, `caseMin`, `caseCap`, `pollDays`) | `src/domain.ts`, `src/screens/Me.tsx` | Yes | **Complete** |
| Cross-tab state sync & deterministic seed/reset | `src/store.ts`, `src/seed.ts` | Partial | **Complete (Prototype)** |
| Local bundled monochrome imagery (10 photos + inverse monogram) | `public/images/`, `src/ui.tsx` | Verified in `dist/` | **Complete** |

---

## 3. Known Prototype Shortcuts & Current Limitations

These are intentional prototype boundaries documented for production handoff (see `docs/FUTURE_ROADMAP.md` for migration plans):

1. **Browser-Only Storage (`localStorage`):** All records live in `prtu-welfare:v1`. Clearing browser storage or switching devices resets state.
2. **Sample Scale (60 Members vs. 4,500+):** Seeded with 60 teachers and an opening corpus (`₹12,50,000`) to keep `localStorage` fast and small.
3. **Demo Account Switcher (No Real Auth):** `Login` allows one-click switching between 8 demo roles without OTP/password verification.
4. **Simulated Payments:** `PaySheet` marks subscriptions paid immediately without invoking UPI or a payment gateway.
5. **Inline Compressed Photo Uploads:** Uploaded images are downscaled to 640px JPEG data URLs inside `localStorage` (`src/ui.tsx` → `shrink()`), which hits browser storage caps if many large images are uploaded.
6. **Client-Side Poll Expiry:** Auto-expiry runs on a 30-second browser interval (`src/store.ts`) rather than a server-side scheduled job.
7. **Bundle Size Note:** Vite reports `index-*.js` at ~1.44 MB (~455 kB gzipped) because all screens and `@astryxdesign/core` components are eagerly bundled into one chunk; route-level lazy loading (`React.lazy`) can split chunks easily when needed.
8. **TypeScript 7 Doctor Note:** `astryx doctor`'s `core-props` static check is informational because TypeScript 7.0.2 does not ship a JS `createProgram` API; full type-checking is enforced directly by `npm run build` (`tsc --noEmit`).
