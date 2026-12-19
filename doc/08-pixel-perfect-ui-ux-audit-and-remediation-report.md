# PRTU Welfare — Pixel-Perfect UI/UX, Responsive & Completeness Audit Report

> **Audit Scope**: End-to-end screen-by-screen pixel-perfect UI/UX critique, multi-device mobile responsiveness audit (`320px`–`430px` portrait, short `568px`–`667px` heights, landscape phones, `Standard`/`Large`/`Extra Large` accessibility text scales), design-system fidelity check, privacy/permission governance audit, and code completeness review of the React/Vite app in `src/` against the master specifications (`doc/01`–`doc/07`, `design-system/prtu-welfare-design-system.jpg`).
> **Audit Date**: 19 December 2026
> **Baseline Verification**: `npm test` passes **12/12** domain unit tests (`src/domain.test.ts`); `npm run build` succeeds with 0 TypeScript errors (1 Vite chunk-size warning: `573.17 kB`).
> **Status**: **All 4 Remediation Phases Implemented & Verified (19 Dec 2026).** `npm test` passes **12/12** domain tests (including Admin `closePoll` guard), `npm run build` succeeds with **0 TypeScript errors & 0 Vite warnings** (main chunk reduced from `573 kB` → `184.8 kB`), and **0 raw Unicode UI glyphs** remain across `src/**/*.tsx`.

---

## 1. Executive Summary & Audit Scorecard

The domain state machine (`src/domain.ts`) and deterministic 60-teacher seed (`src/seed.ts`) are clean, well-tested, and faithfully implement the 8-stage welfare lifecycle. However, from a **pixel-perfect UI/UX, mobile responsiveness, accessibility, and design-system craft** standpoint, the current implementation has **critical regressions, unfinished features, dead design assets, and widespread fixed-pixel responsive breakages**—especially on the compact Android phones (`360×640` / `360×740`) and iPhone SE (`375×667`) devices that Telangana government school teachers predominantly use, as well as under the app's own `Large (1.125×)` and `Extra Large (1.25×)` text scales.

### Overall Scorecard

| Audit Dimension | Score | Verdict | Key Headline Findings |
| :--- | :---: | :---: | :--- |
| **1. Privacy & Governance Compliance** | **6.5 / 10** | 🔴 Critical Bugs | Stage 5 Co-Sanction sheet leaks poll vote count (`(${t.yes} Yes)`) to President/Secretary; Admin allowed to close polls early (contradicts spec matrix); regular Members see Management Queue in Profile & Quick Orb. |
| **2. Visual & Design-System Fidelity** | **6.0 / 10** | 🔴 Major Gaps | Loads `Plus Jakarta Sans` instead of `Satoshi`; renders flat initials instead of the 60+ open-source DiceBear/photo teacher portraits already bundled in `src/assetsManifest.ts` & `public/images/avatars/`; solid `#fff` dock instead of frosted glass; missing Ledger `"Active"` bar badge. |
| **3. Multi-Device Mobile Responsiveness** | **5.5 / 10** | 🔴 22 Breakages | Splash screen uses hardcoded `top: 238/280/398` (overlaps on short phones); OTP forces native OS keyboard **over** a fake HTML keypad; modals lack `max-height`/`overflow-y` (clip off iPhone SE); landscape phones trigger desktop `40px` bezel + `54px` top gap; 22 fixed-px widths/heights overflow at `320px–360px` or `1.25×` XL scale. |
| **4. Typography & WCAG AA Contrast** | **5.0 / 10** | 🔴 Fails AA | Body copy drops to `12.5px`, subtitles to `11.5px`, micro-labels to `9–10.5px`; `--emerald` (`#01C479`) on `#FFF` is **2.22:1** contrast; `--orange` (`#FF7800`) on `#FFF` is **2.96:1**; `--gray` (`#858283`) on `#F6F7F9` is **3.53:1**; inconsistent `tabular-nums`. |
| **5. Feature & Spec Completeness** | **7.0 / 10** | 🟠 Unfinished | Missing Ledger search & period filter; missing Cases category filter & sort; missing Admin Role switcher & paid-month receipt tap on Member Detail; S16 Receipt built as modal instead of bottom sheet; `Rupee` counter doesn't count up; `ledgerFilter` sheet stub never built. |
| **6. Iconography & Copy Craft** | **6.5 / 10** | 🟠 Spec Violations | 24+ raw Unicode glyphs (`→`, `✓`, `✕`, `●`, `★`) in UI chrome despite strict Phosphor rule; 18 hand-rolled inline SVGs in `ui.tsx`; `lucide-react` installed in `package.json` but 100% unused. |
| **7. Motion, Physics & A11y** | **6.5 / 10** | 🟠 Incomplete | Missing `<MotionConfig reducedMotion="user">` in `main.tsx`; missing `Escape` close on `ModalShell`; zero focus trapping in sheets/modals; layout-thrashing `height`/`width` animations on charts & tally bars; root tabs slide horizontally instead of crossfading; missing `:active` press scale on buttons. |
| **8. Domain Engine & Build Hygiene** | **9.0 / 10** | 🟢 Strong Core | 12/12 Vitest tests pass; clean TypeScript compilation; but 573 kB unsplit main JS bundle and 28+ unused dead asset/source files. |

---

## 2. P0 Critical Blockers (Must Fix First)

These issues break core product rules, privacy guarantees, or basic usability on real phones:

1. **CRITICAL PRIVACY VIOLATION — Vote Tally Leaked to President & Secretary (`src/sheets/Sheets.tsx:266`)**
   - **Found**: `SanctionBody` renders `{m.name} · {c.title} · Poll Passed{t ? \` (${t.yes} Yes)\` : ''}`.
   - **Rule Violated**: Non-Negotiable Principle #2 (`doc/01`): *"Aggregate vote tallies and poll results are visible strictly to the Admin."* Neither President nor Secretary may ever see vote counts.
   - **Fix**: Remove `tally(p)` and `(${t.yes} Yes)` completely from `SanctionBody`. Show only `{m.name} · {c.title} · Poll Passed` (or gate count strictly to `canSeeTally(me.role)` if ever viewed by Admin).

2. **CRITICAL MOBILE UX BREAKAGE — Double Keypad Collision on OTP Screen (`src/screens/Auth.tsx:135, 169, 189-198`)**
   - **Found**: `Otp` calls `input.current?.focus()` on mount for a hidden `<input inputMode="numeric">`, **and simultaneously** renders a 260px hardcoded HTML fake numeric keypad at the bottom of the screen.
   - **Impact on Real Phones**: On iOS Safari and Android Chrome, focusing an `inputMode="numeric"` input pops open the native OS keyboard on top of the fake HTML keypad, crushing the viewport so the OTP boxes and `Verify & Enter` CTA disappear off-screen.
   - **Fix**: On touch/mobile devices (`pointer: coarse`), **do not render the fake HTML keypad**—rely cleanly on the native OS numeric keyboard with `autoComplete="one-time-code"` (enabling native SMS autofill on iOS/Android) and `sticky`/flex-anchored CTA above the visual viewport. Keep the visual keypad strictly optional or desktop-preview-only (`@media (hover: hover) and (pointer: fine)`), and never focus the hidden input if the custom keypad is active.

3. **CRITICAL MOBILE VIEWPORT CLIPPING — Modals Unscrollable & Clipped on Short Phones (`src/styles/global.css:213`, `src/dialogs/Modals.tsx`)**
   - **Found**: `.modal` uses `position: absolute; left: 24px; right: 24px; top: 50%;` with `y: '-50%'` and **no `max-height` and no `overflow-y: auto`**.
   - **Impact**: On iPhone SE (`375×667`), compact Android (`360×640`), or any phone at `Large`/`Extra Large` text scale, `QrPass` (~540px), `Receipt` (~530px), `Completed` (~510px), and `DuesPaid` (~470px) clip past the top and bottom edges of the screen, making the `Done` / `Close` buttons untappable.
   - **Fix**: Add `max-height: calc(100dvh - env(safe-area-inset-top) - env(safe-area-inset-bottom) - 32px); overflow-y: auto; overscroll-behavior: contain;` (or wrap inside a centered scroll overlay container), and convert S16 Receipt into a swipe-to-dismiss `BottomSheet` as designed.

4. **CRITICAL LAYOUT COLLISION — Splash Screen Hardcoded Absolute Coordinates (`src/screens/Auth.tsx:10-24`)**
   - **Found**: Uses `top: 238`, `top: 280`, `top: 398`, `bottom: 120`, `bottom: 88`.
   - **Impact**: On short screens (`568px`–`640px` height) or split-screen/landscape, the subtitle (`top: 398` + ~70px height) collides directly with the loading bar (`bottom: 120`); on tall screens (`932px`), the emblem floats awkwardly high.
   - **Fix**: Replace all absolute pixel offsets with a responsive `display: flex; flex-direction: column; align-items: center; justify-content: space-between;` full-height container using safe-area padding.

5. **CRITICAL RESPONSIVE BUG — Landscape Mobile Triggers Desktop Phone Bezel (`src/styles/global.css:54-65`)**
   - **Found**: `@media (min-width: 480px)` applies `border-radius: 40px; max-width: 430px;` AND disables the `@media (max-width: 479px)` safe-area top padding—re-enabling the `54px` fake status-bar top padding!
   - **Impact**: Rotating any mobile phone to landscape (`667×375`, `852×393`) triggers the desktop preview frame with a 40px rounded border and 54px dead top margin inside a 375px-tall viewport.
   - **Fix**: Gate desktop bezel framing on `@media (min-width: 480px) and (min-height: 640px) and (hover: hover)` and keep safe-area insets active on all touch devices (`@media (pointer: coarse)`).

6. **CRITICAL PERMISSION MISMATCH — Admin Allowed to Close Poll Early (`src/domain.ts:292`, `src/screens/CaseDetail.tsx:72`)**
   - **Found**: Both `CaseDetail.tsx` (`isOfficeBearer(me.role) || admin`) and `domain.ts` (`!isOfficeBearer(actor.role) && actor.role !== 'Admin'`) allow Admin to close polls early.
   - **Rule Violated**: `doc/01` Section 3 Capability Matrix explicitly specifies: `Stage 2: Close poll early` → `Admin: ❌ | President: ✅ | Secretary: ✅`.
   - **Fix**: Confirm whether Admin should strictly match `doc/01` (President/Secretary only) and restrict both `domain.ts:292` and `CaseDetail.tsx:72` to `isOfficeBearer(role)`.

7. **CRITICAL ACCESSIBILITY GAP — `<MotionConfig reducedMotion="user">` Missing (`src/main.tsx:1-13`)**
   - **Found**: `global.css:234` disables CSS transitions under `prefers-reduced-motion: reduce`, but `motion/react` JS springs ignore CSS `transition-duration`. `App` is not wrapped in `<MotionConfig reducedMotion="user">`.
   - **Fix**: Wrap `<App />` in `<MotionConfig reducedMotion="user">` in `src/main.tsx`.

---

## 3. Global Design System, Typography, Color Contrast & Asset Audit

### 3.1 Wrong Display Font Family (`Plus Jakarta Sans` vs `Satoshi`)
- **Files**: `index.html:12`, `src/styles/global.css:26`
- **Issue**: Both `doc/04-design-system.md`, `doc/06-claude-build-prompt.md`, `doc/07`, and `design-system/prtu-welfare-design-system.jpg` specify **Satoshi Variable / Satoshi** (Fontshare CDN) as the signature display/heading/rupee font paired with **Inter**. Claude substituted `Plus Jakarta Sans`, which noticeably alters the geometric luxury-fintech feel of hero rupees (`₹11,74,700`) and Satoshi headings.
- **Fix**: Load Satoshi via Fontshare CDN (`https://api.fontshare.com/v2/css?f[]=satoshi@400,500,700,900&display=swap`) in `index.html` and set `--fh: 'Satoshi', 'Plus Jakarta Sans', -apple-system, sans-serif;`. Add `font-synthesis: none;` on `html` to prevent faux bold rendering (`type-no-font-synthesis`).

### 3.2 Complete Disconnection of Teacher Portraits & Open-Source Avatar Engine
- **Files**: `src/ui.tsx:97-112`, `src/assetsManifest.ts` *(unused)*, `src/lib/avatar.ts` *(unused)*, `public/images/avatars/` *(25 unused files)*
- **Issue**: `Avatar` in `src/ui.tsx` renders flat 2-letter monogram circles (`SS`, `RK`, `AV`) instead of the warm circular teacher portraits shown throughout `design-system/prtu-welfare-design-system.jpg` and explicitly mandated in `doc/04` ("Personification & Human Trust") and `doc/06` ("Use `getTeacherAvatar(member.name)` from `src/assetsManifest.ts` ... so all 60+ teachers render crisp deterministic warm editorial avatars").
- **Fix**: Wire `Avatar` in `src/ui.tsx` to render `<img src={...} alt={m.name} />` resolving from `PHOTO_AVATARS` / `OPEN_SOURCE_AVATARS` / `getTeacherAvatar(m.name)` with monogram fallback on `onError`, crisp `object-fit: cover`, and consistent white inner ring + emerald/orange status dot.

### 3.3 Typography Size Floor & WCAG AA Contrast Failures
| Token / Element | Current Value | Spec (`doc/04`) | Contrast Ratio | Issue & Pixel-Perfect Fix |
| :--- | :---: | :---: | :---: | :--- |
| **Body copy** (`CaseDetail`, `Sheets`, `Modals`) | `1.2rem–1.25rem` (`12–12.5px`) | `14.5px / 21px` | — | Too small for comfortable teacher readability on mobile. Raise body prose to `1.4rem` (`14px`) with `line-height: 1.48`. |
| **Subtitles** (`.sub`) | `1.15rem` (`11.5px`) | `13px / 18px` | **3.53:1** on `#F6F7F9` | Fails WCAG AA (`4.5:1`). Raise `.sub` to `1.25rem` (`12.5px–13px`) and darken muted body text token to `--gray-text: #636163` (`6.0:1` on `#FFF`, `5.6:1` on `#F6F7F9`) while keeping `#858283` for decorative/inactive icons. |
| **Micro-labels** (`.label`, chart, QR labels) | `0.9rem–1.05rem` (`9–10.5px`) | `11.5px / 14px` | **3.53:1** | `9px–10px` is illegible on compact Android screens. Floor all micro-labels at `1.1rem` (`11px`) with `--gray-text`. |
| **Emerald text** (`--emerald: #01C479` on `#FFF`) | Used in `LedgerRow`, `Cases`, `CaseDetail`, `Sheets`, `Profile`, `Management` | `#01C479` fill / darker text | **2.22:1** 🔴 | Severe contrast failure in daylight! Use `--emerald-text: #007A4B` (`5.3:1` on `#FFF`, `4.6:1` on `#E8F9F1`) for **all** green text & check labels; reserve `#01C479` strictly for icons, dots, and solid fills. |
| **Orange text** (`--orange: #FF7800` on `#FFF`) | Used in `.link`, `parts.tsx`, `Auth`, `Cases`, `Members` | `#FF7800` accent | **2.96:1** 🔴 | Fails AA for small text. Use `--orange-text: #C25500` (`4.65:1` on `#FFF`) or `--orange-dark: #9C4500` for small orange text links/status labels; keep `#FF7800` for icons, ember glows, chart bars, and dots. |
| **Tabular numerals** | `.num` applied inconsistently | All amounts, `#IDs`, dates, timers | — | Add `font-variant-numeric: tabular-nums;` directly to `.amt`, `.h-hero`, countdowns, OTP boxes, and stats so numbers never jitter when updated. |

### 3.4 Phosphor Iconography Violations & Dead Dependencies
- **Raw Unicode Glyphs Violating `doc/06`** (24+ occurrences across 9 files):
  - `src/screens/Cases.tsx:123` — `'Pay dues to stay on track →'` (explicitly banned raw `→` arrow!).
  - `src/parts.tsx:55-69` — `'● Approval'`, `'● Voting'`, `'● Review'`, `'● Evidence'`, `'● Sanction'`, `'● Disburse'`, `'✓ Handover'`, `'✓ Closed'`, `'✕ Rejected'`, `'✕ Closed'`.
  - `src/dialogs/Modals.tsx:57, 103, 107` — `'✓ Active...'`, `'● 5 / 12 mo'`, `'✓ Handover Sealed'`, `'★ Stage 8 of 8'`.
  - `src/screens/CaseDetail.tsx:140, 295, 316` — `'✓ Yes'`, `'✓ Passed'`, `'✕ Not passed'`, `'✓ Approved...'`, `'● Your approval'`, `'● Pending'`.
  - `src/screens/Members.tsx:138, 186-188` — `'✓ Active'`, `'● Inactive'`, `'✓ Paid'`, `'● Gap'`, `'● Due'`.
  - `src/screens/Profile.tsx:49` — `'✓ Active'`, `'● Inactive'`.
  - `src/screens/Cases.tsx:213, 252, 268` — `'✓ Active'`, `'Within balance ✓'`, `'✓'`.
  - `src/screens/Management.tsx:256` — `'Valid ✓'`.
  - `src/sheets/Sheets.tsx:119, 281, 327, 335, 407` — `'✓ Approve for Poll'`, `'✓ Approved'`, `'● Pending'`, `'✓ Covered by...'`, `'Valid ✓'`, `'✓ Photo Ready'`.
  - `src/screens/Ledger.tsx:55` — raw `'+ Record'` / `'+ Pay'` text instead of `<Plus>` icon (inconsistent with `Cases.tsx` and `Members.tsx`).
- **Icon Architecture**: `src/ui.tsx:11-75` hand-rolls 18 custom inline SVG components while `lucide-react` sits unused in `package.json` and `@phosphor-icons/react` is only partially used. Standardize all arrows/carets/status indicators on `@phosphor-icons/react` (`Check`, `X`, `SealCheck`, `Star`, `ArrowRight`, `Circle`, etc.), use crisp CSS dots (`<span>` circles) instead of Unicode `●`, and remove unused `lucide-react`.

### 3.5 Motion, Physics & Accessibility Craft (`userinterface-wiki` + `doc/07`)
- **Missing `<MotionConfig reducedMotion="user">`** (`src/main.tsx`).
- **Wrong Route Transition Physics** (`src/App.tsx:54-60`): Root tab switches (`Home ↔ Cases ↔ Ledger ↔ Me`) perform a horizontal push slide (`x: 18 → 0`) instead of a crisp `180ms` fade/lift (`y: 6 → 0`), and back navigation slides forward instead of backward.
- **Unfinished `Rupee` Animated Counter** (`src/ui.tsx:346-352`): Comment claims `"Rupee figure that counts to its new value"`—actually just mounts a `motion.span` with `y: 6 → 0`. Also lacks the `filter: blur(8px)` privacy morph when toggling `hideBalance`.
- **Layout-Thrashing Animations**:
  - `src/screens/Ledger.tsx:85`: Animates CSS `height` on 54 stripe elements (`6 × 9`) instead of GPU-composited `scaleY` (`transformOrigin: 'bottom'`).
  - `src/screens/CaseDetail.tsx:251`, `Cases.tsx:115`, `CaseDetail.tsx:235`: Animate CSS `width` instead of `scaleX` (`transformOrigin: 'left'`).
- **Missing `:active` Tactile Press Feedback** (`physics-active-state`): `.cta`, `.btn`, `.pill-btn`, `.icon-btn`, `.filter`, `.list-row` have zero `:active { transform: scale(0.97); }` press response (only a few buttons use `motion.button whileTap`).
- **Missing Focus Trap & `Escape` Handling**:
  - `ModalShell` (`src/ui.tsx:253-269`) does NOT listen for `Escape` key (unlike `BottomSheet`).
  - Neither `BottomSheet` nor `ModalShell` traps focus or restores focus to the trigger element on close.
- **ToastStack Missing Swipe-Up Dismiss** (`src/ui.tsx:332-344`): Spec (`doc/07`) calls for swipe-up dismiss and `5s` error / `3.2s` info durations (currently `4.2s` / `3s`, no drag/tap dismiss).
- **Bottom Sheet Scrim Missing Backdrop Blur** (`src/styles/global.css:205`): `.scrim` has flat `rgba(0, 5, 5, 0.4)` without `backdrop-filter: blur(4px)`.
- **Floating Dock Missing Frosted Glass** (`src/styles/global.css:192`): `.dock` is opaque `#fff` instead of `rgba(255, 255, 255, 0.88)` + `backdrop-filter: blur(20px)`.
- **Concentric Border Radius Inconsistency** (`visual-concentric-radius`): `.card` uses `22px` (spec `24px`), inner boxes inside `16px–18px` padded cards use `16px` or `18px` instead of concentric `8px–12px` (`outer - padding`).

---

## 4. Multi-Device Mobile Responsiveness & Text-Scale Stress Matrix

### 4.1 Device Viewport Coverage & Breakage Matrix

| Device Class | Viewport (CSS px) | Critical Issues Found in Current Code |
| :--- | :---: | :--- |
| **Ultra-Narrow Phone** (iPhone SE 1st / JioPhone / Budget Android) | `320 × 568` | Splash text overlaps loading bar; SignIn 3 trust chips overflow; Home 4 Quick Actions (`4×76px=304px`) overflow `280px` width; Ledger 6 striped bars (`6×44px=264px`) overflow `256px` card; Ledger filter bar pushes `Mode ▾` off-screen; Modals clip top & bottom; Management Seg tabs overlap. |
| **Compact Android** (Most common Indian teacher Android tier) | `360 × 640` / `360 × 740` | Modals (`QrPass`, `Receipt`, `Completed`) clip at `640px` height; SignIn 3 trust chips clip at `Large`/`XL`; Ledger `Mode ▾` collides with `.filters` negative margin; OTP fake keypad + native OS keyboard completely obscure screen; Stage 5 signer row crushes names at `Large`/`XL`. |
| **iPhone SE (2nd/3rd Gen)** | `375 × 667` | Splash screen cramped; `QrPass` & `Receipt` modals overflow height at `Large`/`XL`; `ModeGrid` `'UPI (GPay / PhonePe)'` wraps inside `44px` height; `SignIn` `paddingTop: 60` wastes top space. |
| **Modern Standard iOS** (iPhone 14/15/16 Pro) | `390 × 844` / `393 × 852` | Bottom content on Dock screens (`padding-bottom: 120px`) sits behind the protruding Ember Orb (`112px + 22px = 134px` with 34px Home Indicator); Home Ember glow `left: 195` slightly off-center; CaseDetail title truncates to 1 line. |
| **Large Mobile** (Pixel / Galaxy Ultra / iPhone Pro Max) | `412 × 915` / `430 × 932` | Home Ember glow `left: 195` stops mid-card instead of hugging right edge; `431px–479px` intermediate widths (e.g. Fold/Ultra zoom) show raw unbordered grey margins beside `.frame`. |
| **Landscape Mobile** (Any phone rotated) | `667 × 375` / `852 × 393` | `@media (min-width: 480px)` wrongly triggers desktop `40px` rounded bezel + `54px` top status-bar gap, destroying usable viewport height. |
| **Desktop Preview** | `1280 × 800`+ | `.frame` renders cleanly, but `100dvh` lacks `100vh` fallback for older browsers; `Auth` OTP displays fake keypad while also focusing hidden input. |

### 4.2 All 22 Fixed-Pixel Responsive & Text-Scale (`1.125×` / `1.25×`) Breakages

Because `html[data-scale='extra-large']` scales `1rem` from `10px` to `12.5px` (**+25%**), every fixed `width`/`height` in pixels breaks when text grows:

| # | File & Line | Hardcoded Constraint | Breakage Mode (`320–360px` or `Large`/`XL` scale) | Exact Fix |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `src/screens/Auth.tsx:10-24` | `top: 238/280/398`, `bottom: 120/88` | Overlap on `<=640px` height; off-center on `932px` | Flex column layout with `justify-content: space-between` + `min-height: 100%` |
| 2 | `src/screens/Auth.tsx:58` | Inline `paddingTop: 60` | Overrides `@media (max-width: 479px)` safe-area rule | Remove inline `paddingTop` (use `.screen` CSS rule) |
| 3 | `src/screens/Auth.tsx:86-90` | 3 trust chips `flex: 1` + `white-space: nowrap` | `"Democratic Voting"` overflows at `320–360px` & `XL` | Use `flex-wrap: wrap; justify-content: center` with `flex: 0 1 auto` |
| 4 | `src/screens/Auth.tsx:103` | Role chip `width: 56; padding: 0` | `"Active"` / `"Treas"` touches/clips edges at `XL` | Replace with `minWidth: 56; padding: 0 10px; width: auto` |
| 5 | `src/screens/Home.tsx:58` | Ember radial glow `left: 195` | Misaligned on `320px` (clipped) and `430px` (shifted left) | Anchor to `right: -40; top: -24; left: auto` |
| 6 | `src/screens/Home.tsx:90-100` | Quick Actions `width: 76` × 4 + `nowrap` | `304px > 280px` on `320px`; `"Record Pay"` overflows at `XL` | Use CSS Grid `grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px;` and allow 2-line wrap or shorter label |
| 7 | `src/screens/Notifications.tsx:109` | Action pill `height: 30; width: 56` | `"Review"` / `"Record"` clips at `Large`/`XL`; undersized tap target | Use `minWidth: 64; minHeight: 36; padding: 0 14px; width: auto` + `::after` hit-slop |
| 8 | `src/screens/Cases.tsx:188` | `#1013` chip `width: 62` | Cramped at `XL` or 5-digit case numbers | Use `minWidth: 58; padding: 0 12px; width: auto` |
| 9 | `src/screens/CaseDetail.tsx:104` | `applicant.name · c.title` with `.ellipsis` | Case title brutally truncated on mobile detail screen | Separate `c.title` onto its own full multi-line heading (`text-wrap: balance`) |
| 10 | `src/screens/CaseDetail.tsx:249, 274` | Tally label `width: 70`, ruler `marginLeft: 82` | `"Yes · 100%"` (~82px at `XL`) overlaps orange bar | Use CSS Grid `grid-template-columns: minmax(76px, auto) 1fr` so ruler aligns automatically |
| 11 | `src/screens/Ledger.tsx:55` | `+ Record` pill `width: 86` | `"+ Record"` overflows `86px` at `XL` | Remove fixed `width`; use `padding: 0 14px; white-space: nowrap` |
| 12 | `src/screens/Ledger.tsx:78-96` | 6 chart bars & labels `width: 44` | `264px > 256px` on `320px` phone (overflows card!) | Use `flex: 1; max-width: 48px;` and `gap: 2px` responsive stripe widths |
| 13 | `src/screens/Ledger.tsx:100-108` | `<Filters />` (`margin: 0 -16px`) beside `Mode ▾` (`marginLeft: -8`) | `Mode ▾` gets clipped off right edge on `320–375px` & `XL` | Put `Mode ▾` inside the horizontal `.filters` strip or give `.filters` `flex: 1; min-width: 0; margin: 0;` |
| 14 | `src/screens/Members.tsx:142` | 3-stat card `height: 66` | Crowds/clips vertically at `XL` | Use `minHeight: 66; height: auto; padding: 12px 0` |
| 15 | `src/screens/Members.tsx:199` | Calendar tiles `height: 56` in 4-col grid | `"Pre-join"` / `"✓ Paid"` wraps/overflows on `320px` at `XL` | Use `minHeight: 58; height: auto; padding: 8px 2px` + compact `'—'` / icon+short text |
| 16 | `src/screens/Profile.tsx:55` | Mini QR strip `height: 64` | Title + subtitle wrap/clip at `XL` | Use `minHeight: 64; height: auto; padding: 12px 16px 12px 14px` |
| 17 | `src/screens/Management.tsx:28-36` | `.seg` `"Governance Queue (5)"` vs `"Roles & Officials"` | Text overlaps between tabs at `320–360px` and `Large`/`XL` | Shorten tab labels to `"Queue (5)"` / `"Roles"` or allow responsive font/padding + `overflow: hidden; text-overflow: ellipsis` |
| 18 | `src/screens/Management.tsx:77-81` | Queue action pills `width: 98` | `"Handover"` / `"Sign (1/2)"` overflows at `XL` | Use `minWidth: 88; padding: 0 14px; width: auto` |
| 19 | `src/screens/Management.tsx:101` | `RolePill` dropdown `width: 108` | `"Committee"` + caret overflows at `Large`/`XL` | Use `minWidth: 108; width: auto; gap: 6px` |
| 20 | `src/sheets/Sheets.tsx:25, 57, 277, 419` | Fixed heights: `ApplicantStrip` (`68`), `Photos` row (`46` + `overflow: hidden`), `Sanction` signer (`74` + chip `minWidth: 112`), `Dues` row (`60`) | Vertical clipping at `XL` and severe name crushing in `Sanction` on `320–360px` | Replace all `height` with `minHeight` + vertical padding; allow `Sanction` chip `width: auto; minWidth: 0; padding: 0 10px` |
| 21 | `src/sheets/Sheets.tsx:339` | `ModeGrid` `height: 44` in `1fr 1fr` grid | `'UPI (GPay / PhonePe)'` wraps to 2 lines & clips on `320–375px` and `XL` | Use `minHeight: 44; height: auto; padding: 10px 12px; line-height: 1.2` (or full-width row for long label) |
| 22 | `src/styles/global.css:60-66, 192, 213` | `.screen` `padding-bottom: 120px` vs Dock+Orb `134px` on iOS; `.modal` no `max-height` | Last list items hidden under Ember Orb on iOS; Modals clip off top/bottom on `640–667px` heights | Set `.screen { padding-bottom: calc(140px + env(safe-area-inset-bottom)); }` and `.modal { max-height: calc(100dvh - 32px - env(safe-area-inset-top) - env(safe-area-inset-bottom)); overflow-y: auto; }` |

### 4.3 Touch Target Audit (Apple HIG 44×44 pt Minimum)

| Element | File & Line | Current Hit Area | Violation & Fix |
| :--- | :--- | :---: | :--- |
| Calendar Year `‹` / `›` buttons | `src/screens/Members.tsx:167-169` | **`24 × 24 px`** 🔴 | Severely undersized. Expand to `36 × 36 px` with `-4px` `::after` hit-slop (`44 × 44 px`). |
| Directory Call `[📞]` & Record `[₹]` buttons | `src/screens/Members.tsx:74-83` | **`34 × 34 px`** 🔴 | Uses `.circle` instead of `.icon-btn.sm`, losing `-5px` hit-slop; adjacent buttons risk mis-taps. Add `position: relative` + `-5px` hit-slop and increase gap to `10px`. |
| TopBar Back & Action `.icon-btn` | `src/styles/global.css:97` | `40 × 40 px` 🟡 | Add `::after { content: ''; position: absolute; inset: -2px; }` for full `44 × 44 px` target. |
| Home Balance `+` Quick Circle | `src/screens/Home.tsx:85` | `40 × 40 px` 🟡 | Add `-2px` `::after` hit-slop or size `44 × 44 px`. |
| Inline text actions (`Change number`, `Resend code`, `Open Ledger ›`, `#1007`, `Remove`, `Pay dues →`) | `Auth.tsx:150,180`, `Home.tsx:103`, `Cases.tsx:120,271`, `Management.tsx:66`, `Sheets.tsx:62` | **`~16–20 px` tall** 🔴 | Add `min-height: 36px` or `padding: 8px 4px; margin: -8px -4px` so thumb taps register reliably. |

---

## 5. Screen-by-Screen Pixel-Perfect Audit (`S01`–`S26b`)

### S01 · Splash Screen (`src/screens/Auth.tsx:9-26`) — 🔴 Broken on Short Viewports
- **Missing / Wrong**:
  - Uses hardcoded absolute `top: 238 / 280 / 398` and `bottom: 120 / 88` — breaks on `568px–640px` heights and looks unbalanced on `932px` heights.
  - Missing gentle crest breathing animation (`scale 0.94 → 1.0` + subtle Fire Orange halo pulse from `doc/07`).
  - `App.tsx:41` runs a `1300ms` splash timer on EVERY reload even for returning signed-in users (feels slow on repeat visits; `900ms–1100ms` or skip on instant resume is snappier).
- **Pixel-Perfect Fix**: Convert to centered flex column (`padding: max(48px, env(safe-area-inset-top)) 24px max(40px, env(safe-area-inset-bottom))`), animate ember glow gently, and ensure crisp Satoshi wordmark.

### S02 · Sign In — Mobile Entry (`src/screens/Auth.tsx:30-110`) — 🟠 Responsive & Visual Gaps
- **Missing / Wrong**:
  - Inline `style={{ paddingTop: 60 }}` overrides `@media (max-width: 479px)` safe-area inset rule.
  - 3 trust pills (`Open Ledger`, `Democratic Voting`, `Dual Sanction`) drop the 4th trust pillar (`Handover Proof` from `doc/02`) AND overflow horizontally on `320px–360px` / `XL` scale.
  - Demo accounts render monogram circles instead of warm teacher portraits (`PHOTO_AVATARS` / `OPEN_SOURCE_AVATARS`).
  - Demo role chip fixed `width: 56px` clips at `XL` scale.
  - Mobile input strips leading `+91` or `0` on `onChange` (`replace(/\D/g, '').slice(0, 10)`) — if a teacher pastes `+91 98480 00007`, `.slice(0, 10)` slices it to **`9198480000`** (CORRUPTING THEIR NUMBER!) even though `normalizeMobile()` was designed to accept `+91` and leading `0`!! **Real functional bug!**
- **Pixel-Perfect Fix**: Run `normalizeMobile` smartly on paste/input (strip leading `91` when length > 10 or leading `0` when length === 11 before slicing to 10); remove inline `paddingTop`; allow trust pills to wrap cleanly; render teacher portraits; make role chip fluid width.

### S03 · Sign In — 6-Digit OTP (`src/screens/Auth.tsx:114-219`) — 🔴 Critical Mobile Keypad Bug
- **Missing / Wrong**:
  - Focuses `<input inputMode="numeric">` while simultaneously displaying a hardcoded fake HTML keypad → **double keyboard collision** on iOS/Android.
  - Hardcoded vertical spacers (`marginTop: 36 / 22 / 24`) push the CTA off-screen on `640px–667px` heights.
  - `Change number` and `Resend code` text buttons have tiny vertical hit targets (~16px).
  - Wrong-code error leaves the 6 invalid digits stuck in the boxes instead of clearing or letting user immediately retype cleanly.
- **Pixel-Perfect Fix**: Hide fake HTML keypad on coarse-pointer mobile devices (or remove it completely and rely on native OS numeric keyboard + `autoComplete="one-time-code"` + clean interactive digit boxes); use fluid vertical spacing; expand tap targets on `Change number` / `Resend code`.

### S04 · Home (`src/screens/Home.tsx:15-115`) — 🟠 Visual, Responsive & Unread-Dot Gaps
- **Missing / Wrong**:
  - Header avatar shows initials instead of Sunitha Sharma's teacher portrait.
  - **Unread Bell Dot out of sync (`Home.tsx:26`)**: Only checks `tasks` without filtering by `prefs` and completely ignores unread `updates`! If a user has unread case updates or muted a topic in Settings, the bell dot disagrees with `Notifications`.
  - **Dark Ember Spotlight Card (`Home.tsx:58`)**: Glow uses hardcoded `left: 195` (misaligned on `320px` and `430px`); missing `whileTap` tactile scale; when a user has 0 tasks ("All caught up"), the spotlight vanishes abruptly instead of showing a calm emerald/pearl "All caught up" reassurance or featured poll.
  - **Pearlescent Balance Card (`Home.tsx:71-88`)**:
    - `Rupee` does not count up or apply `blur(8px)` hide-balance morph.
    - Green chip shows gross `+{inr(flows.inflow)}` rather than net monthly change (`flows.inflow - flows.outflow`) or clearly labeled `"This mo"`.
    - Top-right `+` button (`40×40`) needs 44px hit area.
  - **4 Quick Actions (`Home.tsx:90-100`)**: Fixed `width: 76` × 4 overflows `320px` screens and `"Record Pay"` overflows at `XL` scale.
  - **Recent Activity (`Home.tsx:109`)**: Tapping a row navigates away to `/ledger?r=${e.id}` instead of opening the S16 Verified Receipt Sheet directly over Home! Also shows only 3 rows instead of 4 (`doc/02`).
  - **Bottom Clearance**: Last card sits behind the floating Ember Orb on iPhones with Home Indicator.
- **Pixel-Perfect Fix**: Align unread badge with `Notifications` logic (`prefs` + tasks + updates); anchor Ember glow to `right: -32px`; switch Quick Actions to 4-column CSS grid; open Receipt sheet directly from Home rows; wire teacher portraits; add `blur(8px)` privacy transition + real count-up animation.

### S04c · Center PRTU Ember Orb & Quick Actions Sheet (`src/screens/Home.tsx:117-187`, `src/ui.tsx:271-289`) — 🟠 Role Leak & Polish
- **Missing / Wrong**:
  - **Role Leak (`Home.tsx:161`)**: `"Management Queue"` is shown to regular `Member` accounts (`Sunitha Sharma`, `Arjun Varma`) even though they have zero governance permissions (`doc/07`: role-aware!).
  - **Floating Dock (`global.css:192-203`)**: Solid `#fff` instead of frosted translucent glass (`rgba(255,255,255,0.88)` + `backdrop-filter: blur(20px)`); Center Orb lacks subtle orange border ring & ambient ember aura from `design-system/prtu-welfare-design-system.jpg`; `.orb-label` gets cramped at `XL` scale; active tab icon lacks fill/lift motion.
  - Sheet item rows have fixed `height: 54` (clips at `XL` scale).
- **Pixel-Perfect Fix**: Gate `"Management Queue"` in `OrbSheet` to `isOfficial(me.role)`; make Dock frosted glass with refined Orb aura; use `minHeight: 56; padding: 10px 14px 10px 10px` on `OrbSheet` rows.

### S05 · Notifications (`src/screens/Notifications.tsx`) — 🟠 Touch Targets & Architecture Drift
- **Missing / Wrong**:
  - Action `pill-btn` has fixed `height: 30; width: 56` → clips `"Review"`/`"Record"` at `Large`/`XL` scale and fails 44pt tap target.
  - Duplicates domain logic (`updatesFor`) instead of using/enhancing `notificationsFor()` in `src/domain.ts` (leaving `notificationsFor` dead code).
  - Clicking an action item marks only that item read—good—but clicking an `Update` row for a ledger receipt navigates to `/ledger?r=...` instead of opening the Receipt sheet directly or cleanly returning.
  - `Updates` filter pill has no count badge unlike `Actions (N)`.
- **Pixel-Perfect Fix**: Make CTA pill `width: auto; minWidth: 64; minHeight: 36; padding: 0 14px`; unify unread calculation into a shared selector used by both `Home` bell badge and `Notifications`; open Receipt sheet directly for dues updates.

### S06 · Cases List (`src/screens/Cases.tsx:10-89`) — 🟠 Missing Filters & Unicode Violations
- **Missing / Wrong**:
  - **Missing Category filter & Sort control** (`doc/02`: `Category: All ▾` + `Sort: Newest ▾`) — teachers cannot filter by `Medical` / `Education` / `Accident` or sort by `Closing soon` / `Highest amount`.
  - **Missing `'My cases'` filter** (`'Needs me'` conflates actionable cases with user's own open case, hiding user's closed cases).
  - `parts.tsx:55-69` (`CaseRow`) renders raw Unicode `●`, `✓`, `✕` and low-contrast `--orange` / `--emerald` text on white.
  - `Cases.tsx:50`: Clicking `+ Raise` when user already has an open case silently jumps to the open case without explanation; clicking locked `Raise` navigates to `/cases/new` (actually fine since it shows `InactiveGuard`, though tooltip/feedback is even clearer).
  - `Cases.tsx:123`: Raw Unicode arrow `'Pay dues to stay on track →'` violates Phosphor rule.
- **Pixel-Perfect Fix**: Add compact `Category` & `Sort` filter pills; replace raw Unicode glyphs with Phosphor icons / CSS status dots + AA-compliant text colors; replace `→` with `<ArrowRight size={13} weight="bold" />`.

### S07 · Raise a New Case (`src/screens/Cases.tsx:147-284`) — 🟡 Missing Counters & Fragile Layout
- **Missing / Wrong**:
  - **Missing live character counters** on Case Title (`min 5 chars`) and Hardship Details (`min 20 chars`) (`doc/02`).
  - Category `<Filters />` inside `.card` uses `<div style={{ margin: '0 -2px 18px' }}>` to offset `.filters { margin: 0 -16px }` against `padding: 18px` — fragile coupling that causes clipping if card padding changes.
  - Header `#1013` chip has fixed `width: 62`.
  - `Beneficiary` + `Relation` 2-column row (`flex: 1.26` / `flex: 1`) gets tight at `320px` or `XL` scale (especially with validation errors).
  - Uploaded supporting docs cannot be tapped to preview in `PhotoLightbox` before submitting, and use raw `✓` glyph + tiny `Remove` text button.
  - `Within balance ✓` uses low-contrast `--emerald` (`2.22:1`) and raw `✓`.
- **Pixel-Perfect Fix**: Add live character counters (`title.trim().length/60`, `desc.trim().length/500`); make Beneficiary/Relation stack below `350px` or `XL`; enable thumbnail preview tap; replace `✓` with `<Check>` + `--emerald-text`; add `min-height: 36px` to `Remove`.

### S08 · Case Detail & Voting (`src/screens/CaseDetail.tsx`) — 🔴 Critical Title Truncation, Permission & Contrast Bugs
- **Missing / Wrong**:
  - **Severe UX Bug (`CaseDetail.tsx:104`)**: `{applicant.name} · {c.title}` is forced onto a single `.ellipsis` line — on mobile, teachers **cannot read the full case title** on the Case Detail screen itself!
  - **Permission Mismatch (`CaseDetail.tsx:72`)**: Shows `Close Poll Early & Advance` to Admin (conflicts with `doc/01` capability matrix).
  - **Admin Tally Overflow (`CaseDetail.tsx:249, 274`)**: Fixed `width: 70` label collides with progress bar at `XL` scale; hardcoded `marginLeft: 82` tick ruler misaligns; animates CSS `width` instead of `scaleX`; `0%` bars vanish instead of showing a clean subtle cap.
  - **Missing Document Filter Chips** (`All`, `Request`, `Evidence`, `Handover`) (`doc/02`) and no filenames shown under thumbnails.
  - **Non-clickable Payout Reference (`CaseDetail.tsx:177-179`)**: Payout card doesn't let users tap to open the verified Ledger Receipt (`c.payout.ledgerId`).
  - **Raw Unicode & Low Contrast**: `'✓ Yes'`, `'✓ Passed'`, `'✕ Not passed'`, `'✓ Approved'`, `'● Your approval'`, `'● Pending'`, and low-contrast `--emerald` text.
  - **Closed Poll Admin View (`ClosedTallies`)**: Plain text row instead of clean visual tally bars.
- **Pixel-Perfect Fix**: Give `c.title` its own multi-line `h-card` heading above/below applicant portrait; fix Tally with CSS grid + GPU `scaleX`; make Payout card open the Verified Receipt; add document filter pills + filenames; replace all raw Unicode glyphs with Phosphor icons.

### S09 · Stage 1 Approval Sheet (`src/sheets/Sheets.tsx:73-125`) — 🟡 Minor Polish & Scale Fixes
- **Missing / Wrong**:
  - `ApplicantStrip` fixed `height: 68` clips at `XL`; shows monogram instead of K. Padma's portrait.
  - `'✓ Approve for Poll'` uses raw Unicode `✓`.
  - Footer `Cancel` button has fixed `width: 126` (tight on `320px` / `XL` beside `"Approve & Open Poll"`).
- **Pixel-Perfect Fix**: Change `ApplicantStrip` to `minHeight: 68; padding: 12px 16px 12px 12px`; use `<Check weight="bold" />`; use flexible `flex: 0.42` / `flex: 0.58` footer buttons.

### S10 · Stage 3 Management Review Sheet (`src/sheets/Sheets.tsx:128-174`) — 🟢 Mostly Solid, Minor Polish
- **Missing / Wrong**:
  - Good layout: textarea is properly above the primary CTA and destructive `Close without evidence` button.
  - If user taps `Close without evidence` with an empty textarea, it opens the Confirm dialog first and only shows the error toast *after* confirming! Should validate `msg.trim()` **before** opening ConfirmDialog (and highlight the textarea error inline).
- **Pixel-Perfect Fix**: Validate `msg.trim()` on `Close without evidence` click before opening `ConfirmDialog`.

### S11 · Stage 4 Evidence Upload Sheet (`src/sheets/Sheets.tsx:177-218`) — 🟠 File Picker & Clipping Issues
- **Missing / Wrong**:
  - `Photos` helper (`Sheets.tsx:54`) uses `accept="image/*"` + `capture="environment"` — **blocks PDF hospital bills** and forces camera-only on some Android browsers instead of allowing gallery/file selection!
  - Uploaded file rows have fixed `height: 46` + `overflow: hidden` — clips vertically at `XL` scale, and cannot be tapped to preview.
- **Pixel-Perfect Fix**: Allow `accept="image/*,application/pdf"` without forcing `capture="environment"` (or offer separate Camera / Gallery buttons); change row to `minHeight: 48; padding: 8px 12px`; enable tap-to-preview.

### S12 · Stage 5 Dual Co-Sanction Sheet (`src/sheets/Sheets.tsx:221-289`) — 🔴 Critical Privacy Leak & Scale Crushing
- **Missing / Wrong**:
  - **CRITICAL PRIVACY LEAK (`Sheets.tsx:266`)**: Shows `(${t.yes} Yes)` to President and Secretary! Must be removed immediately.
  - Signer cards use fixed `height: 74` + status chip `minWidth: 112` — on `320px–360px` or `XL`, teacher names get squeezed to a few characters.
  - Shows monograms instead of Srinivas Rao & Lakshmi Devi portraits; uses raw `✓` / `●`.
- **Pixel-Perfect Fix**: Strip vote count from subtitle; use `minHeight: 72; padding: 12px 14px`, fluid status chip (`minWidth: 0`), real portraits, and Phosphor icons.

### S13 · Stage 6 Disbursement Sheet (`src/sheets/Sheets.tsx:292-336`) — 🔴 Text Overlap Bug
- **Missing / Wrong**:
  - **INPUT TEXT OVERLAP (`Sheets.tsx:318-320`)**: `"Valid ✓"` is absolutely positioned at `right: 14px` over the UTR `<input>` with **zero `paddingRight`**, so UTR strings like `NEFT6341908274` type directly behind `"Valid ✓"`!
  - Raw `✓` and low-contrast `--emerald` on `"Valid ✓"` and `"✓ Covered by..."`.
  - `ModeGrid` fixed `height: 44` tight at `XL`.
- **Pixel-Perfect Fix**: Put `<input>` and `"Valid ✓"` inside a flex container (like `RaiseCase` amount input) OR add `paddingRight: 76` to the input; use `<Check>` + `--emerald-text`.

### S14 · Stage 7 Handover Proof Sheet (`src/sheets/Sheets.tsx:355-420`) — 🟠 Gallery Picker & Polish
- **Missing / Wrong**:
  - `capture="environment"` on file input can block gallery selection on Android Chrome when Committee already took the photo earlier.
  - Uploaded photo preview cannot be removed/replaced cleanly (only `+ Add Another Handover Photo` exists; no delete/retake button on the first photo!).
  - Uses raw `✓ Photo Ready`.
- **Pixel-Perfect Fix**: Remove forced `capture="environment"` (or provide dual Take Photo / Choose Photo buttons); add a Remove/Retake button on uploaded handover photos; use `<SealCheck>` icon.

### S15 · Open Ledger (`src/screens/Ledger.tsx`) — 🔴 Missing Search & Responsive Chart/Filter Overflow
- **Missing / Wrong**:
  - **Missing Search Input** (`member, case #, or UTR ref`) specified in `doc/02` & `design-system`.
  - **Missing Period Filter** (`All time`, `This month`, `Last 3 months`, `This year`) — notice `src/store.tsx:35` even has an unfinished `{ kind: 'ledgerFilter' }` sheet type that was never built!
  - **6-Month Striped Chart (`Ledger.tsx:78-96`)**:
    - Fixed `width: 44px` bars & labels overflow `320px` screens.
    - Missing the signature floating orange **`"Active"` pill** above the selected month bar (`design-system/prtu-welfare-design-system.jpg`).
    - Animates `height` (layout thrash) instead of GPU `scaleY`.
  - **Filter Row Overflow (`Ledger.tsx:100-108`)**: `.filters` negative margin `-16px` inside a flex row beside `Mode ▾` pushes `Mode ▾` off the right edge on `320–375px` & `XL`.
  - **Header `+ Record` Pill (`Ledger.tsx:55`)**: Fixed `width: 86` overflows at `XL`; uses raw `+` instead of `<Plus>`.
  - **Paid Out chip & LedgerRow**: `+₹` amounts use low-contrast `--emerald` (`2.22:1`) on `#FFF`.
- **Pixel-Perfect Fix**: Add search pill input; unify `Mode` and `Period` cleanly into the filter rail without negative-margin collision; make chart bars `flex: 1` with `scaleY` animation and floating `"Active"` orange badge above the selected month; remove fixed `width: 86`; switch green amounts to `--emerald-text`.

### S16 · Verified Transaction Receipt (`src/dialogs/Modals.tsx:119-174`) — 🟠 Wrong Container Type & Clipping
- **Missing / Wrong**:
  - Rendered as a centered `ModalShell` instead of a **swipe-to-dismiss `BottomSheet`** (`doc/05`, `doc/07`).
  - Clips off top/bottom on `640–667px` short phones and at `XL` scale.
  - `Copy Ref` button does not morph to `"Copied ✓"` feedback (`doc/07`).
  - Missing `Case #` row (when `e.type === 'disbursement'`, `rows` omits the Case `#` link row specified in `doc/07`).
  - Positive hero amount uses low-contrast `--emerald` (`2.22:1`) on `#FFF`.
- **Pixel-Perfect Fix**: Move S16 Receipt to a `BottomSheet` with drag handle; add clickable `Case #` row for disbursements; add `Copied` button morph state; use `--emerald-text` for `+₹` amount.

### S17 / S17b · Pay / Record Monthly Dues Sheet (`src/sheets/Sheets.tsx:423-526`) — 🟠 Grid Wrapping & Fixed Heights
- **Missing / Wrong**:
  - `ModeGrid` puts `'UPI (GPay / PhonePe)'` in a 2-column grid with fixed `height: 44` — wraps/clips on `320–375px` and `XL`.
  - Unpaid month rows have fixed `height: 60` — clips vertically at `XL`.
  - **Pre-selection missing**: Tapping a specific month tile from Member Detail Calendar cannot pre-select that specific month; currently only supports prefix-count selection (`0..count`), which also prevents paying a single missed month if there's an older missed month? *(Actually oldest-first prefix is good domain discipline, just note that tapping a specific month in Calendar should initialize `count` up to that month!)*
  - `SELF_PAY_MODES` has 3 modes while `OFFICIAL_PAY_MODES` (`domain.ts:19`) includes `'Cheque'` (4 modes) — good, just check button labels fit cleanly.
- **Pixel-Perfect Fix**: Use `minHeight: 46; padding: 10px 12px` on `ModeGrid` (and short crisp sub-labels or full-width row for `UPI (GPay / PhonePe)`); change month rows to `minHeight: 62; padding: 10px 16px 10px 14px`; support optional `initialMonth` on `Sheet` `{ kind: 'dues', memberId, upToMonth? }`.

### S18 & S18b · Members Directory & Add Member Sheet (`src/screens/Members.tsx:10-96`, `src/sheets/Sheets.tsx:529-589`) — 🟠 Missing Phone Search & Undersized Targets
- **Missing / Wrong**:
  - **Officials cannot search by phone number (`Members.tsx:24`)**: Filter checks `${m.name} ${m.school} ${m.district} ${m.role} ${m.id}` and omits `m.mobile` even when `phones === true` (`doc/07`: *"searches name, school, district, role, and phone for Officials only"*).
  - **Call `[📞]` & Record `[₹]` buttons (`Members.tsx:74-83`)**: Only `34×34px` with no hit-slop expansion.
  - Monograms instead of teacher portraits.
  - `AddMemberSheet` (`Sheets.tsx:529-589`): Cleanly implemented! Only minor polish: add `autoComplete="tel"` and prevent `mobile` validation error from firing while still typing `10` digits with `+91 ` prefix (`f.mobile.length >= 10` fires prematurely when typing `+91 98480` = 10 chars!). **Real UX bug on line 562!**
- **Pixel-Perfect Fix**: Include `phones ? m.mobile : ''` in search string; add `::after` hit-slop to Call/Record circles; wire portraits; fix `AddMemberSheet` premature mobile error trigger (`f.mobile.replace(/\D/g, '').length >= 10`).

### S19 · Member Detail & 12-Month Payment Calendar (`src/screens/Members.tsx:100-232`) — 🔴 Missing Admin Role Switcher & Paid Receipt Tap
- **Missing / Wrong**:
  - **MISSING Admin `Change Role` Selector**: `doc/05` & `doc/07` explicitly require an inline Admin `Role` dropdown on Member Detail (with self-lock `"Cannot change own role"`). Completely absent!
  - **MISSING Tap-Paid-Month-for-Receipt**: `Members.tsx:196` disables all Paid month tiles (`disabled={!clickable}`). `doc/07` explicitly requires tapping a Paid month to open that month's Verified Receipt Sheet!
  - **Calendar Year Switcher Buttons (`Members.tsx:167-169`)**: Tiny `24×24px` tap targets!
  - **Calendar Visual Fidelity**: `Missed Gap` tile uses `solid` border instead of `dashed` (`doc/07`); fixed `height: 56` tiles clip `"Pre-join"` at `320px`/`XL`; uses raw `✓ Paid`, `● Gap`, `● Due`.
  - **3-Stat Card (`Members.tsx:142`)**: Fixed `height: 66` crowds at `XL`; `Unpaid Due` uses low-contrast `--emerald` when `₹0`.
  - Portrait renders monogram instead of teacher avatar.
- **Pixel-Perfect Fix**: Add Admin-only inline Role selector card (with self-lock); wire Paid month tile click to find matching subscription `LedgerEntry` and open S16 Receipt; enlarge year switcher buttons to `44px` hit target; use dashed border on Gap tiles, `minHeight: 58`, Phosphor icons, and `--emerald-text`.

### S20 · Profile (`src/screens/Profile.tsx:14-77`) — 🟠 Role Leak & Fixed Height
- **Missing / Wrong**:
  - **Role Leak (`Profile.tsx:66`)**: Shows `"Management Queue"` row to regular `Member` accounts (`doc/07`: Officials only!).
  - **Mini QR Membership Strip (`Profile.tsx:55`)**: Fixed `height: 64` clips at `XL` scale.
  - **Value Colors**: `All paid` uses low-contrast `--emerald` (`2.22:1`); `Dec due` uses low-contrast `--orange` (`2.96:1`).
  - Avatar shows monogram instead of portrait.
  - `Payment History & Dues` row opens Pay Dues sheet if unpaid, making it hard for a teacher with 1 grace month due to view their own 12-month Payment Calendar (`MemberDetail`)! Should clearly provide access to Payment Calendar or have a link inside Dues sheet.
- **Pixel-Perfect Fix**: Gate `"Management Queue"` to `isOfficial(me.role)`; make QR strip `minHeight: 64; height: auto; padding: 12px 16px 12px 14px`; use AA-compliant text tokens; wire portrait.

### S21 · App Settings (`src/screens/Profile.tsx:79-156`) — 🟡 Minor Bugs
- **Missing / Wrong**:
  - Line 82 uses `Date.now()` instead of `now` from `useStore()`.
  - `resetDemo` in `src/store.tsx:178` calls inner `toast()` directly, bypassing `prefs.toasts === false`!
  - `Live preview` card lacks `tabular-nums` on `Fund Balance`.
- **Pixel-Perfect Fix**: Use `now` from `useStore()`; route `resetDemo` toast through the preference-aware check; add `.num` class to Live Preview.

### S22 · Management Hub — Queue & Roles (`src/screens/Management.tsx:13-155`) — 🟠 Tab Overlap, Role Leak & Missing Filters
- **Missing / Wrong**:
  - **Segmented Tab Overlap (`Management.tsx:28-36`)**: `"Governance Queue (5)"` and `"Roles & Officials"` overflow/collide inside `.seg` at `320–360px` and `Large`/`XL` scale.
  - **Role Leak (`Management.tsx:34`)**: `"Roles & Officials"` tab is shown to all users instead of Admin-only (`doc/07`), and regular Members can navigate here from Profile/Orb.
  - **Missing Queue Filter Pills (`Management.tsx:57`)**: Only `All | Approval | Sanction | Disburse` — missing `Review` and `Handover` pills! Committee members looking for Stage 7 Handover items have to tap `Disburse`!
  - **Fixed Widths Breaking at `XL`**: Action pills `width: 98` (`Management.tsx:77-81`), `RolePill` `width: 108` (`Management.tsx:101`).
  - `#1007` case number button (`Management.tsx:66`) has tiny tap target.
  - Monograms instead of teacher portraits.
- **Pixel-Perfect Fix**: Gate `Management` route to Officials and `Roles & Officials` tab to Admin; add `Review` and `Handover` filter pills; shorten segmented tab label (`Queue (N)` / `Roles`) so it never collides at `320px`/`XL`; make action pills & `RolePill` fluid width; wire portraits.

### S23 · Admin Fund Settings (`src/screens/Management.tsx:157-247`) — 🟡 Polish & Formatting Bugs
- **Missing / Wrong**:
  - `short()` (`Management.tsx:157`) produces ugly decimals like `₹1.2555L` for non-round amounts (should round cleanly or use `inr()`).
  - `err()` (`Management.tsx:171`) omits `₹` prefix on currency range errors (`"Must be between 100 and 10,00,000"`).
  - `"Valid ✓"` uses raw `✓`, low-contrast `--emerald`, and crowds long numbers on `320px` at `XL`.
- **Pixel-Perfect Fix**: Format `short()` with clean precision (`toFixed(1).replace(/\.0$/, '')`); include `₹` in rupee error messages; replace `"Valid ✓"` with compact `<Check size={14} weight="bold" color="var(--emerald-text)" />`.

### S24 & S25 · Celebration Dialogs (`src/dialogs/Modals.tsx:40-116`) — 🟠 Clipping & Unicode
- **Missing / Wrong**:
  - Both dialogs sit inside unscrollable `.modal` — clip off top/bottom on `640–667px` heights and at `XL` scale.
  - `Completed` (`Modals.tsx:103, 107`) uses raw `✓ Handover Sealed` and `★ Stage 8 of 8`, and `DuesPaid` (`Modals.tsx:57`) uses raw `✓` / `●` and low-contrast `--emerald` on `+{inr(modal.amount)}`.
  - Missing animated SVG checkmark stroke draw (`pathLength: 0 → 1` in `doc/07`) on `DuesPaid`.
  - `DuesPaid` `span` formatting (`Modals.tsx:46`) assumes consecutive months are in the same year (`Dec & Jan 2027` would wrongly render `Dec & Jan 2027` even if Dec was 2026!).
- **Pixel-Perfect Fix**: Make `.modal` height-bounded & scrollable; animate SVG checkmark path; replace raw Unicode with Phosphor `SealCheck`/`Star`/`Check`; fix multi-year month span formatting; use `--emerald-text` on white/canvas.

### S26a & S26b · QR Pass Modal, Confirm Dialog, Photo Lightbox & Toasts (`src/dialogs/Modals.tsx:176-269`, `src/ui.tsx:332-344`) — 🟠 Clipping, Raster QR & Missing A11y
- **Missing / Wrong**:
  - **QR Pass (`Modals.tsx:206-255`)**:
    - Clips vertically on `640–667px` heights (especially with `Download Pass` / `Close` footer below the obsidian card!).
    - Uses raster PNG (`QRCode.toDataURL`) instead of crisp vector SVG (`doc/05`, `doc/07`).
    - Missing 3D entrance tilt (`rotateX: 10 → 0`) and subtle diagonal Fire Orange specular shimmer (`doc/07`).
    - Shows monogram instead of teacher portrait.
    - `VERIFIED SINCE` uses `streakStart` rather than `me.joiningMonth` (can confuse members with a restored streak).
  - **Confirm Dialog & ModalShell**: Missing `Escape` key handler and focus trap.
  - **Photo Lightbox (`Modals.tsx:257-269`)**: No pinch/double-tap zoom or dark-backdrop close button at top-right; fixed `maxHeight: 70vh` (should use `70dvh`).
  - **ToastStack (`ui.tsx:332-344`)**: No swipe-up dismiss or tap-to-dismiss; `4.2s` error duration (spec `5s`).
- **Pixel-Perfect Fix**: Add scrollable max-height wrapper for `ModalShell` + `Escape` close + focus trap; render vector SVG QR; add portrait & subtle shimmer; add swipe-up/tap dismiss to `ToastStack`.

---

## 6. Dead Code, Unfinished Stubs & Bundle Optimization Audit

| Category | Item | Location | Action |
| :--- | :--- | :--- | :--- |
| **Unfinished Stub** | `{ kind: 'ledgerFilter' }` in `Sheet` union type | `src/store.tsx:35` | Either implement the Ledger Filter sheet (Period + Mode) or remove dead union member. |
| **Unused Assets & Avatar Engine** | `src/assetsManifest.ts`, `src/lib/avatar.ts`, 11 JPGs + 14 SVGs in `public/images/avatars/` | `src/`, `public/images/avatars/` | Wire `Avatar` to use `assetsManifest.ts` (`getTeacherAvatar` + `OPEN_SOURCE_AVATARS`/`PHOTO_AVATARS`) so zero dead assets remain. |
| **Unused Dependency** | `lucide-react` (`^1.94.0`) | `package.json:17` | Remove from `package.json` or standardize icons cleanly (prefer `@phosphor-icons/react` across all icons per `doc/06`). |
| **Unused Domain Exports** | `notificationsFor`, `dayLabel`, `statusLabel`, `statusTone`, `shortName` | `src/domain.ts:74, 159, 185, 192, 540` | Reuse `notificationsFor` in `Notifications.tsx` & `Home.tsx`; clean up unused helpers. |
| **Unused UI Export** | `Spark` | `src/ui.tsx:86` | Use where appropriate or remove. |
| **Bundle Size Warning** | `dist/assets/index-*.js` = **`573.17 kB`** (`> 500 kB` Vite warning) | `vite.config.ts` | Lazy-load `qrcode` & `canvas-confetti` dynamically (only imported when opening QR Pass or firing celebration!) and configure `manualChunks` for `motion` / `react` vendor split. |

---

## 7. Prioritized Development Correction Roadmap

Once approved, execute in 4 clean, verifiable phases (re-running `npm test` and `npm run build` after each):

### Phase 1 — P0 Critical Privacy, Governance & Mobile Showstoppers
1. Remove vote count leak `(${t.yes} Yes)` from `SanctionBody` (`src/sheets/Sheets.tsx:266`).
2. Align `closePoll` role check with `doc/01` matrix (`President`/`Secretary` only) in `src/domain.ts:292` & `src/screens/CaseDetail.tsx:72`.
3. Gate `Management Queue` to `isOfficial(me.role)` in `Profile.tsx` & `OrbSheet`, and `Roles & Officials` tab to `Admin` in `Management.tsx`.
4. Fix OTP double-keypad collision (`Auth.tsx`) & `+91`/`0` paste truncation bug (`Auth.tsx:74`).
5. Fix `Splash` layout with flex column (`Auth.tsx:10-24`) & remove inline `paddingTop: 60` on `SignIn`.
6. Fix `.modal` `max-height` + `overflow-y: auto`, fix landscape `@media` bezel rule, and increase `.screen` bottom safe-area clearance (`src/styles/global.css`).
7. Fix Stage 6 UTR input `"Valid ✓"` overlap (`src/sheets/Sheets.tsx:318-320`).
8. Wrap `<App />` in `<MotionConfig reducedMotion="user">` (`src/main.tsx`).

### Phase 2 — Pixel-Perfect Design System, Typography, Contrast & Portraits
1. Load **Satoshi** (Fontshare CDN) in `index.html` and set `--fh` in `global.css` + `font-synthesis: none`.
2. Wire `Avatar` (`src/ui.tsx`) to real/open-source DiceBear teacher portraits via `src/assetsManifest.ts`.
3. Upgrade typography floor (`14px` body, `12.5–13px` sub, `11px` micro-label), enforce `tabular-nums` everywhere, and fix WCAG AA contrast (`--emerald-text: #007A4B`, `--orange-text: #C25500`, `--gray-text: #636163`).
4. Replace all 24+ raw Unicode glyphs (`→`, `✓`, `✕`, `●`, `★`) with `@phosphor-icons/react` icons / crisp CSS dots, and remove unused `lucide-react`.
5. Upgrade Floating Dock to frosted translucent glass (`backdrop-filter: blur(20px)`), refine Center Ember Orb aura, add `.scrim` blur, and add `:active` press physics.

### Phase 3 — Responsive Hardening Across All Mobile Devices & Text Scales (`1.0×` / `1.125×` / `1.25×`)
1. Eliminate all 22 fixed-pixel width/height breakages (Quick Actions 4-col grid, SignIn trust chips wrap, Ledger flex-1 chart bars + floating `"Active"` pill + non-colliding filter bar, Management fluid tabs/pills, CaseDetail multi-line title + CSS grid Admin Tally, Sheets `minHeight` rows & fluid `ModeGrid`, Member Detail fluid stats & calendar tiles).
2. Expand every undersized touch target (`Members` year switcher `24px`, Call/Record `34px`, Notifications CTA `30×56px`, inline text links) to Apple HIG `44×44 pt`.
3. Add `Escape` close + focus trap to `ModalShell` & `BottomSheet`, swipe-up dismiss to `ToastStack`, root-tab crossfade vs push-screen slide transitions, GPU `scaleX`/`scaleY` chart/bar animations, and real `Rupee` count-up + blur privacy morph.

### Phase 4 — Missing Features, Unfinished Stubs & Performance
1. Convert S16 Verified Transaction Receipt to a swipe-to-dismiss `BottomSheet`, open directly from Home Recent Activity & CaseDetail Payout & Member Detail Paid Calendar tiles, add `Case #` row & `Copy Ref` → `Copied` morph.
2. Add Search input & Period filter to Open Ledger (`Ledger.tsx`); add Category filter & Sort control to Cases (`Cases.tsx`); add live character counters & doc preview to Raise Case (`Cases.tsx`); add Document filter chips to Case Detail (`CaseDetail.tsx`).
3. Add Admin inline `Change Role` dropdown (with self-lock) and paid-month receipt tap to Member Detail (`Members.tsx`), plus Official phone-number search to Members Directory (`Members.tsx`).
4. Add `Review` and `Handover` filter pills to Management Queue (`Management.tsx`); fix `AddMemberSheet` premature mobile error, `ReviewSheet` pre-confirm validation, `EvidenceSheet` PDF support, and `HandoverSheet` photo remove/retake + gallery picker.
5. Unify `Home` unread bell badge with `Notifications` (`prefs` + updates); fix `resetDemo` toast preference bypass; switch QR Pass to crisp vector SVG; dynamically import `qrcode` & `canvas-confetti` to bring main bundle well under `500 kB`.
