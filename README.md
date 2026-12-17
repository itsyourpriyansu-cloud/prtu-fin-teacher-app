# PRTU Welfare — prototype

Mobile-first React + Vite prototype of the teachers' welfare fund. The flow follows the PRTU flowchart: monthly subscription → active members → case → poll → sanction → disbursement → team handover → closed.

```
npm install
npm run dev      # http://localhost:5173
npm test         # domain rules + full case flow
npm run build
```

## Rules implemented
- **Subscription:** ₹100/month from the month a member joins. A member becomes **active** after **12 continuous paid months** (the current month is a grace month). Paying a missed month later restores the streak.
- **Cases:** only active members can raise one; one open case per member; ₹1,000 to ₹1,00,000, and never more than the fund balance.
- **Case Master:** the President or Secretary approves it for the poll, or rejects it. Nobody can act on their own case.
- **Poll:** active members vote Yes / No / N/A for 3 days. It passes if Yes is **more than 50% of Yes + No** (N/A is not counted). It closes when the deadline passes, or early if the President or Secretary closes it.
- **Not passed:** management (President, Secretary, Committee) either closes it ("no evidence") or asks for supporting evidence. When the applicant uploads the evidence, a new poll round opens.
- **Passed:** the President **and** the Secretary both approve the disbursement. The Treasurer releases the money (with a reference), which is recorded in the ledger. The Committee (Team) hands it over with at least one photo, and the case closes.

## Design
- **Astryx design system** (`@astryxdesign/core`), no custom CSS. The app theme `prtu` (`src/themes/prtu/prtuTheme.ts`) extends `theme-neutral`'s black-and-white palette with pill buttons and rounder cards. Rebuild it after editing: `npx astryx theme build src/themes/prtu/prtuTheme.ts`.
- Phones get a bottom tab bar and bottom sheets; wider screens get a top nav and dialogs.
- Editorial monochrome photography is bundled locally in `public/images/` (`src/ui.tsx` → `PHOTOS`, `CATEGORY_PHOTO`) so every banner, thumbnail, and handover photo loads offline with guaranteed overlay contrast.

## Documentation
Full project documentation lives in [`docs/`](./docs/README.md):
- [`docs/UPDATES.md`](./docs/UPDATES.md) — Updates log & UI/UX audit corrections
- [`docs/design-system/`](./docs/design-system/README.md) — **Mobile Design System v2 (Apple base)**: specs for the mobile redesign, start here
- [`docs/DESIGN_LANGUAGE.md`](./docs/DESIGN_LANGUAGE.md) — Design language, theme tokens & photography direction
- [`docs/DEVELOPMENT_RULES.md`](./docs/DEVELOPMENT_RULES.md) — Astryx engineering rules & verification gates
- [`docs/APP_FLOW.md`](./docs/APP_FLOW.md) — Complete In-and-Out app flow, role matrix & state diagrams
- [`docs/STATUS.md`](./docs/STATUS.md) — Screen readiness, feature coverage & prototype limits
- [`docs/FUTURE_ROADMAP.md`](./docs/FUTURE_ROADMAP.md) — Future implications & 4-phase production roadmap

## Code map
- `src/domain.ts`: all rules and the `reduce()` state machine (pure, unit-tested in `domain.test.ts`)
- `src/store.ts`: localStorage persistence, toasts, cross-tab sync, poll auto-expiry
- `src/seed.ts`: 60 demo members, a ledger and 9 cases covering every status
- `src/ui.tsx`: logo, photo banners, status, adaptive action sheet, document gallery
- `src/screens/*`: Login, Home, Cases / New case, Case detail, Ledger, Members, Me

Demo: on the sign-in screen, pick an account for any role. **Me → Reset demo data** restores the seed data.
