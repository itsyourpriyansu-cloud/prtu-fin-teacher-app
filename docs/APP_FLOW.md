# PRTU Welfare — In-and-Out Application Flow & Architecture

This document maps every **input, state transition, role gate, screen route, and output** across the PRTU Welfare application.

---

## 1. System Architecture & Data Flow (In → Process → Out)

```mermaid
flowchart LR
    UI["Screens & ActionSheets\n(React 19 + Astryx)"] -->|"act(action, okMsg)"| Store["store.ts\n(useSyncExternalStore)"]
    Store -->|"reduce(db, actorId, action, now)"| Domain["domain.ts\n(Pure State Machine)"]
    Domain -->|"Throws Error on rule violation"| ToastErr["Toast (error)\nState unchanged"]
    Domain -->|"Returns cloned next DB"| Persist["localStorage\n(prtu-welfare:v1)"]
    Persist -->|"Cross-tab storage event"| Store
    Store -->|"derive(db) WeakMap cache"| Views["Live Balance · Member Status · Task Queue"]
    Views --> UI
    Timer["30s Poll Expiry Check"] -->|"expirePolls (actor: system)"| Store
```

- **Inputs:** User actions (`pay`, `addMember`, `setRole`, `createCase`, `approve`, `reject`, `vote`, `closePoll`, `requestEvidence`, `closeNoEvidence`, `submitEvidence`, `sanction`, `disburse`, `handover`, `simulateVotes`) and automatic system expiry (`expirePolls`).
- **Processing:** Pure `reduce()` validates actor identity, role, self-dealing (`notOwn`), case stage, active membership streak, and fund balance.
- **Outputs:** Immutable next `DB`, updated open ledger entries, case audit `history[]`, live `tasksFor()` action queue, persisted browser storage, and user-facing `Toast` confirmation.

---

## 2. Screen & Route Map

| Route (Hash) | Screen Component | Access / Entry | Primary Inputs | Primary Outputs / Actions |
| :--- | :--- | :--- | :--- | :--- |
| `/` (signed out) | `Login` (`src/screens/Login.tsx`) | Public demo entry | Click any of 8 role accounts | Sets `prtu-welfare:user`, opens `Home` |
| `#/` | `Home` (`src/screens/Home.tsx`) | All signed-in users | Quick CTA (`Pay` / `New case`), Membership card, Task list, Open polls, Recent transactions | Navigates to `#/me`, `#/cases/new`, `#/cases/:id`, `#/ledger`, `#/members/:id` |
| `#/cases` | `Cases` (`src/screens/Cases.tsx`) | All signed-in users | Search query, 5 filter tabs (`All`, `Needs me`, `In progress`, `My cases`, `Closed`) | Filtered case rows, opens `#/cases/:id` or `#/cases/new` |
| `#/cases/new` | `NewCase` (`src/screens/Cases.tsx`) | Guarded: Active member with 0 open cases | Title, Category, Relation, Beneficiary, Amount (`₹1,000–₹1,00,000`), Description (`>=20 chars`), optional files | Runs `createCase` → prepends case (`status: submitted`) → navigates to `#/cases/:newId` |
| `#/cases/:id` | `CaseDetail` (`src/screens/CaseDetail.tsx`) | All signed-in users | Contextual stage actions (`Approve`, `Reject`, `Vote`, `Close poll`, `Ask evidence`, `Upload evidence`, `Sanction`, `Disburse`, `Handover`) | Advances case through 8-stage pipeline, updates `polls`, `docs`, `ledger`, and `history` |
| `#/ledger` | `Ledger` (`src/screens/Ledger.tsx`) | All signed-in users (100% open) | Search query (member, case, month, UTR), filter (`All`, `Paid in`, `Paid out`), pagination | Full chronological audit ledger linked to Cases and Members |
| `#/members` | `Members` (`src/screens/Members.tsx`) | All signed-in users; `Add` is Admin-only | Search (name, school, district, role), status filter (`All`, `Active`, `Inactive`), Admin `Add member` sheet | Directory rows with streak & unpaid dues; opens `#/members/:id` |
| `#/members/:id` | `MemberDetail` (`src/screens/Members.tsx`) | All signed-in users (phone visible to officials only) | Treasurer/Admin `Record payment` sheet; Admin `Role` selector | Updates ledger subscriptions / member role; displays 12-month calendar & member cases |
| `#/me` | `Me` (`src/screens/Me.tsx`) | Signed-in member (+ Admin Fund Settings) | `Pay now` (`PaySheet`), Admin `Fund settings` (`Edit` sheet), `Switch account`, `Reset demo data` (`AlertDialog`) | Records self subscription payment, updates live fund policy rules (Admin), switches demo account, or restores seed DB |

---

## 3. Role & Permissions Matrix

> **Universal Conflict-of-Interest Rule (`notOwn`):** No member — regardless of role — can approve, reject, vote on, review, sanction, disburse, or hand over **their own case**.

| Action | Member | Committee (Team) | Treasurer | Secretary | President | Admin |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| Pay own subscription dues | Yes | Yes | Yes | Yes | Yes | Yes |
| Collect / record another member's dues | — | — | Yes | — | — | Yes |
| View other members' mobile numbers | — | Yes | Yes | Yes | Yes | Yes |
| Add new member / change member role / edit Fund Settings | — | — | — | — | — | Yes |
| Raise a welfare case (if Active & no open case) | Yes | Yes | Yes | Yes | Yes | Yes |
| Case Master: Approve for poll / Reject | — | — | — | Yes | Yes | — |
| Cast / change vote during open poll (if Active) | Yes | Yes | Yes | Yes | Yes | Yes |
| View live & final poll results / vote tallies | — | — | — | — | — | Yes |
| Close poll early | — | — | — | Yes | Yes | — |
| Simulate member votes (demo utility) | — | — | — | — | — | Yes |
| Review failed poll (Ask evidence / Close no evidence) | — | Yes | — | Yes | Yes | — |
| Upload supporting evidence (applicant only) | Own case | Own case | Own case | Own case | Own case | Own case |
| Co-sanction disbursement (requires BOTH) | — | — | — | Yes (1/2) | Yes (1/2) | — |
| Disburse funds & enter UTR/reference | — | — | Yes | — | — | — |
| Hand over money & upload mandatory photo(s) | — | Yes | — | — | — | — |

---

## 4. Flow A — Subscription & Active Membership Lifecycle

```mermaid
flowchart TD
    Join["Member Joins\n(joined = YYYY-MM)"] --> PayMonth["Monthly Subscription\n₹100 / month"]
    PayMonth --> LedgerIn["Credit Ledger Entry\n(+₹100 · memberId · month)"]
    LedgerIn --> StreakCheck{"Continuous Paid Streak\n(Current month = grace month)"}
    StreakCheck -->|"< 12 months"| NonActive["Non-Active Member\nCan view ledger & pay dues\nCannot vote or raise cases"]
    StreakCheck -->|">= 12 continuous months"| Active["Active Member\nCan vote on open polls\nCan raise 1 open welfare case"]
    Active --> MissCheck{"Missed a past month?"}
    MissCheck -->|"Yes"| Broken["Streak breaks → Non-Active"]
    Broken --> CatchUp["Pay missed month(s)\nvia Me or Treasurer"]
    CatchUp --> StreakCheck
    MissCheck -->|"No"| Active
```

**Key Invariants:**
- Subscription fee: **`₹100/month`**, starting from `member.joined` up to the current month.
- **Grace month:** The current calendar month counts as due (`warning`), not missed (`error`), and does not break an existing 12+ month streak.
- **No double payment:** Paying an already-paid month or a month outside `[joined, currentMonth]` is rejected by `reduce()`.
- **Streak restoration:** Paying a previously missed month retroactively restores continuity immediately.

---

## 5. Flow B — End-to-End Welfare Case Lifecycle (8 Stages)

```mermaid
stateDiagram-v2
    [*] --> submitted : Active member submits case\n(₹1,000–₹1,00,000 <= fund balance)

    submitted --> closed_rejected : President / Secretary rejects\n(reason required)
    submitted --> polling : President / Secretary approves\n(3-day poll opens)

    polling --> sanction : Poll closes & Yes > 50% of Yes+No\n(N/A ignored; 0 votes fails)
    polling --> review : Poll closes & Yes <= 50% of Yes+No\n(auto-expiry or early close)

    review --> closed_no_evidence : Management closes\n(no evidence, reason required)
    review --> evidence : Management requests evidence\n(note shown to applicant)

    evidence --> polling : Applicant uploads >=1 doc + note\n(New poll round opens)

    sanction --> sanction : First signature\n(President OR Secretary)
    sanction --> disbursement : Second signature\n(BOTH President AND Secretary)

    disbursement --> handover : Treasurer disburses\n(mode + ref >=4 chars; debits Ledger)

    handover --> closed_completed : Committee hands over\n(notes + >=1 photo required)

    closed_rejected --> [*]
    closed_no_evidence --> [*]
    closed_completed --> [*]
```

**Poll & Tally Rules:**
- Eligible voters: All **Active** members except the case applicant.
- Choices: `Yes`, `No`, `N/A` (voters can change their vote until the poll closes).
- **Admin-Only Result Visibility:** Live percentages, vote counts, turnout, and final poll tallies are visible **only to the Admin** (`canViewPollResults(role)`). General members and office bearers vote independently based on case details and documents without seeing running counts or closed-poll tallies (redacted from `Home`, `CaseDetail`, `Case history`, and applicant notifications).
- Passing condition: `yes > no` (strictly > 50% of `Yes + No`; `N/A` votes count toward turnout only; 0 counted votes does not pass).
- Auto-closure: Checked on app load and every 30 seconds (`expirePolls` under `system` actor).

---

## 6. Flow C — Financial Ledger (Money In & Money Out)

```mermaid
flowchart LR
    Opening["Opening Corpus\n(+₹12,50,000)"] --> Balance["Live Fund Balance\nΣ ledger.amount"]
    Subs["Member Subscriptions\n(+₹100 per member-month)"] --> Balance
    Balance --> Guard{"Disbursement Check\namount <= balance\n& <= ₹1,00,000"}
    Guard -->|"Approved & Disbursed"| Payout["Case Disbursement\n(−₹amount · mode · UTR ref)"]
    Payout --> Balance
    Payout --> PublicLedger["Open Ledger Screen\nSearchable by member, case, month, UTR"]
    Subs --> PublicLedger
```

- Every rupee entering (`opening`, `subscription`) and leaving (`disbursement`) is an immutable append-only `LedgerEntry`.
- Live fund balance is always derived directly as `sum(ledger.amount)` — never stored as a separate mutable counter that could drift out of sync.
- Every disbursement links directly to its `#/cases/:id` record (including UTR/bank ref, releasing Treasurer, and Committee handover proof photo).
