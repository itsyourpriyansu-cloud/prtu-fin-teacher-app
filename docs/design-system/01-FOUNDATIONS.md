# 01 · Foundations

> PRTU Welfare mobile design system, v2 ("Apple base"). Mobile view only (< 768 px). Desktop stays as it is until a later pass.
> Read [README.md](./README.md) first. Every value here has a source tag: **[Apple]** = Apple HIG text in `.claude/skills/apple-design/references/hig/`, **[Computed]** = measured or calculated in this audit, **[Decision]** = a choice made for this product, with its reason.

---

## 1. What this app is, and what the design must say

| | |
| :--- | :--- |
| **Product** | A mutual welfare fund run by and for government school teachers (PRTU, Telangana). ₹100 a month per member; members vote on who gets help; every rupee sits on an open ledger. |
| **Audience** | Teachers aged 22–65+, mostly on mid-range Android phones, some on iPhone. Many read in bright classrooms. Older members need large type and forgiving tap targets. |
| **Job of the app** | 1) Pay dues and stay *Active*. 2) Vote on open cases. 3) Raise a case when in need. 4) Office bearers move cases through approve → poll → sanction → disburse → handover. 5) Anyone can audit the fund. |
| **Thesis** | *"Every rupee, in the open — teachers standing by teachers."* Calm, trustworthy money UI (GPay / Apple Wallet clarity) carrying a human, communal story (photos, names, faces). |
| **Signature element** | **The Membership Card** (Me tab) and its sibling **the Fund Card** (Home and Ledger): a wallet-style card, the way a union membership card is a real object for PRTU members. It is the one bold, dark surface in the app. Everything around it stays quiet. See [02-COMPONENTS.md › C05](./02-COMPONENTS.md#c05-fund-card--membership-card-signature). |
| **What stays the same** | All behaviour: `src/domain.ts`, `src/store.ts`, routes, role gates, validation rules, toasts' meaning, seed data. This is a **presentation-layer redesign only**. Where a screen gains a confirmation step, the outcome is unchanged and it is flagged as `UX-only`. |

### Design principles (Apple's eight, applied here) [Apple `design-principles.md`]

| Principle | What it means in PRTU Welfare |
| :--- | :--- |
| Purpose | Each tab opens on its one job: Home = "what needs me", Cases = "find a case", Ledger = "where is the money", Members = "who is who", Me = "my card and settings". |
| Agency | Votes can be changed until the poll closes; payments show what will happen before they happen; every sheet can be swiped away. |
| Responsibility | Money actions show amount, recipient and effect on the fund balance **before** confirming. Phone numbers are shown only to officials (existing rule, keep). |
| Familiarity | Tab bar, large titles, grouped lists, bottom sheets, status pills — patterns people already know from GPay, PhonePe and iOS Settings. |
| Flexibility | Works from 320 px to 767 px wide, at Standard / Large / Extra text sizes, in light and dark. |
| Simplicity | Remove duplicated sections (Home shows each poll once), cut filter chrome on lists, one primary button per view. |
| Craft | Tabular rupee figures, aligned rows, consistent 16 px gutters, no clipped labels ("E." bug), no rainbow chips. |
| Delight | One moment: the success check after paying dues or casting a vote, and the Membership Card flipping to *Active*. Nothing else animates for show. |

---

## 2. Reference analysis (the user's three boards + GPay + Apple Wallet)

Reference images live in [`references/`](./references/). The table records **what to take** and **what to leave**, so the result is not a copy of any one app.

| Source | Take | Leave |
| :--- | :--- | :--- |
| **Ref 1 — Home & My Cards** ([ref-1-home-and-cards.png](./references/ref-1-home-and-cards.png)) | Greeting header: avatar left, "Good morning," over name, bell right. Big balance with the minor part de-emphasised (`$15,245.00` → we de-emphasise the `₹` sign). "Last updated" line under balance. **2×2 Quick-action tiles** (icon, title, one-line description). Transaction rows with a round tinted direction icon, title + "Today, 1:00 PM", signed amount right with a word under it ("Received", "Debit"). **Card detail screen**: card visual, then a 4-up **icon action row** (Freeze / Limits / Details / Top up), then a **limit progress bar** ("Spent this month $8,545 / $15,245, 42%"), then a transactions list. Back chevron in a circle, centred title, + in a circle. Floating **capsule tab bar** where the selected tab is a white raised pill with icon + label. | Dollar formatting, Mastercard art, US merchant logos. |
| **Ref 2 — Wallet balance** ([ref-2-wallet-balance.png](./references/ref-2-wallet-balance.png)) | Context switcher pill at top centre ("All Wallets ⌃"). Balance with a green **delta pill** ("+23.65%"). **Horizontally scrolling account chips** where the selected chip is inverted (dark). **Cashflow card** with two figures and small delta pills ("16% vs last month"). | The skeuomorphic leather wallet render — too heavy for low-end Android and off-brand for a welfare fund. |
| **Ref 3 — Card & history** ([ref-3-card-and-history.png](./references/ref-3-card-and-history.png)) | **Total balance card with two sub-tiles** ("Payment next" / "Payment completed"). **Card limits bar** with a hatched "remaining" track. Transactions **grouped under "Today / Yesterday" headers**. Payment history cards whose footer strip says the status in words ("Paid successfully" / "Pay now"). Dark capsule tab bar where only the selected tab shows its label. | Icon-only unselected tabs (Apple asks for labels on every tab — [Apple `tab-bars.md › Best practices`]). Brand logos. |
| **Google Pay India** | Person-first rows (face, name, amount). Big centred amount on the pay screen, one blue "Pay" button pinned at the bottom. Payment-method rows with a radio (not a dropdown). **Success screen**: large check, amount, recipient, transaction ID with copy, "Done" and "Share". Receipt with "Completed" status in green and a "UPI transaction ID" row. History grouped by month with the month total. | Ads, offers, rewards, cashback scratch cards. |
| **Apple Wallet / Apple Cash** | Card at top of its detail screen, "Latest transactions" grouped list under it, transaction detail as a sheet with status, amount, date and a short list of facts. Inset grouped lists everywhere else. | Apple Pay marks or button art — never draw them ([Apple `apple-pay.md`]); this app has no Apple Pay. |
| **Fintech practice (2025–26)** | Confirm with a summary **before** money moves; confirmation states say "Paid", "Sent", "Done" and return people where they were; processing feedback inside the button. Sources: Markswebb mobile banking research, Lollypop banking UI guide 2026, Stripe mobile checkout guidance (links in [README.md › Sources](./README.md#sources)). | Typed-confirmation friction for routine payments (keep it only for *Reset demo data*). |

---

## 3. Color

### 3.1 Rules [Apple `color.md › Best practices`]

1. **One color, one meaning.** Apple: "Avoid using the same color to mean different things." Today the app breaks this everywhere: red marks *Medical* cases, *missed* months, *No* votes and *errors*; purple marks *Admin*, *Death/Funeral*, *Sanction* and *Admin-only* locks (audit F-08). In v2:
   - **Indigo (accent)** = "you can act here": primary buttons, links, selected controls, focus ring. Never a status.
   - **Green** = money in, paid, active, passed, completed.
   - **Red** = money out *only as an arrow tint*, missed/overdue, failed, destructive buttons, errors.
   - **Orange** = due now / waiting on someone / needs attention.
   - **Gray** = closed, inactive, not applicable, before joining.
   - **No other hues** in the interface. Categories, roles, payment modes and history events get **neutral** chips with an icon; the icon carries the identity, not color.
2. **Never color alone.** Every status keeps its word next to the dot or tint ("Paid", "Missed", "Voting open").
3. **Brand defers to content** [Apple `branding.md`]: indigo appears on at most one prominent button per view plus links.

### 3.2 Palette tokens [Decision, values from Apple system colors; ratios Computed with WCAG 2.x]

Set these in `src/themes/prtu/prtuTheme.ts › tokens` as `[light, dark]` pairs (same shape the file already uses). Contrast is text-on-surface unless noted.

| Role | Token to set | Light | Dark | Contrast (light / dark) | Use |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Page canvas | `--color-background-body`, `--color-background-surface` | `#F2F2F7` | `#000000` | — | iOS *systemGroupedBackground*. Replaces the warm paper `#F6F3EC`. |
| Grouped cell / card | `--color-background-card` | `#FFFFFF` | `#1C1C1E` | — | Every list section, card and sheet. |
| Elevated / popover | `--color-background-popover` | `#FFFFFF` | `#2C2C2E` | — | Popovers, menus, sheets in dark mode. |
| Muted fill | `--color-background-muted` | `#E9E9EE` | `#2C2C2E` | — | Segmented track, quick-action tile icon plate, search field. |
| Primary text | `--color-text-primary` | `#000000` | `#FFFFFF` | 21.0 on `#FFF` / 17.0 on `#1C1C1E` | Titles, names, amounts. |
| Secondary text | `--color-text-secondary` | `#5E5E63` | `#AEAEB2` | **6.45** on `#FFF`, 5.78 on `#F2F2F7` / **7.69** on `#1C1C1E` | Metadata, timestamps, descriptions. Current `#434a5d` passes too; the new value matches iOS gray. |
| Tertiary (decorative only) | *(new)* `--prtu-text-tertiary` | `#8A8A8E` | `#8E8E93` | 3.4 — **never for text people must read** | Chevrons, placeholder hint glyphs. |
| Separator | `--color-border` | `#C6C6C8` | `#38383A` | — | Row dividers (inset 16 px + icon). |
| Accent (fill) | `--color-accent` | `#4F46E5` | `#5E5CE6` | white label **6.29** / **5.06** | Primary button, selected segment, links. Keeps the brand indigo the app already uses. |
| Accent (text) | `--color-text-accent` | `#4F46E5` | `#8E8CFF` | **6.29** on `#FFF` / **5.95** on `#1C1C1E` | Link text, "See all". |
| Success (text) | `--color-text-success` | `#1E7A34` | `#30D158` | **5.40** / **8.42** | "+₹100", "Paid", "Active". |
| Success (fill/icon) | `--color-success` | `#34C759` | `#30D158` | 2.22 on white — fill/dot only, always beside a word | Status dots, progress fill, tinted circle. |
| Error (text) | `--color-text-error` | `#D70015` | `#FF6961` | **5.38** / **6.03** | "Missed", validation messages. |
| Error (fill/icon) | `--color-error` | `#FF3B30` | `#FF453A` | fill only | Destructive button fill (white label: use `#D70015` fill, 5.38). |
| Warning (text) | `--color-text-warning` | `#B25000` | `#FF9F0A` | **5.20** / **8.28** | "Due now", "Awaiting approval". |
| Warning (fill/icon) | `--color-warning` | `#FF9500` | `#FF9F0A` | fill only | Due dot, due tile tint. |
| Signature card | *(new)* `--prtu-card-ink` / `--prtu-card-ink-2` | `#111114` → `#2A2A31` gradient | `#2C2C2E` → `#3A3A3C` | white text **≥ 15** | Fund Card / Membership Card only. |

> **Today's status colors do not change in dark mode** (`--color-success: light-dark(#059669, #059669)`, same for warning and error — measured in the running app). v2 gives each one a dark value (table above). Audit F-28.

**Tints for icon plates** (the round 36–40 px circles in rows and tiles): `color-mix(in srgb, <status color> 14%, var(--color-background-card))` with the icon in the status **text** color. Gray plate = `--color-background-muted` with `--color-text-secondary` icon.

**Increased contrast** (`prefers-contrast: more`, rule already exists in the theme): separators `#8E8E93` / `#8E8E93`, secondary text `#3C3C43` / `#D1D1D6`, and add a 1 px `--color-border` outline to every card.

---

## 4. Typography

### 4.1 Typeface [Decision]
- **UI and body: the system font** — `-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", system-ui, Roboto, "Noto Sans", "Segoe UI", sans-serif`. iPhone users get SF Pro, Android users get Roboto: both feel native, both are already on the phone (no font download on slow school Wi-Fi). Set `--font-family-body` and `--font-family-heading` to this stack.
- **Telugu names/text**: `"Noto Sans Telugu"` is appended by the OS fallback; do not set a web font for it.
- **Figtree** (currently loaded by `import "@astryxdesign/theme-neutral/fonts.css"` in `src/astryx-themes.ts:8`) is dropped. Trade-off: some brand character is lost; it is recovered in the signature card and photography instead [Apple `branding.md`: brand lives in a few defining moments].
- **All rupee figures**: `font-variant-numeric: tabular-nums` (Astryx `hasTabularNumbers`) and `textWrap="nowrap"` — keep the existing rule.

### 4.2 Type scale (mobile) [Apple `typography.md › Specifications › Large (Default)` sizes, converted to px at the default 100 % root]

| Style | Size / line | Weight | Astryx mapping | Used for |
| :--- | :--- | :--- | :--- | :--- |
| Large Title | 34 / 41 | Bold | `Heading level={1}` + token `--font-size-4xl: 2.125rem` | Tab root titles: "Cases", "Ledger", "Members". |
| Amount Display | 40 / 46 | Semibold, tabular | `Text type="display-1"` (new token `--font-size-5xl: 2.5rem`) | Fund balance, Pay sheet amount, Case amount. |
| Title 1 | 28 / 34 | Bold | `display-2` | Member name on profile card. |
| Title 2 | 22 / 28 | Bold | `Heading level={2}` (`--font-size-2xl: 1.375rem`) | Section headers inside a screen ("Voting now"). |
| Title 3 | 20 / 25 | Semibold | `Heading level={3}` | Sheet titles. |
| Headline | 17 / 22 | Semibold | `Text weight="semibold"` | Row titles. |
| Body | **17 / 22** | Regular | `Text` (`--font-size-base: 1.0625rem`) | Paragraphs, form values. |
| Callout | 16 / 21 | Regular | `Text size="lg"`→ map | Button labels (Apple uses 17 semibold for large buttons). |
| Subheadline | 15 / 20 | Regular | `Text type="supporting"` (`--font-size-sm: 0.9375rem`) | Row descriptions, metadata. **Raised from 14 px** (14 px is today's most used size, measured). |
| Footnote | 13 / 18 | Regular | `Text size="xsm"` (`--font-size-xs: 0.8125rem`) | Section footers, legal/demo notes, tab labels (Apple: 10–11 pt; we use 12–13 px for older readers). |
| Caption | 12 / 16 | Medium | `--font-size-2xs: 0.75rem` | Month-tile status, chart axis. **Floor: nothing below 12 px.** (Today Me shows 12 px "Paid" labels inside tiles — allowed, but no smaller.) |

Rules:
- Minimum text 12 px; default body 17 px [Apple `typography.md › Ensuring legibility`: iOS default 17 pt, minimum 11 pt — we use 12 for an older audience].
- Weight carries hierarchy, not color. No light/thin weights below 20 px.
- **In-app text size** (`Standard / Large / Extra` in Me) stays — it is the web stand-in for Dynamic Type [Apple `typography.md › Supporting Dynamic Type`]. At *Extra*, every row must reflow to stacked layout (amount under title), never truncate a rupee figure.

---

## 5. Layout & spacing

| Token | Value | Use |
| :--- | :--- | :--- |
| Screen gutter | **16 px** (`LayoutContent padding={4}`) at ≥ 375 px, **12 px** (`padding={3}`) below 375 px | Left/right margin of every screen. Today: 16/12/20 by width — keep 16 and 12, drop 20 on phones. |
| Section gap | **24 px** (`gap={6}`) between groups; **8 px** (`gap={2}`) between a section header and its group | Grouped-list rhythm (iOS Settings). |
| Row padding | 12 px vertical, 16 px horizontal; min row height **56 px** with a 40 px leading plate, **64 px** with an avatar + two lines | Transaction, case, member rows. |
| Inside cards | 16 px padding (`padding={4}`); signature card 20 px (`padding={5}`) | |
| Grid | Quick actions: 2 columns, 8 px gap. Icon action row: 4 columns, 8 px gap. KPI tiles: 2 columns. | |
| Safe areas | Tab bar sits above `env(safe-area-inset-bottom)`; sticky action bars stack **above** the tab bar; top nav respects `env(safe-area-inset-top)`. Add `viewport-fit=cover` to `index.html` meta viewport. | [Apple `layout.md › Guides and safe areas`] |
| Reach | Primary actions live in the bottom third (sticky action bar or sheet footer), never only at the top of a long page. | [Apple `designing-for-ios.md`] |

**Information order on every screen** [Apple `layout.md › Visual hierarchy`: "Order content by relative importance"]: 1) what needs me, 2) the key number, 3) the list, 4) explanations (collapsed), 5) settings/demo tools.

---

## 6. Shape, elevation, materials

| Token | Value | Notes |
| :--- | :--- | :--- |
| `--radius-element` | 12 px | Inputs, chips, small tiles, icon plates (squircle look). |
| `--radius-container` | 20 px | Grouped sections, cards, quick-action tiles. Keep the current value. |
| `--radius-page` | 28 px | Bottom-sheet top corners, signature card. |
| Pill | 9999 px | Buttons, segmented control, tab bar capsule, status pills, search field. |
| Concentricity | Inner radius = outer radius − padding (e.g. tab pill inside the 28 px capsule with 4 px inset = 24 px). | [Apple `liquid-glass.md`] |

**Elevation**: Light mode uses *no* shadow on grouped cells (white on `#F2F2F7` separates them). Shadows only on floating layers: tab bar, sticky action bar, sheets, popovers, toasts (`--shadow-med`). Dark mode separates by surface steps (`#000` → `#1C1C1E` → `#2C2C2E`), no shadows [Apple `dark-mode.md`].

**Materials ("Liquid Glass" on the web)** [Apple `liquid-glass.md`, `materials.md`]:
- Blur/translucency **only on the floating functional layer**: top bar (on scroll), tab bar, sticky action bar, sheet backdrop. Recipe: `background: color-mix(in srgb, var(--color-background-card) 72%, transparent); backdrop-filter: blur(20px) saturate(180%)`.
- **Remove** blur from content cards (`card › variant:default` currently has `backdropFilter: blur(12px)` — content must be opaque). Audit F-20.
- `prefers-reduced-transparency: reduce` → solid `--color-background-card`, no blur.

---

## 7. Motion & feedback [Apple `motion.md`, `feedback.md`]

| Moment | Motion | Duration / easing | Reduced motion |
| :--- | :--- | :--- | :--- |
| Push to a detail screen | Slide in from trailing edge 24 px + fade | 280 ms `cubic-bezier(0.32,0.72,0,1)` | Cross-fade 120 ms |
| Switch tabs | **No animation** (instant) | — | — |
| Sheet present / dismiss | Slide up from bottom; follows finger on drag | 350 ms same curve | Fade |
| Button press | Scale 0.97 + `--color-overlay-pressed` | 100 ms | Overlay only |
| Vote / pay success | Check draws in (stroke), amount counts once | 450 ms, once | Static check |
| Status change on a row | Background flash of the status tint | 600 ms | None |
| Skeletons | Shimmer | 1.2 s loop | Static gray |

- Today the hash router wraps **every** route change in `document.startViewTransition` with a full-page cross-fade (`src/App.tsx:79-84`). Measured: 1.1–1.9 s from tap to new screen title in the dev build, and the old screen stays visible under the new one during the fade (screenshots 08, 21). v2: no transition between tabs; a short push only for drill-in. Audit F-15.
- **Haptics** (Android web only): `navigator.vibrate(10)` on vote cast and payment success, guarded by `'vibrate' in navigator` and reduced-motion. Optional.

---

## 8. Iconography
- Library: **finicon** (installed, `finicon@1.0.12`). Line icons, 24 px grid. Rendered **only** through Astryx `<Icon icon={X} />` so size and color tokens apply.
- Stroke: finicon draws every path with a fixed `stroke-width="2"` on a 24 px grid (checked in `node_modules/finicon/dist/index.mjs`; a `strokeWidth` prop on the icon is ignored because the path attribute wins). Weight is therefore controlled by **size**: 20 px in rows and buttons (≈ 1.67 px line, close to SF Symbols regular), 24 px in the tab bar and tiles (2 px line). finicon has no filled variants, so a selected tab is shown by the pill, the accent tint and the semibold label, never by icon weight.
- Sizes: 20 px in rows and buttons, 24 px in tab bar and quick tiles, 28 px in empty states.
- Icons always sit next to a word, except the four header icon buttons (bell, back, more, close), which carry `label` for screen readers.
- Heroicons are retired from mobile after migration; full mapping in [04-ICONS.md](./04-ICONS.md).

---

## 9. Voice & copy [Apple `writing.md`]
- **Sentence case** everywhere (Apple uses title case for buttons; this app already uses sentence case, and Indian fintech apps do too — consistency wins, keep sentence case).
- Buttons say the result: "Pay ₹200", "Cast vote", "Approve for voting", "Record ₹100", "Disburse ₹42,000". The success state repeats the verb: "Paid ₹200", "Vote recorded", "Disbursed".
- Money is always `₹` + Indian grouping (`inr()`), no decimals, "−" (U+2212) for outflow.
- Dates: "Today, 10:52 am", "Yesterday", "9 Dec", "9 Dec 2025" (year only when not the current year).
- Remove demo leakage from primary copy: "Send demo OTP" → "Get OTP"; keep demo hints in a footnote ("Demo: use 123456").
- Errors say what happened and how to fix it, no apology: "Enter a 10-digit mobile number starting with 6–9."

---

## 10. Accessibility floor (blocking)
| Check | Target | Status today (measured) |
| :--- | :--- | :--- |
| Text contrast | ≥ 4.5:1 (≥ 3:1 ≥ 24 px or ≥ 18.66 px bold) | **Pass** in light and dark on Home, Cases, Ledger, Case detail, Me. Keep it. |
| Tap targets | ≥ 44 × 44 px, ≥ 8 px apart [Apple `buttons.md`] | **Fail**: header avatar 36×36, "Hide balance" 40×40, inline links "All cases / Details / Full ledger" 25 px tall, segmented items 36 px tall. |
| Text size | 17 px body, ≥ 12 px anywhere | Body 16 px, 14 px dominant secondary, 12 px month labels. |
| Focus | Visible focus ring (2 px accent, 2 px offset) on every control | Present via Astryx; keep. |
| Landmarks & order | One `h1` per screen, focus moves to it on route change | Present (`src/App.tsx:169-175`); keep. |
| Nested interactive | No button inside a link/row button | **Fail**: "Use OTP" button inside a tappable `ListItem` (`src/screens/Login.tsx:346-354`). |
| Motion | Respect `prefers-reduced-motion` | Partly (router honours it). |
| Color alone | Never | Mostly pass (dots have words). |
