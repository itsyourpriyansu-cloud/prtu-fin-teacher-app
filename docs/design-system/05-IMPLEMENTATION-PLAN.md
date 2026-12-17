# 05 · Implementation plan (for the implementing agent)

> Build order, file by file, with a "done when" for each phase. Read [README.md](./README.md), then 01 → 04, then follow this plan top to bottom. Findings are in [06-AUDIT-REGISTER.md](./06-AUDIT-REGISTER.md).

## Guardrails (read before touching code)

1. **Do not change behaviour.** Leave these files alone: `src/domain.ts`, `src/store.ts`, `src/types.ts`, `src/seed.ts`, `src/demoConfig.ts`, `src/domain.test.ts`. If a spec seems to need a domain change, stop and ask. Every spec here was written against the current rules.
2. **`npm test` must pass unchanged** at the end of every phase.
3. **Astryx rules** (`AGENTS.md`): no raw `<div>`/`<span>`, no raw hex/px in screens, no new `.css` files, icons only via `<Icon>`. Visual rules for a kind of part go in `src/themes/prtu/prtuTheme.ts`. Read props with `npx astryx component <Name>` before using a component.
4. **Mobile first, desktop intact.** Theme token changes (canvas, card, type, palette) also reach desktop. That is intended. Desktop *layout* branches (`isPhone ? … : …`) stay as they are except where a spec merges duplicated branches (New case).
5. **One phase per commit**, message `ui(mobile): <phase>`. Keep the app working after each.
6. **Keep export names** used across files:
   - `LedgerRow` and `TransactionReceiptSheet` (from `Ledger.tsx`; used by Home)
   - `PaySheet`, `ProfileHeader`, `MembershipCard` and `CaseRows` (from `Members.tsx`; used by Home and Me)
   - `ActionSheet`, `MemberAvatar` and `PageTitle` (from `ui.tsx`)
   - `BackLink` (`ui.tsx`) can become a thin wrapper, or be removed once no screen imports it.

## Phase 0: Baseline (30 min)

- `npm run build && npm run preview`. Measure tab-switch latency (F-15) in the production build: `performance.now()` from tap to the new h1. Record it in this file under "Baseline".
- Run the 4 gates (bottom of this file) and record the results.
- Note the counts used in acceptance checks: cases per filter chip, members per segment, ledger rows per filter.

**Done when** the baseline numbers are written below.

> Baseline (measured 2026-12-17, `npm run build && npm run preview` at 390 × 844, `Ravi Kumar` / Admin, fresh seed):
> - Prod tab switch (`performance.now()`, tap → new `h1`, 10 transitions across 2 rounds): **34–313 ms** overall (median **99 ms**); cold round **78–313 ms** (Home→Cases 313 ms, Cases→Ledger 157 ms, Ledger→Members 139 ms, Home→Me 161 ms, Members→Home 78 ms; median **157 ms**); warm round **34–100 ms** (Cases 34 ms, Ledger 66 ms, Members 61 ms, Me 100 ms, Home 97 ms; median **66 ms**).
> - Gates: build **pass** (3.85 s) · test **pass** (12/12) · doctor src **pass** (26 pass, 1 warn `cli-on-path`, 0 fail) · doctor dist **pass** (25 pass, 1 warn `cli-on-path`, 0 fail)
> - Acceptance counts (fresh seed, Ravi Kumar / Admin):
>   - **Cases (12)**: All 12 · Needs me 2 (`#1010`, `#1007`) · In progress 8 · My cases 0 · Closed 4 (2 completed, 1 rejected, 1 no_evidence) · Categories: medical 5, other 2, marriage 1, death 1, education 1, calamity 1, accident 1
>   - **Members (60)**: All 60 · Active 41 · Inactive 19 · Roles: office bearers 6 (admin 1, president 1, secretary 1, treasurer 1, committee 2), member 54
>   - **Ledger (1,201)**: All 1,201 · Paid in (subscription) 1,197 · Paid out (disbursement) 3 · Opening corpus 1 · Modes: UPI 726, Bank transfer 244, IMPS 230, Corpus 1

## Phase 1: Theme tokens (`src/themes/prtu/prtuTheme.ts`)

Per [01-FOUNDATIONS.md](./01-FOUNDATIONS.md):
1. **Palette and tokens** (§3.2): canvas `#F2F2F7`/`#000000`, card `#FFFFFF`/`#1C1C1E`, popover, muted, text primary and secondary, separator, accent fill and text (keep indigo), success/warning/error with **dark values**, signature-card ink. Replaces the warm off-white tokens.
2. **Type** (§4): system font stack for body and heading; mobile sizes base 17 px (1.0625rem), sm 15 px, xs 13 px, 2xs 12 px, 2xl 22 px, 4xl 34 px, 5xl 40 px. Figtree comes from `import "@astryxdesign/theme-neutral/fonts.css"` (`src/astryx-themes.ts:8`) and the neutral theme's font families. Set the prtu font families to the system stack, then drop that import if nothing else needs it. Also update the hard-coded canvas font in `src/ui.tsx:399` (chart labels) to the system stack.
3. **Shape** (§6): radius element 12, container 20, page 28; pills unchanged.
4. **Materials** (§6): **remove** `backdropFilter` and the transparency from `card › variant:default`. Keep glass on `app-shell-header`, but driven by a `data-scrolled` attribute. Add `prefers-reduced-transparency` fallbacks.
5. **Component variants** (add or re-tune):
   - `card › variant:group` (C09)
   - `card › variant:signature` (C05)
   - `card › variant:icon-plate` (C34)
   - `dock-shell` / `dock-tab` / `dock-tab-active` (C02: drop the black gradient tile)
   - `month-tile-*` (C28)
   - `progress-bar` 8 px (C16)
   - `token` color tints for green/orange/red/gray/blue (C15)
   - `text-input › variant:search` and `variant:otp` (C19, C26)
   - `number-input › variant:amount` (C26)
   - `layout-footer › variant:sticky-glass` (C21)
   - `link › variant:section` (C08, 44 px hit)
   - `segmented-control` size lg ≥ 44 (C20)
   - `switch` size (C26)
6. **Icons registry** ([04-ICONS.md §1](./04-ICONS.md#astryx-built-in-icons--finicon-theme-level)): map Astryx semantic icon names to finicon.
7. `npx astryx theme build src/themes/prtu/prtuTheme.ts`.

**Done when**
- Every screen still renders, in both light and dark.
- Contrast pairs in 01 §3.2 are confirmed in the rendered app: run `node .claude/skills/apple-design/scripts/contrast.mjs --fg <hex> --bg <hex>` for each text pair you set.
- No content card is translucent.

## Phase 2: Icons (heroicons → finicon)

- Replace every heroicon import following [04-ICONS.md §3](./04-ICONS.md#3-complete-heroicons--finicon-replacement-table). There are 9 files: `src/App.tsx`, `src/ui.tsx`, `src/screens/{Login,Home,Cases,CaseDetail,Ledger,Members,Me}.tsx`.
- Delete the **color** maps and keep the icon maps:
  - `CATEGORY_COLOR`, `ROLE_COLOR`, `STAGE_COLOR` and `caseStageColor` (`src/ui.tsx`)
  - `MODE_COLOR` (`Ledger.tsx`)
  - the `color` field in `TASK_STYLE` (`Home.tsx`)
  - the colors in `historyEventMeta`, which become 3 tones (`CaseDetail.tsx`)
- Update `docs/DEVELOPMENT_RULES.md §1.3` wording if it still names heroicons (done in this docs pass; check it).
- `npm uninstall @heroicons/react` once `grep -rn "@heroicons" src` is empty.

**Done when**
- `grep -rn "@heroicons" src` returns nothing.
- `grep -rnE 'color="(purple|pink|teal|cyan|yellow)"' src` returns nothing.
- The build passes.

## Phase 3: Shared primitives (`src/ui.tsx`)

Build or rebuild once; every screen benefits. Each item points to its spec in [02-COMPONENTS.md](./02-COMPONENTS.md).

| Order | Primitive | Spec | Notes |
| :---: | :--- | :--- | :--- |
| 1 | `ActionSheet` phone branch | C22 | Cancel leading, centred title, no X, pinned footer, `height="hug"` default. Keep the props API. Add an optional `success` render state (C24) and `review` slot (C23). |
| 2 | `StickyActions` (new) | C21 | `LayoutFooter` with the sticky-glass variant; sits above the tab bar; one or two buttons. |
| 3 | `PageTitle` → nav-bar title | C01 | Phone: large title h1 + IntersectionObserver for the inline title; `action` moves to the nav-bar trailing slot (icon button). |
| 4 | `BackLink` → nav-bar back chevron | C01 | Renders a 44 px `IconButton` (`TradeChevronLeft`) in the nav bar with `label="Back to {label}"`. |
| 5 | `StatusPill` (new; or re-tuned `CaseBadge`) | C15 | Five tones only. Replace `CaseBadge`, `CaseStatus`, `ActiveTag`. |
| 6 | `IconPlate` (new) | C34 | 40 px tinted circle/square + 20 px icon, tones from C15. |
| 7 | `SectionHeader` (new) | C08 | Title + optional 44 px link. |
| 8 | `FundCard` (new, `ui.tsx`), `MembershipCard` (re-skin, `Members.tsx:535`) | C05, C04 | Keep the `MembershipCard` export. The signature card is a new wrapper; the existing month grid (C28) sits below it. Balance hide state in localStorage `prtu-welfare:hide-balance`. |
| 9 | `StatPair` (re-skin `Stat`) | C17 | |
| 10 | `FilterChips` + `FiltersSheet` (new) | C18 | `Carousel` + `ToggleButton`; sheet with `RadioList`s and "Show {n} results". |
| 11 | `LedgerRow` (re-skin) and `TransactionReceiptSheet` | C10, C25 | Same exports. |
| 12 | Case row, member row, task row | C11, C12, C13 | Can live in the screen files if only one screen uses them. |
| 13 | Poll card (replaces `GPayPollCard` and `VotePanel` buttons) | C14 | `RadioList` + "Cast vote". Same `vote` action. Admin-only results. |
| 14 | `TreasuryBento`, `BentoKpiCard`, `MetricTile`, `PhotoBanner` text overlay | – | Remove from phone paths once nothing uses them. Keep for desktop if desktop uses them. |

**Done when**
- Every primitive renders in a scratch route or in place.
- `npx astryx doctor --built .` passes.
- No screen imports a deleted helper.

## Phase 4: Shell (`src/App.tsx`, `src/main.tsx`, `index.html`)

- Nav bar per C01 (drop the logo and theme toggle on phone; bell + 44 px avatar; back on drill-ins).
- Tab bar per C02 (finicon icons, pill selection, labels always, dots unchanged).
- Remove the view transition for tab roots; a short push for drill-ins; reduced motion = none (S00).
- Toasts bottom, above the tab bar, max 1 on phone (C29).
- `index.html`: `viewport-fit=cover`, `theme-color` light/dark.
- Content bottom padding = tab bar + safe area + 16.

**Done when**
- The S00 acceptance checks pass.
- The production tab switch is < 150 ms.

## Phase 5: Screens (in this order)

Each screen's spec, wireframe and acceptance checks are in [03-SCREENS.md](./03-SCREENS.md).

1. **Home** (S03): C03, C05, C06, C13, C14 (one featured poll), C17, C10.
2. **Cases** (S04): nav `+`, C19, C18, C17, C11.
3. **Case detail** (S06 + 8 sheets): sticky role action, C14, C27, ⋯ admin tools, `navigator.share`, sheet copy table.
4. **New case** (S05): merge the phone/desktop branches; category tiles; info first; discard confirm; sticky submit; success.
5. **Ledger** (S07) + **Receipt** (S08): nav export, sticky month headers, infinite load on the same `limit` state, no mode colors.
6. **Members** (S09) + **Add member** sheet.
7. **Member detail** (S10) + **Pay / Record** (S11): Membership Card, icon row, role change review, hug sheet, amount-first.
8. **Me** (S12): settings groups; no "E."; hide the ₹0 due card; fund settings review; demo switcher sheet.
9. **Login / OTP** (S01, S02): one control per row, OTP autofill, copy.
10. **Notifications** (S13 / C33).

**Done when** each screen's acceptance list in 03 is ticked.

## Phase 6: QA

- Run the cross-screen QA matrix at the bottom of [03-SCREENS.md](./03-SCREENS.md#cross-screen-qa-matrix-run-before-calling-the-redesign-done): 320 / 375 / 390 / 430 widths; Extra text; dark; reduced motion and transparency; all 8 demo roles.
- Walk each role's main flow end to end:
  - **Member**: pay dues → vote.
  - **President / Secretary**: approve → sanction.
  - **Treasurer**: record payment → disburse.
  - **Committee**: handover.
  - **Admin**: role change, fund settings, simulate votes, close poll, reset.
- Re-run the audit register: every F-xx row is fixed or explicitly deferred with a reason.
- Update `docs/STATUS.md` (per-screen status) and add a `docs/UPDATES.md` entry.

## Gates (all must pass before delivery)

```powershell
npm run build
```
```powershell
npm test
```
```powershell
npx astryx doctor --built .
```
```powershell
npx astryx doctor --built dist
```

## Out of scope (don't do these)

- Domain, rules, permissions, data model, seed data.
- New features (real SMS, real UPI, Apple Pay/Google Pay buttons, backend).
- Desktop layout redesign.
- A custom font download.

## Deviations

Where a design spec and the existing app code or Astryx v0.7.24 API differed, code behaviour was preserved as required:

1. **Phone C01 top bar (`App.tsx`):** Astryx `TopNav` moves `startContent` and `centerContent` into its mobile drawer below the breakpoint (`npx astryx component TopNav --detail full`). On phones, `Shell` passes a 3-region `HStack` directly into `AppShell topNav` so the leading back button and centered inline collapsed title render reliably in the bar while keeping safe-area insets and `AppShell` glass scroll variants. Desktop continues to use `<TopNav>`.
2. **Closed Astryx theme prop sets (`prtuTheme.ts`):** `Link.color`, `TextInput.size`, and `NumberInput.size` are closed prop sets in Astryx v0.7.24. Instead of custom prop values that trigger theme-build warnings, C08 section links use `Button variant="section-link"`, C19 search fields use `TextInput size="lg"`, and C26 amount fields use `NumberInput size="lg"`.
3. **Me C07 action row (`Me.tsx`, S12):** Omitted the `? Help` tile shown in the S12 wireframe because no Help route or screen exists in the app. The row renders `Pay` (when `dues > 0`), `History` (`#/ledger`), and `Card QR` (toggles QR face on `MemberSignatureCard`).
4. **Login demo accounts (`Login.tsx`, S01):** Each demo row is a single interactive control (fixing F-04) that fills the teacher's mobile number and enters the OTP step with `123456` prefilled, matching the primary S01 build note.
5. **New case relation picker (`Cases.tsx`, S05):** Used vertical `RadioList` for `"Who is it for?"` rather than horizontal because Astryx `RadioList orientation="horizontal"` does not wrap across lines at 390 px / 320 px with 7 relation choices.
6. **Member detail payments (`Members.tsx`, S10):** Added a read-only `Payments` list of up to 5 recent subscription entries from existing `db.ledger` (opening `TransactionReceiptSheet`), matching the S10 wireframe without introducing any new domain logic.
