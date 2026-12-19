# PRTU Welfare — Mobile App UX Architecture, Apple Glassmorphism Direction & Content Mapping

> **Platform Scope**: Mobile App Only (`390×844` / `393×852` iPhone reference viewport, scaling cleanly across modern mobile phones). Zero desktop sidebars, zero desktop dashboard chrome.
> **Aesthetic Direction**: Apple iOS Human Interface Guidelines + Liquid / Frosted Glassmorphism — calm, deeply trustworthy, thumb-first single-column mobile experience tailored for Telangana government school teachers.

---

## 1. Mobile Visual & Ergonomic Philosophy (Apple + Glassmorphism)

### Core Mobile Design Principles
1. **Single-Column Calm Clarity**: Every screen flows vertically in one effortless thumb-scrollable column with generous `16px` horizontal screen gutters, `16px–20px` card internal padding, and `12px–16px` vertical rhythm.
2. **Three Frosted Glass Depth Tiers**:
   - **Layer 0 — Ambient Mobile Canvas**: Subtle cool alabaster / soft atmospheric mist (Light) or deep midnight slate atmospheric backdrop (Dark) so translucent glass cards float naturally.
   - **Layer 1 — Frosted Glass Content Cards**: `20px–24px` rounded cards (`rgba(255,255,255,0.72)` light / `rgba(28,32,42,0.72)` dark, `backdrop-filter: blur(20px)`, subtle 1px specular border).
   - **Layer 2 — Floating Glass Bottom Tab Bar & Slide-Up Sheets**: Pill-shaped floating frosted tab dock anchored above the iOS home indicator + native drag-handle slide-up bottom sheets (`28px` top radii, dimmed scrim) for every focused workflow (Pay Dues, Transaction Receipt, Governance Stage Actions, Add Member, QR Pass).
3. **Thumb-Zone Ergonomics & Legibility**:
   - Minimum `44×44 pt` tap targets on every button, vote pill, month tile, and icon control.
   - Sticky bottom primary action bars on forms and case detail screens so key decisions happen comfortably within thumb reach.
   - Strict `tabular-nums` on every Indian Rupee amount (`₹11,74,700`), case number (`#1007`), and countdown timer.
   - Full support for **Light / Dark / System** appearance and **Standard / Large / Extra Large** text scales without horizontal overflow or button clipping.

### Mobile App Shell Blueprint (393 × 852 pt)

```
┌───────────────────────────────────┐
│ 9:41         [  ●  ]       5G 100%│  ← iOS Status Bar / Safe Area
├───────────────────────────────────┤
│ [Crest] PRTU Welfare       [🔔 3] │  ← Frosted Sticky Top Header
├───────────────────────────────────┤
│                                   │
│   ┌───────────────────────────┐   │
│   │  Frosted Glass Hero Card  │   │  ← Single-Column Scrollable
│   └───────────────────────────┘   │     Mobile Content Feed
│                                   │     (16px side margins)
│   [Quick Action 1][2][3][4]       │
│                                   │
│   ┌───────────────────────────┐   │
│   │  Action / Content Cards   │   │
│   └───────────────────────────┘   │
│                                   │
│  ╭─────────────────────────────╮  │
│  │ Home  Cases Ledger Members Me│ │  ← Floating Frosted Glass
│  ╰─────────────────────────────╯  │     5-Tab Bottom Bar
│              ─────                │  ← Home Indicator
└───────────────────────────────────┘
```

---

## 2. Mobile Navigation & Complete Route Map

### 5-Tab Floating Bottom Navigation Bar
| Tab | Route | Icon | Purpose |
| :---: | :--- | :--- | :--- |
| **1** | `#/` | Home | Fund balance, quick actions, Needs You (max 3), featured open poll, monthly pulse, recent activity |
| **2** | `#/cases` | Folder / Document | Browse, search, filter, sort all cases; raise a new case |
| **3** | `#/ledger` | Receipt / Chart | Append-only open ledger, 6-month interactive chart, CSV export, digital receipts |
| **4** | `#/members` | People | Teacher directory, status/role filters, official call/record, admin add member |
| **5** | `#/me` | Person Circle | Own membership card + QR, pay dues, own cases, preferences, Admin Fund Settings |

### Secondary Full-Screen Mobile Views & Slide-Up Sheets
| View / Sheet | Trigger | Purpose |
| :--- | :--- | :--- |
| **Sign In & OTP** | Signed-out root | 10-digit Indian mobile input, 6-digit OTP (`123456`), 8 one-tap Demo Accounts |
| **Notifications Center** | Top-right Bell icon (badge) | Full-screen mobile feed: Action items pinned first, Own case updates below, per-user read state |
| **Raise a New Case** (`#/cases/new`) | `+ Raise` on Home / Cases | Focused single-column mobile form with live eligibility & balance guards |
| **Case Detail** (`#/cases/<id>`) | Tap any case card | Full case view, compact stage stepper, voting card, Admin-only tally, docs, audit timeline, sticky role CTA |
| **Case Governance Sheets** | Sticky bottom CTA on Case Detail | Stage 1 Approve/Reject, Stage 3 Mgmt Review, Stage 4 Evidence Upload, Stage 5 Co-Sanction, Stage 6 Disbursement, Stage 7 Handover |
| **Member Detail** (`#/members/<id>`) | Tap any member row | Digital membership card, official controls, 12-month payment calendar matrix, member's cases |
| **Pay / Record Dues Sheet** | `Pay Dues` / `Record Payment` | Multi-month checklist, payment mode tiles, optional receipt ref, instant ledger credit |
| **Transaction Receipt Sheet** | Tap any row in Home / Ledger | Verified immutable digital receipt sheet |
| **Add Member Sheet** | `+ Add` on Members (Admin only) | Add teacher with auto-assigned current joining month |
| **Membership QR Pass Modal** | `Show QR` on Me | Scannable full-focus glass ID pass |

---

## 3. Screen-by-Screen Mobile Content Mapping

### 01 · Sign In & OTP (`01-mobile-sign-in-and-otp.jpg`)
- **Step 1 (Mobile Entry)**:
  - Compact top PRTU crest + `"PRTU Welfare"` + `"Teachers' Mutual Welfare Portal"`.
  - Clean glass input card: `Mobile Number` (`+91`, spaces, dashes, or leading `0` accepted) + full-width `"Send 6-Digit OTP"` button.
  - Compact 4-pill trust strip (`Open Ledger · Democratic Voting · Dual Sanction · Handover Proof`).
  - Scrollable **Demo Quick-Access List** (8 one-tap cards covering Admin, President, Secretary, Treasurer, Committee x2, Active Member, Inactive Member 5 mo).
- **Step 2 (6-Digit OTP)**:
  - Back chevron + `"Verify OTP"`, subtitle `"Sent to +91 98480 00007 · Change number"`.
  - 6 crisp glass OTP digit boxes + `"Demo OTP: 123456"` pill.
  - Full-width `"Verify & Enter"` CTA pinned cleanly above mobile numeric keypad.

### 02 · Home (`02-mobile-home.jpg`)
- **Top Header**: PRTU crest + `"PRTU Welfare"` (left) + Notifications Bell with unread badge (right).
- **Hero Fund Balance Card**:
  - Label `"Shared Fund Balance"` + Eye icon toggle (`Hide/Show balance`, persisted) + `"Updated 2m ago"`.
  - Large tabular balance `₹11,74,700` (or `₹ ••••••`) + net change pill `+₹4,200 this month`.
  - Sub-line: `48 active teachers · 60 members`.
- **4-Tile Quick Action Strip**:
  - `Pay Dues` (with due dot), `Raise Case`, `Vote`, and role-aware 4th tile: `Record Pay` (Treasurer/Admin) **or** `Ledger` (others).
- **Needs You Section (Up to 3 Compact Action Cards)**:
  - Prioritized tasks for the signed-in user (pay dues, vote, approve, sanction, review, disburse, hand over, upload evidence) with right chevron / action pill.
- **Featured Open Poll Card**:
  - Single unvoted open poll closing soonest (`#1007 · Medical · Closes 1d 14h · ₹45,000`).
  - Tactile 3-button voting bar (`Yes`, `No`, `N/A`) — or soft eligibility explainer for inactive members.
- **This Month Pulse Card**:
  - Split 2-column mini summary: `Paid In +₹5,800 (58)` | `Paid Out -₹1,600 (1)`.
- **Recent Activity List (Last 4 Ledger Entries)**:
  - Compact rows (date, member/case, mode, `+/- ₹`), each tapping open the Transaction Receipt bottom sheet + `"View Full Ledger →"`.

### 03 · Cases List (`03-mobile-cases-list.jpg`)
- **Top Header**: `"Cases"` + `+ Raise` pill button (shows eligibility lock tooltip if inactive or already has 1 open case).
- **2×2 Compact KPI Strip**: `Open Requests (6)`, `Voting Open (2)`, `Disbursed (₹2,50,000)`, `Completed (4)`.
- **Search & Horizontal Filter Rail**:
  - Glass search input (`title, name, or #1001`).
  - Horizontal scrollable filter chips: `All`, `Needs me (2)`, `In progress`, `My cases`, `Closed`.
  - Compact inline dropdown pills: `Category: All ▾` + `Sort: Newest ▾`.
- **Single-Column Case Cards**:
  - Each card shows `#1007`, Stage Status Pill, Category Pill, Title, Applicant & Beneficiary (`Relation`), Amount (`₹45,000`), poll countdown / action badge, and full-card tap into Case Detail.

### 04 · Raise a New Case (`04-mobile-raise-new-case.jpg`)
- **Top Header**: `←` Back + `"Raise a Case"` + `#1013` badge.
- **Live Eligibility Pill Banner**: `✓ Active (24 mo) · ✓ 0 Open Cases · Max ₹1,00,000 (Fund ₹11,74,700)`.
- **Single-Column Glass Form**:
  - Category chips (7 choices: `Medical`, `Accident`, `Death / Funeral`, `Education`, `Marriage`, `Natural calamity`, `Other`).
  - `Case Title` (min 5 chars + live counter).
  - `Beneficiary Name` & `Relation to Member`.
  - `Requested Amount (₹)` (`₹1,000`–`₹1,00,000`, `<= balance`).
  - `Hardship Description` (min 20 chars + live counter).
  - `Supporting Documents / Camera Photos` (optional, auto-compressed to 640px JPEG, removable thumbnail chips).
- **Sticky Frosted Bottom Bar**: Full-width `"Submit Case for Approval"` CTA.

### 05 · Case Detail & Voting (`05-mobile-case-detail-voting.jpg`)
- **Top Header**: `←` Back + `"Case #1007"` + Share button.
- **Compact Stage Progress Card**: Horizontal 8-dot / pill progress track showing current stage (`Stage 2 of 8 · Voting Open`).
- **Case Summary Card**: Prominent `₹45,000` + `Medical` pill + Title + Applicant/Beneficiary/Created metadata + Full description.
- **Democratic Voting Card (`Poll Round 1 · Closes 1d 14h`)**:
  - 3 full-width segmented vote pills (`Yes`, `No`, `N/A`).
  - Helper text: *"Active members only · Change vote until poll ends. Applicant cannot vote."*
  - **Admin-Only Private Tally Box** (`LOCK · Admin Only`): Progress bar (`>50% of Yes+No`), Yes/No/N/A counts, and `"Simulate Votes (Demo)"` button. Non-admins see only `"Poll round 1 closed"`.
- **Documents & Proof Strip**: Filter chips (`All`, `Request`, `Evidence`, `Handover`) + horizontal scrollable photo thumbnails.
- **Audit History Timeline**: Vertical chronological audit feed with timestamps, actors, and roles.
- **Sticky Bottom Role-Action Bar**: Renders the single primary governance CTA allowed for the signed-in user's role at the current stage (or Self-Case Guard banner if applicant).

### 06 · Case Lifecycle Governance Bottom Sheets (`06-mobile-case-stage-sheets.jpg`)
- **Sheet A (Pres/Sec — Stage 1 & Stage 5)**: Approve for Voting / Reject with mandatory reason; Stage 5 Dual Co-Sanction tracker (`President ✓ / Secretary ○`) + Concurrency alert (`"This case has moved on"`).
- **Sheet B (Management Stage 3 & Applicant Stage 4)**: Request Evidence / Close (No Evidence) with reason; Applicant Evidence Upload (`>= 1 doc` + note → opens `Poll Round N+1`).
- **Sheet C (Treasurer Stage 6 & Committee Stage 7)**:
  - Treasurer Disbursement: Balance guard (`<= fund balance`), Mode selector (`Bank Transfer`, `UPI`, `Cheque`, `Cash`), UTR/Ref (`>= 4 chars`), Append-only debit preview.
  - Committee Handover: Handover notes + mandatory Photo upload (`>= 1 photo`, 640px JPEG) → `Complete & Close Case`.

### 07 · Open Ledger & Receipt Sheet (`07-mobile-open-ledger-and-receipt.jpg`)
- **Ledger Screen**:
  - Top bar: `"Ledger"` + `"Append-Only"` badge + `CSV` export icon + `+ Record` (Treasurer/Admin).
  - Compact Balance + Paid In / Paid Out glass summary card.
  - **Interactive 6-Month Bar Chart**: Tap any month bar to filter the list (`Filtered: Dec 2026 [×]`).
  - Search input + horizontal filter chips (`All`, `Paid In`, `Paid Out`, `Period ▾`, `Mode ▾`).
  - Immutable ledger transaction rows (`Opening`, `Subscription`, `Disbursement`).
- **Transaction Receipt Bottom Sheet**:
  - Drag handle + Verified Entry ID, prominent `+₹100` / `-₹35,000`, Member, Case `#`, Date/Time, Mode, Reference, Recorded By, `Copy Ref` & `Close`, `"Append-only · cannot be edited or deleted"`.

### 08 · Members Directory & Add Member Sheet (`08-mobile-members-and-add.jpg`)
- **Members Screen**:
  - Top bar: `"Members"` (`60 · 48 Active`) + `+ Add` button (Admin only).
  - Search bar (`name, phone, school, district, role`) + horizontal filter pills (`All`, `Active`, `Inactive`, `Role ▾`).
  - Single-column member cards: Avatar, Name, Role pill, Active/Streak pill (`Active · 24 mo` / `Inactive · 5 mo`), School & District, **Officials-only Call icon**, and **Treasurer/Admin Record ₹ icon**.
- **Add Member Bottom Sheet (Admin Only)**:
  - Full Name, 10-Digit Mobile, School Name, Telangana District picker, Role picker, read-only `"Joining Month: 2026-12 (Current month)"`, `"Add Member"` CTA.

### 09 · Member Detail & Payment Calendar (`09-mobile-member-detail.jpg`)
- **Top Header**: `←` Back + `"Member Profile"` + Official `Call` button (hidden for Members).
- **Digital Membership Card**: PRTU crest, Member Name, ID, Role pill, School & District, `"Member since YYYY-MM"`, Active/Inactive badge.
- **3-Column Stats Strip**: `Contributed (₹)`, `Streak (mo)`, `Unpaid Dues (₹)`.
- **Role-Gated Controls Row**: `Call` (Officials), `Record Dues` (Treasurer/Admin), `Change Role` picker (Admin only, disabled on own profile).
- **12-Month Payment Calendar Matrix**: Compact 4×3 grid for selected year (`2026`) with crisp legend & tile states (`Paid ✓`, `Grace / Due`, `Missed Gap`, `Pre-join`, `Future`); tapping unpaid months opens Payment Sheet.
- **Member's Cases List**: Cards or empty state explaining 12-month eligibility.

### 10 · Me, Preferences & Admin Fund Settings (`10-mobile-me-and-settings.jpg`)
- **Profile & Dues Section**:
  - Own Digital Membership Card with `"Show QR"` button.
  - Streak & Dues card with `"Pay Dues Now"` button + quick links to Payment History & Own Cases.
- **iOS Grouped Preferences Section**:
  - `Appearance`: Segmented control (`Light` | `Dark` | `System`).
  - `Text Size`: Segmented control (`Standard` | `Large` | `Extra Large`).
  - `Notifications`: Switches for `Polls`, `Dues`, `Cases`, and `Pop-up Messages` (*"Errors always show"*).
- **Admin-Only Fund Settings Section (`LOCK · Admin Only`)**:
  - All 5 validated numeric inputs with min/max captions (`Monthly Fee ₹10–₹10,000`, `Active Months 1–36`, `Min Case ₹100–₹10,00,000`, `Max Case Min–₹50,00,000`, `Poll Days 1–30`) + `"Changes apply immediately"` + `"Save Settings"`.
- **Account & Demo Section**:
  - `"Sign Out"` + destructive `"Reset Demo Data"`.

### 11 · Notifications Center, Pay Dues Sheet & QR Pass (`11-mobile-notifications-dues-qr.jpg`)
- **Notifications Screen**: Full mobile view with `"Mark all read"`, tabs (`All`, `Actions`, `Updates`), Action items pinned first (newest first) with unread dots, Own Case Updates below, per-user read persistence.
- **Pay / Record Dues Bottom Sheet**: Multi-select unpaid month checklist (flagging Missed Gap vs Grace Month), Payment Mode tiles (`UPI`, `NetBanking/IMPS`, `Bank Transfer`, plus `Cash · District Receipt` for Treasurer/Admin), Optional Receipt Ref input, Live total (`2 × ₹100 = ₹200`), `"Confirm Payment"` CTA.
- **Membership QR Pass Modal & Mobile Toasts**: Full-focus frosted glass ID Pass with scannable QR code + compact bottom-floating mobile glass toast patterns (Success, Always-shown Error `"This case has moved on"`, Storage-full warning).
