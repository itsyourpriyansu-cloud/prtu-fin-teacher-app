# PRTU Welfare — Future Implications & Production Roadmap

This document outlines the technical, operational, financial, and governance implications of taking **PRTU Welfare** from a single-browser prototype (60 demo members) to a live statewide teachers' welfare platform serving **4,500+ members across districts**.

---

## 1. Architectural Implications (Prototype → Production)

Because all business rules are already isolated inside pure `src/domain.ts` and persisted behind `src/store.ts`, the UI layer can remain largely intact while the data/execution layer moves server-side:

| Current Prototype (`src/store.ts`) | Production Equivalent | Implication & Risk if Skipped |
| :--- | :--- | :--- |
| `localStorage` (`prtu-welfare:v1`) | **Relational Database (PostgreSQL)** with append-only `ledger_entries` and transactional `SELECT ... FOR UPDATE` locks | Prevents race conditions (e.g., two treasurers disbursing concurrently past the fund balance) and data loss. |
| Client-side `reduce()` | **Authoritative Backend API** sharing the same TypeScript invariants (`domain.ts` logic mirrored/reused on server) | Client-side validation can be bypassed; role gates, `notOwn`, vote uniqueness, and balance checks MUST execute on the server. |
| One-click Demo Login | **Mobile OTP Auth (SMS/WhatsApp) + PRTU Member ID binding** with short-lived JWT / HTTP-only session cookies | Prevents impersonation of President, Secretary, Treasurer, or voters; creates legally defensible digital approvals. |
| Simulated `PaySheet` | **UPI Intent / Razorpay / Cashfree / Bharat BillPay** with signed webhook verification & idempotency keys | Eliminates manual reconciliation errors and guarantees one ledger credit per verified bank settlement. |
| Base64 data URLs in `localStorage` | **Object Storage (S3 / Cloudflare R2 / GCS)** with pre-signed uploads, MIME/virus checks, and thumbnail CDN | Hospital bills, death certificates, and handover photos contain sensitive PII and must be encrypted at rest with access controls. |
| 30s browser `setInterval` (`expirePolls`) | **Server-side Cron / Queue Worker** closing polls deterministically at `endsAt` | Ensures polls close accurately at deadline even when no user has the app open. |
| In-memory array filtering (60 members, ~1.2k ledger rows) | **Server-side cursor pagination, indexed search & materialized summary views** | At 4,500 members × 36 months = **162,000+ ledger rows**, loading the full ledger into the browser becomes impossible. |

---

## 2. Privacy, Security & Governance Implications

1. **Medical & Personal Data Protection (DPDP Act, India):**
   - Welfare cases involve sensitive health diagnoses, death certificates, and family details.
   - **Implication:** Separate **public transparency data** (case title, category, amount, anonymized/member summary, poll tallies, UTR reference, ledger balance) from **restricted verification documents** (hospital bills, Aadhaar/bank details visible only to Management/Active voters under authenticated session + signed expiring URLs).
   - Keep phone numbers restricted to officials (already modeled in `MemberDetail`), and mask bank/UPI account numbers in public ledger views.
2. **Secret Ballot vs. Auditability:**
   - Current design stores `votes: Record<memberId, Vote>` while displaying **only aggregate tallies** (`Yes / No / N/A / Turnout`) in the UI.
   - **Implication:** Preserve ballot privacy in the API response (never leak individual member votes to client payloads), while keeping server-side voter participation logs to prevent double voting.
3. **Immutable Financial Audit Trail:**
   - The `ledger` table should enforce **append-only semantics** (no `DELETE` or `UPDATE` on posted transactions; corrections require explicit reversal entries with reason & officer approval) and support annual **CSV / PDF Chartered Accountant audit exports**.
4. **Role Succession & Multi-Officer Continuity:**
   - Teacher union office bearers (President, Secretary, Treasurer, District Committee) rotate periodically after union elections.
   - **Implication:** Record the **exact person ID + role at the time of action** on every approval, sanction, disbursement, and handover so historical accountability remains intact even after roles transfer.

---

## 3. Operational & UX Scale Implications

1. **Notifications (Critical for 3-Day Poll Turnout):**
   - Without proactive alerts, members will miss open polls and dues deadlines.
   - **Recommended Channels:** WhatsApp Business templates / SMS + PWA Push notifications for:
     - Monthly ₹100 subscription reminder (before grace month ends)
     - New poll opened (`Cast your vote — ends in 3 days`)
     - Office-bearer action alerts (`Approve for poll`, `Co-sanction needed`, `Ready to disburse`, `Handover assigned`)
     - Evidence request alert to applicant
2. **Multilingual / Regional Accessibility (Telugu & English):**
   - PRTU teachers across Telangana/Andhra Pradesh will benefit enormously from an **English / Telugu (`తెలుగు`)** language toggle while preserving crisp Astryx typography and layout.
3. **Offline-First & Low-Bandwidth Districts:**
   - Rural school teachers frequently operate on intermittent 4G networks.
   - **Implication:** Bundling local assets (already done for all 10 editorial images) + adding a Service Worker (PWA) for cached read views (`Home`, `Me`, `Ledger`) and resumable photo uploads for district handover teams.
4. **Performance Optimization:**
   - Introduce route-level code splitting (`React.lazy` per screen) and virtualized lists for directories of 4,500+ members.
   - Add automated **Visual Regression & E2E Playwright tests** across mobile (`375px`) and desktop (`1280px`) viewports.

---

## 4. Phased Production Rollout Plan

### Phase 1 — Backend Core & Real Auth (Weeks 1–4)
- Provision PostgreSQL schema mirroring `src/types.ts` (`members`, `ledger_entries`, `cases`, `polls`, `votes`, `case_docs`, `case_history`).
- Implement Mobile OTP login + JWT sessions + RBAC middleware enforcing every invariant from `src/domain.ts`.
- Swap `src/store.ts` from `localStorage` to typed API hooks (React Query / SWR) with server pagination for `Members` and `Ledger`.

### Phase 2 — Payments, Storage & Notifications (Weeks 5–8)
- Integrate UPI / Payment Gateway with automated webhook crediting + manual Treasurer cash/cheque reconciliation receipting.
- Move document & handover photo uploads to encrypted object storage with signed URLs.
- Enable WhatsApp/SMS notifications for dues reminders, poll launches, and officer approval queues.
- Deploy server-side scheduled worker for `expirePolls`.

### Phase 3 — District Pilot & Governance Hardening (Weeks 9–12)
- Pilot with 1–2 districts (200–500 teachers) using migrated opening corpus and historical paid streaks.
- Add downloadable monthly/annual Ledger PDF & CSV statements for union general body meetings and CA audits.
- Add Telugu localization, PWA installability, and role-handover admin workflows.

### Phase 4 — Statewide Rollout (4,500+ Teachers)
- Full district onboarding, bulk member CSV import with verified streak backfill, district-level committee routing for physical handovers, and real-time monitoring/backup SLAs.
