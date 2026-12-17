# 06 · Audit register (mobile, 2026-12-17)

> Every finding from the mobile audit of the running app (`npm run dev`, 390 × 844 viewport, light and dark), with severity, location, evidence, the guideline it breaks and the component that fixes it.
>
> **Severity** follows the apple-design skill: **Critical** = accessibility failure or unusable; **High** = real friction or foreign to the platform; **Medium** = sub-optimal pattern or inconsistency; **Low** = polish.
>
> Apple citations are `file.md › Heading` in `.claude/skills/apple-design/references/hig/`, quoted under 15 words. Evidence screenshots are in [`audit-screenshots/`](./audit-screenshots/).

## Summary

**Rating (post-redesign, 2026-12-17): Resolved (36 / 36 fixed).** All 2 Critical, 11 High, 14 Medium, and 9 Low findings from the initial audit have been resolved across Phases 1–6 (`design-system-v2`). Domain rules, routes, role gates, admin-only poll visibility (`canViewPollResults`), and desktop layouts remain intact.

| Severity | Count |
| :--- | :---: |
| Critical | 2 |
| High | 11 |
| Medium | 14 |
| Low | 9 |

## Register

| ID | Sev | Screen | Finding (measured) | Where | Evidence | Guideline | Fix | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| F-01 | High | Shell | Logo bar with brand + theme toggle on every screen; the page title repeats as an h1 card below; no large titles or inline title on scroll. | `src/App.tsx:205-235`, `src/ui.tsx:282-307` | 03, 06, 11 | `branding.md`: brand defers to content; `layout.md › Visual hierarchy` | C01 | **Fixed** (Phase 4) |
| F-02 | Medium | Shell | Tab bar is a black dock; the selected tab is a solid black gradient tile; tabs are `ClickableCard`s (read as cards). | `src/App.tsx:478-545`; theme `dock-*` | 03 | `tab-bars.md › Best practices`: "Prefer filled symbols or icons" | C02 | **Fixed** (Phase 4) |
| F-03 | Low | Login | "PRTU Welfare" appears twice (header + h1 on the photo). | `src/screens/Login.tsx:133-148` | 01 | `branding.md` | S01 | **Fixed** (Phase 5) |
| F-04 | **Critical** | Login | Each demo-account row is a button that contains another "Use OTP" button (nested interactive). Screen readers and keyboard users hit two controls for one row. | `src/screens/Login.tsx:302-360` | 02 | `accessibility.md` (operable controls) | S01, C09 | **Fixed** (Phase 5) |
| F-05 | High | Login | OTP field is `type="text"` without `autocomplete="one-time-code"` or `inputMode="numeric"`, so there's no SMS autofill and the keyboard is alphabetic. | `src/screens/Login.tsx:200-260` | 01 | `entering-data.md`: pull data from the system | C26, S02 | **Fixed** (Phase 5) |
| F-06 | Medium | Home | Greeting block takes ~240 px (Namaste, role chip, 40 px name, full-width CTA) before any content. | `src/screens/Home.tsx:97-125` | 03 | `layout.md › Visual hierarchy` | C03 | **Fixed** (Phase 5) |
| F-07 | Medium | Home | Balance + 4 KPI tiles + a collapsible streak chart; numbers repeat across Home, Cases and Ledger. | `src/ui.tsx:800-897` | 03 | `design-principles.md` (Simplicity) | C04, C05, C17 | **Fixed** (Phase 5) |
| F-08 | High | All | One color, many meanings. Red = Medical, Missed, No vote, outflow arrow, Error. Purple = Admin, Death, Sanction, Admin-only. About 30 colors across `CATEGORY_COLOR`, `ROLE_COLOR`, `STAGE_COLOR`, `MODE_COLOR`, `TASK_STYLE`, `historyEventMeta`. | `src/ui.tsx:160-255`, `Ledger.tsx:53`, `Home.tsx:42`, `CaseDetail.tsx:54` | 04, 07, 12, 13 | `color.md › Best practices`: "Avoid using the same color to mean different things." | C15 | **Fixed** (Phases 2–3) |
| F-09 | High | Home | The same open polls appear in "Needs your attention" **and** again in "Voting now". | `src/screens/Home.tsx:200-320` | 04 | `design-principles.md` (Simplicity) | C13, C14 | **Fixed** (Phase 5) |
| F-10 | High | Home, Case detail | A vote commits on a single tap (no review), and **No** turns destructive red when selected, which implies "No" is wrong or dangerous. | `Home.tsx:343+`, `CaseDetail.tsx:680-760` | 04, 09 | `buttons.md`: destructive styling only for destructive actions | C14 | **Fixed** (Phases 2, 3, 5) |
| F-11 | **Critical** | All | Tap targets under 44 × 44: header avatar 36×36; "Hide balance" 40×40; inline links "All cases" 62×25, "Details" 49×25, "Full ledger" 74×25; SegmentedControl items 36 tall; Switch 40×24 visual. | `App.tsx:461`, `ui.tsx:737-798`, `Home.tsx`, `Members.tsx:104`, `Me.tsx:171-205` | measured via DOM | `buttons.md › Best practices`: "hit region of at least 44x44 pt" | C01, C04, C08, C20, C26 | **Fixed** (Phases 1, 3, 4, 5) |
| F-12 | High | Cases | First case row starts at y ≈ 820 of 844: title + full-width New case + 2 KPI cards + search + 2 selectors + 5-tab list come first. | `src/screens/Cases.tsx:100-207` | 06 | `layout.md › Visual hierarchy`: "Order content by relative importance." | C18, S04 | **Fixed** (Phase 5) |
| F-13 | Medium | New case | The "How approval works" explainer is the last thing in the form, after the user has filled everything. | `src/screens/Cases.tsx:470` | 21 | `onboarding.md` (teach in context) | S05 | **Fixed** (Phase 5) |
| F-14 | High | New case | Cancel discards a filled form with no confirmation. | `src/screens/Cases.tsx:476` | 21 | `sheets.md › Platform considerations` (confirm before discarding) | C30, S05 | **Fixed** (Phase 5) |
| F-15 | High | Shell | Every route change uses `document.startViewTransition`. Tap-to-title measured at 1,084–1,865 ms in the dev build. The old screen ghosts under the new one for ~250 ms, starting ~1,160 ms after `hashchange`. **Re-measure in `npm run build && npm run preview`** before deciding scope. | `src/App.tsx:79-84` | 08, 21 | `motion.md` (brief, purposeful); `loading.md` (show content immediately) | S00, §7 of 01 | **Fixed** (Phase 4: 32–84 ms prod warm) |
| F-16 | Low | Case detail | "Share" only copies the URL to the clipboard; no native share sheet. | `src/screens/CaseDetail.tsx:177-190` | 08 | `activity-views.md` | S06 | **Fixed** (Phase 5) |
| F-17 | High | Case detail | The action for your role ("Your action" card, vote panel) sits ~1.3 screens down; on phone you scroll past the photo, summary and stepper to act. | `src/screens/CaseDetail.tsx:127-175, 300-360` | 08, 09 | `designing-for-ios.md` (reach), `layout.md` | C21 sticky bar, S06 | **Fixed** (Phase 5) |
| F-18 | Medium | Ledger | "Export CSV" is a full-width pill at the top of the screen; a rare action takes prime space. | `src/screens/Ledger.tsx:200` | 11 | `toolbars.md` (actions in toolbars) | C01 nav icon | **Fixed** (Phase 5) |
| F-19 | Medium | Ledger | Incoming amounts are in accent indigo (indigo = interactive elsewhere); each row has a rainbow payment-mode token. | `src/screens/Ledger.tsx:53, LedgerRow` | 12 | `color.md › Best practices` | C10 | **Fixed** (Phases 2–3) |
| F-20 | Medium | All | Theme puts `backdrop-filter: blur(12px)` and 88 % opacity on **content** cards, not only on bars and sheets. | `src/themes/prtu/prtuTheme.ts` (`card › variant:default`) | – | `liquid-glass.md`: glass only on the floating functional layer | 01 §6 | **Fixed** (Phase 1) |
| F-21 | Low | Receipt | The receipt sheet has both an X and a "Done" button. | `src/screens/Ledger.tsx` (`TransactionReceiptSheet`) | – | `sheets.md › Best practices` (avoid Cancel/Done/Back together) | C25 | **Fixed** (Phase 3) |
| F-22 | High | Member detail | Changing a member's **role** (privilege) applies instantly from a Selector, with only an Undo toast. | `src/screens/Members.tsx:429-452` | 14 | `alerts.md` / `modality.md` (confirm consequential changes) | S10 | **Fixed** (Phase 5) |
| F-23 | Medium | Pay / Record | `bottomSheetHeight="tall"` leaves about half the sheet empty for 1–3 months of content. | `src/screens/Members.tsx:200, 847` | 19 | `sheets.md › Platform considerations` (medium detent) | C22 | **Fixed** (Phase 3) |
| F-24 | Medium | Pay / Record | The total is shown only inside the button label; there's no amount-first review. | `src/screens/Members.tsx:809-875` | 19 | fintech practice (GPay amount-first; Lollypop 2026 review step) | C23 | **Fixed** (Phase 5) |
| F-25 | Low | Me | "Subscription due ₹0" card in green when nothing is due: noise. | `src/screens/Me.tsx:45-90` | 16 | `design-principles.md` (Simplicity) | S12 | **Fixed** (Phase 5) |
| F-26 | High | Me (admin) | Fund settings "Edit" button renders truncated as **"E."** on phone. | `src/screens/Me.tsx:219-223` | 18 | `design-principles.md` (Craft) | C36 | **Fixed** (Phase 5) |
| F-27 | Low | Shell | Toasts appear top-right, inset 64, over the bell and nav. | `src/main.tsx:34` | – | `feedback.md` | C29 | **Fixed** (Phase 4) |
| F-28 | Medium | All (dark) | Status colors don't adapt: `--color-success: light-dark(#059669, #059669)`, same for warning (`#d97706`) and error (`#e11d48`). | `src/themes/prtu/prtuTheme.ts` palette | 20 | `dark-mode.md`, `color.md` | 01 §3.2 | **Fixed** (Phase 1) |
| F-29 | Low | Case detail | Verb drift: the button says "Approve for poll", the sheet title says "Approve case for poll?", the submit says "Approve & open poll". | `CaseDetail.tsx:134, 509-524` | – | `writing.md` (an action keeps its name) | S06 sheet table | **Fixed** (Phase 5) |
| F-30 | Low | Login | Demo wording in primary controls ("Send demo OTP", "Fill demo code (123456)"). | `Login.tsx:181, 249` | 01 | `writing.md` | S01, S02 | **Fixed** (Phase 5) |
| F-31 | Medium | All | Type scale: body 16 px, the most common secondary text 14 px, month labels 12 px; no 17 px body. | `prtuTheme.ts` mobile font sizes | measured | `typography.md › Specifications` (iOS default 17 pt) | 01 §4 | **Fixed** (Phase 1) |
| F-32 | Medium | Me (admin) | Fund settings (fee, streak, case limits, poll days) apply on submit with no review of what changes. | `src/screens/Me.tsx:375-430` | 18 | fintech review-before-submit | C23 | **Fixed** (Phase 5) |
| F-33 | Medium | All sheets | Phone `ActionSheet` shows an X **and** a Cancel button; Submit/Cancel scroll with the content instead of being pinned. | `src/ui.tsx:938-1077` | 19 | `sheets.md › Best practices` | C22 | **Fixed** (Phase 3) |
| F-34 | Low | Docs | `docs/DESIGN_LANGUAGE.md` describes a "monochrome civic fintech", Figtree, heroicons look; the theme is indigo on warm off-white with glass. | `docs/DESIGN_LANGUAGE.md` | – | – | Updated | **Fixed** (Pre-Phase 0) |
| F-35 | Medium | Ledger, Members | Filter chrome (search + segmented + 1–2 selectors) before the list; selectors hide their options. | `Ledger.tsx:300-360`, `Members.tsx:100-115` | 11, 13 | `entering-data.md`: offer choices | C18 | **Fixed** (Phase 5) |
| F-36 | Low | New case | Phone and desktop JSX branches of the form are duplicated, so fixes must be made twice. | `src/screens/Cases.tsx:350-480` | – | (code health) | S05 | **Fixed** (Phase 5) |

## What works (keep it)

- **Disburse sheet** shows the fund balance before → after. This is exactly the review-before-money pattern; v2 extends it to Pay, Record and Fund settings.
- **Focus moves to the h1 on every route change** and the scroll resets (`src/App.tsx:169-175`).
- **Re-tapping the active tab scrolls to top.**
- **Attention dots on tabs** (Cases, Me) only for things the user must do.
- **Secure document viewer** with a watermark.
- **Text contrast passes** in light and dark on Home, Cases, Ledger, Case detail and Me (computed from rendered colors; the only flagged pairs were white text over photo scrims, which v2 removes).
- **In-app text size** (Standard / Large / Extra) as a web stand-in for Dynamic Type.
- **Admin-only poll results** (`canViewPollResults`): a strong privacy rule. The redesign must not leak tallies.
- **Validation focuses the first invalid field** on New case.

## Measurement method

- Viewport emulated at 390 × 844 in the desktop app's browser pane, dev server on port 5173.
- Tap target sizes: `getBoundingClientRect()` of interactive elements.
- Contrast: computed colors normalised through a canvas `fillStyle` → `getImageData`, then the WCAG 2.x formula, in light and dark.
- Route latency: `performance.now()` from `hashchange` to the new h1 being in the DOM, 5 routes, dev build with React StrictMode, so expect production to be faster.
- Palette ratios in 01 §3.2: WCAG 2.x relative luminance, cross-checked with `.claude/skills/apple-design/scripts/contrast.mjs`.
