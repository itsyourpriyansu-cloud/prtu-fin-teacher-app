# Prompt for Antigravity

Copy everything below the line into Antigravity.

---

You are implementing the **mobile UI redesign of PRTU Welfare** (React 19 + Vite + TypeScript, Astryx design system `@astryxdesign/core` v0.7.24). The redesign is fully specified. Your job is to build it exactly as written, phase by phase. **Functionality must stay identical; only the UX changes.**

## 1. Read first (in this order, fully, before writing any code)

1. `AGENTS.md`: Astryx rules (binding).
2. `docs/DEVELOPMENT_RULES.md`: engineering rules (binding).
3. `docs/design-system/README.md`: the brief.
4. `docs/design-system/01-FOUNDATIONS.md`: tokens, color meanings, type scale, spacing, materials, motion, accessibility floor.
5. `docs/design-system/02-COMPONENTS.md`: components C01–C36 (anatomy, sizes, states, Astryx build, icons).
6. `docs/design-system/03-SCREENS.md`: screens S00–S13 (target wireframes, build notes, copy, acceptance checks).
7. `docs/design-system/04-ICONS.md`: finicon icon map (finicon is already installed).
8. `docs/design-system/05-IMPLEMENTATION-PLAN.md`: **your work plan.** Follow its phases in order.
9. `docs/design-system/06-AUDIT-REGISTER.md`: the 36 findings (F-01–F-36) you are fixing.

Reference images of the target look are in `docs/design-system/references/`. Screenshots of today's app are in `docs/design-system/audit-screenshots/`.

## 2. Hard rules

- **Do not modify:** `src/domain.ts`, `src/store.ts`, `src/types.ts`, `src/seed.ts`, `src/demoConfig.ts`, `src/domain.test.ts`, `src/avatars.ts`, `public/images/avatars/`. If a spec seems to need a change there, stop and ask me.
- Keep every route, role gate, validation message, store action, toast meaning and localStorage key as it is. A step marked **UX-only** in the specs adds a review or confirm screen in front of the *same* action; it never adds a rule.
- Admin-only poll results (`canViewPollResults`) must never leak to other roles.
- Astryx only: no raw `<div>`/`<span>`, no raw hex/px in screen files, no new `.css` files, no Tailwind/StyleX utility classes. Icons only via `<Icon icon={X} />` with `finicon` imports. Visual rules for a kind of part go in `src/themes/prtu/prtuTheme.ts`, then run `npx astryx theme build src/themes/prtu/prtuTheme.ts`.
- Run `npx astryx component <Name>` before using any component prop you haven't verified.
- **Mobile (< 768 px) is the target.** Desktop layout branches stay working; theme token changes reaching desktop is expected.
- Keep these exports stable:
  - `LedgerRow`, `TransactionReceiptSheet` (`Ledger.tsx`)
  - `PaySheet`, `ProfileHeader`, `MembershipCard`, `CaseRows` (`Members.tsx`)
  - `ActionSheet`, `MemberAvatar`, `PageTitle` (`ui.tsx`)
- Member avatars are **already done**: photo portraits in `public/images/avatars/`, assigned in `src/avatars.ts` and rendered by `MemberAvatar`. Use `MemberAvatar` everywhere a person appears; don't replace it.

## 3. How to work

- Follow the 6 phases in `05-IMPLEMENTATION-PLAN.md`:
  0. Baseline
  1. Theme tokens
  2. Icons
  3. Shared primitives in `src/ui.tsx`
  4. Shell
  5. Screens
  6. QA
- Start with Phase 0: measure the production tab-switch time (`npm run build && npm run preview`) and fill in the "Baseline" block in `05-IMPLEMENTATION-PLAN.md`.
- One commit per phase, message `ui(mobile): <phase>`. Before each commit, all four gates must pass:
  ```
  npm run build
  npm test
  npx astryx doctor --built .
  npx astryx doctor --built dist
  ```
- After each screen, check it in a browser at **390 × 844** and **320 × 568**, in light and dark, against that screen's **Acceptance** list in `03-SCREENS.md`. Tick the items there.
- Where a spec and the code disagree, **the code's behaviour wins**. Note the mismatch in `05-IMPLEMENTATION-PLAN.md` under a new "Deviations" heading, then follow the spec's visual intent.
- Don't invent extras: no new features, fonts, dependencies, animations or screens beyond the specs.

## 4. Definition of done

- Every acceptance list in `03-SCREENS.md` is ticked.
- The cross-screen QA matrix (end of `03-SCREENS.md`) is complete.
- Every F-xx row in `06-AUDIT-REGISTER.md` is fixed, or deferred with a written reason.
- `grep -rn "@heroicons" src` returns nothing. `grep -rnE 'color="(purple|pink|teal|cyan|yellow)"' src` returns nothing.
- All 8 demo roles complete their main flow (listed in Phase 6 of the plan).
- `docs/STATUS.md` is updated (Mobile UX v2 column) and a `docs/UPDATES.md` entry is added.
- All four gates pass.

## 5. Report back after each phase

Send me:
- what changed (files)
- gate results
- screenshots at 390 px of the screens touched
- any deviations or questions

Start now with Phase 0.
