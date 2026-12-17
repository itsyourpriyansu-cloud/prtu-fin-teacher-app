# 03 · Screens

> Every mobile screen, top to bottom: **what's wrong today** (with evidence), **the target layout** (ASCII at 390 × 844), **build notes** (components from [02-COMPONENTS.md](./02-COMPONENTS.md)), **copy**, **behaviour that must not change**, and **acceptance checks**.
>
> Finding IDs (`F-nn`) point to the register in [06-AUDIT-REGISTER.md](./06-AUDIT-REGISTER.md). Screenshots of today's app are in [`audit-screenshots/`](./audit-screenshots/) (390 × 844, light mode unless noted, captured from `npm run dev` on 2026-12-17).
>
> **Global rule for every screen:** functionality, routes, role gates, validation and store actions stay exactly as they are. Only layout, components, icons, color and copy change. Where a step is added (review or confirm), it is marked **UX-only**: it adds a screen before the same action, never a new rule.

---

## S00 App shell (all signed-in screens)

**Today** (`src/App.tsx`, screenshots 03, 06, 11)
- Top bar: logo + "PRTU/Welfare" + theme toggle + bell + 36 px avatar on every screen. The page title repeats below it as an h1 (F-01).
- Black floating dock with black gradient selected tile (F-02).
- Every route change runs `document.startViewTransition` (`App.tsx:79-84`). It measured 1.08–1.87 s from tap to title in the dev build, and the old screen shows through the new one mid-fade (F-15).
- Toasts appear top-right over the bell (`main.tsx:34`) (F-27).

**Target**
```
┌──────────────────────────────────────────┐
│ 9:41                                ▮▮ ◔ │ status bar (system)
│                               (🔔)  (RK) │ C01 nav bar (tab roots: large title below)
│ Cases                                    │
│                                          │
│   …screen content… 16 px gutters         │
│                                          │
│ ╭ toast, above tab bar ────────────────╮ │ C29
│ ╰──────────────────────────────────────╯ │
│   ╭──────────────────────────────────╮   │
│   │ (⌂)   ▤     ₹     👥     ◉        │   │ C02 capsule tab bar
│   │ Home Cases Ledger Members Me      │   │
│   ╰──────────────────────────────────╯   │
└──────────────────────────────────────────┘
```

**Build notes**
- `index.html`: add `viewport-fit=cover` to the viewport meta; add `<meta name="theme-color" content="#F2F2F7" media="(prefers-color-scheme: light)">` and `#000000` for dark.
- Remove the view transition for tab-root changes; keep a 280 ms push only for drill-ins (path depth increases). Under reduced motion, no animation.
- Keep: focus to h1 on route change, scroll reset, re-tap scrolls to top, the toast bridge, attention dots.

**Acceptance**
- [x] Tab switch shows the new title in < 150 ms in `npm run build && npm run preview` (measure with `performance.now()` around `hashchange` → h1 present).
- [x] No ghosting frames.
- [x] Tab bar never covers the last row.
- [x] Toasts do not cover the bell.

---

## S01 Sign in: phone

**Today** (`src/screens/Login.tsx`, screenshots 01–02)
- Header logo + theme toggle, then a PhotoBanner with a second "PRTU Welfare" h1 on the photo (F-03 duplicate title).
- The form label is "Registered mobile number (+91)" and the button "Send demo OTP" (F-30 demo copy in primary UI).
- "Quick demo accounts" list: each row is itself a button **and** contains a nested "Use OTP" button (nested interactive, F-04). It also shows rainbow RoleTokens and an All/Officials/Teachers segmented control.

**Target**
```
┌──────────────────────────────────────────┐
│ ╭──────────────────────────────────────╮ │
│ │  [hero photo: teachers, 16:9, no     │ │ PhotoBanner, no text overlay, radius 28
│ │   text on it]                        │ │
│ ╰──────────────────────────────────────╯ │
│ ◎ PRTU Welfare                           │ LogoMark 32 + wordmark 22 bold
│ Teachers standing by teachers.           │ 17 secondary (thesis line)
│                                          │
│ Mobile number                            │
│ ┌────┬─────────────────────────────────┐ │
│ │+91 │ 98765 43210                     │ │ C26 phone
│ └────┴─────────────────────────────────┘ │
│ We'll send a 6-digit code by SMS.        │ 13 secondary
│                                          │
│ [            Get OTP                   ] │ primary lg, full width
│                                          │
│ Demo: try an account ▾                   │ C09 collapsible group (closed by default)
│ ╭──────────────────────────────────────╮ │
│ │ (RK) Ravi Kumar · Admin            › │ │ row = one button (fills number + OTP)
│ │ (SR) Srinivas Rao · President      › │ │
│ │ …8 rows                              │ │
│ ╰──────────────────────────────────────╯ │
│ Demo OTP is 123456. No real SMS is sent. │ 13 secondary
└──────────────────────────────────────────┘
```

**Build notes**
- Phone field as C26 with `+91` prefix, live grouping, error under the field ("Enter a 10-digit mobile number starting with 6–9"; same validation as today).
- Demo accounts: one `ListItem` per account. Tapping it does what "Use OTP" does today (fills the number and moves to the OTP step with the code prefilled), so people still see the OTP step. The direct one-tap sign-in that the row itself does today moves to a trailing **"Sign in"** only in the OTP step's footer.
  - *If the team wants to keep one-tap sign-in*, keep the row's current `onClick` and delete the nested button. Either way, **one control per row**.
- Role shown as text ("Admin"); no colored tokens; drop the All/Officials/Teachers filter (8 rows don't need filtering).
- Theme toggle removed from this screen (System default; Me has the setting).

**Copy**: "Get OTP" (was "Send demo OTP") · "Mobile number" (was "Registered mobile number (+91)").

**Behaviour kept**: validation, demo OTP `123456`, `prtu-welfare:user` storage, all 8 demo accounts.

**Acceptance**
- [x] axe: 0 nested-interactive violations.
- [x] Phone field opens the numeric keypad on Android and iOS.
- [x] No duplicate "PRTU Welfare" heading.

---

## S02 Sign in: OTP

**Today**
- The OTP field is `type="text"` without `autocomplete="one-time-code"` (F-05).
- A "Demo OTP" token, "Verify & sign in", "Fill demo code (123456)" and "Change number" are all shown at once.

**Target**
```
│ (‹)                                      │ back = Change number
│ Enter the code                           │ Large title 34
│ Sent to +91 98765 43210                  │ 15 secondary
│                                          │
│ ┌──────────────────────────────────────┐ │
│ │   1   2   3   4   5   6              │ │ C26 OTP (single field, spaced digits)
│ └──────────────────────────────────────┘ │
│ Resend code in 0:30                      │ 13 secondary → "Resend code" plain button
│                                          │
│ [          Verify & sign in            ] │ primary, sticky above keyboard
│ Use demo code 123456                     │ plain button (demo only)
```

**Build notes**
- C26 OTP: `inputMode="numeric" autoComplete="one-time-code" maxLength={6}`. Auto-verify on the 6th digit, which runs the existing verify handler.
- Back chevron = existing "Change number".
- Wrong code: field shakes 4 px × 2 (reduced motion: none), error "That code didn't match. Check the SMS and try again."

**Acceptance**
- [x] Android Chrome offers SMS autofill for the field (WebOTP is not required).
- [x] Paste of "123456" works.

---

## S03 Home

**Today** (`src/screens/Home.tsx`, screenshots 03–05, 20)
- Greeting block ~240 px (F-06).
- `TreasuryBento` with balance + 4 KPI tiles + a collapsible streak chart (F-07 density).
- "Needs your attention" with rainbow task tokens (F-08), then "Voting now" **repeating the same polls** (F-09).
- `GPayPollCard` with instant-commit votes and a red **No** (F-10).
- "Recent activity" with 4 rows.
- The "Hide balance" icon is 40 × 40 and the inline links are 25 px tall (F-11).

**Target**
```
┌──────────────────────────────────────────┐
│ (RK)  Namaste,                     (🔔•) │ C03
│       Ravi Kumar · Admin                 │
│ ╭──────────────────────────────────────╮ │
│ │ PRTU Welfare Fund          ◎         │ │ C05 Fund Card (dark)
│ │ ₹4,82,300                     (👁)   │ │ C04
│ │ ↗ ₹12,400 this month                 │ │
│ │ 312 active teachers · Updated 2m ago │ │
│ ╰──────────────────────────────────────╯ │
│ ╭─────────────────╮ ╭─────────────────╮  │ C06 quick actions 2×2
│ │(₹) Pay dues      │ │(▤) Raise a case │  │
│ │ ₹200 due · 2 mo  │ │ Ask the fund    │  │
│ ╰─────────────────╯ ╰─────────────────╯  │
│ ╭─────────────────╮ ╭─────────────────╮  │
│ │(👍) Vote         │ │(🧾) Fund ledger │  │
│ │ 2 polls open     │ │ Every rupee     │  │
│ ╰─────────────────╯ ╰─────────────────╯  │
│ Needs you  ②                See all ›    │ C08 + Badge
│ ╭──────────────────────────────────────╮ │ C13 task rows (max 3)
│ │(👍) Vote on Case #1010          Vote │ │
│ │     Medical · closes in 2 days       │ │
│ │(✓) Approve Case #1012        Review  │ │
│ ╰──────────────────────────────────────╯ │
│ Voting closes soon                       │ C14 one featured poll (only if not voted)
│ ╭ poll card ───────────────────────────╮ │
│ ╰──────────────────────────────────────╯ │
│ This month                               │ C17 stat pair
│ ╭──────────────────┬───────────────────╮ │
│ │ Paid in ₹31,200  │ Paid out ₹42,000  │ │
│ ╰──────────────────┴───────────────────╯ │
│ Recent activity             Full ledger ›│ C08
│ ╭──────────────────────────────────────╮ │ C10 × 4
│ ╰──────────────────────────────────────╯ │
└──────────────────────────────────────────┘
```

**Order rationale**: what needs me → the fund → shortcuts → votes → numbers → history (Apple `layout.md › Visual hierarchy`). Today the order is identity → numbers → tasks → the same tasks again → history.

**Build notes**
- Remove the "Participation & membership streak" collapsible from Home (the Membership Card on Me shows the member's own streak).
- Remove the 4-KPI grid (its data moves: Active teachers → Fund Card footer; Disbursed → stat pair; Open polls → Vote tile; Your dues → Pay tile).
- Featured poll: soonest-closing poll the user can vote on and hasn't. If none, hide the section.
- Admin view: the task list includes admin tasks (approve, close poll). Poll results show as C16 bars on the featured poll, with the "Visible to admins" footnote.
- `PaySheet` (from the Pay dues tile) → S11. `TransactionReceiptSheet` (tap a row) → C25.

**Copy**: "Needs you" (was "Needs your attention") · "Voting closes soon" (was "Voting now") · "Full ledger" (keep).

**Acceptance**
- [x] No poll appears twice on Home.
- [x] First task row visible without scrolling at 390 × 844 for a user with dues and votes.
- [x] All tap targets ≥ 44.

---

## S04 Cases (list)

**Today** (`src/screens/Cases.tsx`, screenshots 06–07)
- PageTitle + full-width "New case".
- 2 `BentoKpiCard`s, a search field, Category + Sort `Selector`s, and a 5-tab `TabList` with colored count badges. The **first case row starts at y ≈ 820 of 844** (F-12).
- Rows: rainbow `CategoryToken`, colored stage dots.

**Target**
```
│                          (+)  (🔔)  (RK) │ C01, "+" = New case (active members)
│ Cases                                    │
│ (⚲ Search cases, names or #no         )  │ C19 sticky
│ [All 24][Needs me 2][In progress 9][My…]→ (⚙)│ C18 sticky
│ ╭──────────────────────────────────────╮ │
│ │ Open requests 5   │  Disbursed ₹3.2L │ │ C17 (scrolls away)
│ ╰──────────────────────────────────────╯ │
│ ╭──────────────────────────────────────╮ │ C11 rows in one C09 group
│ │[📷] Medical help for Lakshmi's mother│ │
│ │     #1010 · ✚ Medical · Ravi Kumar   │ │
│ │     ● Your vote needed      ₹42,000  │ │
│ │ ──────────────────────────────────── │ │
│ │[📷] School fees for Arjun's daughter │ │
│ │ …                                    │ │
│ ╰──────────────────────────────────────╯ │
```

**Build notes**
- "New case" → nav bar `+` icon button (`label="New case"`, `href="#/cases/new"`). Today the button shows for everyone and the form enforces the rules (active member, one open case, amount bounds; `src/domain.ts:225-229`). Keep that: always show `+`, and let the form show the existing error.
- Category + Sort → Filters sheet (C18). Keep the existing `filter`, `category` and `sort` state, URL behaviour, and counts.
- Rows: C11. Users with an action get "Your vote needed" / "Review needed" pills.
- Empty states: C31.

**Acceptance**
- [x] The first case row is visible without scrolling at 390 × 844 (target y < 420).
- [x] Every filter combination returns the same rows as today (compare counts for all 5 chips × 8 category options × 3 sorts).

---

## S05 New case

**Today** (`Cases.tsx:297-480`, screenshot 21)
- BackLink, PageTitle, a category PhotoBanner, then 3 numbered cards: Title/Category/Relation/Beneficiary, Amount + Description, Documents.
- The "How approval works" info Banner sits **at the end** (F-13).
- Submit + Cancel; Cancel discards silently (F-14).
- Phone and desktop JSX branches are duplicated.

**Target** (one scrolling form, sticky submit)
```
│ (‹) Cancel        New case               │ C01; leading = Cancel (asks to discard if dirty)
│ ╭──────────────────────────────────────╮ │
│ │ ⓘ How it works: President/Secretary  │ │ Banner status="info" compact, FIRST
│ │   review → members vote {pollDays}   │ │ (copy reads cfg.pollDays, as today)
│ │   days → both sanction → Treasurer   │ │
│ │   disburses.                   More ›│ │
│ ╰──────────────────────────────────────╯ │
│ What is it for?                          │ C08 small
│ ┌────────┐┌────────┐┌────────┐┌────────┐ │ C26 category tiles (4 + 3)
│ │ ✚      ││ ⚠      ││ ✿      ││ 🎓     │ │
│ │Medical ││Accident││Bereave.││Educat. │ │
│ └────────┘└────────┘└────────┘└────────┘ │
│ ┌────────┐┌────────┐┌────────┐           │
│ │ ♥      ││ ☂      ││ …      │           │
│ │Marriage││Calamity││ Other  │           │
│ └────────┘└────────┘└────────┘           │
│ Title                                    │
│ [ e.g. Surgery for my father          ]  │
│ Who is it for?                           │
│ (●) Self ( ) Spouse ( ) Child ( ) Parent │ RadioList (wraps)
│ Beneficiary name  [                   ]  │ (hidden when Self, if today's logic allows)
│ Amount needed                            │
│ ┌──────────────────────────────────────┐ │
│ │              ₹ 42,000                │ │ C26 amount, helper "₹{caseMin}–₹{caseCap}" from settings
│ └──────────────────────────────────────┘ │
│ Details  [                           ]   │ counter 0/500
│ Documents                                │
│ ┌ ⬆ Add photos or PDFs ────────────────┐ │ C26 upload
│ └──────────────────────────────────────┘ │
├──────────────────────────────────────────┤
│ [            Submit case               ] │ C21 sticky action bar
```

**Build notes**
- One JSX tree for phone and desktop. Delete the duplicated branch; layout differences come from `useMobileLayout` props only.
- Category photo banner removed on phone. The selected category tile shows the icon; the photo still attaches to the case for the list and detail views (existing `CATEGORY_PHOTO`).
- Cancel: if any field is dirty, show C30 "Discard this case?" with "Keep editing" / "Discard" (UX-only).
- Keep the scroll-to-first-error behaviour (`Cases.tsx:336`).
- After submit: C24 success state ("Case #1024 submitted"), then "View case" (→ detail) or "Done" (→ Cases).

**Acceptance**
- [x] Category is chosen in one tap; all 7 visible without scrolling horizontally.
- [x] Discard asks only when dirty.
- [x] Validation messages are unchanged.

---

## S06 Case detail

**Today** (`src/screens/CaseDetail.tsx`, screenshots 08–10)
- "Back to Cases" + a Share button that only copies the URL (F-16).
- PhotoBanner with the h1 on the photo.
- Summary card: amount, CaseBadge + CategoryToken, applicant, beneficiary, horizontal Stepper.
- The stage-tinted action card ("Your action") sits ~1.3 screens down (F-17).
- VotePanel: Yes/No/N/A with a red No; admin "Close poll now" and "Simulate member votes (demo)" next to the vote.
- Admin poll results are 4 colored MetricTiles.
- About, documents, disbursement metadata, then a case history with rainbow tokens.
- Copy drift: the button says "Approve for poll", the sheet says "Approve & open poll" (F-29).

**Target**
```
│ (‹)          Case #1010          (⇪) (⋯) │ C01; ⋯ = admin tools (MoreMenu bottom-sheet)
│ ╭──────────────────────────────────────╮ │
│ │ [photo 16:9, no text]                │ │ C34
│ ╰──────────────────────────────────────╯ │
│ ✚ Medical · Raised 9 Dec                 │ neutral chip + date, 15 secondary
│ Medical help for Lakshmi's mother        │ Title 1 28 bold (this is the h1)
│ ₹42,000                                  │ 40 semibold tabular
│ ● Voting open · closes 14 Dec            │ C15
│ ╭──────────────────────────────────────╮ │
│ │ (RK) Raised by Ravi Kumar          › │ │ C09: applicant → member
│ │ (👤) For Saroja (mother)             │ │ beneficiary
│ ╰──────────────────────────────────────╯ │
│ Your vote                                │ C14 poll card (when you can vote)
│ ╭ Yes / No / Not applicable ───────────╮ │
│ ╰──────────────────────────────────────╯ │
│ Progress                                 │ C27 vertical tracker
│ ● Raised ● Approved ◉ Voting ○ Sanction… │
│ About                                    │ text, "Read more" after 4 lines
│ Documents (3)                            │ horizontal thumbnails → SecureDocViewer
│ Disbursement                             │ C09 facts (when disbursed)
├──────────────────────────────────────────┤
│ [ Cast vote ]   or   [ Approve for vote ]│ C21 sticky: the ONE action for your role+stage
```

**Sticky action by role and stage.** These are the same conditions as `CaseDetail.tsx:127-175`; only placement and copy change.
- `office` = President or Secretary.
- `mgmt` = President, Secretary or Committee.
- Neither group can act on their **own** case (`CaseDetail.tsx:98-100`).

| `c.status` | Who sees an action | Sticky primary (new copy) | Secondary | Sheet |
| :--- | :--- | :--- | :--- | :--- |
| `submitted` | office | **Approve for vote** | Reject (secondary button beside it, or ⋯) | `approve`, `reject` |
| `submitted` | applicant / others | – status line "Waiting for the President or Secretary to review" | – | – |
| `polling` | active, eligible member, not own case | **Cast vote** (enabled after a choice in C14) | – | inline `vote` |
| `polling` | already voted | – "You voted Yes · Change" | – | – |
| `polling` | office (not own) | – | **Close poll now** in ⋯ (AlertDialog, existing; `canClose`, `CaseDetail.tsx:684`) | `close` |
| `polling` | admin | – | **Simulate member votes (demo)** in ⋯ | – |
| `review` | mgmt | **Ask for documents** | Close without support (secondary) | `askEvidence`, `noEvidence` |
| `evidence` | applicant (own) | **Upload documents** | – | `evidence` |
| `sanction` | office, not yet signed | **Approve disbursement** | – | `sanction` |
| `sanction` | office, already signed | – "You approved. Waiting for the {Secretary/President}." | – | – |
| `disbursement` | treasurer, not own | **Disburse ₹42,000** | – | `disburse` (keep balance before → after; it's the best screen in the app) |
| `handover` | committee, not own | **Record handover** | – | `handover` |
| `closed` | everyone | – outcome card ("Completed", "Not approved", "Closed without support", from `closedAs`) | – | – |

Poll tallies and turnout are shown **only to admins** (`canViewPollResults`, `src/domain.ts:109`), including on closed polls (`formatHistoryText` redacts history for everyone else). Keep that rule exactly.

**Build notes**
- Share: `navigator.share({title, text: 'Case #1010 · ₹42,000 · Voting open', url})`; fall back to the existing clipboard copy + toast.
- Admin tools (Close poll, Simulate votes) leave the vote area and go into the `⋯` MoreMenu (`presentation="bottom-sheet"`).
- Poll results (admin only): C16 bars (Yes success, No neutral, N/A light) + "Turnout 18 / 29" text. Replaces the 4 colored MetricTiles (`CaseDetail.tsx:775-778`).
- The case history list moves behind "View full history" (C27).
- All 8 ActionSheets get the C22 anatomy automatically through `ActionSheet` in `src/ui.tsx`.
- **Copy alignment**: button "Approve for vote" → sheet title "Approve for vote?" → submit "Approve and open vote" → toast "Vote opened for 3 days". The same verb all the way through ([Apple `writing.md`]).

**Acceptance**
- [x] The action for your role is visible without scrolling on every stage (sticky bar).
- [x] No red on No votes.
- [x] Share opens the native share sheet on Android Chrome and iOS Safari.

### S06a–h Case sheets (C22 anatomy applies to all)

| Sheet | Title (new) | Body | Submit (new) |
| :--- | :--- | :--- | :--- |
| approve | Approve for vote? | "Members vote for {pollDays} days. You can't edit the case after this." | Approve and open vote |
| reject | Reject this case? | Reason (required, existing), "The applicant sees your reason." | Reject case (destructive) |
| askEvidence | Ask for documents | Note to applicant (existing field) | Send request |
| noEvidence | Close without support? | Note (existing) · "This closes the case permanently." | Close case (destructive) |
| evidence | Upload documents | C26 upload (≥ 1 file, existing rule) | Submit and reopen vote |
| sanction | Approve disbursement? | C23 facts: amount, beneficiary, fund balance now | Approve disbursement |
| disburse | Disburse ₹42,000 | C23: balance before → after (keep), method, reference | Disburse ₹42,000 → C24 success |
| handover | Record handover | Notes + photos (≥ 1, existing) | Complete and close case → C24 |

---

## S07 Ledger

**Today** (`src/screens/Ledger.tsx`, screenshots 11–12)
- A full-width "Export CSV" pill at the top (F-18).
- `TreasuryBento` + a collapsible allocation chart + a collapsible 6-month chart.
- Search, a SegmentedControl, and Time range + Payment mode Selectors.
- Month groups are muted Cards (not sticky) with green/red tokens.
- Rows: indigo incoming amounts and rainbow mode tokens (F-19).
- Paging uses "Show more (N remaining)" (`Ledger.tsx:415-419`).

**Target**
```
│                               (⬇)  (RK) │ C01; ⬇ = Export CSV (label "Export CSV")
│ Ledger                                   │
│ ╭ Fund Card (compact, 140 tall) ───────╮ │ C05 compact: balance + delta
│ ╰──────────────────────────────────────╯ │
│ ╭──────────────────┬───────────────────╮ │ C17: Paid in / Paid out (selected range)
│ ╰──────────────────┴───────────────────╯ │
│ Last 6 months                        ›   │ C35 paired bars, 120 tall, tap = filter month
│ (⚲ Search by name, note or UTR        )  │ C19 sticky
│ [All][Paid in][Paid out]            (⚙)  │ C18 sticky (⚙ = Time range, Payment mode)
│ DECEMBER 2026       +₹31,200 · −₹42,000  │ sticky month header (13 semibold secondary)
│ ╭──────────────────────────────────────╮ │
│ │(↙) Sunitha Sharma             +₹200  │ │ C10
│ │    Subscription · Nov–Dec · UPI Today│ │
│ │(↗) Case #1010 · Medical    −₹42,000  │ │
│ ╰──────────────────────────────────────╯ │
│ NOVEMBER 2026 …                          │
│ (loads the next 40 as you reach the end) │ IntersectionObserver → setLimit(limit + 40)
```

**Build notes**
- Export: nav-bar icon button. The same CSV function as today.
- Infinite scroll replaces the "Show more" button but uses the **same** `limit` state and +40 step. Keep a visually-hidden "Load more" button for keyboard/screen-reader users.
- Sticky month headers: `position: sticky` via a theme variant on the group header.
- `MODE_COLOR` deleted; mode shown as text in the row subtitle.
- Fund allocation chart → removed on phone; its figures go into a C09 list under a "Where the money went" section header, collapsed by default (`Collapsible`).

**Acceptance**
- [x] The first transaction row is visible within 1.5 screens.
- [x] Month headers stick.
- [x] Incoming amounts are green with "+", outgoing primary with "−".
- [x] CSV output byte-identical to today's for the same filters.

---

## S08 Transaction receipt (sheet)

See C25. Opened from any C10 row (Home, Ledger, Me, Member detail).

**Today**: the X and Done buttons both close the sheet (F-21); a tinted card; "Open case" / "View member" as buttons.

**Acceptance**
- [x] One way to close visible plus swipe/backdrop.
- [x] UTR copy target is 44 × 44.
- [x] Status pill text: "Completed".

---

## S09 Members (directory)

**Today** (`src/screens/Members.tsx:90-190`, screenshot 13)
- A full-width "Add member" pill at the top (admin).
- Search, a SegmentedControl with counts (36 px tall), a role Selector.
- Rows with rainbow `RoleToken`, an `ActiveTag` and a yellow "N due" token.

**Target**
```
│                          (+)  (🔔)  (RK) │ "+" = Add member (admin only)
│ Members                                  │
│ (⚲ Search teachers or schools         )  │
│ [All 312][Active 298][Inactive 14]  (⚙)  │ C18 (⚙ = Role)
│ ╭──────────────────────────────────────╮ │
│ │(AR) Anitha Reddy           ● Active ›│ │ C12
│ │     ZPHS Uppal · Committee           │ │
│ │(AV) Arjun Varma          ○ Inactive ›│ │
│ │     MPPS Keesara · Member   ₹600 due │ │
│ ╰──────────────────────────────────────╯ │
```

**Build notes**
- Add member sheet: C22 anatomy. Fields unchanged. Role uses a `RadioList` (6 roles) instead of a Selector.
- Optional swipe action on a row for treasurer/admin: "Record" (opens S11 for that member). It must also be reachable on Member detail.

**Acceptance**
- [x] Counts match today.
- [x] Search covers name, school and phone exactly as today.

---

## S10 Member detail

**Today** (`Members.tsx:350-530`, screenshots 14–15)
- `ProfileHeader` (avatar, h1, RoleToken, school, 3 tiles).
- "Record payment" on a yellow card.
- **The role Selector applies a privilege change instantly with only an Undo toast** (`Members.tsx:431-450`, F-22).
- MembershipCard (year segmented + 12 tiles with 12 px labels).
- Their cases and payments.

**Target**
```
│ (‹)                                  (⋯) │ ⋯ = Change role… (admin), Call (officials)
│ ╭ Membership Card (C05, member's) ─────╮ │
│ │ PRTU MEMBER                ● Active  │ │
│ │ Arjun Varma                          │ │
│ │ Member no. · Member · MPPS Keesara   │ │
│ │ ▮▮▮▮▮▮▯▯▯▯▯▯ 6 of 12 months · 2026    │ │
│ ╰──────────────────────────────────────╯ │
│ [₹ Record][☎ Call][▤ Cases][⋯ More]      │ C07 (role-gated as today)
│ ╭──────────────────┬───────────────────╮ │ C17: Contributed ₹3,600 | Member since 2021
│ ╰──────────────────┴───────────────────╯ │
│ 2026                    [2025][2026]     │ C28 month grid + year segmented
│ ╭ Jan ✓ Feb ✓ Mar ✓ Apr ✓ … ───────────╮ │
│ ╰──────────────────────────────────────╯ │
│ Cases (2)                         All ›  │ C11
│ Payments                          All ›  │ C10
├──────────────────────────────────────────┤
│ [        Record ₹600 (6 months)        ] │ C21 sticky (treasurer/admin, when dues > 0)
```

**Build notes**
- **Role change (UX-only):** `⋯ → Change role…` opens a sheet with a `RadioList` of roles, then a review line ("Arjun Varma: Member → Treasurer. Treasurers can record payments and disburse funds.") and "Change role". The store action is the same `setRole`. Keep the Undo toast after it as well.
- Phone number shown only to officials (existing rule). "Call" uses `tel:`.
- Record payment opens S11 with `isSelf={false}`.

**Acceptance**
- [x] A role can't change without an explicit confirm.
- [x] The month grid labels are ≥ 13 px.
- [x] No yellow card.

---

## S11 Pay dues / Record payment (sheet)

**Today** (`Members.tsx:809-875`, screenshot 19)
- `height="tall"` with half the sheet empty (F-23).
- A checkbox list of due months, a payment method Selector, an optional UTR (also shown for self-pay).
- **The amount only appears inside the button label** (F-24).

**Target** = C23 with the month picker:
```
            ───
 Cancel          Pay dues                (or "Record payment · Arjun Varma")
                 ₹200
           for Nov and Dec 2026
 Months                                    Select all
 ╭──────────────────────────────────────╮
 │ ☑ November 2026                ₹100  │  CheckboxList (existing), oldest first
 │ ☑ December 2026                ₹100  │
 ╰──────────────────────────────────────╯
 Paid with
 ╭──────────────────────────────────────╮
 │ (●) UPI   ( ) Bank   ( ) Cash  ( ) Cheque │ RadioList
 ╰──────────────────────────────────────╯
 UTR / reference (optional)  [            ]   all methods (cash receipts use it too)
 You'll be Active through Dec 2026.            consequence line (if computable from existing helpers; else omit)
 [               Pay ₹200                ]     pinned
```

**Build notes**
- `height="hug"`.
- The amount updates live from the selection (existing `sel.length × fee`).
- After submit, show C24 "Paid ₹200" / "Recorded ₹600 for Arjun Varma".
- Self-pay keeps the same store action. The reference field stays optional for every method, as today (`detectPaymentMode` reads `RCPT` refs for cash).

**Acceptance**
- [x] The sheet hugs its content.
- [x] The amount is visible above the fold.
- [x] The button label equals the displayed amount.

---

## S12 Me

**Today** (`src/screens/Me.tsx`, screenshots 16–18)
- ProfileHeader.
- A "Subscription due" card that shows **₹0 in green** when nothing is due (F-25).
- MembershipCard, My cases.
- "Display & readability" segmented controls, then notification switches as loose rows.
- Fund settings MetadataList with an **"Edit" button rendered as "E."** (F-26).
- A demo switcher Collapsible, "Sign out (Phone + OTP screen)", and a "Reset demo data" ghost button.

**Target**
```
│ Me                                 (🔔)  │ large title
│ ╭ Membership Card (C05) ───────────────╮ │ tap = flip (optional)
│ ╰──────────────────────────────────────╯ │
│ [₹ Pay][🧾 History][▦ Card QR][? Help]   │ C07 (Pay shows only when dues > 0)
│ ╭ Due: ₹200 for Nov–Dec    [Pay ₹200] ─╮ │ ONLY when dues > 0 (orange status row)
│ ╰──────────────────────────────────────╯ │
│ 2026 membership                          │ C28
│ My cases                          All ›  │ C11 ×3
│ Display                                  │ C36 group: Appearance [Light|Dark|System], Text size [Std|Large|Extra]
│ Notifications                            │ C36 switches ×4
│ Fund settings · admins                   │ C36 value rows → Fund settings sheet (C23 review)
│ Demo                                     │ C36: "Switch demo account" › (sheet with 8 rows)
│ ╭ Sign out ────────────────────────────╮ │ C36 centred accent row
│ ╰──────────────────────────────────────╯ │
│ ╭ Reset demo data ─────────────────────╮ │ C36 centred red row → AlertDialog (existing)
│ ╰──────────────────────────────────────╯ │
│ PRTU Welfare · demo build 2026.12        │ 13 secondary footer
```

**Build notes**
- The due card is hidden when dues = 0 (the Membership Card already says *Active*).
- Fund settings: the "Edit" button is gone (fixes "E."). Each value row opens `FundSettingsSheet`, which gains a review step: changed values listed as `old → new` above "Save changes" (UX-only; same `updateSettings` action).
- Demo switcher: from Collapsible to a row → sheet (C22) with the 8 accounts (C12 rows). The same switch action and toast.
- "Sign out (Phone + OTP screen)" → "Sign out".

**Acceptance**
- [x] No "E." truncation at 320 px.
- [x] No ₹0 due card.
- [x] Every row ≥ 44 tall.
- [x] Reset still asks for confirmation.

---

## S13 Notifications (sheet)

See C33. Opened from the bell on any tab root.

**Today**: a Popover with a segmented All/Action/Updates control, colored tiles and max 8 items.

**Acceptance**
- [x] Full-height-capped sheet on phone.
- [x] Action items first.
- [x] "Mark all read" works (existing read-ids logic).
- [x] Each row navigates to the same target as today.

---

## Cross-screen QA matrix (run before calling the redesign done)

| Check | 320 × 568 | 375 × 667 | 390 × 844 | 430 × 932 |
| :--- | :--- | :--- | :--- | :--- |
| No horizontal scroll (except chip rows) | ☐ | ☐ | ☐ | ☐ |
| No truncated button labels | ☐ | ☐ | ☐ | ☐ |
| Tab bar labels visible | ☐ | ☐ | ☐ | ☐ |
| Text size *Extra*: no clipped rupee figures | ☐ | ☐ | ☐ | ☐ |
| Dark mode: status colors use dark values | ☐ | ☐ | ☐ | ☐ |
| Reduced motion: no slide, no flip | ☐ | ☐ | ☐ | ☐ |
| Reduced transparency: bars solid | ☐ | ☐ | ☐ | ☐ |
| All 8 demo roles walk their main flow | ☐ | ☐ | ☐ | ☐ |
