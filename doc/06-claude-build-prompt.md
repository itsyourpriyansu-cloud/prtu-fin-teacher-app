# Short Master Prompt for Claude — Build PRTU Welfare Mobile App (Vite + Paper MCP)

Copy and paste the prompt below directly into Claude Code in `c:\Users\priyansu\Downloads\App-v2-test`:

---

```markdown
Build the complete **PRTU Welfare: Teachers’ Mutual Welfare Portal** mobile-only web app in this workspace (`Vite + React 19 + TypeScript + motion + @phosphor-icons/react + @dicebear/core + @dicebear/collection + lucide-react + canvas-confetti + qrcode + vitest`). Packages, `public/`, `src/types.ts`, `src/demoConfig.ts`, `src/lib/avatar.ts`, and `src/assetsManifest.ts` are already scaffolded — build everything else cleanly and make the app 100% production-ready end-to-end.

## 1. Sources of Truth (Inspect First)
1. **Connected Penpot Design File (MCP — Primary Complete Source)**: Open the local Penpot file (`New File 1`) containing **4 pages**: `PRTU Welfare · Design System` (4 boards + 33 native tokens + 14 colors + 6 typographies + 8 library components), `01 · Core & Auth Flows (S01–S08b)` (12 screens), `02 · Governance & Payment Sheets (S09–S17)` (10 screens including `S17b`), and `03 · Members, Profile, Admin & Modals (S18–S26b)` (12 screens) — **100% of screens & edge states with Phosphor Bold arrows & icons**.
2. **Connected Paper Design File & Visual Renders (`ui-screens/`)**: Also reference [PRTU Welfare · Paper](https://app.paper.design/file/01MA44ZD1GYF2WTCE1402B94HN/01K4GP58P8JRM8PGBP0586VKYV) and `ui-screens/01`–`15` + `design-system/prtu-welfare-design-system.jpg` for visual craft fidelity.
3. **Specs & Architecture (`doc/`)**:
   - `doc/01-project-understanding-and-rules.md` — all 17 `reduce()` actions, 6 roles, 8 stages, privacy rules, storage keys, 8 demo accounts.
   - `doc/04-design-system.md` & `doc/07-vite-architecture-motion-and-missing-screens.md` — tokens, folder structure, edge states, and `motion/react` choreography.
4. **Open-Source Avatars & Local Visual Assets Ready in `public/`, `src/lib/avatar.ts` & `src/assetsManifest.ts`** (zero external URLs):
   - **Open-Source Avatar Engine (`@dicebear/core` + `@dicebear/collection` · Draftbit `personas`)**: Use `getTeacherAvatar(member.name)` from `src/assetsManifest.ts` (backed by `src/lib/avatar.ts`) or pre-generated SVGs in `/images/avatars/open-source/*.svg` so **all 60+ teachers** render crisp deterministic warm editorial avatars anywhere in the app 100% offline.
   - Brand emblem: `/prtu-logo.svg`
   - Case documentary proofs (`/images/docs/`): `handover-proof.jpg` (Stage 7 handover), `hospital-estimate.svg` (Medical cases), `education-fee-receipt.svg` (Education case), `accident-discharge.svg` (Accident case).

## 2. Strict Design, Icon & UX Rules
- **Phosphor Icons ONLY for All Arrows, Carets & Info/Status Indicators (`@phosphor-icons/react`)**:
  - Use `@phosphor-icons/react` (`weight="bold"` or `weight="regular"`) for **every** arrow, chevron, caret, ledger directional indicator, and info/status badge (`ArrowLeft`, `ArrowRight`, `ArrowDownLeft`, `ArrowUpRight`, `CaretLeft`, `CaretRight`, `CaretDown`, `Info`, `LockSimple`, `SealCheck`, `WarningCircle`, `Lightning`, `UsersThree`, `CurrencyInr`, `Sparkle`, `Backspace`).
  - **NEVER** render raw Unicode arrows (`→`, `↓`, `↗`, `‹`, `›`, `▾`) or crude emoji locks (`🔒`) anywhere in UI chrome, buttons, pills, or rows.
- **Mobile-Only & Light Mode ONLY** (NO dark mode theme switcher, NO desktop sidebar/dashboard). Center a `max-w-[430px]` phone frame on larger screens over `#EEF0F3`.
- **Fonts**: `Satoshi` (Fontshare CDN) for headings/amounts + `Inter` (Google Fonts) with `tabular-nums` for Indian Rupees (`₹11,74,700`). Support **3 Text Scales** (`Standard`, `Large`, `Extra Large`) in Settings.
- **Exact 5 Colors (ZERO generic blue UI)**: `#000505` Dark Black (primary CTAs, headings, Ember Spotlight card, Center Orb, QR Wallet Pass), `#FF7800` Fire Orange (ember glow, fading Admin poll tally bars, active vertical striped Ledger bar, unread dots, pending states, confetti), `#858283` Battleship Gray, `#FA1D2E` Sporty Red, `#01C479` Emerald Green, on `#F6F7F9` canvas / `#FFFFFF` (`24px` radius) cards / `#EFF0F2` soft pearl wells.
- **Fill Every Unfinished Detail Cleanly**: Complete any screen, sheet, guard, empty state, loading micro-state, photo lightbox, or confirmation dialog not explicitly drawn in Paper using the exact same minimal Apple HIG language (Hick's Law, single-stage/single-role bottom sheets, inputs always above CTAs, plain human copy — zero `>= 1` jargon).

## 3. Core Engineering & Demo Data Requirements
- **`src/domain.ts` & `src/domain.test.ts`**: Pure deterministic `reduce(db, actorId, action)` for all 17 actions + derived selectors (`fundBalance`, streaks, grace month, missed gaps, Needs You queue, Notifications). Enforce Self-Case Guard, 1-open-case limit, Active-member (12 continuous mo) gate, Admin-only poll tallies & Simulate Votes (non-Admins see only `"Poll round N closed"`), Officials-only phone/Call visibility, Admin self-role-change lock, optimistic concurrency (`"This case has moved on"`), and append-only ledger. Pass all **12 automated Vitest tests**.
- **`src/seed.ts`**: 60 Telangana teachers across districts, `₹12,50,000` opening corpus, ~3 years of monthly subscriptions, 12 cases (`#1001`–`#1012`) covering every stage/category/outcome, pre-attached local `/images/docs/*` proofs and `/images/avatars/*` portraits, and the 8 demo accounts (OTP `123456`).
- **`src/store.ts`**: Persist with exact `prtu-welfare:*` keys (`v2`, `user`, `text-scale`, `hide-balance`, `notif-read:<id>`, `notif-prefs:<id>`), 30s background `expirePolls`, cross-tab `storage` sync, 640px JPEG canvas compressor with `QuotaExceededError` toast, and CSV ledger export.
- **Signature Interactions (`motion/react`)**: Floating 4+1 Frosted Dock with glowing Center PRTU Ember Orb (opens Quick Actions sheet), swipe-to-dismiss spring sheets, gliding `layoutId` pills, interactive 6-month vertical-striped Ledger chart (tap month to filter), fading Fire Orange Admin tally bars, 4×3 Year Payment Calendar, SVG QR Pass modal, and `#FF7800` + `#01C479` confetti celebration dialogs on **Dues Paid** and **Case Handover Completed**.

## 4. Done Criteria
1. `npm test` passes **12/12** domain tests.
2. `npm run build` succeeds with **0 TypeScript or Vite errors**.
3. Every route, role (all 8 demo accounts), governance stage (`1`–`8`), sheet, celebration, and edge/guard state works seamlessly in the browser.
```
