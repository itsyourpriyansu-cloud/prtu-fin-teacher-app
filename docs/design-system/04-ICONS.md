# 04 · Icons (finicon)

> **Library:** [`finicon`](https://www.npmjs.com/package/finicon) v1.0.12, MIT, installed in `package.json`.
> **Browse:** with `npm run dev` running, open `http://localhost:5173/docs/design-system/icons/finicon-preview.html`. It shows every glyph by family with a name filter; the icons assigned below are outlined.
> **Replaces:** `@heroicons/react` on mobile. Heroicons are imported today in 9 files (`src/App.tsx`, `src/ui.tsx` and 7 screens), using 63 distinct icons.

## 1. How to use

```tsx
import {Icon} from '@astryxdesign/core/Icon';
import {BasicHome, CommunityThumbUp} from 'finicon';

<Icon icon={BasicHome} size="lg" />                       // 24 px, tab bar
<Icon icon={CommunityThumbUp} size="md" color="accent" />  // 20 px, rows and buttons
<Button label="Cast vote" icon={<Icon icon={CommunityThumbUp} />} />
```

- **Always through `<Icon>`**: it applies the theme's sizes and colors (house rule: no raw `<svg>`). finicon components are `(props: SVGProps<SVGSVGElement>) => JSX.Element`, which matches Astryx `IconType = ComponentType<SVGProps<SVGSVGElement>>`.
- **Color**: finicon strokes with `currentColor`, so `Icon color=…` and inherited text color work.
- **Weight is fixed**: every finicon path carries `strokeWidth: 2` (checked in `node_modules/finicon/dist/index.mjs`), so a `strokeWidth` prop has no effect. Control visual weight with size only:
  - 20 px (`md`) in rows, buttons and plates
  - 24 px (`lg`) in the tab bar and quick tiles
  - 16 px (`sm`) beside small text
- **No filled variants**: selected states use the container (pill, tint) and text weight, not a filled glyph.
- **Tree-shaking**: named imports only (`import {BasicHome} from 'finicon'`). Never `import * as`, except in the preview page.
- **Bundle weight**: `finicon` pulled in 48 transitive packages at install (radix, framer-motion, lucide-react, next-themes, tailwind-merge) for its showcase app. Only the icon exports are imported, so Vite tree-shakes the rest. After migration, confirm with `npm run build` that `dist/assets/*.js` doesn't include framer-motion. If it does, import from `finicon/dist/index.mjs` directly.
- **Remove heroicons** only after the last import is gone: `npm uninstall @heroicons/react`. Desktop shares the same files, so this migration covers desktop too.

### Astryx built-in icons → finicon (theme level)

Astryx components draw their own glyphs (Selector chevron, BottomSheet close, Toast icons, Banner status icons, search, copy). Point them at finicon once in the theme, so every component matches. In `src/themes/prtu/prtuTheme.ts`, today `icons` is inherited from `@astryxdesign/theme-neutral` (`prtu.js:10, 932`). Add an `icons` map to the theme definition, then rebuild the theme. The semantic names are fixed by Astryx (`IconName` in `@astryxdesign/core/dist/Icon/globalIconRegistry.d.ts:36`).

| Astryx `IconName` | finicon |
| :--- | :--- |
| `close` | `BasicClose` |
| `chevronDown` / `chevronLeft` / `chevronRight` | `TradeChevronDown` / `TradeChevronLeft` / `TradeChevronRight` |
| `check` | `BasicCheck` |
| `success` / `error` / `warning` / `info` | `BasicCheckCircle` / `AccountAlertCircle` / `AccountAlertTriangle` / `AccountInformationCircle` |
| `calendar` / `clock` | `AccountCalendar` / `AccountClock` |
| `search` / `funnel` / `upload` / `copy` | `BasicSearch` / `TradeFilters2` / `BasicUpload` / `BasicCopy` |
| `arrowUp` / `arrowDown` | `TradeArrowUp` / `TradeArrowDown` |
| `eyeSlash` | `AccountEyeClosed1` |
| `moreHorizontal` / `menu` | `BasicMore` / `BasicList` |
| `externalLink` | `BasicLink` |

(Check the exact theme key shape with `npx astryx docs theme` before editing.)

---

## 2. Icons by meaning

### Tab bar
| Tab | finicon | Was (heroicons) |
| :--- | :--- | :--- |
| Home | `BasicHome` | `HomeIcon` / `HomeSolid` |
| Cases | `CommunityFiles` | `InboxStackIcon` |
| Ledger | `FundReceiptLines` | `BanknotesIcon` |
| Members | `AccountUsers2` | `UserGroupIcon` |
| Me | `AccountUserCircle` | `UserCircleIcon` |

Location: `NAV` in `src/App.tsx:94-100`. Drop the `solid` field, since finicon has no solid set.

### Case categories (`CATEGORY_ICON`, `src/ui.tsx:170`)
| Category | finicon | Was | Why |
| :--- | :--- | :--- | :--- |
| Medical | `BasicThermometer` | `HeartIcon` | Reads as "health". The heart moves to care/bereavement, where it fits better. |
| Accident | `AccountAlertTriangle` | `ShieldExclamationIcon` | Warning sign. |
| Death / bereavement | `CommunityHeart` | `SparklesIcon` | Care and condolence. Sparkles read as celebration, which is wrong for a death. |
| Education | `CommunityBook` | `AcademicCapIcon` | |
| Marriage | `BasicGift` | `GiftIcon` | |
| Calamity | `AssetImmovableProperty` | `CloudIcon` | A home: flood/fire relief is about the house. |
| Other | `BasicMoreContained` | `Squares2X2Icon` | |

`CATEGORY_COLOR` is deleted (see [02-COMPONENTS.md › C15](./02-COMPONENTS.md#c15-status-pill--neutral-chip)).

### Roles (new `ROLE_ICON`, beside `ROLE_COLOR` in `src/ui.tsx:180`)
| Role | finicon |
| :--- | :--- |
| Admin | `AccountShieldKey` |
| President | `FundAward` |
| Secretary | `CommunityPenLine` |
| Treasurer | `AccountShieldMoney` |
| Committee | `AccountCommunity` |
| Member | `AccountUser1` |

Roles show as words. Icons are used only where a role is the row's subject (Change role sheet, Me › demo switcher). `ROLE_COLOR` is deleted.

### Tasks ("Needs you", `TASK_STYLE`, `src/screens/Home.tsx:42`)
| Task kind | finicon | Was |
| :--- | :--- | :--- |
| dues | `CurrencyCoinRupee` | `WalletIcon` |
| vote | `CommunityThumbUp` | `HandThumbUpIcon` |
| approve | `CommunityClipboardCheck` | `CheckBadgeIcon` |
| sanction | `FundScale` | `CheckBadgeIcon` |
| review | `CommunityClipboardClock` | `ClipboardDocumentCheckIcon` |
| evidence | `BasicImageUpload` | `DocumentArrowUpIcon` |
| disburse | `FundSupportMoney` | `BanknotesIcon` |
| handover | `CommunityHeart` | `CameraIcon` |

All task plates use the **warning** tint. Delete the `color` field from `TASK_STYLE`.

### Money and ledger
| Meaning | finicon |
| :--- | :--- |
| Money in (row plate) | `TradeImportArrowDown` |
| Money out (row plate) | `TradeImportArrowUp` |
| Trend up / down (delta pill) | `TradeArrowTrendUp` / `TradeArrowTrendDown` |
| Rupee amount, pay | `CurrencyCoinRupee` (plate) · `CurrencyRupee` (inline) |
| Wallet / record payment | `AccountWallet1` |
| Disbursement | `FundSupportMoney` |
| Fund / bank | `FundBank` |
| Opening corpus | `FundPiggyBank` |
| Receipt | `FundReceipt` |
| Export CSV | `BasicDownload` |
| Copy UTR | `BasicCopy` |
| Show / hide balance | `AccountEyeOpen` / `AccountEyeClosed1` |
| Chart | `StockChartLineUp1` |

### Payment modes (text in rows; icons only in the method `RadioList`)
| Mode (`detectPaymentMode`) | finicon |
| :--- | :--- |
| UPI | `AccountQrcode` |
| IMPS | `TradeSwapHalftarrowHorizontal` |
| Bank transfer | `FundBank` |
| Cash | `AssetBanknotes` |
| Cheque | `CommunityFileText` |
| Corpus | `FundPiggyBank` |

`MODE_COLOR` (`src/screens/Ledger.tsx:53`) is deleted.

### Voting and case actions
| Meaning | finicon |
| :--- | :--- |
| Yes / No | `CommunityThumbUp` / `CommunityThumbDown` |
| Abstain (N/A) | `BasicCancelContained` |
| Vote recorded | `BasicCheckCircle` |
| Admin-only results | `AccountLock` |
| Approve for vote | `CommunityClipboardCheck` |
| Reject | `BasicCancelContained` |
| Ask for documents | `AccountScanSearch` |
| Upload documents | `BasicImageUpload` |
| Sanction | `FundScale` |
| Handover photos | `BasicImage` |
| Share case | `BasicShare1` |
| Admin tools menu | `BasicMore` |

### Case history events (`historyEventMeta`, `src/screens/CaseDetail.tsx:54`)
| Event text match | finicon | Plate tone |
| :--- | :--- | :--- |
| raised / created | `CommunityFiles` | neutral |
| approved for poll | `CommunityClipboardCheck` | neutral |
| poll opened / closed | `AccountClock` | neutral |
| passed | `BasicCheckCircle` | success |
| not passed / rejected / closed without support | `BasicCancelContained` | neutral |
| evidence requested | `AccountScanSearch` | warning |
| evidence submitted | `BasicImageUpload` | neutral |
| sanctioned | `FundScale` | neutral |
| disbursed | `FundSupportMoney` | success |
| handed over | `CommunityHeart` | success |

Keep the regex matching. Replace the colors with the tone column (three tones, not nine colors).

### Documents
| Meaning | finicon |
| :--- | :--- |
| PDF | `CommunityFilePdf` |
| Image | `BasicImage` |
| Generic doc | `CommunityFileText` |
| Zoom in / out (viewer) | `TradeSearchZoomIn` / `TradeSearchZoomOut` |
| Secure / watermark | `AccountShieldCheck` |

### Navigation and system
| Meaning | finicon |
| :--- | :--- |
| Back | `TradeChevronLeft` |
| Row disclosure | `TradeChevronRight` (16 px, tertiary) |
| Expand / collapse | `TradeChevronDown` |
| Close | `BasicClose` |
| Add (nav bar) | `BasicAdd` |
| Add member | `AccountUserPlus` |
| Search | `BasicSearch` |
| Filters | `TradeFilters2` |
| More | `BasicMore` |
| Notifications / alert / all read | `AccountNotification1` / `AccountNotification2` / `AccountNotificationCheck` |
| Info / warning / error | `AccountInformationCircle` / `AccountAlertTriangle` / `AccountAlertCircle` |
| Success | `BasicCheckCircle` |
| Pending / time | `AccountClock` · `BasicHourglass` |
| Date | `AccountCalendar` |
| Phone / call | `BasicIphone1` |
| School / district | `CommunityBook` |
| OTP / key | `AccountKey` |
| Help | `AccountQuestionCircle` |

### Settings (Me)
| Row | finicon |
| :--- | :--- |
| Appearance: Light / Dark / System | `BasicLight` / `BasicMoon` / `BasicMonitor` |
| Text size | `CommunityFontSize` |
| Notification switches | `AccountNotification1` · `CommunityFiles` · `CurrencyCoinRupee` · `FundSupportMoney` |
| Fund settings | `AccountSettings` |
| Edit | `CommunityPenLine` |
| Demo accounts | `AccountUsers2` |
| Membership QR | `AccountQrcode` |
| Sign out | `BasicLogout` |
| Reset demo data | `TradeRefresh` |

---

## 3. Complete heroicons → finicon replacement table

Run `grep -rn "Icon\b" src --include=*.tsx` after migrating. Every row below should be gone.

| heroicons (uses) | finicon | Note |
| :--- | :--- | :--- |
| ChevronRightIcon (20) | `TradeChevronRight` | |
| WalletIcon (12) | `AccountWallet1` · `CurrencyCoinRupee` for "pay" | |
| CheckIcon (12) | `BasicCheck` | |
| LockClosedIcon (11) | `AccountLock` | |
| CheckCircleIcon (9) | `BasicCheckCircle` | |
| XMarkIcon (8) | `BasicClose` | |
| BanknotesIcon (8) | `FundReceiptLines` (tab) · `FundSupportMoney` (disburse) · `AssetBanknotes` (cash) | by meaning |
| HandThumbUpIcon (7) | `CommunityThumbUp` | |
| SunIcon (6) | `BasicLight` | |
| MoonIcon (6) | `BasicMoon` | |
| ClockIcon (5) | `AccountClock` | |
| CheckBadgeIcon (5) | `CommunityClipboardCheck` (approve) · `CommunityVerification` (verified) | |
| CameraIcon (5) | `BasicImageUpload` | finicon has no camera |
| ArrowUpRightIcon (5) | `TradeImportArrowUp` (out) · `TradeArrowTrendUp` (delta) | |
| ArrowLeftIcon (5) | `TradeChevronLeft` | |
| XCircleIcon (4) | `BasicCancelContained` | |
| SparklesIcon (4) | `CommunityHeart` (death) · `CommunityFiles` (history "raised") | |
| PlusIcon (4) | `BasicAdd` | |
| HeartIcon (4) | `BasicThermometer` (medical) | |
| HandThumbDownIcon (4) | `CommunityThumbDown` | |
| DocumentTextIcon (4) | `CommunityFileText` | |
| DocumentMagnifyingGlassIcon (4) | `AccountScanSearch` | |
| AcademicCapIcon (4) | `CommunityBook` | |
| UserIcon (3) | `AccountUser1` | |
| UserGroupIcon (3) | `AccountUsers2` | |
| UserCircleIcon (3) | `AccountUserCircle` | |
| PhoneIcon (3) | `BasicIphone1` | |
| MagnifyingGlassPlusIcon (3) | `TradeSearchZoomIn` | |
| MagnifyingGlassMinusIcon (3) | `TradeSearchZoomOut` | |
| KeyIcon (3) | `AccountKey` | |
| InboxStackIcon (3) | `CommunityFiles` | |
| HomeIcon (3) | `BasicHome` | |
| EyeIcon (3) | `AccountEyeOpen` | |
| ExclamationTriangleIcon (3) | `AccountAlertTriangle` | |
| DocumentPlusIcon (3) | `CommunityFiles` · `BasicImageUpload` (evidence) | |
| ChevronLeftIcon (3) | `TradeChevronLeft` | |
| ArrowDownLeftIcon (3) | `TradeImportArrowDown` | |
| UserPlusIcon (2) | `AccountUserPlus` | |
| Squares2X2Icon (2) | `BasicMoreContained` | |
| ShieldExclamationIcon (2) | `AccountAlertTriangle` | |
| ShareIcon (2) | `BasicShare1` | |
| PhotoIcon (2) | `BasicImage` | |
| MapPinIcon (2) | `CommunityBook` | finicon has no map pin; the line shows a school |
| InformationCircleIcon (2) | `AccountInformationCircle` | |
| GiftIcon (2) | `BasicGift` | |
| EyeSlashIcon (2) | `AccountEyeClosed1` | |
| DocumentArrowUpIcon (2) | `BasicUpload` | |
| DevicePhoneMobileIcon (2) | `BasicIphone1` | |
| CurrencyRupeeIcon (2) | `CurrencyRupee` | |
| ComputerDesktopIcon (2) | `BasicMonitor` | |
| Cog6ToothIcon (2) | `AccountSettings` | |
| CloudIcon (2) | `AssetImmovableProperty` | |
| ClipboardDocumentIcon (2) | `BasicCopy` | |
| ClipboardDocumentCheckIcon (2) | `CommunityClipboardCheck` | |
| CalendarDaysIcon (2) | `AccountCalendar` | |
| BellIcon (2) | `AccountNotification1` | |
| BellAlertIcon (2) | `AccountNotification2` | |
| ArrowRightStartOnRectangleIcon (2) | `BasicLogout` | |
| ArrowPathIcon (2) | `TradeRefresh` | |
| ArrowDownTrayIcon (2) | `BasicDownload` | |
| ArrowDownRightIcon (2) | `TradeArrowTrendDown` | |

Every finicon name in this file was checked against `Object.keys(require('finicon'))` on 2026-12-17.
