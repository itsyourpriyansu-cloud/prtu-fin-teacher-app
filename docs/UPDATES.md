# PRTU Welfare — Updates & UI/UX Audit Log

This document records product updates, UI/UX refinements, visual asset additions, and verification results over time.

---

## Release 2026-12-17 — Mobile UI Redesign (Design System v2, "Apple base")
- **Scope:** `index.html`, `src/main.tsx`, `src/App.tsx`, `src/ui.tsx`, `src/themes/prtu/*`, `src/screens/{Login,Home,Cases,CaseDetail,Ledger,Members,Me}.tsx`, `docs/design-system/*`, `docs/STATUS.md`, `docs/UPDATES.md` (zero changes to `domain.ts`, `store.ts`, `types.ts`, `seed.ts`, `demoConfig.ts`, `domain.test.ts`, `avatars.ts`, or `public/images/avatars/`).
- **Theme & Icons (Phases 1–2):** Rebuilt `prtuTheme.ts` with Apple-base light/dark surfaces (`#F2F2F7`/`#000000`, `#FFFFFF`/`#1C1C1E`), adaptive dark status colors (F-28), native system font stack (dropped unused `neutral` theme and 8 Figtree font files), 17 px mobile HIG type scale (F-31), opaque content cards (F-20), floating glass + reduced-transparency solid fallbacks, and 44 px+ targets (F-11). Replaced all `@heroicons/react` imports with `finicon` (mapped all 21 Astryx semantic slots in `prtuIcons.tsx`), removed `@heroicons/react`, and eliminated all rainbow color maps (F-08).
- **Shared Primitives & Shell (Phases 3–4):** Built C01–C36 primitives (`FundCard`, `MemberSignatureCard`, `StatPair`, `IconActionRow`, `SearchField`, `FilterChips`, `FiltersSheet`, `StickyActions`, `SuccessState`, `PollCard`, `StatusPill`, `NeutralChip`, `IconPlate`, `SectionHeader`, rebuilt `ActionSheet` C22, `LedgerRow` C10, `TransactionReceiptSheet` C25, `MembershipCard` C28). Rebuilt phone shell with C01 collapsing large-title nav bar, C02 floating glass capsule tab bar with instant tab switching (32–84 ms prod warm vs 78–313 ms baseline, F-15), C29 bottom toasts above tab bar (F-27), and C33 grouped Notifications sheet.
- **Screens (Phase 5):** Rebuilt all 14 screen flows (`S00–S13`), fixing all 36 audit findings (`F-01..F-36`) including Login nested interactives (F-04), OTP `one-time-code` autofill (F-05), Home poll deduplication (F-09), two-step neutral voting (F-10), Cases above-the-fold layout (F-12), NewCase unified JSX + info-first + dirty discard confirm (F-13, F-14, F-36), CaseDetail sticky role actions + native share + aligned sheet verbs + vertical stepper (F-16, F-17, F-29), Ledger 6-month paired bar chart + sticky month headers + infinite scroll (F-18, F-19, F-35), MemberDetail role-change C23 review + PaySheet C23/C24 flow (F-22–F-24), and Me C36 settings groups fixing `"E."` truncation and ₹0 due noise (F-25, F-26, F-32).
- **QA & Verification (Phase 6):**
  - Cross-screen matrix passed at `320×568`, `375×667`, `390×844`, and `430×932` (0 horizontal scroll, 0 truncated buttons, tab labels visible, Extra text unclipped INR, adaptive dark status tokens, reduced motion & reduced transparency solid bars).
  - All 8 demo roles verified end-to-end (`Member` self-pay & vote, `President` approve & sanction, `Secretary` co-sanction, `Treasurer` record & disburse, `Committee` handover & review, `Admin` role change, fund settings, simulate votes, poll visibility & reset, plus `Arjun Varma` OTP sign-in); admin-only poll privacy (`canViewPollResults`) verified zero leakage on non-admin roles.
  - Desktop layout (`1280×800`) verified intact.
  - All 4 mandatory gates pass: `npm run build`, `npm test` (12/12), `npx astryx doctor --built .` (26 pass, 0 fail), `npx astryx doctor --built dist` (25 pass, 0 fail); 0 `@heroicons` or rainbow color matches in `src/`.

---

## 2026-12-17: Mobile UX audit and Design System v2 ("Apple base") specification
- **Scope:** docs only, plus one dependency. No app code changed.
  - New `docs/design-system/` (README, 01–06, reference boards, 21 audit screenshots, finicon preview sheet).
  - Updated `docs/DESIGN_LANGUAGE.md`, `docs/DEVELOPMENT_RULES.md`, `docs/STATUS.md`, `docs/README.md`, `README.md` and `AGENTS.md` (pointer).
  - `package.json`: added `finicon@^1.0.12`.
  - `.claude/skills/apple-design/` installed (project skill).
- **Audit:** every mobile screen walked at 390 × 844, light and dark. 36 findings ([register](./design-system/06-AUDIT-REGISTER.md)):
  - **Critical:** nested buttons on Login; tap targets under 44 px.
  - **High:** one color with many meanings; duplicated polls on Home; instant-commit votes with a red "No"; primary actions out of reach; Case action deep in the page; slow, ghosting route transitions in dev; instant role changes; the "E." truncated Edit button.
  - Text contrast **passes** everywhere measured.
- **Direction:** iOS grouped lists, 17 px system type, a capsule tab bar, large titles, bottom sheets with pinned actions, GPay-style amount-first payments with review and success states, and a dark Membership Card / Fund Card as the signature element. Icons move to `finicon`.
- **Next:** implement per [05-IMPLEMENTATION-PLAN.md](./design-system/05-IMPLEMENTATION-PLAN.md).

---

## Release 2026-12-16 — Admin-Only Voting Results (Unbiased Secret Ballot)
- **Scope:** `src/domain.ts`, `src/screens/Home.tsx`, `src/screens/CaseDetail.tsx`, `src/demoConfig.ts`, `src/screens/Login.tsx`, `src/domain.test.ts`, `docs/*`
- **Privacy & Governance:** Restricted all live and final voting tallies, percentages, turnout metrics, and closed-poll tally history strictly to the `admin` role (`canViewPollResults` + `formatHistoryText`). General members and non-admin roles only see unbiased `Yes` / `No` / `N/A` voting controls, their own recorded choice, and case data/documents so every vote is independent.

---

## Release 2026-12-15 (Update 2) — Admin-Configurable Fund Settings
- **Scope:** `src/types.ts`, `src/domain.ts`, `src/seed.ts`, `src/store.ts`, `src/screens/{Login,Home,Cases,CaseDetail,Members,Me}.tsx`, `src/domain.test.ts`, `docs/*`
- **New Capability:** Added `FundSettings` on `DB` and an Admin-only `updateSettings` reducer action so Admins can edit `Monthly subscription (₹)`, `Active streak (months)`, `Minimum case amount (₹)`, `Maximum case amount (₹)`, and `Poll voting duration (days)` live from **Me → Fund settings** (with bounds validation, `Restore defaults`, and instant recalculation across every screen).
- **Backward Compatibility:** `store.ts` automatically backfills default `settings` on existing browser `localStorage` data without discarding saved state.

---

## Release 2026-12-15 (Update) — Polling Duration Reduced to 3 Days
- **Scope:** `src/domain.ts`, `src/seed.ts`, `src/domain.test.ts`, `README.md`, `docs/*`
- **Domain Changes:** Updated `POLL_DAYS` from `7` to `3` days; adjusted seeded open poll (`c1007`) to open 1 day ago (2 days remaining) so the demo poll stays active on load; strengthened `domain.test.ts` to verify polls stay open at day 2 and auto-close at day 3.
- **UI Copy:** `NewCase` approval banner and case history logs automatically read `POLL_DAYS` (`3 days`).

---

## Release 2026-12-15 — End-to-End UI/UX Audit, Bespoke Imagery & Astryx Purity Pass

### Visual & Media Upgrades
- **Replaced all external Unsplash URLs** with 10 locally bundled silver-gelatin editorial monochrome photographs in `public/images/` (`hero-teachers.jpg`, `banner-community.jpg`, all 7 `cat-*.jpg` category assets, and `handover-moment.jpg`).
- **Added inverse brand monogram** (`public/brand-mark-inverse.svg`) and updated `LogoMark` in `src/ui.tsx` to use static vector `<img>` assets, resolving the final `astryx doctor` purity warning (`raw <svg>`).
- **Seeded realistic case documents & handover proof** in `src/seed.ts` and `src/store.ts`:
  - Category-accurate initial request document names (e.g., `wedding-invitation-estimate.pdf`, `college-fee-demand.pdf`, `flood-damage-assessment.pdf`, `death-certificate.pdf`) instead of `hospital-estimate.pdf` on every category.
  - Bundled `district-handover-nims.jpg` (`/images/handover-moment.jpg`) on completed Case `#1001` so `DocGallery` and `Lightbox` work out of the box, with a safe non-destructive backfill for returning browsers in `src/store.ts`.

### Screen-by-Screen UI/UX Fixes
| Surface | File(s) | Improvements Made |
| :--- | :--- | :--- |
| **AppShell & Nav** | `src/App.tsx`, `src/ui.tsx` | Added scroll restoration on route change; added pending case count `Badge` on desktop `Cases` nav; surfaced signed-in user name + role beside desktop avatar; added pending/dues `StatusDot` indicators on mobile bottom tabs; enforced dark scrim `<MediaTheme mode="dark">` inside `PhotoBanner`; added `isPriority` eager loading for LCP hero banners; improved `DocGallery` captions and photo counts. |
| **Login** | `src/screens/Login.tsx` | Switched to bespoke teacher hero photo (`16/10` ratio to keep demo accounts above the fold on mobile), used inverse monogram on dark scrim, and added clear per-role capability hints on every account row. |
| **Home** | `src/screens/Home.tsx` | Added role greeting subtitle + contextual quick CTA (`Pay ₹...` or `New case`); made Hero 3-stat grid responsive (`minWidth: 96, max: 3`); added visible `x / 12 mo` progress labels & dues highlight on membership card; added per-poll vote state cues (`Voted Yes`, `Needs your vote`, `Your case`) and `All cases` link; made Recent Transactions rows clickable (`isLinked`); removed unused `byId` variable. |
| **Cases & New Case** | `src/screens/Cases.tsx` | Added live tab count badges; added applicant name & category to case rows; added empty-state recovery CTAs; fixed critical dark-on-dark banner contrast bug on `NewCase`; cleared validation errors on input; added multi-error summary `Banner`; synced `Relation` ↔ `Beneficiary name`; added live description character count and approval-flow info `Banner`. |
| **Case Detail** | `src/screens/CaseDetail.tsx` | Made `PollResult` stats (`minWidth: 110, max: 4`) and `VotePanel` buttons (`minWidth: 96, max: 3`) responsive with `aria-pressed`; added semantic poll pass/fail header & progress variant; made applicant name clickable; surfaced management's evidence request note inside a warning `Banner` on `evidence` cases; added semantic `StatusDot` timeline markers to Case History; added field hints and disabled submit guards for missing evidence/handover photos. |
| **Ledger** | `src/screens/Ledger.tsx` | Made Hero 3-stat grid responsive; added full-text search (member, case, month, UTR ref), live match count, and empty-state reset CTA; added semantic green/red directional icons (`ArrowDownLeftIcon` / `ArrowUpRightIcon`) for credits vs disbursements. |
| **Members & PaySheet** | `src/screens/Members.tsx` | Added unpaid dues indicator (`· N due`) in directory rows; added empty-state reset CTA; showed `Member since` to all viewers while keeping phone numbers restricted to officials; framed Treasurer/Admin `Record payment` inside a clear dues card; added date range, hover tooltips, `Before joining` legend item, and non-active progress bar to `MembershipCard`; fixed `PaySheet` to pre-select all due months with `Select all` / `Clear all` toggle and 0-selection submit guard. |
| **Me** | `src/screens/Me.tsx` | Added `Member since` context; replaced disabled `Pay now` button when dues are ₹0 with a positive `Up to date` indicator; separated `Account & demo` controls below a `Divider`. |

### Verification Snapshot
- `npm run build` (`tsc --noEmit && vite build`): **Passed** (0 TypeScript errors, all 10 images + inverse SVG verified in `dist/`).
- `npm test` (`vitest run`): **Passed** (8/8 unit tests in `src/domain.test.ts`).
- `npx astryx doctor --built .`: **Passed** (26 pass, 0 fail; `built-astryx-purity` 100% clean across all 10 JSX files).

---

## Update Entry Template (For Future Changes)

When shipping a new change, append a dated section above this template:

```markdown
## Release YYYY-MM-DD — <Short Title>
- **Scope:** <Screens / modules touched>
- **UI/UX Changes:** <Summary of user-facing changes>
- **Domain / Data Changes:** <Any rule or schema changes>
- **Assets Added/Updated:** <Paths under public/images/ or themes>
- **Verification:** `npm run build` / `npm test` / `npx astryx doctor --built .`
```
