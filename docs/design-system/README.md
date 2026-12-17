# PRTU Welfare: Mobile Design System v2 ("Apple base")

> **Start here.** This folder is the complete brief for rebuilding the **mobile** UI of PRTU Welfare in an Apple (iOS Human Interface Guidelines) style, informed by Google Pay, Apple Wallet and the three reference boards supplied by the product owner. **Functionality stays exactly the same; only the UX changes.**
>
> Written 2026-12-17 from a hands-on audit of the running app at 390 × 844. Status: **ready to implement**.

## The brief in 60 seconds

- **What**: a welfare fund for PRTU government school teachers. They pay ₹100/month, vote on who gets help, and see every rupee on an open ledger.
- **Who**: teachers aged 22–65+, mostly mid-range Android phones. They need large type, big targets and plain words.
- **Look**: iOS grouped lists on a light-gray canvas (`#F2F2F7`), white rounded groups, system font at 17 px, one indigo accent for "tap here", and green/orange/red only for status. A floating capsule tab bar, large titles, bottom sheets with a pinned action.
- **Signature**: the dark **Membership Card** / **Fund Card**, a wallet-style card that makes the app feel like *their union*. It is the only bold surface.
- **Money flows**: GPay-style. Amount first, review before paying, a success screen with the amount and reference, and a receipt with copyable UTR.
- **Icons**: `finicon` (installed). Every icon is mapped.
- **Rules**: Astryx components only, theme-level styling, no domain changes.

**Implementing agent:** start from [ANTIGRAVITY_PROMPT.md](./ANTIGRAVITY_PROMPT.md).

## Reading order

| # | File | What's in it |
| :---: | :--- | :--- |
| 1 | [01-FOUNDATIONS.md](./01-FOUNDATIONS.md) | Product thesis, reference analysis, color tokens with contrast ratios, type scale, spacing, shape, materials, motion, voice, accessibility floor. |
| 2 | [02-COMPONENTS.md](./02-COMPONENTS.md) | 36 components (C01–C36). Each has research, anatomy, spec, states, Astryx build, finicon icons, accessibility, and what it replaces. |
| 3 | [03-SCREENS.md](./03-SCREENS.md) | 13 screens (S00–S13) plus the 8 case sheets. Each has today's problems, target wireframe, build notes, copy, and acceptance checks. QA matrix at the end. |
| 4 | [04-ICONS.md](./04-ICONS.md) | finicon usage rules, icons by meaning, Astryx built-in icon mapping, and the full heroicons → finicon table. |
| 5 | [05-IMPLEMENTATION-PLAN.md](./05-IMPLEMENTATION-PLAN.md) | Guardrails, 6 phases in order, file lists, "done when" checks, gates. |
| 6 | [06-AUDIT-REGISTER.md](./06-AUDIT-REGISTER.md) | 36 numbered findings (F-01–F-36) with severity, file:line, evidence, guideline, and fix. "What works" list. |

## Folder map

```
docs/design-system/
├── README.md                  ← you are here
├── 01-FOUNDATIONS.md
├── 02-COMPONENTS.md
├── 03-SCREENS.md
├── 04-ICONS.md
├── 05-IMPLEMENTATION-PLAN.md
├── 06-AUDIT-REGISTER.md
├── references/                ← the product owner's 3 reference boards
│   ├── ref-1-home-and-cards.png
│   ├── ref-2-wallet-balance.png
│   └── ref-3-card-and-history.png
├── audit-screenshots/         ← today's app, 390 × 844 (01–21)
└── icons/
    └── finicon-preview.html   ← every finicon glyph; assigned ones outlined
```

To browse the icon sheet: `npm run dev`, then open `http://localhost:5173/docs/design-system/icons/finicon-preview.html`.

## How the decisions were made

1. **Audit** of every screen in the running app: tap targets, contrast and route latency measured from the DOM; every finding has a file:line.
2. **Apple HIG** pages read from the apple-design skill (`.claude/skills/apple-design/references/hig/`) and cited as `file.md › Heading`.
3. **Reference boards**: each one's "take / leave" is in [01 §2](./01-FOUNDATIONS.md#2-reference-analysis-the-users-three-boards--gpay--apple-wallet).
4. **GPay and fintech research** (sources below): amount-first pay, review before money moves, success screen, receipts, month-grouped history.
5. **The code itself**: every spec was checked against the real roles, statuses, filters and actions in `src/domain.ts` and the screens. Specs that would have changed behaviour were corrected.

## Sources

**Apple**: Human Interface Guidelines pages bundled in `.claude/skills/apple-design/references/hig/`. Pages used: `design-principles`, `color`, `typography`, `layout`, `tab-bars`, `toolbars`, `sheets`, `buttons`, `alerts`, `modality`, `entering-data`, `search-fields`, `segmented-controls`, `lists-and-tables`, `feedback`, `loading`, `motion`, `materials`, `liquid-glass`, `dark-mode`, `writing`, `branding`, `charting-data`, `activity-views`, `apple-pay`.

**Google Pay and fintech UX**
- [Google Pay (mobile app), Wikipedia](https://en.wikipedia.org/wiki/Google_Pay_(mobile_app))
- [Introducing Ask Google Pay and expanding everyday credit, Google India blog](https://blog.google/intl/en-in/products/explore-communicate/introducing-ask-google-pay-and-expanding-everyday-credit/)
- [Google Pay for Android and iOS overhauled: what's new, India TV](https://www.indiatvnews.com/technology/news-google-pay-for-android-ios-overhauled-heres-whats-new-665911)
- [Google deepens consumer credit push in India with UPI-linked card, TechCrunch (Dec 2025)](https://techcrunch.com/2025/12/17/google-deepens-consumer-credit-push-in-india-with-upi-linked-card)
- [Invisible finance: designing seamless payment experiences, Markswebb](https://markswebb.com/insights/invisible-finance-designing-seamless-payment-experiences/)
- [Banking app UI design, Lollypop (2026)](https://lollypop.design/blog/2026/june/banking-app-ui-design/?p=25134)
- [Fintech UX best practices, Eleken](https://eleken.co/blog-posts/fintech-ux-best-practices)
- [Payment experience design, Aufait UX](https://www.aufaitux.com/blog/payment-experience-design/)
- [Mobile checkout UI, Stripe](https://stripe.com/en-gi/resources/more/mobile-checkout-ui)
- [UX that builds trust: what top fintechs get right, Mind the Product](https://www.mindtheproduct.com/ux-that-builds-trust-what-top-fintechs-get-right/)

No 2026 Google Pay home-screen redesign was found in public sources. GPay patterns here come from the current public app (amount-first pay screen, pinned Pay button, success tick with amount and transaction ID, month-grouped history, receipt with status and UPI ID).

## Related project docs

- [../DESIGN_LANGUAGE.md](../DESIGN_LANGUAGE.md): the design language, now pointing to v2.
- [../DEVELOPMENT_RULES.md](../DEVELOPMENT_RULES.md): Astryx and engineering rules (still binding).
- [../APP_FLOW.md](../APP_FLOW.md): routes, roles, case lifecycle (unchanged by this redesign).
- [../STATUS.md](../STATUS.md): readiness; screens marked "Mobile UX rework specified".
