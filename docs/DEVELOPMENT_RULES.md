# PRTU Welfare — Development Rules & Engineering Standards

These rules govern every feature, screen edit, bug fix, and refactor in the PRTU Welfare codebase.

---

## 1. Astryx Design System Compliance (Non-Negotiable)

All UI is built strictly with `@astryxdesign/core` (`v0.7.24`) and enforced by `npx astryx doctor --built .`:

1. **Zero raw layout HTML:** Never use `<div>` or `<span>` in JSX. Use `VStack`, `HStack`, `StackItem`, `Grid`, `Center`, `Layout`, `Card`, and `Text`.
2. **Zero raw inline styling or custom CSS files:** Never import ad-hoc `.css` files, use Tailwind/StyleX utility classes directly, or write hardcoded `#hex` colors or arbitrary `px` spacing values in screen code.
3. **Zero raw `<svg>` icons in JSX:** Always render icons through `<Icon icon={X} />`. Brand marks are served as static SVGs via `LogoMark` (`<img>`). **Icon library: `finicon`** (`import {BasicHome} from 'finicon'`), mapped by meaning in [`design-system/04-ICONS.md`](./design-system/04-ICONS.md). `@heroicons/react` is being retired; don't add new heroicon imports.
4. **Theme owns global look & feel:** Palette tweaks, radii, global density, and component-wide styles belong in `src/themes/prtu/prtuTheme.ts` (rebuilt via `npx astryx theme build src/themes/prtu/prtuTheme.ts`), never overridden per screen.
5. **Check component APIs before coding:** Run `npx astryx component <Name>` before introducing or modifying any Astryx component prop. Remember Astryx conventions:
   - Text labels go in `label` for `Button`, `Badge`, `Tab`, `ListItem`, `TopNavItem`, `CheckboxListItem` (`Text`, `Heading`, `Link` use `children`).
   - Boolean props start with `is` or `has` (`isOpen`, `isDisabled`, `isRequired`, `hasDividers`, `hasTabularNumbers`).
   - Spacing props (`gap`, `padding`) accept valid `SpacingStep` tokens (`0`, `0.5`, `1`, `1.5`, `2`, `3`, `4`, `5`, `6`, `8`, `10`).
6. **Dense data uses `List`/`Table`, not Card stacks:** Wrap a list in a single `<Card padding={0}><List hasDividers>...</List></Card>`.
7. **Responsive grids always reflow:** Never hardcode fixed `columns={3}` or `columns={4}` for wide metric/action grids that shrink on phones — use `Grid columns={{minWidth, max}}`.
8. **Mobile UI follows Design System v2:** Phone layouts, components, color meanings, type and copy follow [`docs/design-system/`](./design-system/README.md). One color = one meaning: indigo for interactive, green/orange/red/gray for status only. Never use `purple`, `pink`, `teal`, `cyan` or `yellow` token colors in screens.

---

## 2. State Management & Domain Purity Rules

1. **Single source of truth for business rules (`src/domain.ts`):**
   - Every rule (subscription streak, grace month, case caps, role authorization, self-dealing prevention, poll passing formula, dual sanction, balance checks, handover photo requirement) MUST live in `src/domain.ts`.
   - `reduce(db, actorId, action, now)` is a **pure function**: it clones input state, validates every invariant, throws a user-friendly `Error` message on failure, and returns the next `DB` object.
   - Screens MUST NEVER mutate `db` directly or bypass `act()` in `src/store.ts`.
2. **Never trust UI hiding for security/business logic:**
   - Even when a screen hides an unauthorized button (e.g., voting on your own case), `reduce()` MUST still enforce the exact same check (`notOwn()`, `role(...)`, `stage(...)`, `isActive()`).
3. **Memoized derivation (`derive(db)`):**
   - Computed indexes (`balance`, `status` map, `byId` member map) are cached per `DB` reference via `WeakMap` in `src/store.ts`. Always read derived values via `derive(db)` instead of recalculating inside render loops.
4. **Client-side validation complements domain validation:**
   - Forms (`NewCase`, `ActionSheet`) should validate early, clear field errors as the user edits, disable impossible submissions (e.g., 0 months selected in `PaySheet`, 0 handover images), and focus the first invalid field on submit.

---

## 3. Navigation, Accessibility & Interaction Standards

1. **Focus & Scroll Management:**
   - Every route renders a single `<h1>` (`Heading level={1}`).
   - `App.tsx` resets scroll position (`window` + `[role="main"]`) and moves keyboard/screen-reader focus to `h1` on every route or account change.
2. **Keyboard & Screen Reader Semantics:**
   - Every interactive element must be a semantic `Button`, `Link`, `ListItem` (`href`/`onClick`), `Tab`, or `ClickableCard`.
   - Toggle-style buttons (e.g., Vote `Yes`/`No`/`N/A`) expose `aria-pressed`.
   - Decorative icons beside visible text carry no duplicate labels; meaningful status dots include accessible `label` and `tooltip` where helpful.
3. **Overlay Contrast Guarantee:**
   - All imagery with overlaid text MUST use `<PhotoBanner>` from `src/ui.tsx`, which enforces `scrim="dark"` + `<MediaTheme mode="dark">`.
   - Above-the-fold hero banners pass `isPriority` (`loading="eager"`).
4. **Zero Dead-End States:**
   - Every `EmptyState` includes a clear explanation and a next-step CTA (`Clear search`, `Reset filters`, `Show all cases`, `Raise a case`, or `Pay dues`).
5. **Intuitive Selection Defaults:**
   - Multi-select payment dialogs (`PaySheet`) pre-select all due months by default with explicit `Select all` / `Clear all` controls — never rely on inverted "leave unchecked to select all" behavior.

---

## 4. File & Module Organization

| Path | Responsibility |
| :--- | :--- |
| `src/types.ts` | Core TypeScript data models (`DB`, `Member`, `Case`, `Poll`, `LedgerEntry`, `Doc`, `Role`, `Category`, `CaseStatus`) |
| `src/domain.ts` | Constants (`FEE`, `ACTIVE_AFTER`, `CASE_CAP`, `CASE_MIN`, `POLL_DAYS`), labels, pure helpers, `reduce()`, `tasksFor()` |
| `src/domain.test.ts` | Unit tests covering membership streaks, poll math, full 8-state lifecycle, edge guards, and subscriptions |
| `src/store.ts` | `useSyncExternalStore` store, `localStorage` persistence, cross-tab storage sync, toasts, 30s poll auto-expiry |
| `src/seed.ts` | Deterministic seeded demo data (60 members, opening corpus, subscriptions, 9 cases covering all 8 statuses) |
| `src/ui.tsx` | Shared brand marks, local image registry, `PhotoBanner`, `Hero`, `Stat`, `CaseStatus`, `CaseBadge`, `ActionSheet`, `DocGallery`, date formatters |
| `src/App.tsx` | Hash router, `AppShell`, `TopNav`, `PhoneTabs`, toast bridge, focus/scroll restoration |
| `src/screens/*.tsx` | Screen components (`Login`, `Home`, `Cases` + `NewCase`, `CaseDetail`, `Ledger`, `Members` + `MemberDetail`, `Me`) |
| `src/themes/prtu/` | Custom Astryx theme source (`prtuTheme.ts`) and compiled CSS/JS artifacts |
| `public/images/` | Bundled monochrome photography assets |

---

## 5. Pre-Delivery Verification Checklist (Mandatory)

Before merging or delivering any change, ALL four checks MUST pass with zero errors:

```powershell
# 1. Type-check & production bundle
npm run build

# 2. Pure domain & workflow unit tests
npm test

# 3. Astryx source purity, button-action, and theme audit
npx astryx doctor --built .

# 4. Built bundle check
npx astryx doctor --built dist
```

- **Gate rule:** Do NOT deliver a build if `tsc --noEmit`, `vite build`, `vitest run`, or `astryx doctor --built .` reports any failure or `built-astryx-purity` warning.
- Whenever a domain rule changes in `src/domain.ts`, add or update a matching test in `src/domain.test.ts`.
- Whenever a new image is added, place it under `public/images/`, register it in `src/ui.tsx`, and verify it appears in `dist/images/` after `npm run build`.
