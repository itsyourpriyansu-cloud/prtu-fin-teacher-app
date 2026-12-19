# PRTU Welfare — Modern Minimal Mobile Design System (Satoshi + Inter · Apple HIG & UX Laws)

> **Visual Reference & Craft Standard**: Inspired by Apple HIG minimalism and modern luxury fintech clarity — pure airy off-white gallery canvas (`#F6F7F9`), crisp pure-white elevated cards (`#FFFFFF`), bold **Dark Black (`#000505`)** primary anchors, signature **Fire Orange (`#FF7800`)** energy & ember spotlight accents, **Bright Emerald Green (`#01C479`)** verification, **Sporty Red (`#FA1D2E`)** alerts, and **Battleship Gray (`#858283`)** secondary ink.
> **Live Interactive Design System in Paper**: [PRTU Welfare · Design System (Paper)](https://app.paper.design/file/01MA44ZD1GYF2WTCE1402B94HN/01K4GP58P8JRM8PGBP0586VKYV) — contains 54 native design tokens, 3 Design System Boards, and 25 Light-Mode mobile screen artboards (`S01`–`S08b`, `S16`–`S26`).
> **Light Mode Only**: The app ships in **Light Mode only** (`#F6F7F9` gallery canvas + `#FFFFFF` cards). `#000505` Dark Black is used strictly for primary capsules, typography, the Dark Ember Spotlight Banner, the Center PRTU Orb, and the Membership QR Wallet Pass.
> **Zero Wireframes · Zero Blue-Clutter · Zero Cognitive Overload**: Every component obeys core UX laws so Telangana government school teachers can act calmly in seconds.

---

## 1. Exact Brand Color Palette (Reference-Matched)

| Role | Name | HEX | RGB | Strict Usage Rule |
| :--- | :--- | :---: | :---: | :--- |
| **Primary Anchor** | **Dark Black** | `#000505` | `0, 5, 5` | Primary capsule CTAs, active filter pills, primary Satoshi headings, floating center orb base, dark spotlight insight banner |
| **Brand Signature** | **Fire Orange** | `#FF7800` | `255, 120, 0` | Signature PRTU ember glow, dark spotlight banner aura, active chart striped bars, Admin poll tally bars, unread dots, pending attention, center orb radiance |
| **Muted Neutral** | **Battleship Gray** | `#858283` | `133, 130, 131` | Subtitles, metadata, timestamps, inactive tab icons, placeholder labels |
| **Alert / Negative** | **Sporty Red** | `#FA1D2E` | `250, 29, 46` | Missed gap months, rejections, destructive actions, error toasts, urgent notification dot |
| **Verified / Positive** | **Bright Emerald Green** | `#01C479` | `1, 196, 121` | Active streaks, Paid months, fund inflows (`+₹`), verified receipts, handover completion, party celebration accents |
| **Gallery Canvas** | **Soft Mist Alabaster** | `#F6F7F9` | `246, 247, 249` | Default app canvas background (Light Mode ONLY — Dark Mode is not required) |
| **Elevated Surface** | **Pure Crisp White** | `#FFFFFF` | `255, 255, 255` | Cards, grouped iOS rows, slide-up sheets (Light Mode ONLY) |
| **Recessed Well** | **Soft Pearl** | `#EFF0F2` | `239, 240, 242` | Secondary pill buttons, circular quick action buttons, recessed inputs & dropzones |

---

## 2. Typography System (Satoshi Variable + Inter)

- **Display & Headings**: `Satoshi Variable`, `Satoshi`, `-apple-system`, sans-serif (Weights: Light `300`, Regular `400`, Medium `500`, Bold `700`; Line-height `100%–150%`).
- **UI Body & Tabular Numbers**: `Inter`, `-apple-system`, sans-serif with `font-variant-numeric: tabular-nums` on every Indian Rupee amount (`₹11,74,700`), case `#1007`, date, and countdown.
- **3 Accessibility Text Scales**: `Standard (1.0×)` · `Large (1.125×)` · `Extra Large (1.25×)`.

| Style | Font | Size (Std) | Weight | Tracking | Color |
| :--- | :--- | :---: | :---: | :---: | :--- |
| **Hero Rupee** | Satoshi | `36px / 40px` | `700` | `-0.03em` | `#000505` |
| **Screen Title** | Satoshi | `22px / 28px` | `700` | `-0.02em` | `#000505` |
| **Card Title** | Satoshi | `16px / 22px` | `600` | `-0.01em` | `#000505` |
| **Body Primary** | Inter | `14.5px / 21px` | `400/500` | `0` | `#18181B` |
| **Meta / Subtitle** | Inter | `13px / 18px` | `400/500` | `0` | `#858283` |
| **Micro Label** | Inter | `11.5px / 14px` | `600` | `+0.01em` | `#858283` |

---

## 3. Applied UX Laws & Anti-Cognitive-Load Architecture

Every redesign decision in this system directly applies proven UX laws:
1. **Hick's Law (Minimize Choice Overload)**:
   - Every screen presents **one primary focal point** and **one unmistakable `#000505` primary CTA**.
   - Governance bottom sheets show **one single stage for one single role** — never stacking unrelated stages.
   - Replace noisy multi-color pill clusters with a single clean status dot + text.
2. **Miller's Law (Chunking & 3-Item Rhythm)**:
   - Card rows display at most **3 scannable elements**: Left circular icon/portrait, Center Title + single quiet Subtitle, Right tabular rupee amount + subtle status.
   - Home "Needs You" shows the single #1 urgent action in the dark Ember Spotlight banner, keeping the viewport calm and spacious.
3. **Law of Proximity & Generous Whitespace**:
   - Minimum `16px` screen margins, `20px` card internal padding, `16px` between sections, and `44×44 pt` minimum tap targets.
   - Navigation headers never crowd center title with right text links — use crisp circular icon buttons (`40×40 pt`).
4. **Focal Point & Visual Hierarchy**:
   - On Disbursement / Receipt / Balance screens, ONLY ONE number is hero-sized (`36px` Satoshi Bold `#000505`). Supporting context (e.g. `"✓ Covered by ₹11,74,700 balance"`) stays quiet and subordinate.
5. **Jakob's Law & Human Plain Language**:
   - Zero engineering jargon (`>= 1 file`, `Optimistic Lock`, `Append-only ledger`). Use warm, human language teachers trust (`"Add at least one photo"`, `"Permanent verified record"`, `"Case already updated"`).
6. **Peak-End Rule (Celebration Moments)**:
   - Key completed journeys (Monthly Dues Paid, Case Handover Completed) conclude with clean celebratory party-popper dialogs (`#FF7800` + `#01C479` festive accents) rewarding civic solidarity.
7. **Personification & Human Trust**:
   - Real, warm circular photographic portraits of Telangana government school teachers appear on Home greetings, Profile, Members Directory, Case Applicants, Dual Co-Sanction sign-offs, and Committee Handover proofs.

---

## 4. Signature Visual Modules

1. **Brand Mark (PRTU Ember Crest)**: Dark obsidian `#000505` rounded squircle/circle carrying a luminous **Fire Orange (`#FF7800`)** geometric solidarity spark/shield.
2. **Dark Ember Spotlight Card (Home)**: Sleek `#000505` rounded `22px` card with warm `#FF7800` radial ember light on the right and crisp white text highlighting the single highest-priority action.
3. **Pearlescent Balance Card (Home)**: Airy `#FFFFFF` frosted card with subtle iridescent pearl-mist sheen, huge `#000505` Satoshi `₹11,74,700`, quiet top-right Eye toggle, and bottom pill chips (`48 Active · +₹4,200 · 60 Members`) + circular `#000505` `+` button.
4. **Floating 4+1 Frosted Dock**: Pill-shaped translucent `#FFFFFF` bottom navigation bar (`Home`, `Cases`, **Raised Glowing Dark-Obsidian + Fire-Orange Center PRTU Action Orb**, `Ledger`, `Me`).
5. **Fading Fire Orange Horizontal Progress Bars**: Soft left-to-right transparent-to-`#FF7800` gradient bars over subtle tick-ruler tracks (used for Admin-Only Poll Tallies & Streak Analytics).
6. **Vertical Striped 6-Month Bar Chart**: Fine vertical-line bars in subtle grey (`#D4D6DC`) with the selected month glowing in **Fire Orange (`#FF7800`)** vertical stripes (used on Open Ledger).
7. **Dual Action Capsule Pair**: Solid `#000505` Dark Black primary capsule paired with airy `#EFF0F2` Soft Pearl secondary capsule (`52px` height, `999px` radius).
