# PRTU Welfare — Design Language & Visual System

> **Visual Identity:** Monochrome Civic Fintech × Editorial Documentary Photography  
> **Design System:** `@astryxdesign/core` (`v0.7.24`) + local `prtu` theme extending `@astryxdesign/theme-neutral`

> [!IMPORTANT]
> **Mobile v2 ("Apple base") supersedes sections 2–7 of this file for phones (< 768 px).** The full spec is in **[design-system/README.md](./design-system/README.md)**: foundations, 36 components, 13 screens, finicon icon map, implementation plan, and audit register (2026-12-17). Section 8 (photography) still applies, except that v2 puts no text over photos.
>
> **Drift note (2026-12-17):** this file describes a monochrome, Figtree, heroicons look. The theme in `src/themes/prtu/prtuTheme.ts` had already moved on: indigo accent `#4f46e5`, warm off-white surfaces `#F6F3EC`/`#FCFBF7` (dark `#111722`/`#182132`), glass blur on cards, a black floating dock, and rainbow role/category/stage tokens. v2 resolves the drift:
>
> | Topic | This file (old) | Theme today | v2 (target) |
> | :--- | :--- | :--- | :--- |
> | Canvas / cards | white | warm off-white, translucent cards | `#F2F2F7` / `#FFFFFF` (dark `#000` / `#1C1C1E`), opaque cards |
> | Accent | black | indigo `#4f46e5` | indigo `#4F46E5` (dark `#5E5CE6`), for interactive elements only |
> | Status colors | green / amber / red | same hex in light and dark | separate light and dark values, one meaning each |
> | Category / role chips | – | 7 + 6 colors | neutral, icon + word |
> | Font | Figtree | Figtree | system font (SF Pro / Roboto), 17 px body |
> | Icons | heroicons | heroicons | finicon ([design-system/04-ICONS.md](./design-system/04-ICONS.md)) |
> | Mobile nav | brand bar + dock | brand bar + black dock | large titles + capsule tab bar |
> | Signature | black hero card | `TreasuryBento` | Fund Card / Membership Card |

---

## 1. Design Philosophy

PRTU Welfare is a mutual welfare fund built for government school teachers. Every visual choice balances two emotions:

1. **Financial Trust & Clarity (Monochrome Fintech):** High-contrast black-and-white surfaces, tabular numerals, clear hierarchy, and zero decorative clutter make every rupee feel accounted for.
2. **Human Dignity & Solidarity (Editorial Documentary):** Bespoke silver-gelatin monochrome photography brings warmth, authenticity, and local context without breaking the restrained palette.

---

## 2. Theme & Token Foundation

Theme source lives in `src/themes/prtu/prtuTheme.ts` and is registered via `src/astryx-themes.ts` (default slug: `"prtu"`).

| Layer | Configuration | Rationale |
| :--- | :--- | :--- |
| **Base Palette** | `neutralTheme` (`@astryxdesign/theme-neutral`) | Pure black accent on white surface in light mode; inverted cleanly inside dark surfaces (`MediaTheme mode="dark"`). |
| **Element Radius** | `--radius-element: 0.875rem` (14px) | Softens inputs, thumbnails, and compact controls without feeling toy-like. |
| **Container Radius** | `--radius-container: 1.25rem` (20px) | Approachable modern fintech card geometry. |
| **Page Radius** | `--radius-page: 2rem` (32px) | Smooth outer framing for sheets and dialogs. |
| **Button Shape** | `button.base.borderRadius: '9999px'` | Pill-shaped primary and secondary CTAs for unmistakable tap targets on mobile. |
| **Mode** | Light mode default (`mode="light"` in `src/main.tsx`) | High legibility in daylight/classroom environments; dark mode used intentionally as a focal accent surface (`Hero` & `PhotoBanner`). |

> **Rebuild command after theme edits:** `npx astryx theme build src/themes/prtu/prtuTheme.ts`

---

## 3. Surface Hierarchy & Contrast Rules

| Surface Type | Component | Elevation / Mode | Usage Rule |
| :--- | :--- | :--- | :--- |
| **Primary Page Canvas** | `AppShell` (`variant="surface"`) + `Layout` (`contentWidth={720}`) | Light, flat | Single centered reading column (max 720px) for focus on both phones and desktops. |
| **Focal Hero Card** | `Hero` (`src/ui.tsx`) | `MediaTheme mode="dark"`, `Card padding={6} elevation="med"` | Maximum **one inverted black hero card per screen** (`Home` fund balance, `Ledger` current balance). |
| **Editorial Media Banner** | `PhotoBanner` (`src/ui.tsx`) | `Card padding={0}` + `Overlay scrim="dark"` + built-in `MediaTheme mode="dark"` | Full-bleed photography with guaranteed white-on-dark contrast over shaded lower thirds. |
| **Action / Dues Card** | `Card padding={5} elevation="low" \| "med"` | Elevated light surface | Reserved for primary user actions (`Your action` on Case Detail, `Subscription due` on Me, `Record payment` on Member Detail). |
| **Grouped Data Lists** | `Card padding={0}` + `List hasDividers` | Flat (`elevation="none"`) | Dense records (cases, ledger lines, members, case history) render as unified divided rows — **never individual Card-wrapped rows**. |

---

## 4. Typography & Numeric Discipline

- **Font Family:** Figtree (bundled via `@astryxdesign/theme-neutral/fonts.css`).
- **Heading Hierarchy:**
  - Every screen renders exactly one semantic `<h1>` (`Heading level={1}`) with `textWrap="balance"`, receiving programmatic focus on route navigation for screen readers.
  - Section headers use `Heading level={2}`; subsections (`Documents & photos`) use `Heading level={3}`.
- **Body & Supporting Copy:**
  - Plain `Text` for readable body descriptions with `textWrap="pretty"` to reduce typographic orphans.
  - `Text type="supporting" color="secondary"` for metadata, timestamps, subtitles, and captions.
- **Financial & Quantitative Values:**
  - Always formatted in Indian Rupee grouping (`en-IN`, e.g., `₹12,50,000`) via `inr()` in `src/domain.ts`.
  - Always styled with `hasTabularNumbers` and `textWrap="nowrap"` so currency columns align vertically and never break mid-figure.

---

## 5. Semantic Color & Status System

Color is reserved exclusively for **status, direction, and feedback** — never for decoration.

| Semantic State | Component Pattern | Color Variant | Where Used |
| :--- | :--- | :--- | :--- |
| **Active / Completed / Paid / Passing / Inflow** | `StatusDot`, `Badge`, `ProgressBar`, `Icon` | `success` (Green) | Active members, completed cases, paid months, passing polls, ledger credits (`+`). |
| **Pending / Grace / Review / Evidence Needed** | `StatusDot`, `Badge`, `Banner`, `ProgressBar` | `warning` (Amber) | Awaiting approval, management review, current due month, evidence requests, sub-50% open polls. |
| **Action Needed / Voting Open / In Flight** | `StatusDot` (`isPulsing` on live polls & to-dos) | `accent` | Open polls, pending user tasks, sanction/disbursement/handover stages. |
| **Error / Missed / Failed / Outflow / Destructive** | `StatusDot`, `Badge`, `Banner`, `Icon`, `Button` | `error` / `destructive` (Red) | Missed subscription months, evidence-required alert, failed closed poll, ledger disbursements (`−`), reject/close actions. |
| **Closed / Inactive / Pre-Joining** | `StatusDot`, `Badge` | `neutral` (Gray) | Non-active members, rejected/closed cases, months prior to joining. |

### Badge vs. StatusDot Rule
- **List rows:** Always use quiet `StatusDot + Text` (`CaseStatus`, `ActiveTag`).
- **Badges (`Badge`):** Strictly for **counts** (pending tasks on `Home`, `TopNav`, and `Cases` filter tabs) and the single prominent header status pill (`CaseBadge`) on `CaseDetail`.

---

## 6. Responsive & Adaptive Patterns

| Viewport | Navigation | Action Modals | Grids & Reflow |
| :--- | :--- | :--- | :--- |
| **Mobile (`< 768px`)** | Top brand bar + pinned `PhoneTabs` bottom bar (`LayoutFooter`) with `StatusDot` alerts on `Cases` and `Me`. | `BottomSheet` (`height="hug"`, `purpose="form"`) via `ActionSheet`. | `Grid columns={{minWidth, max}}` reflows stats cleanly (e.g., 3-up hero stats, 2×2 poll stats on phones, 3-up vote controls). |
| **Tablet / Desktop (`>= 768px`)** | `TopNav` with inline links, task count `Badge`, and visible user name + role beside `Avatar`. | Centered `Dialog` (`width={480}`, `purpose="form"`) via `ActionSheet`. | Fixed `720px` content column inside `Layout` keeps long-form case descriptions and financial lists effortlessly scannable. |

---

## 7. Iconography & Brand Mark

- **Icon Family:** `@heroicons/react/24/outline` (default) and `@heroicons/react/24/solid` (selected mobile tab states), always rendered through Astryx `<Icon />`.
- **Brand Monogram ("P."):**
  - Light surface: `/favicon.svg` (black rounded square, crisp white `P.`).
  - Dark surface: `/brand-mark-inverse.svg` (white rounded square, crisp black `P.`).
  - Rendered via `<LogoMark size={...} tone="default | inverse" />` — zero inline `<svg>` elements in JSX.
- **No Emojis:** Zero emoji characters as UI icons anywhere in the interface.

---

## 8. Photography Art Direction & Asset Catalog

All photography is bundled locally in `public/images/` (zero runtime CDN dependency) in a unified **silver-gelatin documentary monochrome** style:
- Authentic South Indian government school and mutual welfare subjects.
- Fine editorial contrast, zero baked-in text/watermarks.
- Composed with darker shadow weight in the lower third so white `PhotoBanner` typography consistently exceeds WCAG AA contrast.

| File | Aspect | Role in App |
| :--- | :--- | :--- |
| `public/images/hero-teachers.jpg` | 16:9 (displayed 16:10) | `Login` hero banner (`isPriority`) |
| `public/images/banner-community.jpg` | 16:9 (displayed 16:7) | `Home` open-ledger community banner |
| `public/images/cat-medical.jpg` | 16:9 | Medical category banner & row thumbnails |
| `public/images/cat-accident.jpg` | 16:9 | Accident category banner & row thumbnails |
| `public/images/cat-death.jpg` | 16:9 | Death / Funeral category banner & row thumbnails |
| `public/images/cat-education.jpg` | 16:9 | Education category banner & row thumbnails |
| `public/images/cat-marriage.jpg` | 16:9 | Marriage category banner & row thumbnails |
| `public/images/cat-calamity.jpg` | 16:9 | Natural calamity category banner & row thumbnails |
| `public/images/cat-other.jpg` | 16:9 | General welfare category banner & row thumbnails |
| `public/images/handover-moment.jpg` | 4:3 | Seeded handover proof photo for Case `#1001` (`DocGallery` & `Lightbox`) |
