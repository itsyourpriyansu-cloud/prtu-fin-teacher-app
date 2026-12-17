# 02 · Components

> One entry per component in the v2 mobile UI. Each entry gives: **purpose**, **research** (how GPay, Apple and the user's three reference boards do it), **anatomy** (ASCII at 390 px), **spec** (sizes, tokens), **states**, **Astryx build** (real component names and props, checked with `npx astryx component <Name>` on v0.7.24), **finicon icons**, **accessibility**, **do / don't**, and **replaces** (the current code it supersedes).
>
> Token names refer to [01-FOUNDATIONS.md](./01-FOUNDATIONS.md). Icon names refer to [04-ICONS.md](./04-ICONS.md). Screens that use each component are in [03-SCREENS.md](./03-SCREENS.md).
>
> **House rules still apply** (`AGENTS.md`, `docs/DEVELOPMENT_RULES.md`): no raw `<div>`/`<span>`, no raw hex/px in screen files, no new `.css` files, icons only through `<Icon icon={…} />`, visual changes to one *kind* of part go in `src/themes/prtu/prtuTheme.ts` as theme variants. Where a spec below says "theme variant", add it to the `components` block of `prtuTheme.ts` and rebuild with `npx astryx theme build src/themes/prtu/prtuTheme.ts`.

## Index

| # | Component | Used on |
| :--- | :--- | :--- |
| C01 | [Navigation bar (large title)](#c01-navigation-bar-large-title) | every screen |
| C02 | [Tab bar (floating capsule)](#c02-tab-bar-floating-capsule) | shell |
| C03 | [Greeting header](#c03-greeting-header) | Home |
| C04 | [Balance hero](#c04-balance-hero) | Home, Ledger |
| C05 | [Fund Card / Membership Card (signature)](#c05-fund-card--membership-card-signature) | Home, Ledger, Me, Member detail |
| C06 | [Quick-action tiles](#c06-quick-action-tiles) | Home |
| C07 | [Icon action row](#c07-icon-action-row) | Me, Member detail, Case detail |
| C08 | [Section header](#c08-section-header) | everywhere |
| C09 | [Grouped inset list (row anatomy)](#c09-grouped-inset-list-row-anatomy) | everywhere |
| C10 | [Transaction row](#c10-transaction-row) | Home, Ledger, Me, Member detail |
| C11 | [Case row](#c11-case-row) | Cases, Me, Member detail |
| C12 | [Member row](#c12-member-row) | Members |
| C13 | [Task row ("Needs you")](#c13-task-row-needs-you) | Home |
| C14 | [Poll card](#c14-poll-card) | Home, Case detail |
| C15 | [Status pill & neutral chip](#c15-status-pill--neutral-chip) | everywhere |
| C16 | [Progress / limit bar](#c16-progress--limit-bar) | Home, Me, Case detail, Ledger |
| C17 | [Stat pair card](#c17-stat-pair-card) | Home, Ledger, Cases, Member detail |
| C18 | [Filter chips row](#c18-filter-chips-row) | Cases, Ledger, Members |
| C19 | [Search field](#c19-search-field) | Cases, Ledger, Members |
| C20 | [Segmented control](#c20-segmented-control) | Me, sheets |
| C21 | [Buttons & sticky action bar](#c21-buttons--sticky-action-bar) | everywhere |
| C22 | [Bottom sheet](#c22-bottom-sheet) | all flows |
| C23 | [Review-and-confirm sheet (money)](#c23-review-and-confirm-sheet-money) | Pay, Record, Sanction, Disburse, Fund settings |
| C24 | [Success state](#c24-success-state) | Pay, Vote, New case, Disburse |
| C25 | [Receipt sheet](#c25-receipt-sheet) | Ledger, Home |
| C26 | [Form fields](#c26-form-fields) | Login, New case, Add member, sheets |
| C27 | [Case progress tracker](#c27-case-progress-tracker) | Case detail |
| C28 | [Month grid](#c28-month-grid) | Me, Member detail |
| C29 | [Toast](#c29-toast) | shell |
| C30 | [Alert (destructive confirm)](#c30-alert-destructive-confirm) | Case detail, Me |
| C31 | [Empty state](#c31-empty-state) | lists |
| C32 | [Skeleton & loading](#c32-skeleton--loading) | lists, buttons |
| C33 | [Notifications sheet](#c33-notifications-sheet) | shell |
| C34 | [Avatar, photo & icon plate](#c34-avatar-photo--icon-plate) | everywhere |
| C35 | [Charts](#c35-charts) | Ledger |
| C36 | [Settings rows](#c36-settings-rows) | Me |

---

## C01 Navigation bar (large title)

**Purpose.** Tells people where they are and how to go back, like `UINavigationBar` with a large title.

**Research.**
- Apple: tab roots use a *large title* that collapses into a small centred title as content scrolls under a translucent bar ([Apple `layout.md`, `toolbars.md`]). Back is a chevron plus the parent's title, at the leading edge.
- Ref 1, *My Cards*: circular back button left, centred title, circular "+" right.
- GPay: compact top bar with the avatar on the right and a search pill.
- **Today**: a `TopNav` with the logo, "PRTU / Welfare", a theme toggle, a bell and a 36 px avatar sits on every screen (`src/App.tsx:215-232`). Each page then repeats its own title as an h1 card. Drill-ins use a "Back to Cases" ghost button inside the content (`src/ui.tsx:257-280`).

**Anatomy.**
```
Tab root, scrolled to top:
┌──────────────────────────────────────────┐ safe-area top
│                               (🔔)  (RK) │ 52 px bar, trailing icon buttons 44×44
│ Cases                                    │ Large Title 34/41 bold, 16 px gutter
└──────────────────────────────────────────┘
Tab root, scrolled (bar becomes glass):
┌──────────────────────────────────────────┐
│               Cases           (🔔)  (RK) │ inline title 17 semibold, centred
└──────────────────────────────────────────┘ hairline separator appears
Drill-in:
┌──────────────────────────────────────────┐
│ (‹)        Case #1010            (⇪) (⋯) │ back = 44×44 circle, title 17 semibold
└──────────────────────────────────────────┘
```

**Spec.**
- Bar height 52 px + `env(safe-area-inset-top)`.
- Large title: 34 px, `margin-top` 4 px, `margin-bottom` 8 px.
- Leading and trailing controls are 44×44 circles with a `--color-background-muted` fill at 0 % opacity. They become a 72 % card fill once the bar is in glass mode.
- At the top of the page the bar is transparent. After 8 px of scroll it switches to the glass recipe and a 0.5 px `--color-border` bottom hairline appears.
- **Logo and brand text are dropped from the bar on phone.** Brand lives on Login and on the Fund Card. Removing the logo frees room for a real title (Apple [`branding.md`]: avoid repeating logos).
- **Theme toggle is removed from the bar** (it stays in Me › Display). Apple says not to put an app-specific appearance switch in primary navigation ([Apple `dark-mode.md`]).
- Trailing order: **contextual action** (e.g. Share, Export) → bell → avatar. Show at most 2 icons + avatar on tab roots, and at most 2 icons on drill-ins.

**States.** Top (transparent), scrolled (glass + hairline), reduced transparency (solid card + hairline).

**Astryx build.**
- Keep `AppShell` + `TopNav`. On phone, `TopNav` gets `startContent` = back `IconButton` (drill-ins only) and `endContent` = bell + avatar.
- Large title = the page's existing `Heading level={1}` (keep the focus-on-route-change logic, `src/App.tsx:169-175`), styled by the new `PageTitle` phone branch.
- Inline title = a `Text weight="semibold"` in `TopNav`, shown when an `IntersectionObserver` on the h1 reports it out of view (`aria-hidden` on the inline copy, so the screen reader keeps the h1).
- Glass: theme variant `app-shell-header` already exists. Change its trigger to a `data-scrolled` attribute rather than always-on.

**finicon.** Back `TradeChevronLeft` · Share `BasicShare1` · More `BasicMore` · Bell `AccountNotification1` · Add `BasicAdd`.

**Accessibility.**
- Back button label "Back to Cases" (`aria-label`); visible glyph only.
- Each icon button has `label`.
- 44×44 targets. Today the avatar is 36×36: wrap the avatar in a 44×44 button, `Avatar size={32}` inside.

**Do / don't.**
- ✅ One title per screen, in the bar zone.
- ❌ Don't show "Back to X" text buttons in the content.
- ❌ Don't repeat the title in a PhotoBanner.

**Replaces.**
- `BackLink` and `PageTitle` (`src/ui.tsx:257-307`).
- The phone parts of `TopNav` in `src/App.tsx:205-235`.
- `ColorModeToggle` in the bar (`src/App.tsx:243`).

---

## C02 Tab bar (floating capsule)

**Purpose.** Top-level navigation between Home, Cases, Ledger, Members and Me.

**Research.**
- Apple [`tab-bars.md › Best practices`]: navigation, not actions; always visible; single-word labels; "Prefer filled symbols"; badges only for critical info. iOS 26 tab bars float as a glass capsule above content.
- Ref 1: white capsule, selected tab = a raised white pill with icon + label, others icon + label in gray.
- Ref 3: dark capsule, selected tab shows its label, others icon-only. **Don't copy this.** Apple wants labels on all tabs, and older members need the words.
- GPay: flat bottom bar, 3–4 labelled tabs, a blue tint for the selected tab.
- **Today**: a black floating dock. The selected tab is a solid black tile with a gradient, and the others are icon + label (`src/App.tsx:478-545`, theme variants `dock-*`). Tiles use `ClickableCard`, which reads as cards, not tabs. Tab switching runs a full view transition: measured 1.1–1.9 s, with the ghosting visible in screenshots 08 and 21.

**Anatomy.**
```
        ┌───────────────────────────────────────┐
        │ ╭──────╮                               │  capsule 64 px tall, radius pill
        │ │ ⌂    │   ▤      ₹      👥     ◉      │  icons 24 (finicon fixed 2 px stroke)
        │ │ Home │ Cases  Ledger Members  Me     │  labels 12/16 medium (selected semibold)
        │ ╰──────╯   •                     •     │  dot = needs-attention (StatusDot)
        └───────────────────────────────────────┘
   12 px side inset · 8 px above safe-area bottom
```

**Spec.**
- Capsule: width `calc(100% - 24px)`, max 420 px, height 64 px, radius pill.
- Capsule fill: glass recipe (light `#FFFFFF` 72 %, dark `#1C1C1E` 72 %), `--shadow-med`, 0.5 px `--color-border`.
- 5 equal cells; each cell ≥ 44 px tall. The visual selected pill is 56 px tall with radius pill and a `--color-background-muted` fill (light `#E9E9EE`, dark `#3A3A3C`).
- Selected: icon and label in `--color-text-accent`, label semibold. Unselected: `--color-text-secondary`, label medium.
- finicon has no filled glyphs and a fixed stroke, so the pill + tint + label weight carry "selected" (three cues, not color alone).
- Attention dot: 8 px `StatusDot variant="warning"` at the icon's top-right, only for *Cases* (votes waiting) and *Me* (dues due). Same rule as today; keep `caseTasks` / `duesCount`.
- Content gets bottom padding = 64 + 8 + safe-area + 16, so the last row is never hidden.
- **Switching tabs is instant**, with no view transition. Re-tapping the active tab scrolls to top (keep the existing behaviour).

**States.** Default, selected, pressed (scale 0.96, overlay-pressed), focus-visible (2 px accent ring inside the capsule), with dot.

**Astryx build.**
- Replace `ClickableCard` tiles with link-styled tab cells. Simplest path is the existing `Grid columns={5}` (the one allowed fixed grid: tabs must never wrap; `DEVELOPMENT_RULES.md §1.7` targets content grids) with each cell a `Link` (`href="#/cases"`) wrapping a `Stack direction="column" align="center"`. Add `aria-current="page"` on the active one.
- Container `nav aria-label="Main"`.
- Put the visuals in theme variants `dock-shell`, `dock-tab`, `dock-tab-active`: re-tune their existing values to the spec above. The black gradient tile goes.

**finicon.** Home `BasicHome` · Cases `CommunityFiles` · Ledger `FundReceiptLines` · Members `AccountUsers2` · Me `AccountUserCircle`.

**Accessibility.**
- `nav` landmark; `aria-current="page"`.
- Dot announced in the label: "Cases, 2 votes waiting".
- Large-text mode: labels may wrap to 2 lines; capsule grows to 72 px.
- Under 360 px: labels go to 11 px. Never hide them.

**Do / don't.**
- ✅ Always visible, including on drill-ins (Apple: keep the tab bar visible).
- ❌ No "New case" or "Pay" in the tab bar (actions are not tabs).
- ❌ No count badges for non-critical info.

**Replaces.** `PhoneTabs` (`src/App.tsx:478-545`) visuals, `NAV` heroicons (`src/App.tsx:94`), the `startViewTransition` usage for tab roots (`src/App.tsx:79-84`).

---

## C03 Greeting header

**Purpose.** Personal hello and identity at the top of Home. It replaces the logo bar on Home only.

**Research.**
- Ref 1 Home: 40 px avatar, "Good Morning," (secondary 13) over the name (17 semibold), bell in a circle at the right.
- GPay: avatar top-right opens the profile.
- **Today**: "Namaste" + RoleToken + the first name as a 40 px display heading + a full-width quick action (`src/screens/Home.tsx:97-125`). It takes ~240 px before any content.

**Anatomy.**
```
┌──────────────────────────────────────────┐
│ (RK)  Namaste,                     (🔔)  │ avatar 44, bell 44
│       Ravi Kumar · Admin                 │ 17 semibold · 15 secondary
└──────────────────────────────────────────┘ 64 px total
```

**Spec.**
- Avatar `MemberAvatar` 44 px (tap → `#/me`).
- Line 1: "Namaste," Subheadline 15 secondary. Keep "Namaste": it is a deliberate local voice.
- Line 2: full name Headline 17 semibold, then " · Admin" in secondary for office bearers only (members see their school instead).
- Bell at the trailing edge (C33).
- The **h1** for Home is visually hidden: "Home". The greeting is not a heading.

**Astryx build.**
- `Stack direction="row" align="center" gap={3}`; avatar as `Avatar` inside a `ClickableCard variant="transparent"` or `Link`.
- On Home the C01 bar is not shown; C03 sits in its place and inherits the glass-on-scroll behaviour.

**finicon.** Bell `AccountNotification1`.

**Do / don't.**
- ✅ Keep it to one row.
- ❌ No role chip with color.
- ❌ No giant 40 px name. The money is the hero, not the name.

**Replaces.** The `Home.tsx:97-125` header block.

---

## C04 Balance hero

**Purpose.** The single most important number on the screen: fund balance (Home, Ledger) or "You owe" (Me).

**Research.**
- Ref 1: `$15,245.00`, the main part in 40 px semibold black and the cents in gray. Account line above ("SAVINGS ACCOUNT · 0012482983"), an eye toggle beside it, "Last updated 1 min ago" with a clock icon below.
- Ref 2: balance plus a green delta pill "+23.65%".
- Ref 3: "Total balance $548,750.87" + an eye toggle, then two sub-tiles.
- GPay: "Check balance" behind a UPI PIN, so balance hidden by default. Our fund balance is public to members, so show it by default; keep the eye toggle for screen-sharing privacy.
- **Today**: `TreasuryBento` featured card with the balance, an "Hide balance" 40×40 icon button, and four KPI tiles under it (`src/ui.tsx:800-897`).

**Anatomy.**
```
FUND BALANCE                        (👁)     13 caps-free label, secondary; eye 44×44
₹4,82,300                                    ₹ in 28 secondary + digits 40 semibold tabular
↗ ₹12,400 this month  ·  Updated 2 min ago   delta pill (green text on green tint) + footnote
```

**Spec.**
- Label: Footnote 13 semibold, `--color-text-secondary`, sentence case ("Fund balance"; no ALL CAPS).
- Figure: `₹` glyph 28 px `--color-text-secondary` (the de-emphasis trick from Ref 1, applied to the currency sign because we show no paise), then digits 40/46 semibold tabular `--color-text-primary`.
- Delta pill (C15 status pill, success or neutral): net this month = paid in − paid out. Arrow `TradeArrowTrendUp` / `TradeArrowTrendDown`. Positive is green text on green tint, negative is **neutral** (gray), not red: an outflow to a member in need is not "bad".
- "Updated" footnote: relative time from the latest ledger entry (`ago()`).
- Hidden state: digits replaced by "₹ ••••••" at the same size, eye icon becomes `AccountEyeClosed1`, label "Show balance". Persist in `localStorage` key `prtu-welfare:hide-balance` (presentation only).

**Astryx build.** `Stack gap={1}`. Figure `Text type="display-1" hasTabularNumbers textWrap="nowrap"`; currency `Text color="secondary"`; eye `IconButton size="lg"` (≥ 44). Sits inside C05 on Home/Ledger, or on the canvas on Me.

**finicon.** `AccountEyeOpen`, `AccountEyeClosed1`, `TradeArrowTrendUp`, `TradeArrowTrendDown`, `AccountClock` (optional before "Updated").

**Accessibility.**
- The figure has `aria-label="Fund balance ₹4,82,300"` so the de-emphasised split reads as one number.
- Hidden state announces "Balance hidden".

**Replaces.** `BentoKpiCard isFeatured` mask toggle (`src/ui.tsx:737-798`).

---

## C05 Fund Card / Membership Card (signature)

**Purpose.** The app's one memorable object.
- **Fund Card** (Home top, Ledger top): "the community's wallet".
- **Membership Card** (Me top, Member detail top): "my PRTU card": name, member no., school, *Active* status, months paid this year.

**Research.**
- Ref 1, My Cards: a dark card with "Physical Card", available balance, masked number, holder name, expiry, network logo.
- Ref 3: dark "Limit Card" with a stitched-leather pocket.
- Apple Wallet: the card at the top of its detail page, everything else below in grouped lists.
- Union membership cards are physical objects PRTU members carry. Showing one makes the app feel like *their* union, not a generic wallet.
- Leave out the skeuomorphic leather and pocket (heavy on low-end Android, and it reads as a credit card, which this is not).

**Anatomy.**
```
Fund Card (Home):
╭──────────────────────────────────────────╮  radius 28 · padding 20
│ PRTU Welfare Fund               ◎ PRTU   │  13 semibold white 70% · LogoMark inverse 24
│                                          │
│ ₹4,82,300                                │  C04 inside, white
│ ↗ ₹12,400 this month                     │  delta pill on dark: white 16% fill
│                                          │
│ 312 active teachers   ·   Since 2019     │  15 white 70%
╰──────────────────────────────────────────╯  aspect ~1.75:1 (min-height 200)

Membership Card (Me):
╭──────────────────────────────────────────╮
│ PRTU MEMBER                    ● Active  │  status pill on dark (green dot + "Active")
│                                          │
│ Ravi Kumar                               │  22 bold white
│ Member no. PRTU-0001 · Admin             │  15 white 70%, tabular
│ ZPHS Ghatkesar · Medchal                 │  15 white 70%
│ ▮▮▮▮▮▮▮▮▮▮▯▯  10 of 12 months paid 2026   │  C16 bar on dark
╰──────────────────────────────────────────╯
```

**Spec.**
- Fill: linear gradient 160° `--prtu-card-ink` → `--prtu-card-ink-2`, plus one subtle indigo glow (radial `#4F46E5` at 18 % in the top-right corner). Radius 28 px, padding 20 px, `--shadow-high` in light, none in dark.
- Text on the card: white (`#FFFFFF`) and white 70 % (≥ 9:1 on `#111114`).
- Status pill on the card: `rgba(255,255,255,.14)` fill, white text, colored dot: green Active, orange Due, gray Inactive.
- Tap the Membership Card to flip it (rotateY 180°, 450 ms, reduced motion = cross-fade). The back shows the QR (`AccountQrcode` placeholder art) and "Show this at PRTU meetings". **Optional delight: ship last.**
- Only one signature card per screen. Never stack two dark cards.
- Light **and** dark mode use the dark card. In dark mode it lifts to `#2C2C2E` → `#3A3A3C` so it still separates from the `#000` canvas.

**Astryx build.**
- `Card` with a new theme variant `card › variant:signature` holding the gradient, radius and text color. Inside: `Stack` + `Text color="inherit"`.
- The flip uses `ClickableCard variant="signature"` with `label="Membership card, tap to flip"`.

**finicon.** `AccountQrcode` (back face), `CommunityVerification` (verified tick next to *Active*, optional).

**Accessibility.**
- The card is a `figure` with `aria-label` summarising it ("Membership card: Ravi Kumar, Active, 10 of 12 months paid").
- The flip is reachable by keyboard and has a non-motion alternative (a "Show QR" button on the back face).

**Replaces.**
- `TreasuryBento` featured tile (Home, Ledger).
- `ProfileHeader` card (`src/screens/Members.tsx:270-345`).
- The Me "Subscription due" card (`src/screens/Me.tsx:45-90`).

---

## C06 Quick-action tiles

**Purpose.** 2–4 shortcuts to the most common jobs on Home.

**Research.**
- Ref 1: a 2×2 grid of white tiles, radius 20. Each has a 24 px icon top-left, a title (15 semibold) and a one-line description (13 secondary), with "Quick actions … More" as the section header.
- GPay: a row of round icon buttons ("Scan any QR", "Pay contacts", "Pay phone number", "Bank transfer") with 2-line labels under them.
- We take Ref 1's tile, because our actions need a description line for first-time older users.
- **Today**: a single full-width "Pay ₹X" or "New case" button under the greeting (`src/screens/Home.tsx:115-123`), with other actions spread across tabs.

**Anatomy.**
```
Quick actions
╭───────────────────╮ ╭───────────────────╮
│ (₹)               │ │ (▤+)              │  40 px icon plate (accent tint), radius 12
│ Pay dues          │ │ Raise a case      │  17 semibold
│ ₹200 due · 2 mo   │ │ Ask the fund      │  15 secondary, 1 line
╰───────────────────╯ ╰───────────────────╯
╭───────────────────╮ ╭───────────────────╮
│ (👍)               │ │ (🧾)              │
│ Vote              │ │ Fund ledger       │
│ 2 polls open      │ │ Every rupee       │
╰───────────────────╯ ╰───────────────────╯
```

**Spec.**
- `Grid columns={{minWidth: 152, max: 2}} gap={2}`: 2 columns normally, 1 column automatically at *Extra* text or under ~340 px. Tile min-height 112 px, padding 16 px, radius 20 px, card fill.
- Icon plate 40 px: accent tint (indigo 12 %) with an accent icon. For a tile in "attention" state (dues > 0, votes > 0) the plate turns orange tint and the description goes `--color-text-warning`.
- Tiles by role. Behaviour is unchanged: they are links to existing routes or open existing sheets.

| Tile | Shown to | Action (existing) | Description |
| :--- | :--- | :--- | :--- |
| Pay dues | everyone with dues | opens `PaySheet` (self) | "₹{n×fee} due · {n} mo", or "All paid ✓" (then the tile is neutral and still opens history) |
| Raise a case | everyone (the form enforces the rules, as today) | `#/cases/new` | "Ask the fund for help" |
| Vote | everyone | the soonest-closing open poll you can vote on (`#/cases/{id}`); with none, `#/cases` | "{n} polls open" / "No open polls" |
| Fund ledger | everyone | `#/ledger` | "Every rupee, in the open" |
| Record payment | treasurer, admin | `#/members` | "Mark a member's dues" (replaces *Fund ledger* for these roles) |

- Descriptions wrap to 2 lines before the grid drops to 1 column.

**Astryx build.** `Grid columns={{minWidth: 152, max: 2}}` of `ClickableCard padding={4} label=…` (href or onClick). Icon plate = theme variant `card › variant:icon-plate` or `Avatar`-style `Card padding={2}`.

**finicon.** Pay `CurrencyCoinRupee` · Raise `CommunityFiles` (or `BasicAdd` overlay) · Vote `CommunityThumbUp` · Ledger `FundReceiptLines` · Record `AccountWallet1`.

**Accessibility.**
- Each tile is one link/button whose name includes the description ("Pay dues, ₹200 due for 2 months").
- No nested buttons.

**Do / don't.**
- ✅ Max 4 tiles.
- ❌ No "More" link unless there is a real 5th action.

**Replaces.** The Home quick action button and duplicate CTAs.

---

## C07 Icon action row

**Purpose.** 3–4 actions on the object shown above it (card, member, case).

**Research.**
- Ref 1 My Cards: Freeze / Limits / Details / Top up as 4 equal tiles (icon 24 over label 13), radius 14, white.
- Ref 3: Card details / Freeze card / More.
- Apple Wallet: "…" for more, with primary actions as buttons under the card.

**Anatomy.**
```
╭────────╮ ╭────────╮ ╭────────╮ ╭────────╮
│   ₹    │ │   ⇪    │ │   ☎    │ │   ⋯    │   icon 24
│  Pay   │ │ Share  │ │  Call  │ │  More  │   13 medium, 1 line
╰────────╯ ╰────────╯ ╰────────╯ ╰────────╯   each ≥ 72×72, gap 8
```

**Spec.**
- `Grid columns={{minWidth: 72, max: 4}} gap={2}`: reflows to 3 on narrow phones (house rule: no fixed 3/4-column grids).
- Tile 72 px min-height, radius 14, card fill.
- Label 13 medium primary, 1 line, ellipsis off: choose labels that fit (Pay, Share, Call, More, Remind, Cases).
- Destructive actions never go here. They live in *More*.

**Uses.**
- **Member detail**: Record (treasurer/admin) · Call (officials) · Cases · More (Change role…).
- **Me**: Pay · History · Card QR · Help.
- **Case detail**: Share · Documents · History · More (admin tools).

**Astryx build.** `ClickableCard` per tile with `label`; `MoreMenu presentation="bottom-sheet" variant="secondary"` for *More* (it takes `items`).

**finicon.** `CurrencyCoinRupee`, `BasicShare1`, `BasicIphone1`, `BasicMore`, `CommunityFiles`, `AccountQrcode`, `BasicSupport`, `CommunityFileText`, `AccountClock`.

---

## C08 Section header

**Purpose.** Names a group and optionally links to "See all".

**Research.**
- Ref 1/3: "Transaction History · See all", "Payment History", "Transactions" with a hairline under it. Title 17 semibold, link 15 semibold.
- Apple grouped lists: 13 px uppercase header above an inset group, footer text below. We use sentence case at 20 px (Title 3) for content sections, matching the reference boards and helping older readers.
- **Today**: `Heading level={2}` + inline `Link` 25 px tall (fails 44 px).

**Anatomy.**
```
Recent activity                     See all ›     20 semibold · 15 semibold accent
```

**Spec.**
- Row height 44 px (the link's hit area is 44 tall, padded invisibly).
- `margin-top` 24, `margin-bottom` 8.
- The link is optional; its text says the destination ("All cases", "Full ledger").
- Optional footer under a group: Footnote 13 secondary, 16 px inset (e.g. "Votes close automatically when everyone has voted.").

**Astryx build.** `Stack direction="row" justify="space-between" align="center"`: `Heading level={2}` + `Link` (theme variant `link › variant:section` adding `min-height: 44px; display:inline-flex; align-items:center`).

**finicon.** `TradeChevronRight` 16 after the link text.

**Replaces.** Ad-hoc headers in Home (`Home.tsx:204, 294, 326`), Members, Me.

---

## C09 Grouped inset list (row anatomy)

**Purpose.** The default way to show any list in v2. One white rounded group per section on the gray canvas, rows separated by inset hairlines (iOS Settings, Wallet, GPay history).

**Research.**
- Apple [`lists-and-tables.md`]: inset grouped style for settings and grouped content; rows show a chevron when they navigate.
- Ref 1/3: transaction rows in one white rounded container with hairlines between them.
- AGENTS.md: "Dense data = rows (Table, List/Item), not Card-wrapped lists". This matches.
- **Today**: lists are a mix of `List` rows, Cards per item (Home tasks, poll cards) and Cards per month group (Ledger).

**Anatomy.**
```
╭──────────────────────────────────────────╮  radius 20, card fill, no shadow (light)
│ (ic)  Title                    Trailing  │  row ≥ 56, padding 12/16
│       Subtitle                  Sub-trail│
│      ───────────────────────────────────── │  hairline inset 16+40+12 = 68 px
│ (ic)  Title                    Trailing ›│  chevron 16 tertiary when it navigates
╰──────────────────────────────────────────╯
```

**Spec.**
- Leading: 40 px icon plate (C34) or 40 px avatar.
- Text column: title Headline 17 (or 16 medium if the row is dense), subtitle Subheadline 15 secondary, 1 line each (2 lines at Large/Extra).
- Trailing column: right-aligned, tabular.
- Hairline: 0.5 px `--color-border`, inset to the text column start. No hairline after the last row.
- Pressed: `--color-overlay-pressed` across the full row.
- Swipe actions (optional, Astryx `createSwipe`): only for non-destructive shortcuts (e.g. swipe a member row → "Record"). Every swipe action must also exist on the detail screen.

**Astryx build.** `Card padding={0}` (new theme variant `card › variant:group` = card fill, radius 20, no blur, no shadow), then `List hasDividers` containing `ListItem` (`label`, `description`, `startContent`, `endContent`, `href`/`onClick`). For a description that must wrap, pass a node: `description={<Text type="supporting">…</Text>}`.

**Do / don't.**
- ✅ One group per logical section.
- ❌ No card-per-row.
- ❌ No colored card backgrounds per row (`caseCardVariant` tints go).

---

## C10 Transaction row

**Purpose.** One ledger entry: subscription in, or disbursement out.

**Research.**
- Ref 1: round icon (green tint ↙ for in, red tint ↗ for out, brand logo for merchants), "From Luke Kamaru" / "To John Chris", "Today, 1:00 PM", trailing "+$500.00" green / "−$50.00" in primary, with "Received"/"Debit" under it.
- Ref 3: grouped under "Today / Yesterday" headers, with time under the amount.
- GPay history: person avatar, name, amount right, green "+" for received, plain for paid; month headers show the month total.
- **Today**: `LedgerRow` (`src/screens/Ledger.tsx`). Incoming amount is shown in **accent indigo**, outgoing in primary, plus green/red arrows and a rainbow payment-mode token per row (`MODE_COLOR`, `Ledger.tsx:53`).

**Anatomy.**
```
(↙)  Sunitha Sharma                +₹200   ← incoming: green text, "+"
     Subscription · Nov–Dec · UPI   Today    15 secondary · 13 secondary
(↗)  Case #1010 · Medical         −₹42,000  ← outgoing: primary text, "−"
     To Ravi Kumar · Bank transfer  9 Dec
```

**Spec.**
- Leading 40 px circle plate: incoming = green tint + `TradeImportArrowDown` in success text color; outgoing = gray tint + `TradeImportArrowUp` in secondary. **Not red**: red is reserved for missed/failed.
- Title: the member name (incoming) or "Case #N · Category" (outgoing).
- Subtitle: kind · months/beneficiary · payment mode, as **plain text**, no colored chip.
- Trailing: amount 17 semibold tabular (`+₹200` in `--color-text-success`, `−₹42,000` in primary), then time/date 13 secondary.
- Tap opens the Receipt sheet (C25). Behaviour unchanged.
- Group header (sticky, see C18/Ledger): "December 2026" 15 semibold, with the month's net on the right "+₹6,200 · −₹42,000" 13 secondary.

**Astryx build.** `ListItem` with `startContent` = icon plate, `endContent` = `Stack align="end"` of two `Text`. Keep the `LedgerRow` export name (it is imported by Home, Me and Members). Change its internals only.

**finicon.** `TradeImportArrowDown` (in), `TradeImportArrowUp` (out), `FundSupportMoney` (optional alternative for disbursement).

**Replaces.** `LedgerRow` visuals and `MODE_COLOR` (delete the color map; keep `detectPaymentMode` for the text).

---

## C11 Case row

**Purpose.** One welfare case in a list.

**Research.**
- GPay bill rows: logo, biller name, a due/paid status pill, amount.
- Ref 3 payment history: product photo, title, amount right, status in words in the footer strip ("Paid successfully" in blue, "Pay now").
- GoFundMe/Ketto list: photo, title, raised amount, progress bar.
- **Today**: photo avatar, title, amount + `CaseStatus`, a rainbow `CategoryToken`, meta line. Rows start ~820 px down on Cases (below the fold, screenshot 06).

**Anatomy.**
```
╭──────────────────────────────────────────╮
│ [📷]  Medical help for Lakshmi's mother   │  48 px rounded photo (radius 12)
│ 56px  #1010 · Medical · Ravi Kumar        │  15 secondary, category as text + icon
│       ● Voting open · 2 days left  ₹42,000│  status pill (C15) · amount 17 semibold
╰──────────────────────────────────────────╯
```

**Spec.**
- Leading: category photo 48 px, radius 12, with a 20 px category icon chip overlapping its bottom-right corner (white plate, category icon in secondary). The icon carries the category, not color.
- Line 1: title, Headline 17, max 2 lines.
- Line 2: `#no · Category · Applicant`, 15 secondary.
- Line 3: status pill left, amount right (17 semibold tabular).
- If the current user must act, the status pill reads "Your vote needed" in orange (warning) and the row gets a 3 px leading orange edge (theme variant `list-item › variant:attention`). Text + color + edge: three cues.

**Status pill vocabulary** (C15; one meaning each):

Words come from `STATUS_LABEL` (`src/domain.ts:50-59`); keep them, change only the tone.

| `c.status` | Pill text | Tone |
| :--- | :--- | :--- |
| `submitted` | "Awaiting approval" | warning |
| `polling` | "Voting open · {n} days left" | accent (indigo text, light tint) |
| `polling`, you can vote and haven't | "Your vote needed" | warning |
| `review` | "Management review" | neutral |
| `evidence` | "Evidence needed" | warning |
| `sanction` | "Awaiting sanction" | neutral |
| `disbursement` | "Awaiting disbursement" | neutral |
| `handover` | "With team for handover" | neutral |
| `closed` + `closedAs: 'completed'` | "Completed" | success |
| `closed` + `closedAs: 'rejected'` | "Not approved" | neutral (gray). Not red: it isn't an error the reader made |
| `closed` + `closedAs: 'no_evidence'` | "Closed without support" | neutral |

**Astryx build.** `ListItem` with `startContent` (`Avatar shape="rounded" size={48}` with photo + `StatusDot icon=` style overlay, or `Card` overlay via theme), `label`, `description` node with 2 lines, `endContent` empty (amount lives in line 3 for width).

**finicon.** Category icons from [04-ICONS.md › Categories](./04-ICONS.md#categories).

**Replaces.** `CategoryToken` color, `CaseStatus` dot colors, `caseCardVariant` (`src/ui.tsx:202-255`).

---

## C12 Member row

**Purpose.** One teacher in the directory.

**Research.**
- GPay *People*: round face, name, last interaction.
- iOS Contacts: name-first, alphabetical section index.

**Anatomy.**
```
(SS)  Sunitha Sharma                  ● Active   ›
      ZPHS Uppal · Member              ₹200 due
```

**Spec.**
- Avatar 40 px.
- Title: name 17. Subtitle: school · role (plain text; role in words, e.g. "Treasurer").
- Trailing: status pill (Active = success dot + word; Inactive = neutral) and under it "₹200 due" in warning text when dues > 0. Replaces the yellow "N due" token.
- Order unchanged (Members has no sort control today; rows keep the seed order). No letter headers until a sort exists.

**Astryx build.** `ListItem`; `MemberAvatar` 40.

**Replaces.** `RoleToken` rainbow, `ActiveTag`, yellow due token in `Members.tsx:140-160`.

---

## C13 Task row ("Needs you")

**Purpose.** What the signed-in person must do now (vote, approve, sanction, disburse, pay).

**Research.**
- GPay *Bills*: "Due in 3 days, Pay ₹420". Each row ends in one action.
- Apple Reminders: one-line actionable rows with a leading circle.
- **Today**: "Needs your attention" with an orange count badge and a colored token per task (`TASK_STYLE` rainbow, `Home.tsx:42`). The same polls are repeated again in "Voting now" right below (screenshot 04).

**Anatomy.**
```
Needs you  2
╭──────────────────────────────────────────╮
│ (👍)  Vote on Case #1010                  │  orange plate
│       Medical · closes in 2 days    Vote │  trailing small primary button (pill, 32 tall
│ ──────────────────────────────────────── │   visual, 44 hit)
│ (₹)   Pay your December dues             │
│       ₹100 · due 10 Dec              Pay │
╰──────────────────────────────────────────╯
```

**Spec.**
- Section title "Needs you", with a count `Badge` (counts only, per AGENTS.md).
- Each task is one row: orange icon plate (all tasks share the warning tone, since "needs you" is one meaning). Title says the verb + object; subtitle gives the context + deadline.
- Trailing: a compact verb button (`Button size="sm" variant="primary"`) that does the same as tapping the row. Avoid a nested interactive element by making **the button the only control** and the row non-interactive, or the row a link and the trailing verb a visual `Text` styled as a pill. **Pick the second**: the row is the link, the "Vote" pill is decorative (`aria-hidden`).
- Max 3 rows, then "See all {n}" in the section header.
- When there are no tasks, show nothing (no empty card on Home).

**Astryx build.** `List` in a C09 group; `ListItem href=…` with `endContent={<Token label="Vote" … />}` styled via theme variant `token › variant:verb` (accent fill, white text). Note the Token is for display, so keep it `aria-hidden`.

**finicon.** Vote `CommunityThumbUp` · Approve `CommunityClipboardCheck` · Evidence `BasicImageUpload` · Sanction `FundScale` · Disburse `FundSupportMoney` · Handover `CommunityHeart` · Pay `CurrencyCoinRupee`.

**Replaces.** `TASK_STYLE` color map and the tasks block (`Home.tsx:200-290`).

---

## C14 Poll card

**Purpose.** Cast a Yes / No / N/A vote quickly, where voting is the main job (Case detail, Home's single featured poll).

**Research.**
- GPay *split / request*: a big amount, a person, one primary action.
- Twitter/X and WhatsApp polls: options as full-width rows with a check, results as bars after voting.
- Apple [`buttons.md`]: never give the primary role to a destructive action. A "No" vote is not destructive; it is a normal choice and must not be red.
- **Today**: `GPayPollCard` with inline Yes/No/N/A where the **No** button turns destructive red when selected, and the vote commits instantly (`Home.tsx:343`, `CaseDetail.tsx:680-760`). Admins also see the live % with a purple "Admin only" token.

**Anatomy.**
```
╭──────────────────────────────────────────╮
│ [photo 48] Medical help for Lakshmi's…   │
│            #1010 · ₹42,000               │
│ Should the fund support this case?       │  17 semibold
│ ┌──────────────────────────────────────┐ │
│ │ (○) Yes, support                     │ │  RadioList rows, 52 tall
│ │ (○) No                               │ │
│ │ (○) Not applicable (abstain)         │ │
│ └──────────────────────────────────────┘ │
│ [            Cast vote            ]      │  primary, full width, enabled after a choice
│ Closes 14 Dec · You can change your vote │  13 secondary
│ until the poll closes.                   │
╰──────────────────────────────────────────╯
After voting:
│ ✓ You voted Yes · Change                 │  success text + Change link
│ ▓▓▓▓▓▓▓▓▓▓░░░░ 62% turnout               │  C16 bar: ADMINS ONLY
```

**Spec.**
- **Two-step vote (UX-only change).** Pick an option, then "Cast vote". The store action is unchanged (`vote` with the chosen value). Today a tap commits instantly, which makes mis-taps on small screens easy. Agency: "Change" re-opens the options while the poll is open. The domain already allows this: `case 'vote'` in `src/domain.ts:249-256` overwrites `p.votes[me.id]` until `endsAt`.
- Options are neutral (no red/green). The selected option shows the accent radio and an accent-tinted row.
- Results are **admin-only**, in open and closed polls alike (`canViewPollResults`, `src/domain.ts:109`). Never show tallies to other roles. Results use C16 bars in **neutral + success** only: Yes = success bar, No = neutral bar, N/A = neutral light. The "Admin only" purple token becomes a `AccountLock` icon + "Visible to admins" footnote.
- Home shows **one** featured poll (the soonest-closing one you haven't voted on). The rest are task rows (C13). This removes the duplicated sections.

**Astryx build.** `Card` (group variant) + `RadioList label="Your vote" isLabelHidden` with three `RadioListItem` + `Button variant="primary" size="lg" width="full" label="Cast vote" isDisabled={!choice}`. Success: `Text color="success"` with `BasicCheckCircle`.

**finicon.** `CommunityThumbUp`, `CommunityThumbDown`, `BasicCheckCircle`, `AccountLock`, `AccountClock`.

**Replaces.** `GPayPollCard` (`Home.tsx:343+`), `VotePanel` buttons (`CaseDetail.tsx:680-760`).

---

## C15 Status pill & neutral chip

**Purpose.** A short status word, and neutral descriptive chips (category, role, mode).

**Research.**
- GPay receipts: "Completed" with a green check; "Pending" in amber; "Failed" in red.
- Ref 3: "Paid successfully" (blue text), "Pay now".
- Ref 2: small delta pills "+16%" (green fill white text) and "−2%" (gray fill).
- Apple [`color.md`]: same color must not mean different things.
- **Today**: 6 role colors, 7 category colors, 5 stage colors, 6+ payment-mode colors, rainbow history tokens. Red means Medical, Missed, No and Error.

**Spec.**
- **Status pill**: height 24, padding 0 10, radius pill, 13 semibold, 6 px dot + word.

  | Tone | Fill | Text | Dot |
  | :--- | :--- | :--- | :--- |
  | success | green 14 % tint | `--color-text-success` | `--color-success` |
  | warning | orange 14 % tint | `--color-text-warning` | `--color-warning` |
  | error | red 12 % tint | `--color-text-error` | `--color-error` |
  | neutral | `--color-background-muted` | `--color-text-secondary` | `#8E8E93` |
  | accent (info, "Voting open") | indigo 10 % tint | `--color-text-accent` | `--color-accent` |

- **Neutral chip** (category, role, payment mode): no fill, `--color-text-secondary` text 15, leading 16 px icon. Effectively an icon + text label; use plain `Text` with an `Icon`, not a Token. Role and category are facts, not statuses.
- **Badge** stays for counts only (tab dots, "Needs you 2").

**Astryx build.**
- Status pill: `Token size="sm" color="green|orange|red|gray|blue"`, re-tuned in theme so `green|orange|red|gray` use the tints above and `blue` maps to accent. Only these five `color` values are allowed in screens; lint by grep (`color="(purple|pink|teal|cyan|yellow)"` must return 0).
- Alternatively `StatusDot` + `Text` for in-row statuses (Astryx Badge docs recommend this for repeated statuses).

**Replaces.** `CATEGORY_COLOR`, `ROLE_COLOR`, `STAGE_COLOR`, `caseStageColor`, `MODE_COLOR`, `TASK_STYLE` colors, `historyEventMeta` colors (`src/ui.tsx:160-255`, `Ledger.tsx:53`, `Home.tsx:42`, `CaseDetail.tsx:54`). Keep the maps' **icons**; delete their **colors**.

---

## C16 Progress / limit bar

**Purpose.** Show a part of a whole: months paid this year, poll turnout, fund allocation, a case's raised-vs-requested.

**Research.**
- Ref 1: "Spent this month $8,545 / $15,245" over a green bar with "42% of your monthly limit … 100%" under it.
- Ref 3: a blue fill with a knob and a hatched remaining track, "Today limits $659.49 / $43,865.00".
- Ref 2: a cyan bar with a knob and a dotted remainder.

**Anatomy.**
```
Months paid in 2026                 10 / 12   15 secondary · 15 semibold tabular
▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓░░░░░░             8 px track, radius pill
2 months due · ₹200                           13 warning text (only if due)
```

**Spec.**
- Track 8 px (today 6 px), radius pill, track `--color-background-muted`, fill by meaning: success for paid/turnout, accent for neutral progress (allocation), warning when below a threshold (e.g. < 50 % turnout with < 24 h left).
- Label row above (name left, value right); caption below.
- The hatched "remaining" treatment from Ref 3 is a nice touch for the *Membership Card* bar only (theme variant with `repeating-linear-gradient`). Optional.
- Never show only a bar: always the numbers in text.

**Astryx build.** `ProgressBar label=… value max variant hasValueLabel={false}` with your own label row (`isLabelHidden` + a `Stack`). `marks` for a quorum line on poll turnout (e.g. 50 %).

**Replaces.** Theme `progress-bar` 6 px rule; participation and "streak" collapsible on Home (`TreasuryBento` charts).

---

## C17 Stat pair card

**Purpose.** Two related figures side by side.

**Research.**
- Ref 3: "Payment next $43,865.00 | Payment completed $547,876.04" as two bordered sub-tiles inside the balance card.
- Ref 2: "Cashflow" with two figures, each with a delta pill.
- **Today**: 2-column `BentoKpiCard` grid with a colored Token delta per tile and a sparkline toggle (`src/ui.tsx:737-897`). Four KPIs on Home (Active teachers, Disbursed, Open polls, Your dues), two on Cases.

**Anatomy.**
```
╭───────────────────┬───────────────────╮
│ Paid in · Dec      │ Paid out · Dec    │ 13 secondary
│ ₹31,200            │ ₹42,000           │ 22 semibold tabular
│ 312 teachers       │ 1 case            │ 13 secondary
╰───────────────────┴───────────────────╯
```

**Spec.**
- One card (group variant), split by a vertical hairline. Figures 22/28 semibold.
- Max **one** stat pair per screen. Home: Paid in / Paid out this month. Ledger: same, for the selected range. Cases: Open requests / Disbursed this year. Member detail: Contributed / Member since.
- **Removed from Home**: "Active teachers", "Open polls" and "Your dues" as KPI tiles. Their info now lives in the Fund Card footer, the Vote quick tile and the Pay quick tile. Fewer numbers, each in its natural place.

**Astryx build.** `Card` (group) + `Grid columns={2}` + `Divider orientation="vertical"` (or theme border). Use the existing `Stat` helper (`src/ui.tsx:927`) restyled.

**Replaces.** `BentoKpiCard` and `TreasuryBento` KPI grid on phone.

---

## C18 Filter chips row

**Purpose.** Narrow a list with one tap, without a wall of dropdowns.

**Research.**
- Ref 2: horizontally scrolling account chips, the selected one inverted (dark fill, white text).
- GPay transaction history: "Filters" button plus chips (Status, Payment method, Date).
- Apple Mail/Photos: one scrollable filter row under the title; more options in a sheet.
- **Today, Cases**: search + 2 Selectors (Category, Sort) + a 5-item TabList with colored count badges, ~400 px of chrome before the first row (`Cases.tsx:135-207`). **Ledger**: search + SegmentedControl + 2 Selectors + month cards (`Ledger.tsx:300-360`). **Members**: search + SegmentedControl with counts + role Selector.

**Anatomy.**
```
(⚲ Search cases…                        )     C19
[ All 24 ] [ Needs me 2 ] [ In progress 9 ] [ My cases 1 ] [ Closed 15 ] →   scrolls
                                                  (⚙ Filters)   ← sticky end button when extra filters
```

**Spec.**
- Chip: 36 px visual, 44 px hit (vertical padding), radius pill, 15 medium.
- Unselected: `--color-background-card`, 0.5 px border. Selected: `--color-text-primary` fill (black in light, white in dark), inverse text: the Ref 2 look.
- Count inside the chip in the same text (not a colored badge): "Needs me 2".
- The row scrolls horizontally with an edge fade, and snaps.
- Secondary filters (Category, Sort, Payment mode, Time range, Role) move into one **Filters sheet** (C22) opened from a trailing `TradeFilters2` icon button. When any secondary filter is active, the button shows a dot and the active values appear as removable chips after the status chips ("Medical ✕").
- **Sticky**: search + chips stick under the nav bar while the list scrolls (glass background).

**Per screen** (same filter logic as today; only the controls change):

| Screen | Chips (primary) | In Filters sheet |
| :--- | :--- | :--- |
| Cases | All · Needs me · In progress · My cases · Closed (today's `FILTERS`, `Cases.tsx:26-32`) | Category (RadioList with icons), Sort: Newest first / Highest amount / Lowest amount |
| Ledger | All · Paid in · Paid out (today's `Filter`, `Ledger.tsx:36`) | Time range: All time / This month / Last 3 months · Payment mode: All / UPI / IMPS / Bank transfer / … |
| Members | All · Active · Inactive (today's SegmentedControl, `Members.tsx:104-106`) | Role: All roles / Office bearers / each official role (`ROLE_FILTER_OPTIONS`) |

**Astryx build.** `Carousel hasButtons={false} hasSnap gap={2} padding={4} label="Filter cases"` of `ToggleButton isPressed size="sm"` (or `Token` with `onClick`), and a theme variant for the selected inverted look. Filters sheet = `BottomSheet purpose="form" height="hug"` with `RadioList`s and a pinned "Show {n} results" primary button.

**finicon.** `TradeFilters2` (filters), `BasicClose` (remove chip).

**Replaces.** `TabList` + `Selector`s on Cases, `SegmentedControl` + `Selector`s on Ledger/Members.

---

## C19 Search field

**Research.**
- Apple [`search-fields.md`]: rounded field with a magnifier and a placeholder that says what is searched; a clear button; Cancel on focus.
- GPay: a "Pay by name or phone number" pill at the top.
- **Today**: `TextInput` with an inner height of 25 px (measured), a generic placeholder, not sticky.

**Spec.**
- Height 44, radius pill (or 12), fill `--color-background-muted`, no border, 17 text.
- Leading `BasicSearch` 18 secondary. Clear `BasicClose` appears when it has text.
- Placeholder names the scope: "Search cases, names or #no", "Search by name, note or UTR", "Search teachers or schools".
- `type="search"`, `enterkeyhint="search"`, `autocapitalize="none"`.
- Results update as you type (existing behaviour).

**Astryx build.** `TextInput` with `startContent` icon, `isLabelHidden`, theme variant `text-input › variant:search`.

---

## C20 Segmented control

**Research.** Apple [`segmented-controls.md`]: 2–5 segments of equal width for switching views of the same content, not for actions. **Today**: 36 px tall (fails 44).

**Spec.**
- Height 36 visual / 44 hit (Astryx `size="lg"`), radius pill, track `--color-background-muted`, selected thumb card fill + `--shadow-low`.
- Use only where the choice changes *how* something is shown or a setting value: Me › Theme (Light/Dark/System), Me › Text size, Membership year switcher, sign-in role filter (if kept).
- Lists use C18 chips instead.

**Astryx build.** `SegmentedControl size="lg" layout="fill"`.

---

## C21 Buttons & sticky action bar

**Research.**
- Apple [`buttons.md › Best practices`]: 44×44 minimum; "one or two" prominent buttons per view; never the primary role on a destructive action; an activity indicator inside the button while working.
- GPay: one big blue "Pay" pill pinned at the bottom of the pay screen; secondary actions are text links.
- Ref 1/3: primary actions as full-width dark/blue pills at the bottom.
- **Today**: every list screen puts a full-width primary pill at the **top** (New case, Add member, Export CSV), pushing content down. Case detail's main action sits ~1.3 screens down (screenshot 09). Sheets stack Submit + Cancel and scroll with the content.

**Spec: variants.**

| Variant | Look | Use |
| :--- | :--- | :--- |
| Primary | accent fill, white 17 semibold, 52 tall (lg), pill | The one main action per view: Pay, Cast vote, Approve, Submit case, Disburse. |
| Secondary | `--color-background-muted` fill, primary text | Second action: "Ask for documents", "Not now". |
| Plain (ghost) | no fill, accent text | Tertiary links in content: "Change", "See all". |
| Destructive | `#D70015` fill, white text (5.38:1) | Only inside a confirm alert/sheet for: Reject case, Reset demo data, Sign out (optional). |
| Icon button | 44×44 circle, `--color-background-muted` fill | Nav bar, row trailing. |

**Spec: sticky action bar** (new shared component `StickyActions` in `src/ui.tsx`).
- Fixed above the tab bar (or at the bottom of a sheet). Glass recipe, top hairline, padding 12 16, safe-area aware.
- Holds 1 primary button (full width), or primary + secondary side by side (1:1) when both are short.
- Shown on: Case detail (the action for your role at this stage), New case ("Submit case"), Member detail (treasurer: "Record payment"), Pay sheet (pinned).
- On list screens the "create" action moves to the **nav bar trailing "+" button** (Cases: New case; Members: Add member, admin only). Ledger's "Export CSV" moves to the nav bar `BasicDownload` icon button.
- Loading: label stays, a `Spinner` replaces the icon, button disabled, width fixed.
- Press: scale .97.

**Astryx build.** `Button variant size="lg" width="full" isLoading`; `IconButton`; `StickyActions` = `LayoutFooter` styled with a theme variant `layout-footer › variant:sticky-glass`, or a `Card` with `position: sticky; bottom: calc(tab bar + gap)` via theme. Never raw CSS in screens.

---

## C22 Bottom sheet

**Research.**
- Apple [`sheets.md`]: grabber when resizable; swipe to dismiss; one sheet at a time; a way out besides Done; "medium" detent (half height) for quick tasks; confirm before discarding edits.
- GPay: payment-method picker and confirmations come up as hug-height sheets with one primary button.
- **Today**: `ActionSheet` (`src/ui.tsx:938-1077`) on phone has a heading + subtitle + **X button**, dividers, body, then stacked **Submit + Cancel** that scroll away with content. `PaySheet` uses `height="tall"`, leaving half the sheet empty (screenshot 19).

**Anatomy.**
```
            ───                              grabber 36×5, 6 px from top
 Cancel        Approve case                  header 52: Cancel (plain, leading) · title 17 semibold centred
 ─────────────────────────────────────────── hairline (only when content scrolls)
  body (scrolls)                             16 px gutters, sections as C09 groups
 ───────────────────────────────────────────
 [            Approve for voting          ]  pinned footer, primary 52, safe-area bottom
```

**Spec.**
- Height: `hug` by default (content-sized, max 90 % viewport). Use `capped` only for long forms. **Never `tall`** for short content.
- Header: leading **Cancel** text button. No X when Cancel exists (Apple: avoid Cancel, Done and Back together). Centred title 17 semibold; optional subtitle under the title in 13 secondary.
- Footer: pinned primary (and optional secondary) inside the sheet, outside the scroll area.
- `purpose`: `form` for anything with inputs (blocks backdrop-dismiss when dirty → "Discard changes?" C30). `info` for receipts.
- One sheet at a time: opening the Filters sheet from inside another sheet is not allowed.
- Top radius 28, background `--color-background-card` (dark: `#1C1C1E`), backdrop `rgba(0,0,0,.4)`.

**Astryx build.** `BottomSheet label height="hug" purpose="form"`. Rebuild the phone branch of `ActionSheet` to: header (Cancel `Button variant="ghost"` + `Heading level={2}`), body, a pinned `LayoutFooter` with the submit `Button`. **One fix in `src/ui.tsx` updates all 8 Case detail sheets, Add member, Fund settings and Pay.** Keep the `ActionSheet` props API so no call site changes, except dropping `bottomSheetHeight="tall"` at `Members.tsx:200` and `Members.tsx:847`.

---

## C23 Review-and-confirm sheet (money)

**Purpose.** Before money moves (or a money rule changes), show exactly what will happen.

**Research.**
- GPay: the amount, from-account, to-name, then a UPI PIN. The confirm screen is the amount in huge type.
- Lollypop banking UI 2026, Eleken fintech UX: show a review summary before submit; safeguards scale with the risk.
- **Today**: Pay sheet shows the amount only in the button label. "Disburse" shows balance before→after (good, keep). Fund settings apply immediately with no review. Role change applies instantly with an Undo toast.

**Anatomy.**
```
            ───
 Cancel          Pay dues
               ₹200                          display 40 semibold, centred
         for Nov and Dec 2026                15 secondary
 ╭──────────────────────────────────────────╮
 │ From          Ravi Kumar (you)           │ MetadataList rows 44
 │ To            PRTU Welfare Fund          │
 │ Method        UPI                      › │ opens method picker (RadioList)
 │ Reference     Optional UTR             › │
 ╰──────────────────────────────────────────╯
 After this: you'll be Active until Dec 2026.  13 secondary
 [               Pay ₹200                ]   pinned primary
```

**Spec.**
- Amount at the top, centred, 40 semibold (the GPay hero).
- Facts as a C09 group (`MetadataList`).
- Consequence line under the facts ("Fund balance after: ₹4,40,300").
- Primary button repeats the verb + amount.
- **Payment method** = `RadioList` inside the sheet (UPI, Bank transfer, Cash, Cheque; same options as today's Selector), not a dropdown. Today's Selector hides choices.
- **Month picker (Pay)**: keep the CheckboxList of due months, but default to *all due months selected* and state "Oldest months first". The domain allows any subset; keep that.
- For **Fund settings** and **Role change**: the same sheet pattern in "review" mode: list "Monthly fee ₹100 → ₹120" (old struck through in secondary, new in primary), then "Save changes".

**Astryx build.** `ActionSheet` (rebuilt per C22) + `Text type="display-1"` + `MetadataList` + `RadioList`.

---

## C24 Success state

**Research.**
- GPay: full-screen blue/white tick animation, amount, "Paid to …", transaction ID, Done + Share receipt.
- Markswebb: confirmations should say paid/sent/done and return to context.
- Apple [`feedback.md`]: feedback inside the interface, not alerts.
- **Today**: a toast only ("Payment recorded"). The sheet closes, and nothing on screen confirms which months were paid.

**Anatomy (in the same sheet, replacing its body).**
```
            ───
                 ✓                           72 px success circle, check draws in
              Paid ₹200                      28 bold
        Nov and Dec 2026 · UPI               15 secondary
        9 Dec 2026, 10:52 am                 13 secondary
        UTR 412345678901  ⧉                  copy
 [        Done        ]  [  Share receipt  ]
```

**Spec.**
- Used after: Pay dues (self), Record payment (officials), Cast vote ("Vote recorded"), Submit case ("Case #1024 submitted. Officials will review it."), Disburse ("₹42,000 disbursed to Ravi Kumar").
- Done closes and returns to the screen the user came from. Share uses `navigator.share` with a text summary (fallback: copy).
- Also keep the toast for screen readers? No: announce the success via an `aria-live="polite"` region inside the sheet; drop the duplicate toast for these flows.
- Reduced motion: static check.

**Astryx build.** Inside `ActionSheet`: a `success` render state. `Icon icon={BasicCheckCircle} size=…` inside a 72 px success-tint plate.

---

## C25 Receipt sheet

**Research.**
- GPay transaction detail: green "Completed" + date at top, then the amount, to/from with avatars, the UPI transaction ID with copy, "Google transaction ID", and Share at the bottom.
- Apple Wallet transaction: amount, merchant, status, date, then a short fact list.
- **Today**: `TransactionReceiptSheet` has a tinted card, big amount, MetadataList and copy UTR, but both an X and a "Done" button, plus Open case / View member.

**Anatomy.**
```
            ───
                      (↙)                    56 icon plate
                    +₹200                    40 semibold, success text
             ● Completed · 9 Dec, 10:52 am   status pill
 ╭──────────────────────────────────────────╮
 │ From           Sunitha Sharma          › │ → View member
 │ For            Nov, Dec 2026             │
 │ Method         UPI                       │
 │ UTR            412345678901          ⧉   │
 │ Recorded by    Venkatesh Goud            │
 ╰──────────────────────────────────────────╯
 [ Share receipt ]                            secondary; Done = swipe down / Cancel-less sheet
```

**Spec.**
- `purpose="info"`, `height="hug"`. Header shows only the grabber (no X, no Done); swipe down or tap the backdrop to close (Apple: "Provide an alternative to the Done button"). For keyboard/screen-reader users, add a visually-hidden "Close" button first in focus order.
- "View member" / "Open case" become row chevrons in the facts list.
- Copy UTR: `BasicCopy` icon button 44×44 → toast "UTR copied".

---

## C26 Form fields

**Research.**
- Apple [`entering-data.md`]: offer choices over typing; validate dynamically; the right keyboard for each field.
- GPay login: a phone field with a +91 prefix, then a 6-box OTP with auto-read.
- **Today**: Login phone field label "Registered mobile number (+91)"; OTP is `type="text"` without `autocomplete="one-time-code"`; NewCase uses Selectors for Category/Relation and a validation scroll-to-first-error (`Cases.tsx:336`, keep).

**Spec by field type.**

| Field | Spec | Astryx |
| :--- | :--- | :--- |
| Phone | Label "Mobile number". Leading non-editable "+91" prefix (`startContent`). `type="tel" inputMode="numeric" autoComplete="tel-national" maxLength=10`. Live format "98765 43210". | `TextInput` |
| OTP | 6 digits, `inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}"`. One field with letter-spacing 0.5em, 28 semibold centred: looks like 6 boxes, keeps paste and autofill working (separate boxes break SMS autofill on Android Chrome). Auto-submit when 6 digits are entered. "Resend code in 0:30" timer text (presentation only; demo has no SMS). | `TextInput` + theme variant `text-input › variant:otp` |
| Amount | Big centred 40 semibold input with a ₹ prefix, `inputMode="numeric"`, Indian grouping as you type, helper "₹{caseMin}–₹{caseCap}" from `cfg` (the domain also caps at the fund balance). | `NumberInput` + theme variant `number-input › variant:amount` |
| Category (New case) | **Choice tiles**: a 2- or 3-column grid of tappable tiles (icon + word) instead of a Selector. 7 categories = 4+3 rows. Selected = accent border 2 px + accent-tint fill + check. | `RadioList` cannot grid, so use `Grid` of `ToggleButton isPressed` with `role="radio"` semantics, or theme a `RadioList orientation="horizontal"` to wrap. Prefer `ToggleButton` + `aria-pressed`, labelled group `role="radiogroup"`. |
| Relation | `RadioList` (Self / Spouse / Child / Parent / Other) inline. Five options are short enough to show. | `RadioList` |
| Text / description | Label above, helper under, counter "120 / 500". | `TextInput` / `TextArea` |
| Documents | Big drop/tap area 120 tall with `BasicImageUpload` icon, "Add photos or PDFs", accepted types and limit under it; thumbnails as a horizontal list with remove (✕ 44). Camera capture on mobile (`capture="environment"` optional). | `FileInput` |
| Toggle | Row with label left, `Switch` right, description under the label; the whole row toggles. Switch visual 51×31 (iOS), hit 44. | `Switch` (theme variant for size) |

- Validation messages under the field in `--color-text-error` with `AccountAlertCircle` 16. The field gets `aria-invalid` and `aria-describedby`.
- Keyboard: `enterkeyhint="next"` between fields, `"done"` on the last.

---

## C27 Case progress tracker

**Research.**
- Flipkart/Amazon order tracking and Swiggy: a vertical timeline with the current step highlighted, past steps ticked with a date, future steps gray.
- **Today**: Astryx `Stepper` (Raised → Poll → Sanction → Disbursed → Handed over) in the summary card, plus a separate "Case history" list further down with rainbow tokens (`CaseDetail.tsx:314-321`, `:450-500`).

**Anatomy.**
```
Progress
●  Raised            9 Dec · Ravi Kumar         ✓ success
│
●  Approved for vote 10 Dec · Srinivas Rao      ✓
│
◉  Voting            Closes 14 Dec · 62% voted  ← current: accent ring, bold
┆
○  Sanction                                      future: gray
┆
○  Disbursed
┆
○  Handed over
                     View full history ›        → expands the existing event list
```

**Spec.**
- One vertical tracker replaces both the Stepper and the default history view. Past = success check plate, current = accent ring + bold label + a one-line "what happens next" caption, future = neutral hollow dot.
- Failed/rejected end: the last dot becomes a neutral ✕ with "Not approved, 12 Dec" (not red).
- "View full history" opens a sheet with the full event log as a C09 list with neutral icons (`historyEventMeta` keeps icons, loses colors).

**Astryx build.** `Stepper orientation="vertical"` (supported in v0.7.24) with one `Step` per stage, a caption node under the current step; past/current/future visuals via theme variants on `stepper`.

---

## C28 Month grid

**Research.**
- Ref 1/3 limit bars and GitHub-style heatmaps. Older users read a 12-month grid with words better than a heatmap.
- **Today**: phone has a year `SegmentedControl` and 12 month tiles with 12 px status labels (Paid / Due / Missed / —), colored via `month-tile-*` theme variants.

**Spec.**
- `Grid columns={{minWidth: 64, max: 4}} gap={2}`: 4 columns (3 rows) on most phones, 3 columns on the narrowest.
- Tile 64 tall, radius 12: month "Jan" 15 semibold, status word 13 under it, plus a status glyph.
  - **Paid**: success tint + `BasicCheck`.
  - **Due**: warning tint + `AccountClock`.
  - **Missed**: error tint + `AccountAlertCircle`.
  - **Before joining / future**: muted, no glyph, "—".
- Tapping a Paid tile opens its receipt (C25), if a ledger entry exists. Tapping Due tiles opens Pay with that month preselected (only on Me, or Member detail for officials). This is a presentation shortcut to existing actions.
- Above the grid: C16 bar "10 / 12 months paid in 2026". Year switcher = `SegmentedControl size="lg"` (only years with data).

---

## C29 Toast

**Research.**
- Apple has no toasts; it uses inline feedback and brief HUDs.
- GPay uses snackbars at the bottom.
- **Today**: `ToastViewport position="topEnd" inset top 64` (`src/main.tsx:34`), which covers the nav bar and the bell.

**Spec.**
- Position: **bottom, above the tab bar** (bottom inset = tab bar height + safe-area + 8). It's where the thumb and eyes already are after a tap, and it doesn't cover titles or the bell. On phone the toast spans the gutter width (16 px each side).
- Max 1 visible on phone.
- Fill `--color-background-inverted` (dark in light mode), 15 text, radius 14, optional trailing action ("Undo", "View").
- Don't use toasts for outcomes that already show a C24 success state.

**Astryx build.** `ToastViewport position={isPhone ? 'bottomEnd' : 'topEnd'} inset={isPhone ? {bottom: <tab bar + gap>} : {top: 64}} maxVisible={isPhone ? 1 : 3}` in `src/main.tsx:34`. The allowed `ToastPosition` values are `'topEnd' | 'topStart' | 'bottomEnd' | 'bottomStart'` (checked in the package types). A full-width phone toast is a theme change on `toast`, not a per-call prop.

---

## C30 Alert (destructive confirm)

**Research.** Apple [`alerts.md`]: rare; title states the consequence; destructive button labelled with the verb, styled destructive; Cancel is the default (safe) choice.

**Spec.**
- Use for: Reject case, Close poll now, Reset demo data, Discard new case, Sign out (optional, light).
- Title: "Reject Case #1010?" Body: one sentence on the consequence. Buttons: "Cancel" (secondary) + "Reject case" (destructive).
- Reset demo data already renders a destructive action: `AlertDialog`'s `actionVariant` defaults to `'destructive'` (`Me.tsx:361-368` relies on the default). Keep it; the only change is the entry point (C36 red row instead of a ghost button).

**Astryx build.** `AlertDialog title description actionLabel onAction actionVariant` (`actionVariant` defaults to `'destructive'`; pass `'primary'` for non-destructive confirms such as "Discard" vs "Keep editing" where neither is dangerous).

---

## C31 Empty state

**Research.** Apple [`writing.md`]: empty screens invite the next action. GPay: an illustration, one line, one button.

**Spec.** Icon 28 in a 56 muted plate, title 17 semibold, one line 15 secondary, at most one action.

| Where | Title | Line | Action |
| :--- | :--- | :--- | :--- |
| Cases, filter empty | "No cases here" | "Try another filter." | "Show all" |
| Cases, none at all | "No cases yet" | "When a teacher needs help, their request appears here." | "Raise a case" (active members) |
| Ledger, search empty | "No matching payments" | "Check the name, note or UTR." | Clear search |
| Members, search empty | "No teachers found" | "Search by name, school or phone." | – |
| Home, no tasks | (hide the section) | | |
| Notifications | "You're all caught up" | – | – |

**Astryx build.** `EmptyState title description icon actions isCompact`.

---

## C32 Skeleton & loading

**Research.** Apple [`loading.md`]: show something immediately; skeletons over spinners for content. Data here is local (localStorage), so loading is near-instant. Skeletons are mainly for the route chunk if code-split, and for document thumbnails.

**Spec.**
- Route change: render the next screen's nav bar + title + skeleton groups instantly; never a blank screen or cross-fade ghost.
- Buttons: `isLoading` while a simulated action runs (the existing demo `act` is sync, so only use it if a delay is added).
- Images: `Skeleton` in the photo's aspect ratio until `onLoad`.

**Astryx build.** `Skeleton height`, `Spinner`.

---

## C33 Notifications sheet

**Research.**
- iOS: Notification Center grouped by app/time.
- GPay: an activity list with icons and a relative time.
- **Today**: `NotificationBell` popover (adaptive) with an All / Action / Updates `SegmentedControl`, colored icon tiles, max 8, and a "Notification settings" link (`src/App.tsx:260-460`).

**Spec.**
- On phone: `BottomSheet height="capped"` titled "Notifications", with "Mark all read" as the trailing plain button.
- Groups: **"Needs you"** (action items, warning plates) then **"Earlier"** (updates, neutral plates), each a C09 list. This replaces the segmented control: two short groups beat a mode switch.
- Row: icon plate 40, title 15 semibold (unread) / regular (read), time 13 secondary, unread dot 8 accent at the leading edge.
- Footer link: "Notification settings" → `#/me` (scroll to Notifications).
- Bell button: 44×44, unread count as a dot (not a number) unless > 0 action items, then a `Badge` with the count of *action* items only.

**finicon.** Bell `AccountNotification1`; vote `CommunityThumbUp`; payment `CurrencyCoinRupee`; disbursement `FundSupportMoney`; new case `CommunityFiles`; settings `AccountSettings`; all read `AccountNotificationCheck`.

---

## C34 Avatar, photo & icon plate

**Spec.**
- **Avatar**: `MemberAvatar` shows a photo portrait from `public/images/avatars/` (Untitled UI library, 256 px WebP, assigned in `src/avatars.ts`: every seeded member gets a different face, and members added later get a stable pick from the pool for their name). Sizes 32 (nav), 40 (rows), 44 (greeting), 72 (profile in sheets). Circle. Initials show if the image fails to load.
- **Case photo**: rounded 12, 48 in rows. In Case detail, a 16:9 hero **without** title overlay: the title goes in the content below, and the image gets a plain bottom fade only for the nav bar's legibility.
- **Icon plate**: 40 circle in rows / 40 rounded-12 square in tiles; tints per C15 tones only; icon 20.
- **PhotoBanner** (Login, New case, Case detail) loses its text overlay on phone. Text on photos fails contrast unpredictably (measured false-positives in this audit came from exactly that scrim).

---

## C35 Charts

**Research.**
- Apple [`charting-data.md`]: one clear message per chart, labelled axes, text summary.
- GPay "Spend analysis": a single bar per month with the total above.
- **Today**: collapsible `DualLineChartCard` (6-month in/out), "Fund allocation", and Home "Participation & membership streak" (`src/ui.tsx:342-735`).

**Spec.**
- Phone keeps **one** chart: Ledger "Last 6 months", as paired bars (in = success, out = neutral). Each month is tappable and filters the list to that month. Summary text above: "₹1,86,000 in · ₹1,26,000 out since July".
- Remove from phone: Home participation/streak charts (the info is in the Fund Card and the Membership Card bar), the Fund allocation chart (fold its numbers into a C17 pair or a C09 list).
- Always offer a text/table equivalent (`aria-describedby` to the summary).

---

## C36 Settings rows

**Research.**
- iOS Settings: grouped inset lists, a leading 29 px colored rounded icon per row, a trailing value + chevron, footer explanations.
- GPay settings: plain rows with chevrons.
- **Today**: Me mixes cards, headings, Switches, MetadataList, buttons and a Collapsible. The "Edit" button is truncated to **"E."** on phone (screenshot 18).

**Anatomy.**
```
Display
╭──────────────────────────────────────────╮
│ (◐) Appearance            System       › │
│ ─────────────────────────────────────── │
│ (Aa) Text size            Large        › │
╰──────────────────────────────────────────╯
Notifications
╭──────────────────────────────────────────╮
│ (🔔) New cases to vote on          [ ●] │
│ (₹)  Dues reminders                [ ●] │
│ …                                        │
╰──────────────────────────────────────────╯
Fund settings · admins
╭──────────────────────────────────────────╮
│ Monthly fee               ₹100         › │  each row opens Fund settings sheet (C23 review)
│ Case limit                ₹50,000      › │
╰──────────────────────────────────────────╯
╭──────────────────────────────────────────╮
│ Sign out                                 │  accent text, centred row
╰──────────────────────────────────────────╯
╭──────────────────────────────────────────╮
│ Reset demo data                          │  error text, centred row → C30
╰──────────────────────────────────────────╯
```

**Spec.**
- Leading plate 32 rounded-8, **neutral** (`--color-background-muted` + secondary icon). Apple uses colored plates; we stay neutral to keep color = status.
- Trailing value 17 secondary + chevron. Switch rows have no chevron.
- Appearance and Text size open a small sheet with a `RadioList` (or stay inline as `SegmentedControl`: either is fine; inline is fewer taps, so **keep inline segmented** for these two).

**Astryx build.** `List` + `ListItem` in a C09 group; `Switch`; `SegmentedControl size="lg"`.

**finicon.** Appearance `BasicMoon` / `BasicLight` · Text size `CommunityFontSize` · notifications `AccountNotification1` · dues `CurrencyCoinRupee` · cases `CommunityFiles` · disbursements `FundSupportMoney` · fund settings `AccountSettings` · demo accounts `AccountUsers2` · sign out `BasicLogout` · reset `TradeRefresh`.
