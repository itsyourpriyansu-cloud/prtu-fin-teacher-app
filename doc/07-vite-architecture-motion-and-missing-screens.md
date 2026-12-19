# PRTU Welfare — Vite Architecture, Missing Screens Spec (16–26+), Motion Choreography & Sequential Build Plan

> **Purpose**: Zero-ambiguity engineering blueprint covering every remaining screen (`16`–`26`), all hidden edge/empty/role states, exact Vite + React 19 + Motion folder architecture, per-component animation physics, and the exact step-by-step build sequence for Claude.

---

## 1. Exact Vite Project Folder Architecture

Keep existing design folders (`doc/`, `design-system/`, `ui-screens/`) untouched at root. Scaffold the Vite app alongside them:

```text
App-v2-test/
├── index.html                        # Loads Satoshi (Fontshare) + Inter (Google Fonts), viewport-fit=cover
├── package.json                      # react 19, vite 8, typescript, motion, @phosphor-icons/react, @dicebear/core, @dicebear/collection, lucide-react, canvas-confetti, qrcode, vitest
├── vite.config.ts                    # React plugin, clean @ alias, dist static output, Vitest config
├── vercel.json                       # SPA fallback excluding /assets/, /images/, logos; 1y cache; security headers
├── public/
│   ├── prtu-logo.svg                 # Dark Obsidian #000505 + Fire Orange #FF7800 PRTU shield-spark mark
│   └── images/
│       ├── avatars/open-source/      # 14 pre-generated DiceBear Personas open-source SVG avatars
│       └── docs/                     # handover-proof.jpg, hospital-estimate.svg, education-fee-receipt.svg, accident-discharge.svg
└── src/
    ├── lib/avatar.ts                 # Deterministic local open-source DiceBear Personas avatar generator (60+ teachers)
    ├── assetsManifest.ts             # Typed manifest of all verified local images + open-source avatar helper + Phosphor rules
    ├── main.tsx                      # Mounts App with <MotionConfig reducedMotion="user">
    ├── App.tsx                       # Hash router (#/), Splash gate, Auth gate, Mobile Shell, Floating 4+1 Dock, Global Sheets/Dialogs/Toasts
    ├── styles/
    │   ├── tokens.css                # Exact #000505, #FF7800, #858283, #FA1D2E, #01C479 (Light Mode Only) + 3 Text Scales
    │   └── global.css                # Tabular numerals, glass blur helpers, safe-area insets, custom scrollbar hide
    ├── types.ts                      # Strict interfaces for DB, 6 Roles, 8 Stages, 17 Actions, UI overlays
    ├── demoConfig.ts                 # 8 exact demo accounts, OTP 123456, Indian mobile normalizer, Indian Rupee formatter
    ├── domain.ts                     # Pure deterministic reduce(db, actorId, action) + derived selectors (balance, streaks, tasks, notifications)
    ├── domain.test.ts                # All 12 mandatory automated Vitest rule tests
    ├── seed.ts                       # 60 Telangana teachers, ₹12,50,000 corpus, ~3 yrs subscriptions, 12 cases (#1001–#1012)
    ├── store.ts                      # React store/context, localStorage v2 persistence, cross-tab storage sync, 30s expirePolls, 640px JPEG resizer, CSV exporter
    ├── motion.ts                     # Centralized Apple HIG spring presets, sheet drag physics, stagger variants, confetti launcher
    ├── components/
    │   ├── MobileFrame.tsx           # 430px centered phone shell on larger viewports over #EEF0F3
    │   ├── FloatingDock.tsx          # 4+1 Frosted Dock (Home, Cases, Glowing Center PRTU Ember Orb, Ledger, Me)
    │   ├── TopHeader.tsx             # Spacious Apple header (40pt circular back/action buttons — zero text collisions)
    │   ├── SegmentedPills.tsx        # Shared-element layoutId="#000505" gliding active capsule filter bar
    │   ├── BottomSheet.tsx           # Swipe-to-dismiss native iOS spring sheet (drag="y", scrim blur, focus trap)
    │   ├── StripedCashflowChart.tsx  # Ref-14 vertical fine-striped 6-month chart with glowing Fire Orange active bar
    │   ├── OrangeTallyBars.tsx       # Ref-8 fading left-to-right Fire Orange horizontal bars over tick-ruler lines
    │   ├── MonthCalendarGrid.tsx     # 4×3 Year Payment Matrix (Paid #01C479, Grace #FF7800, Gap #FA1D2E, Pre-join/Future muted)
    │   ├── TeacherAvatar.tsx         # Circular teacher portrait with optional active emerald / inactive orange status dot
    │   ├── PhotoLightbox.tsx         # Pinch/tap full-screen document & handover photo viewer
    │   ├── ToastStack.tsx            # Floating glass toasts (Success, Storage Guard, Always-shown Error)
    │   └── AnimatedRupee.tsx         # Smooth tabular count-up + privacy mask blur toggle (₹11,74,700 ↔ ₹ ••••••)
    ├── screens/
    │   ├── SplashScreen.tsx          # Screen 01
    │   ├── SignInMobileScreen.tsx    # Screen 02
    │   ├── SignInOtpScreen.tsx       # Screen 03
    │   ├── HomeScreen.tsx            # Screen 04
    │   ├── NotificationsScreen.tsx   # Screen 05
    │   ├── CasesListScreen.tsx       # Screen 06
    │   ├── RaiseCaseScreen.tsx       # Screen 07
    │   ├── CaseDetailScreen.tsx      # Screen 08
    │   ├── OpenLedgerScreen.tsx      # Screen 15
    │   ├── MembersListScreen.tsx     # Screen 18
    │   ├── MemberDetailScreen.tsx    # Screen 19
    │   ├── ProfileScreen.tsx         # Screen 20
    │   ├── SettingsScreen.tsx        # Screen 21
    │   ├── ManagementHubScreen.tsx   # Screen 22 (Queue + Admin Roles)
    │   └── AdminFundSettingsScreen.tsx # Screen 23
    ├── sheets/
    │   ├── QuickOrbActionSheet.tsx   # Triggered by Center PRTU Ember Orb (Pay Dues, Raise Case, Vote, Members, Queue)
    │   ├── Stage1ApprovalSheet.tsx   # Screen 09 (Pres/Sec — Approve or Reject w/ mandatory reason)
    │   ├── Stage3ReviewSheet.tsx     # Screen 10 (Mgmt — Request Evidence or Close · No Evidence)
    │   ├── Stage4EvidenceSheet.tsx   # Screen 11 (Applicant — Committee note + >=1 doc + note → Poll N+1)
    │   ├── Stage5SanctionSheet.tsx   # Screen 12 (Pres & Sec — Dual Co-Sanction w/ portraits + concurrency guard)
    │   ├── Stage6DisburseSheet.tsx   # Screen 13 (Treasurer — Focal ₹ amount, balance check, mode, UTR >=4)
    │   ├── Stage7HandoverSheet.tsx   # Screen 14 (Committee — Handover photo + notes → Completed)
    │   ├── TransactionReceiptSheet.tsx # Screen 16 (Verified receipt + Copy Ref / Done)
    │   ├── PayDuesSheet.tsx          # Screen 17 (Self-pay or Treas/Admin recording)
    │   └── AddMemberSheet.tsx        # Screen 18b (Admin Add New Member w/ auto current joining month)
    └── dialogs/
        ├── PaymentCelebrationDialog.tsx  # Screen 24 (Dues Paid! 🎉 Confetti + Streak update)
        ├── HandoverCelebrationDialog.tsx # Screen 25 (Case Completed! 🎉 Confetti + Handover photo seal)
        ├── MembershipQrModal.tsx         # Screen 26a (Obsidian + Fire Orange Apple Wallet SVG QR Pass)
        └── ConfirmDialog.tsx             # Screen 26b (Reset Demo Data, Sign Out, Close Poll Early confirmations)
```

---

## 2. Complete Blueprint of All Remaining & Hidden Screens (16–26 + Edge States)

Every screen below MUST follow the exact visual system of `ui-screens/01`–`15` (`#F6F7F9` canvas, `#FFFFFF` cards `24px` radius, `#000505` primary CTAs, `#FF7800` Fire Orange accents, `#858283` secondary text, `#01C479` Emerald, `#FA1D2E` Sporty Red, Satoshi + Inter tabular numerals):

### Core Remaining Screens (`16`–`26`)
1. **`16` Verified Transaction Receipt Sheet (`TransactionReceiptSheet.tsx`)**
   - Top drag handle, centered Emerald verified circle (`#01C479` soft fill) + `#LED-XXXX · Verified`.
   - Tightly positioned hero amount: Emerald `+₹100` (subscription/opening) or Dark Black `-₹45,000` (disbursement) + quiet subtitle (`Monthly Subscription · Dec 2026` or `Case #1005 Disbursement`).
   - Recessed `#F6F7F9` key-value card (hairline dividers): Member, District & ID, Case `#` (if payout), Date & Time, Payment Mode, UTR/Reference (tabular bold), Recorded By.
   - Footer dual capsule pair: Soft Pearl `#EFF0F2` `Copy Ref` (copies & shows subtle `"Copied ✓"` morph) + Solid Dark Black `#000505` `Done`.
   - Quiet bottom line: `"Permanent open ledger record."`.

2. **`17` Pay / Record Monthly Dues Sheet (`PayDuesSheet.tsx`)**
   - Works in two modes: **Self-Pay** (`"Pay Monthly Dues"`) and **Official Recording** (`"Record Dues · Arjun Varma"` for Treasurer/Admin).
   - Multi-select unpaid month rows from `joiningMonth` to current month (sorted oldest first):
     - Missed Gap rows show subtle Sporty Red `#FA1D2E` dot (`"Missed · Restores streak"`).
     - Current Grace Month shows subtle Fire Orange `#FF7800` dot (`"Grace month · Due"`).
   - 2×2 payment mode capsules:
     - Self-pay: `UPI (GPay / PhonePe)`, `NetBanking / IMPS`, `Bank Transfer`.
     - Official recording: `UPI`, `Bank Transfer`, `Cash · District Receipt`.
   - Optional Receipt / UTR reference input (`#EFF0F2`).
   - Sticky total bar: `"N months selected"` + bold tabular `₹Total` + full-width `#000505` `"Pay ₹Total"` CTA → on success closes sheet & triggers **Screen 24 Payment Celebration Dialog 🎉**!

3. **`18` Members Directory (`MembersListScreen.tsx`) & `18b` Add Member Sheet (`AddMemberSheet.tsx`)**
   - Top header: Circular `←` (if navigated from Home/Profile) or title `Members` + Admin-only `#000505` `+ Add` pill.
   - Clean white search pill (searches name, school, district, role, and phone for Officials only).
   - Gliding `#000505` filter pills: `All (60)`, `Active (48)`, `Inactive (12)`, `Officials`.
   - Clean grouped white list rows: `TeacherAvatar` (circular portrait + emerald/orange dot), Satoshi Bold Name, single quiet subtitle (`Role · District · N mo`), right circular `#EFF0F2` quick buttons:
     - `[📞]` Call button (`tel:` link) — **STRICTLY hidden for regular `Member` role**.
     - `[₹]` Record Dues button — **STRICTLY visible for `Treasurer` & `Admin` only**.
   - **Add Member Sheet (Admin only)**: Full Name, 10-Digit Mobile (normalized), School Name, Telangana District dropdown (all 33 districts), Role picker, calm info strip `"Joining month automatically set to current month (YYYY-MM)"`, `#000505` `"Add Member"` CTA.

4. **`19` Member Detail & 12-Month Payment Calendar (`MemberDetailScreen.tsx`)**
   - Centered circular portrait (`72pt`), Satoshi bold Name, quiet subtitle (`School · District · ID · Since YYYY-MM`), Emerald `Active · N mo` or Fire Orange `N / 12 mo · Inactive` pill.
   - Clean 3-stat card (`₹Total Paid` | `N mo Streak` | `₹Due`).
   - Role-gated action row: Pearl `Call Member` (Officials), `#000505` `Record Dues` (Treasurer/Admin), and clean inline Admin `Role` dropdown (disabled with lock icon `"Cannot change own role"` when viewing own profile).
   - **Interactive Year Payment Calendar (`MonthCalendarGrid.tsx`)**: Year switcher (`‹ 2024 · 2025 · 2026 ›`), 4×3 clean rounded month tiles:
     - `Paid`: Soft emerald fill + `#01C479` check (tapping opens that month's Receipt Sheet!).
     - `Grace / Due`: Fire Orange `#FF7800` border + `"Due"` (tapping opens Pay Dues pre-selected!).
     - `Missed Gap`: Sporty Red `#FA1D2E` dashed border + `"Missed"` (tapping opens Pay Dues pre-selected!).
     - `Pre-join` / `Future`: Soft muted `#F6F7F9`, non-interactive.
   - **Member's Cases** section below (clean rows or calm empty state `"No cases raised yet"`).

5. **`20` Profile (`ProfileScreen.tsx` — `#/me`)**
   - Top header: Bold Satoshi `"Profile"` + circular white Settings Gear `⚙` button (`#/me/settings`).
   - Centered circular teacher portrait (`Sunitha Sharma`), bold Satoshi name, quiet subtitle (`M007 · ZPHS Gajwel, Siddipet`), emerald `Active · 24 mo` badge.
   - Sleek **Dark Obsidian `#000505` Mini PRTU Membership Strip** with warm Fire Orange `#FF7800` right glow (`"PRTU Membership Card · Tap for QR pass"` → opens **Screen 26a Membership QR Modal**).
   - Clean stacked white account list cards (exact Ref-15 luxury list rhythm):
     - `Payment History & Dues` (shows Fire Orange `"Dec due · ₹100"` or Emerald `"All paid ✓"`)
     - `My Raised Cases` (count + latest stage)
     - `Members Directory` (`60 teachers · 48 active`)
     - `Management Queue` *(Officials only — badge count of pending items)*
     - `Roles & Officials` *(Admin only)*
     - `Fund Settings` *(Admin only)*
     - `App Settings` (`Theme, Text size & Alerts`)

6. **`21` App Settings & Preferences (`SettingsScreen.tsx` — `#/me/settings`)** *(Light Mode Only — Dark Mode is not needed)*
   - **Text Size**: Gliding `#000505` segmented bar (`Standard`, `Large`, `Extra Large`) + live specimen card (`"Fund Balance ₹11,74,700 · Active Member"`) — instant root scale update persisted to `prtu-welfare:text-scale`.
   - **Notifications**: 4 clean toggle switches (`Polls`, `Dues`, `Cases`, `Pop-up messages` with quiet note `"Important error messages always appear"`), persisted per user.
   - **Account & Demo**: Signed-in mobile card + dual button pair (`Sign Out` Pearl + `Reset Demo Data` Sporty Red opening Confirm Dialog).

7. **`22` Management Queue & Admin Roles Hub (`ManagementHubScreen.tsx`)**
   - Clean `#000505` segmented switch (`Governance Queue` | `Roles & Officials` [Admin tab]).
   - **Queue Tab (Officials)**: Filters (`All`, `Approval`, `Review`, `Sanction`, `Disburse`, `Handover`); clean stage-coded white cards with teacher portraits, ₹ amount, and direct 1-tap action CTA launching the exact single-stage sheet (`09`–`14`)! Automatically excludes own cases with quiet footer note.
   - **Roles Tab (Admin only)**: Compact 3-stat strip (`Office Bearers: 2`, `Treasurer: 1`, `Committee: 2`), Officials list with teacher portraits & inline role dropdowns, self-lock on Admin (`Admin 🔒 Cannot change own role`), search to promote active members.

8. **`23` Admin Fund Settings (`AdminFundSettingsScreen.tsx`)**
   - Top header: `←`, `"Fund Settings"`, dark `"Admin"` lock pill.
   - Quiet warm Fire Orange info pill: `"Changes apply immediately to new payments, cases, and polls."`.
   - Clean white card with 5 tabular numeric rows & real-time range validation:
     - Monthly subscription (`₹10 – ₹10,000`, default `100`)
     - Continuous months to become active (`1 – 36`, default `12`)
     - Minimum case amount (`₹100 – ₹10,00,000`, default `1,000`)
     - Maximum case amount (`min – ₹50,00,000`, default `1,00,000`)
     - Poll duration (`1 – 30 days`, default `3`)
   - Live active policy summary strip + full-width `#000505` `"Save Fund Settings"` CTA + `"Restore defaults"` link.

9. **`24` Celebration Dialog — Payment Done 🎉 (`PaymentCelebrationDialog.tsx`)**
   - Triggered automatically after successful `pay` action (self or official recording).
   - Fires a tasteful 1.2s `canvas-confetti` burst in `#FF7800` Fire Orange, `#01C479` Emerald, and `#000505`.
   - Centered pure-white elevated modal (`28px` corners) with spring-popping Emerald checkmark badge (`scale: 0 → 1.1 → 1`), Satoshi bold `"Dues Paid! 🎉"`, subtitle `"₹200 recorded to Open Ledger"`, live streak status pill (`"Active · 24-month streak ✓"` or `"Streak restored!"`), and dual capsules (`View Receipt` Pearl + `Done` `#000505`).

10. **`25` Celebration Dialog — Case Completed / Handover Done 🎉 (`HandoverCelebrationDialog.tsx`)**
    - Triggered automatically after Stage 7 Committee Handover closes a case.
    - Fires festive Fire Orange + Emerald confetti burst, shows the uploaded handover proof thumbnail with an animated Emerald verified seal, Satoshi bold `"Case #1007 Completed! 🎉"`, `"₹45,000 delivered and verified"`, and dual capsules (`Share Update` Pearl + `Back to Cases` `#000505`).

11. **`26` Membership QR Pass Modal (`MembershipQrModal.tsx`) & Confirmation Dialogs (`ConfirmDialog.tsx`)**
    - **QR Pass Modal**: Dark Obsidian `#000505` rounded `28px` Apple Wallet card with subtle Fire Orange `#FF7800` diagonal specular shimmer, member portrait, `Sunitha Sharma · M007 · Active 24 mo`, pure white rounded center tile holding a real crisp generated SVG QR code encoding member metadata, school & district footer, and `Close` / `Download Pass` actions.
    - **Confirm Dialog**: Clean iOS-style centered white modal for destructive or irreversible actions (`Reset Demo Data`, `Close Poll Early`, `Reject Case`, `Close · No Evidence`) with clear plain-language copy and `#FA1D2E` / `#000505` + `#EFF0F2` capsule pair.

### Critical Edge, Empty & Role-Guard States (Must Be Handled Everywhere!)
- **Inactive Member (e.g., Arjun Varma · 5 mo)**:
  - `Raise Case` button shows calm soft lock explanation: *"Complete 7 more continuous paid months to raise a case."*
  - Voting booth on `Case Detail` replaces active vote pills with calm progress card: *"Active membership (12 continuous months) required to vote — you're at 5 months."*
- **Already Has 1 Open Case**: `Raise Case` clearly links to the existing open case (*"You already have Case #1009 open — view case ›"*).
- **Self-Case Guard**: Any official viewing their own case sees a clean muted card (*"You cannot approve, vote, sanction, disburse, or hand over your own case."*).
- **Non-Admin Closed Poll**: Shows ONLY `"Poll round N closed"` — ZERO vote counts, ZERO percentages, ZERO Simulate button!
- **Optimistic Concurrency Guard**: If state changed before an official confirms action, shows persistent Sporty Red toast `"This case has moved on"` and refreshes smoothly.
- **Storage Full Guard**: If `localStorage.setItem` throws `QuotaExceededError`, catches cleanly and displays persistent warning toast `"Device storage is full — remove older photos or reset demo data."`.
- **Empty States**: Clean minimal centered icon + 1-line calm copy when search returns 0 results, when "Needs You" is all caught up (*"You're all caught up"*), or when a member has 0 cases.

---

## 3. Complete Motion & Interaction Choreography (`src/motion.ts`)

Wrap the entire app in `<MotionConfig reducedMotion="user">` so accessibility is native.

| Interaction / Screen | Exact Motion Choreography |
| :--- | :--- |
| **01 Splash → App** | Obsidian crest breathes gently (`scale 0.94 → 1.0`, Fire Orange glow pulse) while thin `#FF7800` bar fills over `1.1s`, then cross-fades + subtle `scale 1.04` lift into Sign In or Home. |
| **Route Transitions** | Root tab switches (`Home ↔ Cases ↔ Ledger ↔ Members ↔ Me`): crisp `0.18s` opacity crossfade (`y: 6 → 0`). Push drill-ins (`Cases → Case Detail`, `Profile → Settings`): iOS horizontal slide (`x: 24 → 0`, `iosSpring`). |
| **Floating 4+1 Dock** | Active icon springs smoothly (`y: -1.5`, crisp `#000505` fill); **Center Glowing PRTU Ember Orb** compresses tactilely (`scale: 0.90`) with warm `#FF7800` halo pulse on press and opens a spring radial/sheet Quick Actions menu. |
| **Segmented Pills** | Shared-element `layoutId` solid `#000505` capsule glides fluidly across `All / Actions / Updates`, `All / Needs me / Voting / Closed`, `Approve / Reject`, `Standard / Large / XL`. |
| **All Bottom Sheets (`09–17`, `18b`)** | Rise with `iosSpring` (`stiffness: 420, damping: 34, mass: 0.85`) over `rgba(0,5,5,0.42)` blurred backdrop; interactive `drag="y"` swipe-down dismissal with rubberband top resistance (`dragElastic={{ top: 0.06, bottom: 0.35 }}`). |
| **Balance Privacy Eye** | Smooth `filter: blur(8px)` + opacity morph (`₹11,74,700` ↔ `₹ ••••••`) + animated tabular count-up (`useSpring` / `requestAnimationFrame`) whenever dues are paid or payouts disbursed. |
| **OTP 6-Box Flow** | Auto-focus next box on digit, auto-back on Backspace, multi-digit paste splits across all 6 boxes, glowing `#FF7800` active ring follows focused box, spring horizontal shake (`x: [0, -8, 8, -6, 6, 0]`) on wrong code. |
| **Voting & Admin Tally** | Tapping `Yes / No / N/A` snaps `#000505` fill with checkmark pop (`scale: 0.6 → 1`); Admin `Simulate Votes` animates the horizontal fading `#FF7800` bar widths smoothly with spring easing + animated percentage counter. |
| **Ledger Striped Chart** | Six vertical striped bars grow from `scaleY: 0 → 1` with `0.04s` stagger on mount; tapping any month smoothly shifts the glowing Fire Orange `#FF7800` stripe highlight and animates filtered ledger rows with `<AnimatePresence mode="popLayout">`. |
| **Payment Calendar** | Paying a Missed Gap month animates the tile border from dashed `#FA1D2E` → solid `#01C479` checkmark pop and smoothly advances the Streak progress bar! |
| **Celebrations (`24–25`)** | Centered spring pop (`scale: 0.86 → 1`) + 1.2s `#FF7800` & `#01C479` confetti burst + animated SVG checkmark stroke draw (`pathLength: 0 → 1`). |
| **QR Wallet Pass (`26`)** | 3D perspective entrance (`rotateX: 10 → 0, scale: 0.92 → 1`) + subtle repeating diagonal Fire Orange specular light glint across the obsidian card. |
| **Toasts (`ToastStack`)** | Slide down from top safe-area with `iosSpring`, swipe-up to dismiss, auto-close in `3.2s` (errors stay `5s` and ALWAYS render even when pop-up messages toggle is OFF). |

---

## 4. Exact Sequential Build Order for Claude (Execute In Order!)

1. **Step 1 — Vite Scaffold & Tokens**: Initialize Vite + React 19 + TypeScript + `motion` + `lucide-react` + `canvas-confetti` + `vitest`; configure `index.html` (Satoshi + Inter), `vite.config.ts`, `vercel.json`, `src/styles/tokens.css` (exact 5 colors, Light Mode only, 3 Text Scales), and `src/motion.ts`.
2. **Step 2 — Pure Domain Engine & Tests FIRST**: Build `src/types.ts`, `src/demoConfig.ts`, `src/domain.ts` (all 17 actions + derived selectors), `src/seed.ts` (60 teachers, ₹12,50,000 corpus, 12 cases), and `src/domain.test.ts` (all 12 tests). Run `npm test` and confirm **12/12 passing** before building UI!
3. **Step 3 — Store, Persistence & Media Helpers**: Build `src/store.ts` (localStorage v2, cross-tab sync, 30s `expirePolls`, 640px JPEG resizer + quota guard, CSV export, theme/text-scale/hide-balance/notif-read/notif-prefs persistence).
4. **Step 4 — Core UI Primitives & Mobile Shell**: Build `MobileFrame`, `FloatingDock` (4+1 Ember Orb), `TopHeader`, `SegmentedPills`, `BottomSheet`, `TeacherAvatar`, `AnimatedRupee`, `ToastStack`, `PhotoLightbox`, `StripedCashflowChart`, `OrangeTallyBars`, `MonthCalendarGrid`.
5. **Step 5 — Auth & Core Screens (`01`–`08`, `15`)**: Build Splash (`01`), Sign In (`02`), OTP (`03`), Home (`04`), Notifications (`05`), Cases List (`06`), Raise Case (`07`), Case Detail & Voting (`08`), Open Ledger (`15`).
6. **Step 6 — All Single-Stage Governance & Payment Sheets (`09`–`14`, `16`–`17`, `18b`)**: Build Stage 1 Approval (`09`), Stage 3 Review (`10`), Stage 4 Evidence (`11`), Stage 5 Co-Sanction (`12`), Stage 6 Disbursement (`13`), Stage 7 Handover (`14`), Transaction Receipt (`16`), Pay/Record Dues (`17`), Add Member (`18b`), and Center Orb Quick Action Sheet.
7. **Step 7 — Members, Profile, Settings, Management & Celebrations (`18`–`26`)**: Build Members (`18`), Member Detail (`19`), Profile (`20`), Settings (`21`), Management Queue & Roles Hub (`22`), Admin Fund Settings (`23`), Payment Celebration (`24`), Handover Celebration (`25`), QR Pass Modal & Confirm Dialogs (`26`).
8. **Step 8 — Full Verification & Polish**: Run `npm test` (12/12 pass) and `npm run build` (0 TS/Vite errors); verify every role (Admin, President, Secretary, Treasurer, Committee, Active Member, Inactive Member), 3 text scales (Light Mode), cross-tab sync, and CSV export in live Vite dev server.
