# PRTU Welfare — Master Product Understanding & Business Rules Specification

> **Document Purpose**: Complete single-source-of-truth synthesis of the PRTU Welfare project specification (v0.1.0 prototype baseline + mobile app UX architecture). Designed to drive mobile wireframe creation, design system generation, high-fidelity mobile screen renders, and engineering handoff.
> **Target Platform**: Mobile App Only (Apple iOS-inspired Glassmorphic Mobile UI — phone-first single-column architecture, floating glass bottom tab bar, native bottom sheets).

---

## 1. Executive Summary & Core Philosophy

**PRTU Welfare: Teachers’ Mutual Welfare Portal** is a mutual welfare fund platform operated by Telangana government school teachers who are members of PRTU (Progressive Recognized Teachers Union).

- **How it works**: Members contribute **₹100/month** (Admin-configurable) into a shared corpus. When a member or their family faces hardship (*Medical, Accident, Death / Funeral, Education, Marriage, Natural calamity, Other*), an eligible member raises a case. Active members vote democratically, two office bearers co-sanction the payout, the Treasurer disburses funds, and a Committee team hands over the money in person with photographic proof.
- **Core Problem Solved**: Eliminates opacity in community funds by consolidating collections, voting, multi-role sanctions, payouts, and physical handover proofs in one verifiable system.
- **Scale**: Demo ships with **60 members** (`₹12,50,000` opening corpus, ~3 years of subscription history, 12 cases `#1001`–`#1012`); production target is **4,500+ Telangana government school teachers**.

### Four Non-Negotiable Principles
1. **Open Ledger**: Every member can inspect every rupee collected and disbursed with a receipt/UTR reference. Ledger entries are **append-only** (no edits or deletions).
2. **Democratic Decisions (Private Tallies)**: Active members vote (`Yes`, `No`, `N/A`) on every approved case. Individual votes are never shown on any screen; aggregate vote tallies and poll results are visible **strictly to the Admin**.
3. **Separation of Duties**: No user can act on their own case (approve, vote, sanction, disburse, or hand over). Payouts require independent co-sanction by **both** President and Secretary before the Treasurer can release funds.
4. **Proof of Delivery**: A disbursed case only reaches `Closed (Completed)` after the Committee uploads handover notes and at least one handover photograph.

---

## 2. Subscription, Streak & Fund Governance Rules

### Membership & Eligibility Logic
| Rule | Specification |
| :--- | :--- |
| **Monthly Fee** | Default `₹100` (Admin range: `₹10` – `₹10,000`), due starting from the member's `joiningMonth` (`YYYY-MM`). |
| **Active Member** | At least **12 continuous paid months** (Admin range: `1` – `36`), counting backwards from the current month. |
| **Grace Month** | The **current month** may be unpaid without breaking the continuous streak; it displays as `Due`. |
| **Missed Month (Gap)** | Any unpaid month prior to the current month breaks the active streak. Paying that missed month later closes the gap and restores the streak immediately. |
| **Unpaid Dues** | All unpaid months from `joiningMonth` through the current month (inclusive). |
| **Payment Guards** | A month cannot be paid twice. Months before `joiningMonth` or in the future cannot be paid. |
| **Self-Payment Modes** | `UPI (GPay / PhonePe)`, `NetBanking / IMPS`, `Bank Transfer` (+ optional receipt reference). |
| **Official Payment Modes** | Treasurer or Admin can record dues for any member via `UPI`, `Bank Transfer`, or `Cash (with district receipt)` (+ optional receipt reference). |

### Admin-Configurable Fund Settings
| Setting | Default | Valid Range | Application Scope |
| :--- | :--- | :--- | :--- |
| Monthly subscription fee | `₹100` | `₹10` to `₹10,000` | Immediate for new payments |
| Continuous months to become active | `12` | `1` to `36` | Immediate recalculation of active status |
| Minimum case amount | `₹1,000` | `₹100` to `₹10,00,000` | Immediate for new cases |
| Maximum case amount | `₹1,00,000` | `minCaseAmount` to `₹50,00,000` | Immediate for new cases (also capped by current fund balance) |
| Poll duration | `3 days` | `1` to `30 days` | Immediate for newly opened polls |

---

## 3. Roles, Groups & Permissions Matrix

Every user—regardless of role—is also a Member who pays monthly dues and can raise cases or vote once Active.

### Role Groupings
- **Office Bearers**: `President`, `Secretary`
- **Management**: `President`, `Secretary`, `Committee`
- **Officials**: `Admin`, `President`, `Secretary`, `Treasurer`, `Committee`

### Complete Capability Matrix

| Capability | Admin | President | Secretary | Treasurer | Committee | Member |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| Pay own dues | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| View open ledger & export CSV | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Raise case (if Active & 0 open cases) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Vote on open polls (if Active & not own case) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Upload evidence on own case (Stage 4) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| View & call member phone numbers | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ |
| Add new members | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Change member roles (except own role) | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Edit Fund Settings | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| View Poll Tallies & Results | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Simulate Votes (Demo mode) | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Record dues payment for any member | ✅ | ❌ | ❌ | ✅ | ❌ | ❌ |
| Stage 1: Approve for voting / Reject case | ❌ | ✅ | ✅ | ❌ | ❌ | ❌ |
| Stage 2: Close poll early | ❌ | ✅ | ✅ | ❌ | ❌ | ❌ |
| Stage 3: Management review (request evidence / close) | ❌ | ✅ | ✅ | ❌ | ✅ | ❌ |
| Stage 5: Co-sanction payout (both required) | ❌ | ✅ | ✅ | ❌ | ❌ | ❌ |
| Stage 6: Disburse payout + UTR ref | ❌ | ❌ | ❌ | ✅ | ❌ | ❌ |
| Stage 7: Hand over cash & upload proof photo | ❌ | ❌ | ❌ | ❌ | ✅ | ❌ |

> **Global Self-Case Guard**: No user—not even President, Secretary, Treasurer, or Committee—can approve, vote, review, sanction, disburse, or hand over **their own case**.
> **One Open Case Rule**: A member may have at most **one** open (non-closed) case at any point in time.

---

## 4. Eight-Stage Case Lifecycle State Machine

```mermaid
flowchart TD
    START([Active Member Raises Case]) --> S1["1. Awaiting Approval"]
    S1 -->|"Pres/Sec Approve"| S2["2. Voting Open (Poll Round N)"]
    S1 -->|"Pres/Sec Reject + Reason"| S8R["8. Closed (Rejected)"]
    S2 -->|"Deadline or Pres/Sec Close Early\nYes > 50% of (Yes + No)"| S5["5. Awaiting Sanction"]
    S2 -->|"Yes <= 50% or 0 Yes/No votes"| S3["3. Management Review"]
    S3 -->|"Pres/Sec/Comm Request Evidence"| S4["4. Evidence Needed"]
    S3 -->|"Pres/Sec/Comm Close + Reason"| S8E["8. Closed (No Evidence)"]
    S4 -->|"Applicant Uploads >=1 Doc + Note"| S2
    S5 -->|"Both President AND Secretary Co-Sanction"| S6["6. Awaiting Disbursement"]
    S6 -->|"Treasurer Pays Out (Mode + Ref >=4 chars\n<= Current Balance)"| S7["7. With Team for Handover"]
    S7 -->|"Committee Uploads >=1 Photo + Notes"| S8C["8. Closed (Completed)"]
```

### Detailed Stage Rules & Validations
1. **Raising a Case (`#/cases/new`)**
   - Guards: Must be `Active`, must have `0` existing open cases.
   - Fields:
     - `category`: `Medical`, `Accident`, `Death / Funeral`, `Education`, `Marriage`, `Natural calamity`, `Other`.
     - `title`: Required, minimum **5 characters**.
     - `beneficiary` & `relation`: Both required.
     - `amount`: Whole rupees, within `[minCaseAmount, maxCaseAmount]` AND `<= currentFundBalance`.
     - `description`: Required, minimum **20 characters**.
     - `documents`: Optional supporting photos/docs (resized to 640px JPEG).
   - Auto-numbering: Starts from `#1001` upwards.
2. **Stage 1 — `Awaiting approval`**: President or Secretary approves to open Poll Round 1, or rejects with mandatory reason → `Closed (Rejected)`.
3. **Stage 2 — `Voting open`**:
   - Open for `pollDays` (default 3 days).
   - Active members (excluding applicant) vote `Yes`, `No`, or `N/A` (abstain). Vote can be changed until closure.
   - Auto-closes at deadline (30-second client check in prototype; cron in production) or early by President/Secretary.
   - **Pass Formula**: `yesCount > 0 && yesCount / (yesCount + noCount) > 0.5`. `N/A` votes excluded from denominator. Zero `Yes + No` votes fails.
   - Privacy: Admin sees exact Yes/No/N/A counts and outcome; everyone else sees `"Poll round N closed"`.
4. **Stage 3 — `Management review`**: President, Secretary, or Committee either requests additional evidence → `Evidence needed`, or closes with reason → `Closed (no evidence)`.
5. **Stage 4 — `Evidence needed`**: Applicant must upload at least **1 document** and provide a note → automatically launches a new numbered **Poll Round (N+1)** in `Voting open`.
6. **Stage 5 — `Awaiting sanction`**: President and Secretary each independently click Sanction. Progresses to `Awaiting disbursement` only when **both** signatures are recorded.
7. **Stage 6 — `Awaiting disbursement`**: Treasurer selects payout mode (`Bank Transfer`, `UPI`, `Cheque`, `Cash`) and enters a transaction reference (`>= 4 characters`). Guard: `case.amount <= currentFundBalance`. Creates a **debit ledger entry** (`-amount`) linked to case number and reference.
8. **Stage 7 — `With team for handover`**: Committee member delivers funds, enters handover notes, and uploads at least **1 handover photo** → `Closed (Completed)`.
9. **Concurrency Protection**: Optimistic check — if another actor already advanced the case stage, the second actor receives `"This case has moved on"` and is prompted to refresh.

---

## 5. Ledger, Money & Audit Rules

- **Derived Balance**: `fundBalance = sum(all ledgerEntries.amount)`. Nothing else alters the balance.
- **Formatting**: Whole Indian Rupees with Indian digit grouping (`₹12,50,000`, `₹11,74,700`).
- **Entry Types**:
  1. `Opening (+)` — Initial corpus (`₹12,50,000` in demo), with reference and note.
  2. `Subscription (+)` — One entry per paid month per member; stores member, `YYYY-MM`, amount, mode, optional receipt ref, and `recordedBy`.
  3. `Disbursement (-)` — Created when Treasurer disburses a case; stores member, case ID/number, amount, mode, UTR/reference, and `recordedBy`.
- **Immutability**: Append-only. Zero edit/delete actions in UI or reducer.
- **Export**: Filtered ledger exports as a month-named `.csv` file.

---

## 6. Data Model, 17 State Actions & Storage Architecture

### Database Schema (`prtu-welfare:v2`)
- `settings`: `{ monthlyFee, activeMonthsRequired, minCaseAmount, maxCaseAmount, pollDays }`
- `members[]`: `{ id, name, mobile, school, district, role, joiningMonth }`
- `ledger[]`: `{ id, timestamp, type, amount, memberId, monthPaid, caseId, mode, reference, note, recordedBy }`
- `cases[]`: `{ id, caseNumber, applicantId, title, category, beneficiary, relation, amount, description, createdAt, status, closingOutcome, polls[], sanction: { president, secretary }, payout, handover, documents[], history[] }`
- `seq`: Auto-increment sequence counter.

### Derived (Computed On-The-Fly, Never Stored)
- Fund balance & monthly inflows/outflows
- Member streak count, `isActive` boolean, unpaid months list, total contributed
- "Needs You" task queue (top 3 priority actions on Home)
- Personalized Notifications feed (Action items + Own-case updates)

### The 17 Reducer Actions (`reduce(db, user, action)`)
1. `pay` (self or Treasurer/Admin recording dues)
2. `addMember` (Admin)
3. `setRole` (Admin, not self)
4. `createCase` (Active member, max 1 open)
5. `approve` (Pres/Sec)
6. `reject` (Pres/Sec)
7. `vote` (Active member, not self)
8. `closePoll` (Pres/Sec)
9. `requestEvidence` (Management)
10. `closeNoEvidence` (Management)
11. `submitEvidence` (Applicant)
12. `sanction` (Pres / Sec individually)
13. `disburse` (Treasurer)
14. `handover` (Committee)
15. `simulateVotes` (Admin demo tool)
16. `updateSettings` (Admin)
17. `expirePolls` (Background 30s tick)

### Client Storage Keys
- `prtu-welfare:v2` — Complete fund database
- `prtu-welfare:user` — Signed-in member ID
- `prtu-welfare:theme-mode` — `light` | `dark` | `system`
- `prtu-welfare:text-scale` — `standard` | `large` | `extra-large`
- `prtu-welfare:hide-balance` — Boolean privacy mask
- `prtu-welfare:notif-read:<memberId>` — Per-user read notification IDs
- `prtu-welfare:notif-prefs:<memberId>` — Per-user toggle switches (`polls`, `dues`, `cases`, `toasts`)

---

## 7. Demo Accounts Reference (OTP: `123456`)

| Mobile | Name | Role | District | Key Testing Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `+91 98480 00001` | Ravi Kumar | Admin | Hyderabad | Poll tallies, fund settings, add member, change roles, simulate votes |
| `+91 98480 00002` | Srinivas Rao | President | Hanamkonda | Approve/reject cases, close polls, co-sanction, management review |
| `+91 98480 00003` | Lakshmi Devi | Secretary | Karimnagar | Approve/reject cases, close polls, co-sanction, management review |
| `+91 98480 00004` | Venkatesh Goud | Treasurer | Nalgonda | Disburse sanctioned payouts, record member dues |
| `+91 98480 00005` | Anitha Reddy | Committee | Khammam | Management review, field handover & photo upload |
| `+91 98480 00006` | Prakash Naidu | Committee | Warangal | Management review, field handover & photo upload |
| `+91 98480 00007` | Sunitha Sharma | Member (Active) | Siddipet | Vote on open polls, raise a new case, pay own dues |
| `+91 98480 00008` | Arjun Varma | Member (Inactive · 5 mo) | Suryapet | Experience eligibility gates (cannot vote or raise case yet) |
