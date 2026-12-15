# PRTU Welfare — Client Demo Guide, Vercel Hosting & End-to-End QA Checklist

A complete operational handbook for deploying **PRTU Welfare** online on Vercel, demonstrating every feature start-to-end to stakeholders, and running a thorough pre-release QA pass.

---

## 1. Vercel Deployment Guide (Go Live in 2 Minutes)

This repository is pre-configured for zero-config Vercel hosting:
- `vercel.json` — Vite build settings, SPA rewrite rules, immutable asset caching, and security headers.
- `package.json` — `"engines": { "node": ">=22.13.0" }` so Vercel provisions Node 22+ automatically.
- `index.html` — Responsive viewport, light/dark `theme-color`, and WhatsApp/Slack/Teams Open Graph preview metadata.
- `.gitignore` — Excludes `node_modules/`, `dist/`, and `.vercel/`.

### Option A — Deploy via Vercel CLI (Fastest for Instant Test Link)
```bash
npm install
npm run build
npx vercel            # First run: links project & returns a Preview URL
npx vercel --prod     # Publishes a stable Production URL to share with the client
```

### Option B — Deploy via GitHub + Vercel Dashboard (Recommended for Ongoing Updates)
1. Push this repository to GitHub (or GitLab / Bitbucket).
2. Open [vercel.com/new](https://vercel.com/new) and import the repository.
3. Verify auto-detected settings (already prefilled via `vercel.json`):
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
   - **Node.js Version:** `22.x`
4. Click **Deploy** — Vercel generates a live HTTPS URL (`https://<project>.vercel.app`) with automatic previews on every push.

> **Important Note on Browser Persistence:** This demo stores mutations (`localStorage` key `prtu-welfare:v2`) locally in each visitor's browser. Each client device gets a clean, isolated sandbox. Before or after a live presentation, reset state anytime via **Me → Reset demo data**.

---

## 2. Phone Number & Demo Account Configuration

All **60 seeded Telangana teachers** (plus any new teacher added by Admin during a demo) can sign in using their 10-digit mobile number with the fixed **Demo OTP: `123456`**.

### Primary Demo Accounts (Memorable Numbers)

| Role | Name | Mobile Number | Demo OTP | District | Status | Best Used To Demonstrate |
|---|---|---|---|---|---|---|
| **Admin** | Ravi Kumar | `+91 98480 00001` | `123456` | Hyderabad | Active (34 mo) | Fund settings, add member, change roles (with Undo), simulate poll votes |
| **President** | Srinivas Rao | `+91 98480 00002` | `123456` | Hanamkonda | Active (36 mo) | Approve submitted case `#1009`, close open polls, co-sanction `#1005` |
| **Secretary** | Lakshmi Devi | `+91 98480 00003` | `123456` | Karimnagar | Active (36 mo) | Approve polls, second-signature sanction on `#1005` → moves to Disbursement |
| **Treasurer** | Venkatesh Goud | `+91 98480 00004` | `123456` | Nalgonda | Active (30 mo) | Disburse ₹50,000 on `#1004` (logs UTR to Ledger), collect dues for any teacher |
| **Committee** | Anitha Reddy | `+91 98480 00005` | `123456` | Khammam | Active (28 mo) | Review failed poll `#1008` (ask evidence / close), upload handover photo on `#1003` |
| **Committee** | Prakash Naidu | `+91 98480 00006` | `123456` | Warangal | Active (26 mo) | Alternate committee reviewer & field handover verification |
| **Member (Active)** | Sunitha Sharma | `+91 98480 00007` | `123456` | Siddipet | Active (20 mo) | Vote on `#1007` & `#1010`, upload requested evidence on own case `#1006` |
| **Member (Non-active)** | Arjun Varma | `+91 98480 00008` | `123456` | Suryapet | Non-active (5 mo) | Eligibility guardrails: blocked from voting & raising a case until 12-mo streak |

> **Fast Demo Switching:** Once signed in, open **Me → Account & demo switcher** to jump between all 8 roles in one tap, or tap **Sign out** to showcase the Phone + OTP screen again.

---

## 3. Seeded Case Map (All 8 Lifecycle Stages Ready on Load)

| Case | Status | Amount | Category | Highlight for Client Demo |
|---|---|---|---|---|
| `#1009` | **Submitted** | ₹50,000 | Marriage | Waiting for President/Secretary approval (`Approve for poll` or `Reject`) |
| `#1010` | **Voting open (Round 2)** | ₹42,000 | Other | Re-poll after Round 1 failed & applicant added orthopaedic evidence |
| `#1007` | **Voting open (Round 1)** | ₹75,000 | Death / Funeral | Live community bereavement poll (`Yes` / `No` / `N/A` quick vote on Home) |
| `#1008` | **Management review** | ₹45,000 | Medical | Poll did not reach >50%; Committee/Office can request evidence or close |
| `#1006` | **Evidence requested** | ₹35,000 | Medical | Sunitha Sharma (`98480 00007`) uploads hospital estimate → triggers Round 2 poll |
| `#1005` | **Sanction (1 of 2)** | ₹1,00,000 | Medical | President already signed; Secretary (`98480 00003`) signs to unlock Disbursement |
| `#1004` | **Disbursement** | ₹50,000 | Education | Both sanctions complete; Treasurer (`98480 00004`) releases funds with UTR |
| `#1003` | **Handover** | ₹60,000 | Calamity | Disbursed + flood damage photo attached; Committee (`98480 00005`) records handover photo |
| `#1001` | **Closed (Completed)** | ₹80,000 | Medical | Full completed audit trail + protected handover photo |
| `#1011` | **Closed (Completed)** | ₹55,000 | Medical | Second completed case with campus cheque handover photo |
| `#1012` | **Closed (Rejected)** | ₹30,000 | Other | Demonstrates transparent rejection reason on audit timeline |
| `#1002` | **Closed (No evidence)** | ₹40,000 | Accident | Demonstrates closure when follow-up evidence was not provided |

---

## 4. Start-to-End Client Demonstration Script (~15 Minutes)

### Pre-Demo Prep (30 Seconds)
1. Open the Vercel URL in a clean window (recommended: test both desktop and mobile viewport).
2. If you previously clicked around, go to **Me → Reset demo data** so every case starts in its pristine seeded state.
3. Sign out so the client starts from the **Phone + OTP Sign-In** screen.

### Act 1 — Phone Number + OTP Sign-In & Theme Craft (2 min)
1. Show the editorial hero banner and toggle **Light / Dark mode** (top-right Sun/Moon icon) to highlight the warm archival ledger off-white vs. deep chalkboard dark surface.
2. Enter **`9848000001`** (Ravi Kumar — Admin) and click **Send demo OTP**.
3. Show the matched teacher preview card (`Ravi Kumar · Admin · Hyderabad`), tap **Fill 123456** (or type `123456`), and click **Verify & sign in**.
4. Point out the confirmation toast and smooth screen transition.

### Act 2 — Home Dashboard & Google Pay–Style Voting Card (2 min)
1. Walk through the **Skymetrics Minimal Bento** layout:
   - Full-width **Welfare fund balance** card (toggle the **Eye icon** to show privacy masking for public viewing).
   - **2×2 KPI Grid** (`Active teachers`, `Disbursed`, `Open polls`, `Your dues`).
   - Side-by-side **Participation** pill-bar chart and **Your membership** semicircle arc gauge.
2. Scroll to **Voting now**:
   - Highlight the clean **Google Pay–style poll cards** (`#1010` and `#1007`): teacher portrait avatar, tabular rupee amount, sleek 6px consensus bar, and balanced `Yes / No / N/A` action pills.
   - Tap **`Yes`** on `#1007` — show instant vote confirmation toast, live percentage update, and locked-in checkmark state.

### Act 3 — Complete End-to-End Governance Workflow (4 min)
Walk through how a single welfare case moves through real separation of powers:
1. **Approve Submitted Case (President — `98480 00002`):**
   - Switch to **Srinivas Rao (President)** via **Me → Account & demo switcher**.
   - Open the **Notification Bell** (top-right) → notice actionable badge → click **Case `#1009`** (*Daughter's wedding support*, ₹50,000).
   - Click **Approve for poll** → confirm → status immediately moves to **Voting open**.
2. **Dual Sanction Sign-Off (Secretary — `98480 00003`):**
   - Switch to **Lakshmi Devi (Secretary)** → open **Case `#1005`** (*Mother's cancer chemotherapy*, ₹1,00,000).
   - Point out President has already signed (1 of 2); click **Approve disbursement** → status advances to **Disbursement**.
3. **Treasury Payout (Treasurer — `98480 00004`):**
   - Switch to **Venkatesh Goud (Treasurer)** → open **Case `#1004`** (*Son's B.Tech tuition fees*, ₹50,000).
   - Click **Disburse ₹50,000** → choose payment mode (`Bank transfer` / `UPI`) + enter UTR reference (e.g. `NEFT-SBIN-998811`) → submit.
   - Point out the toast with **View ledger** link and reduced live fund balance.
4. **Field Handover Verification (Committee — `98480 00005`):**
   - Switch to **Anitha Reddy (Committee)** → open **Case `#1003`** (*House roof damaged in monsoon floods*, ₹60,000).
   - Click **Hand over & capture moments** → enter handover note + attach any photo → submit → case completes and moves to **Closed (Completed)**.

### Act 4 — Evidence & Re-Poll Safety Net (2 min)
1. Switch to **Sunitha Sharma (Active Teacher — `98480 00007`)**.
2. Open **Case `#1006`** (*Kidney stone laser surgery*, ₹35,000) which is in **Evidence requested**.
3. Upload a sample document/note via **Upload supporting evidence** → show how the case automatically opens **Poll Round 2** for a fresh member vote.

### Act 5 — Protected View-Only Document Viewer (1.5 min)
1. Open **Case `#1001`** or **Case `#1003`** and tap any attached **Photo / Document** thumbnail.
2. Demonstrate privacy controls:
   - Diagonal **viewer watermark** baked into the `<canvas>` pixels (shows the currently signed-in teacher's name + date).
   - **Zoom In / Zoom Out / Reset** controls work smoothly, with no download or print buttons.
   - Right-click context menu & print/save shortcuts are blocked; switching browser tabs activates the **privacy blur curtain**.

### Act 6 — Open Ledger & GPay-Style Receipts (1.5 min)
1. Navigate to **Ledger**.
2. Show the **Fund utilization** pill chart + **6-month Collections & payouts** dual-line chart.
3. Filter by **Paid out**, **This month**, or **UPI / IMPS / Bank transfer**.
4. Tap any monthly transaction row → open the **Transaction Receipt Sheet** → tap **Copy UTR** → click **Export CSV**.

### Act 7 — Membership Heatmap & Non-Active Guardrails (1 min)
1. Open **Me** as **Sunitha Sharma (`98480 00007`)** → toggle the **GitHub-style Contribution Heatmap** between **3Y** and **1Y** and tap any month cell to inspect payment status.
2. Switch to **Arjun Varma (`98480 00008` — Non-active, 5 mo streak)** → try **New case** or voting on **Home** → show the clear eligibility guardrail explaining the 12-month continuous subscription rule.

### Act 8 — Admin Controls & Adding a Live Teacher (1 min)
1. Switch back to **Ravi Kumar (Admin — `98480 00001`)**.
2. Go to **Members → Add** → register a new teacher with a custom 10-digit number (e.g., `9848099999`), then optionally **Sign out** and log in with that brand-new number + OTP `123456`!
3. Open **Me → Fund settings** to show live configurable rules (`₹100/mo`, `12 mo` active streak, min/max caps, poll duration) and **Notifications** toggles.

---

## 5. End-to-End QA Testing Checklist

Run through every checkbox before sharing the production Vercel URL with the client.

### A. Build, Hosting & Deployment
- [ ] `npm test` passes all unit tests (`src/domain.test.ts` — 11/11).
- [ ] `npm run build` (`tsc --noEmit && vite build`) exits with `0` errors.
- [ ] `npx astryx doctor --built src` and `npx astryx doctor --built dist` report `0 fail`.
- [ ] Vercel URL loads over HTTPS with no console errors or 404s on `/images/*` or `/favicon.svg`.
- [ ] Refreshing the browser on a hash route (`/#/cases/c1007`, `/#/ledger`, `/#/members`) loads cleanly without 404.
- [ ] Sharing the Vercel URL in WhatsApp/Slack/Teams displays title, description, and hero preview image.

### B. Phone Number + OTP Sign-In & Session
- [ ] Entering fewer than 10 digits or a number not starting with `6–9` displays inline validation error.
- [ ] Entering an unregistered 10-digit number (`9999999999`) shows a helpful "not found" error.
- [ ] Entering `9848000001` (or `+91 98480 00001`) advances to OTP step showing Ravi Kumar's avatar, name, role, and district.
- [ ] Entering wrong OTP (`000000`) shows inline error and blocks sign-in.
- [ ] Clicking **Fill 123456** or typing `123456` signs in and shows a welcome toast.
- [ ] Clicking **Change number** returns cleanly to step 1 and clears OTP state.
- [ ] Tapping **OTP** button on any Quick Demo Account row pre-fills that account into the OTP form.
- [ ] Tapping any Quick Demo Account row directly signs in immediately.
- [ ] Refreshing the browser preserves the signed-in session; **Sign out** returns to Login and clears user state.

### C. Role-Based Access Control (RBAC)
- [ ] **Non-active Member (`98480 00008`):** Cannot vote on open polls; blocked from creating a new case with clear streak explanation.
- [ ] **Active Member (`98480 00007`):** Can vote on others' polls; cannot vote on own case; cannot see President/Treasurer/Admin action buttons.
- [ ] **President (`98480 00002`) & Secretary (`98480 00003`):** Can approve/reject submitted cases (`#1009`), close polls, and co-sanction (`#1005`); cannot sign twice for the same office; cannot act on own case.
- [ ] **Treasurer (`98480 00004`):** Sees **Disburse** on `#1004` and **Record payment** on unpaid members' profiles; cannot disburse if balance < case amount.
- [ ] **Committee (`98480 00005` / `00006`):** Sees **Ask for evidence** / **Close — no evidence** on `#1008`, and **Hand over & capture moments** on `#1003` (requires at least 1 image file).
- [ ] **Admin (`98480 00001`):** Sees **Add member**, **Role selector** (with **Undo** toast), **Fund settings**, and **Simulate member votes (demo)** on open polls.

### D. Core Workflows & Business Rules
- [ ] **New Case Form:** Inline validation fires for title (<5 chars), beneficiary (<3 chars), amount (outside min–max), and description (<20 chars); valid submission opens the new case immediately.
- [ ] **Single Open Case Limit:** A member with an active open case cannot raise a second case until the first is closed.
- [ ] **Voting & Re-voting:** Voting `Yes` / `No` / `N/A` on Home GPay Poll Card or Case Detail updates percentages immediately; changing vote updates tally without double-counting.
- [ ] **Passing Threshold:** Poll passes strictly when `Yes > 50%` of `Yes + No` (`N/A` excluded); exact 50% tie goes to Management Review.
- [ ] **Dues Payment:** Paying dues via **Me** or **Members** lets user select months + payment rail (`UPI`, `IMPS`, `Bank transfer`, `Cash`), generates a UTR reference, updates membership streak/heatmap, and appends a receipt row on **Ledger**.
- [ ] **Fund Settings:** Updating monthly fee or active streak (e.g., lowering streak to `5` months) immediately updates `Arjun Varma` (`98480 00008`) to **Active** and charges the new fee on subsequent payments.

### E. Ledger, Charts & Protected Document Viewer
- [ ] **Home Bento:** Balance eye-toggle masks/unmasks currency; Participation pill chart & Membership arc gauge render sharply (crisp on Retina/Hi-DPI) in both Light and Dark mode.
- [ ] **Ledger:** 6-month dual-line chart renders cleanly; search works by name, case, month, and UTR; filters (`All / Paid in / Paid out`, time range, `UPI / IMPS / Bank transfer`) combine accurately; tapping any row opens the **Transaction Receipt Sheet** with working **Copy UTR** button; **Export CSV** downloads a valid `.csv` file.
- [ ] **Protected Document Viewer:** Opens attached images/PDFs on `#1001`, `#1003`, `#1011`; canvas displays tiled viewer watermark; Zoom `+` / `−` / Reset works; no download button; window blur triggers privacy shield.

### F. Notifications, Dialogs, Themes & Responsive UI
- [ ] **Notification Bell:** Unread count badge matches actionable items; `All / Action / Updates` tabs filter properly; **Mark all read** clears unread dots; preferences under **Me → Notifications** persist across reloads.
- [ ] **Dialogs & Sheets:** Desktop dialogs keep header & submit footer pinned while content scrolls; mobile view (`≤767px`) opens smooth BottomSheets with close button and backdrop.
- [ ] **Light / Dark / System Themes:** Switching modes updates background teacher-ledger pattern, cards, charts (`<canvas>` re-paints dynamically), GPay poll card, and text contrast cleanly with zero unreadable text.
- [ ] **Mobile Responsiveness (`375px` width):** Bottom navigation bar fits cleanly, GPay poll card 3-pill footer (`Yes / No / N/A`) stays single-line with no overflow, and Member heatmap scrolls/wraps cleanly.
- [ ] **Demo Reset:** **Me → Reset demo data** restores all 60 members, 12 cases, default settings, and original balances cleanly.
