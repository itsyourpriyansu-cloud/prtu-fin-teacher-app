# PRTU Welfare — Complete Minimal Mobile UI Screens & Handoff Guide (Satoshi + Ember)

> **Design Language**: Modern Minimal Apple HIG — **Light Mode Only** (Satoshi Variable + Inter · `#000505` Dark Black · `#FF7800` Fire Orange · `#858283` Battleship Gray · `#FA1D2E` Sporty Red · `#01C479` Bright Emerald Green). All old wireframes and outdated blue UI screens have been removed for 100% visual consistency.
> **Live Paper File (Design System + 25 Mobile Artboards)**: [Open PRTU Welfare in Paper](https://app.paper.design/file/01MA44ZD1GYF2WTCE1402B94HN/01K4GP58P8JRM8PGBP0586VKYV)
> **Authoritative Token File**: Always read [04-design-system.md](./04-design-system.md) alongside [prtu-welfare-design-system.jpg](../design-system/prtu-welfare-design-system.jpg) and the live Paper file.

---

## Visual Design System & Layout Modules Master Board

![PRTU Welfare Minimal Design System and UI Modules](../design-system/prtu-welfare-design-system.jpg)

---

## Completed High-Fidelity Visual Screens (`ui-screens/` · 01–15)

| # | Screen File | Module / Stage | Key UX Improvements & Signature Modules |
| :-: | :--- | :--- | :--- |
| **01** | [01-splash-screen.jpg](../ui-screens/01-splash-screen.jpg) | App Launch Splash | Obsidian `#000505` + glowing Fire Orange `#FF7800` PRTU shield-spark emblem, Satoshi wordmark, minimal loading bar |
| **02** | [02-sign-in-mobile.jpg](../ui-screens/02-sign-in-mobile.jpg) | Sign In (Mobile) | Clean single mobile input, solid `#000505` CTA, warm realistic circular Indian teacher portraits for 8 demo accounts |
| **03** | [03-sign-in-otp.jpg](../ui-screens/03-sign-in-otp.jpg) | Sign In (OTP) | 6 airy digit boxes with active `#FF7800` glow ring, `Demo code is 123456`, solid `#000505` CTA, iOS keypad |
| **04** | [04-home.jpg](../ui-screens/04-home.jpg) | `#/` Home | Circular teacher portrait greeting (`Sunitha Sharma`), Dark `#000505` Ember Spotlight Banner (`Case #1007`), pearlescent Balance card (`₹11,74,700` + subtle Eye toggle), 4 circular Quick Actions, Recent Activity, **Floating 4+1 Glowing Ember Orb Dock** |
| **05** | [05-notifications.jpg](../ui-screens/05-notifications.jpg) | Notifications | Spacious header (`←` / `Notifications` / `✓✓` icon — zero text collision), `#000505` active filter pill, Fire Orange unread dots |
| **06** | [06-cases-list.jpg](../ui-screens/06-cases-list.jpg) | `#/cases` | Zero pastel pill soup — clean 3-zone rows (circular icon, Satoshi title + single subtitle, right tabular `₹` + quiet status text) |
| **07** | [07-raise-new-case.jpg](../ui-screens/07-raise-new-case.jpg) | `#/cases/new` | Calm emerald eligibility line, `#000505` category chips, plain-language soft-pearl photo upload tile (zero math jargon), sticky `#000505` CTA |
| **08** | [08-case-detail-voting.jpg](../ui-screens/08-case-detail-voting.jpg) | `#/cases/<id>` (Stage 2) | 8-dash minimal progress track, warm portrait of M. Kavitha, `#000505` vote capsules, **Admin-Only Private Tally using fading Fire Orange horizontal bars over tick-ruler lines** |
| **09** | [09-sheet-stage1-approval.jpg](../ui-screens/09-sheet-stage1-approval.jpg) | Stage 1 Sheet (Pres/Sec) | Single-stage sheet with K. Padma's portrait, `#000505` Approve/Reject toggle, audit note above `#000505` + Pearl dual capsule footer |
| **10** | [10-sheet-stage3-review.jpg](../ui-screens/10-sheet-stage3-review.jpg) | Stage 3 Sheet (Mgmt) | Single-stage sheet, clarification textarea cleanly **above** `#000505` `Send Evidence Request` CTA + Sporty Red `Close without evidence` link |
| **11** | [11-sheet-stage4-evidence.jpg](../ui-screens/11-sheet-stage4-evidence.jpg) | Stage 4 Sheet (Applicant) | Refined soft-pearl `Committee note` editorial quote (tiny Fire Orange dot), clean solid upload tile, emerald-checked file rows, `#000505` CTA |
| **12** | [12-sheet-stage5-sanction.jpg](../ui-screens/12-sheet-stage5-sanction.jpg) | Stage 5 Sheet (Pres & Sec) | Focal `₹30,000` hero, real circular portraits of Srinivas Rao (`Approved 17 Dec` `#01C479`) & Lakshmi Devi (`Your approval` `#FF7800`), `#000505` + Pearl footer |
| **13** | [13-sheet-stage6-disbursement.jpg](../ui-screens/13-sheet-stage6-disbursement.jpg) | Stage 6 Sheet (Treasurer) | Single focal `₹45,000` Satoshi Bold hero + calm single-line emerald pill (`✓ Covered by ₹11,74,700 fund balance`), mode pills, UTR input, `#000505` CTA |
| **14** | [14-sheet-stage7-handover.jpg](../ui-screens/14-sheet-stage7-handover.jpg) | Stage 7 Sheet (Committee) | Real documentary Indian teachers cheque handover photo with `#01C479` check badge, notes input, `#000505` `Complete Handover & Close` CTA |
| **15** | [15-open-ledger.jpg](../ui-screens/15-open-ledger.jpg) | `#/ledger` | Airy canvas `₹11,74,700` hero, **signature Vertical Fine-Striped 6-Month Bar Chart with glowing Fire Orange `#FF7800` active Dec bar**, filter pills, pure-white rows, 4+1 dock |

---

## Completed Live Artboards in Paper (`16`–`26` + Key Light-Mode States — 100% Ready!)

> **Live in Paper**: All screens `16`–`26` (plus `S01`–`S08b`, `S04b` Treasurer + Hidden Balance, `S04c` Quick Orb Action Sheet, `S06b` Cases Guard & Empty States, `S18b` Admin Add Member, and `S22b` Admin Roles & Officials) are designed live in **Light Mode** inside [PRTU Welfare · Paper File](https://app.paper.design/file/01MA44ZD1GYF2WTCE1402B94HN/01K4GP58P8JRM8PGBP0586VKYV). Combined with `ui-screens/01`–`15` above (which include all 6 governance sheets `09`–`14` and Open Ledger `15`), **100% of screens (`01`–`26` + all sub-states) are complete**.

- **16 · Verified Transaction Receipt Sheet**: Pure white slide-up sheet; tight rhythm; emerald verified circle + `#LED-2041`; bold emerald `+₹100` (`Monthly Subscription · Dec 2026`); `#F6F7F9` key-value summary card; **Soft Pearl `#EFF0F2` `Copy Ref` + Solid Dark Black `#000505` `Done`** capsule footer; `"Permanent open ledger record."`.
- **17 · Pay / Record Monthly Dues Sheet**: Selectable month rows (`Nov 2026 · Missed` Sporty Red dot, `Dec 2026 · Grace` Fire Orange dot), 2×2 payment mode capsules (`UPI`, `NetBanking/IMPS`, `Bank Transfer`, `Cash · District Receipt`), optional UTR/receipt ref, total `₹200` + `#000505` `Pay ₹200` CTA.
- **18 · Members Directory (`#/members`)**: Circular `←` / `Members` / `#000505` `+ Add` (Admin); clean white search pill; `#000505` filter pills (`All`, `Active`, `Inactive`, `Officials`); pure-white grouped rows with real circular Indian teacher portraits, emerald/orange streak dot, Officials-only circular `[📞]` and Treasurer/Admin `[₹]` buttons.
- **19 · Member Detail & 12-Month Calendar (`#/members/<id>`)**: Centered circular portrait (`Arjun Varma · MPPS Kodad · Suryapet · M008`), clean 3-stat card (`₹500 Paid · 5 mo Streak · ₹200 Due`), Pearl `Call Member` + `#000505` `Record Dues` pills, crisp 4×3 Year Calendar (`#01C479` Paid ✓, `#FF7800` Grace Due, `#FA1D2E` Missed Gap, `#F6F7F9` Pre-join), Admin `Change role` selector (disabled on self).
- **20 · Profile (`#/me`)**: Centered circular portrait (`Sunitha Sharma · M007 · ZPHS Gajwel, Siddipet · Active 24 mo`), sleek dark `#000505` mini PRTU Membership Pass strip with Fire Orange glow (`Tap to view QR pass`), clean stacked pure-white grouped rows with circular thin-stroke icons & chevrons (`Payment History & Dues`, `My Raised Cases`, `Members Directory`, `Management & Admin Tools`, `App Settings`), Floating 4+1 dock (`Me` active).
- **21 · App Settings & Preferences (`#/me/settings`)**: **Light Mode Only** (no theme switcher needed). Satoshi Text Size segmented bar (`Standard / Large / XL`) with live tabular preview, 4 clean notification switches (`Polls`, `Dues`, `Cases`, `Pop-ups` with `"Error alerts always show"`), Account card (`Sign Out` + Sporty Red `Reset Demo Data`).
- **22 · Management Queue & Roles Hub (`#/management`)**: Segmented tab switching between **Governance Queue** (Stage 1 Approval, Stage 3 Review, Stage 5 Co-Sanction, Stage 6 Disbursement, Stage 7 Handover cards with Fire Orange/Emerald/Black indicators & one-tap action pills) and **Roles & Officials** (Admin-only list with real teacher portraits, role dropdowns, self-lock `Admin 🔒 Cannot change own role`).
- **23 · Admin Fund Settings (`#/management/settings`)**: Admin-only lock pill, warm Fire Orange subtle immediate-effect strip, 5 clean Satoshi numeric inputs with exact validated bounds (`₹10–₹10,000`, `1–36 mo`, `₹100–₹10,00,000`, `min–₹50,00,000`, `1–30 days`), live summary line, full-width `#000505` `Save Fund Settings` CTA.
- **24 · Celebration Dialog — Dues Paid & Streak Active 🎉**: Pure white centered modal / full-focus overlay with joyful floating `#FF7800` Fire Orange & `#01C479` Emerald confetti particles, glowing emerald checkmark orb, Satoshi bold `"Dues Paid! 🎉"`, `"₹200 added to Open Ledger · Active 24-month streak maintained"`, compact receipt pill, `#000505` `Back to Home` + Pearl `View Receipt` buttons.
- **25 · Celebration Dialog — Case Completed / Handover Done 🎉**: Festive minimal Apple celebration dialog with Fire Orange & Emerald party popper bursts, verified handover photo thumbnail with emerald seal, `"Case #1007 Completed! 🎉"`, `"₹45,000 safely delivered to Ramesh Babu"`, `#000505` `Done` + Pearl `Share Update` buttons.
- **26 · Membership QR Pass Modal & Confirmation / Status Dialogs**: Sleek Dark Obsidian `#000505` + glowing Fire Orange `#FF7800` Apple Wallet QR Pass featuring Sunitha Sharma's portrait & crisp SVG QR code, plus minimal Apple HIG confirmation sheet (`Reset Demo Data` / `Reject Case`) and floating status popups (`✓ Vote Cast`, `! Case Already Updated`).
