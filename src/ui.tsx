import {createContext, useCallback, useContext, useEffect, useId, useRef, useState, type FormEvent, type ReactNode} from 'react';
import {AspectRatio} from '@astryxdesign/core/AspectRatio';
import {Avatar, type AvatarProps} from '@astryxdesign/core/Avatar';
import {Badge} from '@astryxdesign/core/Badge';
import {Banner} from '@astryxdesign/core/Banner';
import {BottomSheet} from '@astryxdesign/core/BottomSheet';
import {Button} from '@astryxdesign/core/Button';
import {Card, type CardVariant} from '@astryxdesign/core/Card';
import {Carousel} from '@astryxdesign/core/Carousel';
import {Center} from '@astryxdesign/core/Center';
import {ClickableCard} from '@astryxdesign/core/ClickableCard';
import {Collapsible} from '@astryxdesign/core/Collapsible';
import {Dialog, DialogHeader, type DialogPurpose} from '@astryxdesign/core/Dialog';
import {Divider} from '@astryxdesign/core/Divider';
import type {DropdownMenuOption} from '@astryxdesign/core/DropdownMenu';
import {Grid} from '@astryxdesign/core/Grid';
import {Heading} from '@astryxdesign/core/Heading';
import {Icon, type IconType} from '@astryxdesign/core/Icon';
import {IconButton} from '@astryxdesign/core/IconButton';
import {HStack, Layout, LayoutContent, LayoutFooter, StackItem, VStack} from '@astryxdesign/core/Layout';
import {Link} from '@astryxdesign/core/Link';
import {List, ListItem} from '@astryxdesign/core/List';
import {MoreMenu} from '@astryxdesign/core/MoreMenu';
import {Overlay} from '@astryxdesign/core/Overlay';
import {ProgressBar} from '@astryxdesign/core/ProgressBar';
import {RadioList, RadioListItem} from '@astryxdesign/core/RadioList';
import {StatusDot} from '@astryxdesign/core/StatusDot';
import {Text} from '@astryxdesign/core/Text';
import {TextInput} from '@astryxdesign/core/TextInput';
import {Thumbnail} from '@astryxdesign/core/Thumbnail';
import {ToggleButton} from '@astryxdesign/core/ToggleButton';
import {Token, type TokenColor} from '@astryxdesign/core/Token';
import {useMediaQuery} from '@astryxdesign/core/hooks';
import {MediaTheme, useTheme} from '@astryxdesign/core/theme';
import {
  AccountAlertTriangle,
  AccountClock,
  AccountCommunity,
  AccountEyeClosed1,
  AccountEyeOpen,
  AccountLock,
  AccountShieldKey,
  AccountShieldMoney,
  AccountUser1,
  AssetImmovableProperty,
  BasicCheckCircle,
  BasicClose,
  BasicCopy,
  BasicGift,
  BasicImage,
  BasicMore,
  BasicMoreContained,
  BasicShare1,
  BasicThermometer,
  CommunityBook,
  CommunityFileText,
  CommunityHeart,
  CommunityPenLine,
  FundAward,
  TradeArrowTrendDown,
  TradeArrowTrendUp,
  TradeChevronLeft,
  TradeChevronRight,
  TradeFilters2,
  TradeSearchZoomIn,
  TradeSearchZoomOut,
} from 'finicon';
import {addMonths, canViewPollResults, CATEGORY_LABEL, caseLabel, inr, lastPoll, monthKey, ROLE_LABEL, tally, uid} from './domain';
export {caseLabel};
import {memberAvatarUri} from './avatars';
import {act, toast, useStore} from './store';
import type {Case, Category, Doc, LedgerEntry, Member, Role, Vote} from './types';

/* ---------- responsive mobile viewport helpers (desktop >= 768px stays untouched) ---------- */

export function useMobileLayout() {
  const isPhone = useMediaQuery('(max-width: 767px)', false);
  const isCompact = useMediaQuery('(max-width: 419px)', false);
  const isVeryNarrow = useMediaQuery('(max-width: 374px)', false);
  const {textScale} = useStore();
  const isLargeText = isPhone && textScale !== 'standard';
  return {isPhone, isCompact, isVeryNarrow, isLargeText, textScale};
}

export function useReducedTransparency() {
  return useMediaQuery('(prefers-reduced-transparency: reduce)', false);
}

const HIDE_BALANCE_KEY = 'prtu-welfare:hide-balance';

/** Persisted hide-balance toggle for FundCard / BalanceHero (presentation-only localStorage key). */
export function useHideBalance() {
  const [hidden, setHidden] = useState<boolean>(() => {
    try {
      return localStorage.getItem(HIDE_BALANCE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const toggle = useCallback(() => {
    setHidden((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(HIDE_BALANCE_KEY, next ? '1' : '0');
      } catch {
        // ignore storage restrictions
      }
      return next;
    });
  }, []);
  return [hidden, toggle] as const;
}

/* ---------- C01 mobile navigation bar context ---------- */

export interface MobileNavBarState {
  inlineTitle?: string;
  isTitleCollapsed?: boolean;
  backHref?: string;
  backLabel?: string;
  onBack?: () => void;
  trailingAction?: ReactNode;
  hideBar?: boolean;
}

export interface MobileNavBarContextValue {
  state: MobileNavBarState;
  setState: (patch: Partial<MobileNavBarState>) => void;
  reset: () => void;
}

export const MobileNavBarContext = createContext<MobileNavBarContextValue | null>(null);

export function useMobileNavBar(config: Partial<MobileNavBarState>) {
  const ctx = useContext(MobileNavBarContext);
  const setState = ctx?.setState;
  const reset = ctx?.reset;
  useEffect(() => {
    if (!setState) return;
    setState(config);
    return () => {
      reset?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    setState,
    reset,
    config.inlineTitle,
    config.backHref,
    config.backLabel,
    config.hideBar,
    Boolean(config.onBack),
    Boolean(config.trailingAction),
  ]);
}

/* ---------- brand ---------- */

/** Minimal "P." monogram served from static SVG assets so light and dark surfaces stay razor-sharp. */
export function LogoMark({size = 28, tone = 'default'}: {size?: number; tone?: 'default' | 'inverse'}) {
  return (
    <img
      src={tone === 'inverse' ? '/brand-mark-inverse.svg' : '/favicon.svg'}
      alt=""
      width={size}
      height={size}
      decoding="async"
    />
  );
}

export function Logo({size = 32, tone = 'default'}: {size?: number; tone?: 'default' | 'inverse'}) {
  return (
    <HStack gap={2} vAlign="center" aria-label="PRTU Welfare" role="img">
      <LogoMark size={size} tone={tone} />
      <VStack gap={0}>
        <Text weight="bold" size="lg" color="inherit">PRTU</Text>
        <Text type="supporting" color="inherit">Welfare</Text>
      </VStack>
    </HStack>
  );
}

/** Member photo portrait (public/images/avatars); Avatar falls back to initials if the image fails. */
export function MemberAvatar({
  id,
  name,
  ...rest
}: Omit<AvatarProps, 'src' | 'name'> & {id?: string; name: string}) {
  return <Avatar {...rest} name={name} src={memberAvatarUri(name, id)} />;
}

/* ---------- colorful editorial photography (bundled locally in public/images) ---------- */

export const photo = (src: string) => src;

export const PHOTOS = {
  hero: '/images/hero-teachers.jpg',
  community: '/images/banner-community.jpg',
  handover: '/images/handover-moment.jpg',
  handover2: '/images/handover-cheque-2.jpg',
  floodEvidence: '/images/evidence-flood-roof.jpg',
};

export const CATEGORY_PHOTO: Record<Category, string> = {
  medical: '/images/cat-medical.jpg',
  accident: '/images/cat-accident.jpg',
  death: '/images/cat-death.jpg',
  education: '/images/cat-education.jpg',
  marriage: '/images/cat-marriage.jpg',
  calamity: '/images/cat-calamity.jpg',
  other: '/images/cat-other.jpg',
};

/** Full-width editorial monochrome photo with white text laid over a dark scrim. */
export function PhotoBanner({
  id,
  ratio = 16 / 9,
  children,
  alt = '',
  isPriority = false,
}: {
  id: string;
  ratio?: number;
  children?: ReactNode;
  alt?: string;
  isPriority?: boolean;
}) {
  const media = (
    <AspectRatio ratio={ratio} fit="cover">
      <img
        src={photo(id)}
        alt={alt}
        loading={isPriority ? 'eager' : 'lazy'}
        decoding="async"
      />
    </AspectRatio>
  );
  if (!children) {
    return (
      <Card variant="group" padding={0}>
        {media}
      </Card>
    );
  }
  return (
    <Card padding={0}>
      <Overlay
        position="bottom"
        align="start"
        scrim="dark"
        content={<MediaTheme mode="dark">{children}</MediaTheme>}
      >
        {media}
      </Overlay>
    </Card>
  );
}

/* ---------- semantic icon registries (04-ICONS.md) ---------- */

export const CATEGORY_ICON: Record<Category, IconType> = {
  medical: BasicThermometer,
  accident: AccountAlertTriangle,
  death: CommunityHeart,
  education: CommunityBook,
  marriage: BasicGift,
  calamity: AssetImmovableProperty,
  other: BasicMoreContained,
};

export const ROLE_ICON: Record<Role, IconType> = {
  admin: AccountShieldKey,
  president: FundAward,
  secretary: CommunityPenLine,
  treasurer: AccountShieldMoney,
  committee: AccountCommunity,
  member: AccountUser1,
};

export function CategoryToken({category, size = 'sm'}: {category: Category; size?: 'sm' | 'md'}) {
  return (
    <Token
      size={size}
      color="gray"
      icon={<Icon icon={CATEGORY_ICON[category]} size="xsm" color="inherit" />}
      label={CATEGORY_LABEL[category]}
    />
  );
}

export function RoleToken({role, size = 'sm'}: {role: Role; size?: 'sm' | 'md'}) {
  return <Token size={size} color="gray" label={ROLE_LABEL[role]} />;
}

/* ---------- case status ---------- */

export type StatusTone = 'success' | 'warning' | 'error' | 'accent' | 'neutral';

const TONE: Record<string, StatusTone> = {
  submitted: 'warning',
  polling: 'accent',
  review: 'neutral',
  evidence: 'warning',
  sanction: 'neutral',
  disbursement: 'neutral',
  handover: 'neutral',
  completed: 'success',
  rejected: 'neutral',
  no_evidence: 'neutral',
};
export const caseTone = (c: Case): StatusTone => TONE[c.status === 'closed' ? c.closedAs! : c.status] ?? 'neutral';

const TONE_TOKEN_COLOR: Record<StatusTone, TokenColor> = {
  success: 'green',
  warning: 'orange',
  error: 'red',
  accent: 'blue',
  neutral: 'gray',
};

/** C15 Status pill: five semantic tones only, leading 6px StatusDot + word. */
export function StatusPill({
  label,
  tone = 'neutral',
  isPulsing = false,
}: {
  label: string;
  tone?: StatusTone;
  isPulsing?: boolean;
}) {
  return (
    <Token
      size="sm"
      color={TONE_TOKEN_COLOR[tone]}
      icon={<StatusDot variant={tone} label={label} isPulsing={isPulsing} />}
      label={label}
    />
  );
}

/** C15 Neutral chip: plain secondary icon + text for non-status facts (category, role, mode). */
export function NeutralChip({icon, label}: {icon: IconType; label: string}) {
  return (
    <HStack gap={1} vAlign="center">
      <Icon icon={icon} size="sm" color="secondary" />
      <Text type="supporting" color="secondary" textWrap="nowrap">{label}</Text>
    </HStack>
  );
}

/** C34 Icon plate: 40px circle or rounded-12 tile (or 32px settings square) using semantic tints only. */
export function IconPlate({
  icon,
  tone = 'neutral',
  shape = 'circle',
  size,
}: {
  icon: IconType;
  tone?: StatusTone;
  shape?: 'circle' | 'tile' | 'settings';
  size?: number;
}) {
  const variant: CardVariant =
    shape === 'settings'
      ? 'icon-plate-settings'
      : shape === 'tile'
        ? tone === 'warning'
          ? 'icon-plate-warning-tile'
          : 'icon-plate-tile'
        : tone === 'success'
          ? 'icon-plate-success'
          : tone === 'warning'
            ? 'icon-plate-warning'
            : tone === 'error'
              ? 'icon-plate-error'
              : tone === 'accent'
                ? 'icon-plate-accent'
                : 'icon-plate';
  const dim = size ?? (shape === 'settings' ? 32 : 40);
  const iconSize = shape === 'settings' ? 'sm' : dim >= 56 ? 'lg' : 'md';
  return (
    <Card variant={variant} width={dim} height={dim} padding={0}>
      <HStack width="100%" height="100%" hAlign="center" vAlign="center">
        <Icon icon={icon} size={iconSize} color="inherit" />
      </HStack>
    </Card>
  );
}

/** C08 Section header: Title 2 + optional count Badge + optional 44px trailing link with chevron. */
export function SectionHeader({
  title,
  count,
  actionLabel,
  actionHref,
  onAction,
}: {
  title: string;
  count?: number;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
}) {
  return (
    <HStack gap={2} vAlign="center" hAlign="between">
      <HStack gap={2} vAlign="center">
        <Heading level={2}>{title}</Heading>
        {count !== undefined && count > 0 && <Badge label={String(count)} variant="orange" />}
      </HStack>
      {actionLabel && (actionHref || onAction) && (
        <Button
          label={actionLabel}
          variant="section-link"
          size="md"
          href={actionHref}
          onClick={onAction}
          endContent={<Icon icon={TradeChevronRight} size="sm" color="inherit" />}
        />
      )}
    </HStack>
  );
}

/** Quiet status for rows: dot + text. */
export function CaseStatus({c}: {c: Case}) {
  return (
    <HStack gap={1.5} vAlign="center">
      <StatusDot variant={caseTone(c)} label={caseLabel(c)} isPulsing={c.status === 'polling'} />
      <Text type="supporting" color="secondary" textWrap="nowrap">{caseLabel(c)}</Text>
    </HStack>
  );
}

/** Semantic status pill for case headers (five tones only: green/orange/red/gray/blue). */
export function CaseBadge({c}: {c: Case}) {
  return <StatusPill tone={caseTone(c)} label={caseLabel(c)} isPulsing={c.status === 'polling'} />;
}

/* ---------- navigation (C01) ---------- */

export function BackLink({href, label, onBack}: {href: string; label: string; onBack?: () => void}) {
  const {isPhone} = useMobileLayout();
  const navCtx = useContext(MobileNavBarContext);

  useEffect(() => {
    if (!isPhone || !navCtx) return;
    navCtx.setState({backHref: href, backLabel: label, onBack});
    return () => navCtx.setState({backHref: undefined, backLabel: undefined, onBack: undefined});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPhone, Boolean(navCtx), href, label, onBack]);

  if (isPhone) {
    // When Phase 4 AppShell renders the C01 nav bar, BackLink mounts there; otherwise render an accessible 44px back button inline.
    if (navCtx) return null;
    return (
      <HStack hAlign="start">
        <IconButton
          label={`Back to ${label}`}
          variant="secondary"
          size="md"
          icon={<Icon icon={TradeChevronLeft} />}
          href={onBack ? undefined : href}
          onClick={onBack}
        />
      </HStack>
    );
  }
  return (
    <Link href={onBack ? undefined : href} onClick={onBack} color="secondary">
      <HStack gap={1} vAlign="center">
        <Icon icon={TradeChevronLeft} size="sm" color="inherit" />
        {label}
      </HStack>
    </Link>
  );
}

export function PageTitle({title, subtitle, action}: {title: string; subtitle?: ReactNode; action?: ReactNode}) {
  const {isPhone} = useMobileLayout();
  const navCtx = useContext(MobileNavBarContext);
  const sentinelRef = useRef<HTMLHeadingElement | null>(null);

  useEffect(() => {
    if (!isPhone || !navCtx) return;
    navCtx.setState({inlineTitle: title, isTitleCollapsed: false});
    const el = sentinelRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const scrollRoot = el.closest('.astryx-layout-content');
    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        navCtx.setState({isTitleCollapsed: !entry.isIntersecting});
      },
      {root: scrollRoot, threshold: 0},
    );
    io.observe(el);
    return () => {
      io.disconnect();
      navCtx.setState({inlineTitle: undefined, isTitleCollapsed: false});
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPhone, Boolean(navCtx), title]);

  if (isPhone) {
    const showInlineAction = Boolean(action) && !navCtx?.state.trailingAction;
    return (
      <VStack gap={showInlineAction ? 3 : 1} hAlign="stretch">
        <VStack gap={0.5}>
          <Heading ref={sentinelRef} level={1} textWrap="balance">{title}</Heading>
          {subtitle && <Text type="supporting" color="secondary" textWrap="pretty">{subtitle}</Text>}
        </VStack>
        {showInlineAction && action}
      </VStack>
    );
  }
  return (
    <HStack gap={3} vAlign="end" wrap="wrap">
      <StackItem size="fill">
        <VStack gap={0.5}>
          {subtitle && <Text type="supporting" color="secondary">{subtitle}</Text>}
          <Heading level={1} textWrap="balance">{title}</Heading>
        </VStack>
      </StackItem>
      {action}
    </HStack>
  );
}

/* ---------- dates (01-FOUNDATIONS.md §9) ---------- */

export const date = (iso: string) => new Date(iso).toLocaleDateString('en-IN', {day: 'numeric', month: 'short', year: 'numeric'});

/** "Today, 10:52 am", "Yesterday", "9 Dec", "9 Dec 2025" (year only when not current year). */
export function formatShortDate(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  const sameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  if (sameDay(d, now)) {
    const t = d.toLocaleTimeString('en-IN', {hour: 'numeric', minute: '2-digit', hour12: true}).toLowerCase();
    return `Today, ${t}`;
  }
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (sameDay(d, yesterday)) return 'Yesterday';
  if (d.getFullYear() === now.getFullYear()) {
    return d.toLocaleDateString('en-IN', {day: 'numeric', month: 'short'});
  }
  return d.toLocaleDateString('en-IN', {day: 'numeric', month: 'short', year: 'numeric'});
}

const rtf = new Intl.RelativeTimeFormat('en-IN', {numeric: 'auto'});
const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [['year', 31536000], ['month', 2592000], ['week', 604800], ['day', 86400], ['hour', 3600], ['minute', 60]];
/** "in 3 days", "2 hours ago" */
export function ago(iso: string) {
  const s = (new Date(iso).getTime() - Date.now()) / 1000;
  for (const [u, n] of UNITS) if (Math.abs(s) >= n) return rtf.format(Math.round(s / n), u);
  return 'just now';
}

/* ---------- compact Bento treasury dashboard & vertical pill-bar chart ---------- */

export interface BentoKpi {
  label: string;
  value: string;
  delta?: string;
  deltaColor?: TokenColor;
  trend?: 'up' | 'down';
  sub: string;
  href?: string;
  onClick?: () => void;
  isMaskToggleable?: boolean;
}

export interface PillBarStage {
  label: string;
  value: string;
  pct: number; // 0..100
}

/** Vertical rounded pill-bar chart inspired by crisp modern Bento analytics (4 milestone groups × 8 sculpted bars). */
export function PillBarChart({stages, ariaLabel = 'Fund metrics bar chart'}: {stages: PillBarStage[]; ariaLabel?: string}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const {token, mode} = useTheme();
  const {isPhone} = useMobileLayout();
  const sig = stages.map((s) => `${s.pct}:${s.value}`).join('|');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || stages.length === 0) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = 640;
    const H = 136;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const barsPerGroup = 8;
    const totalBars = stages.length * barsPerGroup;
    const gap = 6;
    const barW = (W - gap * (totalBars - 1)) / totalBars;
    const topLabelSpace = 24;
    const chartH = H - topLabelSpace - 4;
    const accentGreen = token('--color-success') || '#10b981';
    const mutedBar = mode === 'dark' ? 'rgba(148, 163, 184, 0.24)' : 'rgba(100, 116, 139, 0.20)';
    const labelColor = token('--color-text-primary') || (mode === 'dark' ? '#f8fafc' : '#0f172a');

    for (let g = 0; g < stages.length; g++) {
      const currPct = Math.max(8, Math.min(100, stages[g].pct));
      const nextPct = g < stages.length - 1 ? Math.max(8, Math.min(100, stages[g + 1].pct)) : currPct;

      for (let b = 0; b < barsPerGroup; b++) {
        const idx = g * barsPerGroup + b;
        const x = idx * (barW + gap);
        const isLead = b === 0;

        // First 5 bars hold steady at the stage level; final 3 step smoothly toward the next stage
        let pct = currPct;
        if (b >= 5 && g < stages.length - 1) {
          const t = (b - 4) / 4;
          pct = currPct + (nextPct - currPct) * t;
        }
        const h = Math.max(14, (pct / 100) * chartH);
        const y = H - 4 - h;
        const r = Math.min(barW / 2, h / 2, 6);

        ctx.beginPath();
        ctx.roundRect(x, y, barW, h, r);
        ctx.fillStyle = isLead ? accentGreen : mutedBar;
        ctx.fill();

        if (isLead) {
          ctx.fillStyle = labelColor;
          ctx.font = isPhone
            ? '700 16px -apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, Roboto, sans-serif'
            : '600 13px -apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, Roboto, sans-serif';
          ctx.textAlign = 'left';
          ctx.fillText(`${Math.round(stages[g].pct)}%`, x, Math.max(16, y - 8));
        }
      }
    }
  }, [sig, stages, token, mode, isPhone]);

  return (
    <VStack gap={3}>
      <AspectRatio ratio={640 / 136} fit="contain">
        <canvas ref={canvasRef} width={640} height={136} role="img" aria-label={ariaLabel} />
      </AspectRatio>
      <Grid columns={isPhone ? 2 : stages.length} gap={isPhone ? 3 : 2}>
        {stages.map((s) => (
          <VStack key={s.label} gap={0.5}>
            <Text type="supporting" color="secondary" textWrap={isPhone ? 'pretty' : 'nowrap'}>{s.label}</Text>
            <Text weight="semibold" hasTabularNumbers textWrap="nowrap">{s.value}</Text>
          </VStack>
        ))}
      </Grid>
    </VStack>
  );
}

/** Crisp Skymetrics-style semicircle arc gauge (e.g., Active Members / Membership Streak / Poll Turnout). */
export function ArcGaugeCard({
  title,
  value,
  valueLabel,
  pct,
  footerLabel,
  footerValue,
  href,
}: {
  title: string;
  value: string;
  valueLabel: string;
  pct: number; // 0..100
  footerLabel: string;
  footerValue: string;
  href?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const {token, mode} = useTheme();
  const clamped = Math.max(0, Math.min(100, pct));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = 320;
    const H = 168;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const cx = W / 2;
    const cy = H - 18;
    const r = 114;
    const trackColor = mode === 'dark' ? 'rgba(148, 163, 184, 0.22)' : 'rgba(100, 116, 139, 0.18)';
    const arcColor = token('--color-success') || '#10b981';
    const primaryInk = token('--color-text-primary') || (mode === 'dark' ? '#f8fafc' : '#0f172a');
    const secondaryInk = token('--color-text-secondary') || (mode === 'dark' ? '#94a3b8' : '#64748b');

    // Subtle baseline dots
    ctx.save();
    ctx.strokeStyle = trackColor;
    ctx.setLineDash([2, 6]);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - r - 10, cy + 8);
    ctx.lineTo(cx + r + 10, cy + 8);
    ctx.stroke();
    ctx.restore();

    // Background semicircle track
    ctx.beginPath();
    ctx.arc(cx, cy, r, Math.PI, 0, false);
    ctx.strokeStyle = trackColor;
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Active emerald arc
    if (clamped > 0) {
      const endAngle = Math.PI + (Math.PI * clamped) / 100;
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, Math.PI, endAngle, false);
      ctx.strokeStyle = arcColor;
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.shadowColor = mode === 'dark' ? 'rgba(52, 211, 153, 0.35)' : 'rgba(5, 150, 105, 0.22)';
      ctx.shadowBlur = 10;
      ctx.stroke();
      ctx.restore();
    }

    // Center bold figure & supporting caption
    ctx.fillStyle = primaryInk;
    ctx.font = '700 34px Figtree, system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(value, cx, cy - 34);

    ctx.fillStyle = secondaryInk;
    ctx.font = '500 13px Figtree, system-ui, -apple-system, sans-serif';
    ctx.fillText(valueLabel, cx, cy - 10);
  }, [clamped, value, valueLabel, token, mode]);

  const inner = (
    <VStack gap={3}>
      <Text type="supporting" color="secondary">{title}</Text>
      <AspectRatio ratio={320 / 168} fit="contain">
        <canvas ref={canvasRef} width={320} height={168} role="img" aria-label={`${title}: ${value} ${valueLabel} (${Math.round(clamped)}%)`} />
      </AspectRatio>
      <HStack gap={2} vAlign="center" hAlign="between">
        <Text type="supporting" color="secondary">{footerLabel}</Text>
        <Text size="sm" weight="semibold" hasTabularNumbers>{footerValue}</Text>
      </HStack>
    </VStack>
  );

  if (href) {
    return (
      <ClickableCard padding={5} elevation="low" label={`${title}: ${value} ${valueLabel}`} href={href}>
        {inner}
      </ClickableCard>
    );
  }
  return (
    <Card padding={5} elevation="low">
      {inner}
    </Card>
  );
}

/** Computes monthly inflows & outflows over the last N months for the Skymetrics-style dual-line chart. */
export function monthlyCashflowSeries(ledger: LedgerEntry[], months = 6) {
  const now = monthKey();
  const keys = Array.from({length: months}, (_, i) => addMonths(now, i - (months - 1)));
  return keys.map((k) => {
    const [y, m] = k.split('-').map(Number);
    const shortLabel = new Date(y, m - 1, 1).toLocaleString('en-IN', {month: 'short'});
    let inflow = 0;
    let outflow = 0;
    for (const e of ledger) {
      const em = e.month ?? e.at.slice(0, 7);
      if (em !== k) continue;
      if (e.type === 'subscription') inflow += e.amount;
      if (e.type === 'disbursement') outflow += -e.amount;
    }
    return {key: k, label: shortLabel, inflow, outflow};
  });
}

/** Minimal Skymetrics-style dual-line trend chart comparing monthly inflows (emerald) vs welfare payouts (muted). */
export function DualLineChartCard({
  title,
  subtitle,
  primaryLabel,
  primaryValue,
  primaryDelta,
  secondaryLabel,
  secondaryValue,
  secondaryDelta,
  series,
}: {
  title: string;
  subtitle: string;
  primaryLabel: string;
  primaryValue: string;
  primaryDelta?: string;
  secondaryLabel: string;
  secondaryValue: string;
  secondaryDelta?: string;
  series: {key: string; label: string; inflow: number; outflow: number}[];
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const {token, mode} = useTheme();
  const {isPhone, isCompact, isLargeText} = useMobileLayout();
  const sig = series.map((s) => `${s.inflow}:${s.outflow}`).join('|');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || series.length < 2) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = 640;
    const H = 176;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const padL = 10;
    const padR = 16;
    const padT = 18;
    const padB = 30;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const maxVal = Math.max(1000, ...series.map((s) => Math.max(s.inflow, s.outflow)));
    const gridColor = mode === 'dark' ? 'rgba(148, 163, 184, 0.14)' : 'rgba(100, 116, 139, 0.14)';
    const green = token('--color-success') || '#10b981';
    const mutedLine = mode === 'dark' ? 'rgba(148, 163, 184, 0.45)' : 'rgba(100, 116, 139, 0.40)';
    const labelInk = token('--color-text-secondary') || '#64748b';
    const primaryInk = token('--color-text-primary') || '#0f172a';
    const cardBg = token('--color-background-card') || '#ffffff';

    // 3 quiet dashed horizontal gridlines
    ctx.save();
    ctx.strokeStyle = gridColor;
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1;
    for (let i = 0; i <= 2; i++) {
      const gy = padT + (plotH * i) / 2;
      ctx.beginPath();
      ctx.moveTo(padL, gy);
      ctx.lineTo(W - padR, gy);
      ctx.stroke();
    }
    ctx.restore();

    const toPt = (i: number, val: number) => ({
      x: padL + (i / (series.length - 1)) * plotW,
      y: padT + plotH - (val / maxVal) * plotH,
    });

    const drawSmooth = (pts: {x: number; y: number}[], stroke: string, width: number, fillGlow: boolean) => {
      const trace = () => {
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) {
          const prev = pts[i - 1];
          const curr = pts[i];
          const mx = (prev.x + curr.x) / 2;
          const my = (prev.y + curr.y) / 2;
          ctx.quadraticCurveTo(prev.x, prev.y, mx, my);
        }
        ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
      };

      if (fillGlow) {
        trace();
        ctx.lineTo(pts[pts.length - 1].x, padT + plotH);
        ctx.lineTo(pts[0].x, padT + plotH);
        ctx.closePath();
        const g = ctx.createLinearGradient(0, padT, 0, padT + plotH);
        g.addColorStop(0, mode === 'dark' ? 'rgba(52, 211, 153, 0.22)' : 'rgba(5, 150, 105, 0.14)');
        g.addColorStop(1, 'rgba(5, 150, 105, 0)');
        ctx.fillStyle = g;
        ctx.fill();
      }

      trace();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
    };

    const outPts = series.map((s, i) => toPt(i, s.outflow));
    const inPts = series.map((s, i) => toPt(i, s.inflow));

    drawSmooth(outPts, mutedLine, 2, false);
    drawSmooth(inPts, green, 2.75, true);

    // Highlight latest point
    const lastIn = inPts[inPts.length - 1];
    ctx.beginPath();
    ctx.arc(lastIn.x, lastIn.y, 5, 0, Math.PI * 2);
    ctx.fillStyle = green;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = cardBg;
    ctx.stroke();

    // Month axis labels
    ctx.font = isPhone
      ? '600 15px Figtree, system-ui, -apple-system, sans-serif'
      : '500 12px Figtree, system-ui, -apple-system, sans-serif';
    series.forEach((s, i) => {
      const pt = toPt(i, 0);
      const isLast = i === series.length - 1;
      ctx.fillStyle = isLast ? primaryInk : labelInk;
      ctx.textAlign = i === 0 ? 'left' : isLast ? 'right' : 'center';
      ctx.fillText(s.label, pt.x, H - 8);
    });
  }, [sig, series, token, mode, isPhone]);

  return (
    <Card padding={isPhone ? 4 : 5} elevation="low">
      <VStack gap={4}>
        <VStack gap={0.5}>
          <Text type="supporting" color="secondary">{title}</Text>
          <Text weight="medium" textWrap="pretty">{subtitle}</Text>
        </VStack>

        <Grid columns={isCompact || isLargeText ? 1 : 2} gap={isPhone ? 3 : 4}>
          <VStack gap={0.5}>
            <HStack gap={1.5} vAlign="center">
              <StatusDot variant="success" label={primaryLabel} />
              <Text type="supporting" color="secondary">{primaryLabel}</Text>
            </HStack>
            <HStack gap={2} vAlign="center" wrap="wrap">
              <Text type="display-3" weight="bold" hasTabularNumbers>{primaryValue}</Text>
              {primaryDelta && <Token size="sm" color="green" label={primaryDelta} />}
            </HStack>
          </VStack>
          <VStack gap={0.5}>
            <HStack gap={1.5} vAlign="center">
              <StatusDot variant="neutral" label={secondaryLabel} />
              <Text type="supporting" color="secondary">{secondaryLabel}</Text>
            </HStack>
            <HStack gap={2} vAlign="center" wrap="wrap">
              <Text type="display-3" weight="bold" hasTabularNumbers>{secondaryValue}</Text>
              {secondaryDelta && <Token size="sm" color="orange" label={secondaryDelta} />}
            </HStack>
          </VStack>
        </Grid>

        <AspectRatio ratio={640 / 176} fit="contain">
          <canvas ref={canvasRef} width={640} height={176} role="img" aria-label={`${title}: ${subtitle}`} />
        </AspectRatio>
      </VStack>
    </Card>
  );
}

export function BentoKpiCard({item, isFeatured}: {item: BentoKpi; isFeatured?: boolean}) {
  const [hidden, setHidden] = useState(false);
  const {isPhone, isVeryNarrow} = useMobileLayout();

  const inner = (
    <VStack gap={1.5}>
      <HStack gap={2} vAlign="center" hAlign="between" wrap={isPhone ? 'wrap' : 'nowrap'}>
        <Text type="supporting" color="secondary" textWrap={isPhone ? 'pretty' : 'nowrap'}>{item.label}</Text>
        <HStack gap={1} vAlign="center">
          {item.delta && <Token size="sm" color={item.deltaColor ?? 'green'} label={item.delta} />}
          {item.isMaskToggleable && (
            <IconButton
              label={hidden ? 'Show balance' : 'Hide balance'}
              tooltip={hidden ? 'Show balance' : 'Hide balance'}
              variant="ghost"
              size="sm"
              icon={<Icon icon={hidden ? AccountEyeClosed1 : AccountEyeOpen} size="xsm" />}
              onClick={(e) => {
                e.stopPropagation();
                setHidden((h) => !h);
              }}
            />
          )}
        </HStack>
      </HStack>
      <HStack gap={1.5} vAlign="center" wrap="wrap">
        <Text type={isFeatured ? 'display-2' : 'display-3'} weight="bold" hasTabularNumbers textWrap="nowrap">
          {hidden ? '₹**,**,***' : item.value}
        </Text>
        {item.trend && (
          <Icon
            icon={item.trend === 'up' ? TradeArrowTrendUp : TradeArrowTrendDown}
            size="sm"
            color={item.trend === 'up' ? 'success' : 'secondary'}
          />
        )}
      </HStack>
      <Text type="supporting" color="secondary" textWrap="pretty">{item.sub}</Text>
    </VStack>
  );

  const cardPadding = isPhone ? (isFeatured ? 4 : isVeryNarrow ? 3 : 4) : isFeatured ? 5 : 4;

  if (item.href || item.onClick) {
    return (
      <ClickableCard
        padding={cardPadding}
        elevation="low"
        label={`${item.label}: ${item.value}`}
        href={item.href}
        onClick={item.onClick}
      >
        {inner}
      </ClickableCard>
    );
  }
  return (
    <Card padding={cardPadding} elevation="low">
      {inner}
    </Card>
  );
}

export function TreasuryBento({
  featured,
  kpis,
  chartTitle,
  chartSubtitle,
  highlightLabel,
  highlightValue,
  highlightDelta,
  highlightColor = 'green',
  stages,
  gauge,
  mobileCollapsibleCharts,
}: {
  featured: BentoKpi;
  kpis: BentoKpi[];
  chartTitle: string;
  chartSubtitle: string;
  highlightLabel: string;
  highlightValue: string;
  highlightDelta?: string;
  highlightColor?: TokenColor;
  stages: PillBarStage[];
  gauge?: {
    title: string;
    value: string;
    valueLabel: string;
    pct: number;
    footerLabel: string;
    footerValue: string;
    href?: string;
  };
  mobileCollapsibleCharts?: {
    title: string;
    summary?: string;
  };
}) {
  const {isPhone, isVeryNarrow, isLargeText} = useMobileLayout();

  const chartsBlock = (
    <Grid columns={gauge ? {minWidth: 280, max: 2} : 1} gap={3}>
      <Card padding={isPhone ? 4 : 5} elevation="low">
        <VStack gap={4}>
          <HStack gap={3} vAlign="start" hAlign="between" wrap="wrap">
            <VStack gap={0.5}>
              <Text type="supporting" color="secondary">{chartTitle}</Text>
              <Text weight="medium" textWrap="pretty">{chartSubtitle}</Text>
            </VStack>
            <VStack gap={0.5} hAlign={isPhone ? 'start' : 'end'}>
              <Text type="supporting" color="secondary">{highlightLabel}</Text>
              <HStack gap={2} vAlign="center" wrap="wrap">
                <Text type="display-3" weight="bold" hasTabularNumbers textWrap="nowrap">{highlightValue}</Text>
                {highlightDelta && <Token size="sm" color={highlightColor} label={highlightDelta} />}
              </HStack>
            </VStack>
          </HStack>

          <PillBarChart stages={stages} ariaLabel={`${chartTitle}: ${chartSubtitle}`} />
        </VStack>
      </Card>

      {gauge && <ArcGaugeCard {...gauge} />}
    </Grid>
  );

  return (
    <VStack gap={3}>
      <BentoKpiCard item={featured} isFeatured />

      <Grid columns={isPhone ? (isVeryNarrow || isLargeText ? 1 : 2) : 2} gap={3}>
        {kpis.map((item) => (
          <BentoKpiCard key={item.label} item={item} />
        ))}
      </Grid>

      {isPhone && mobileCollapsibleCharts ? (
        <Card padding={4} elevation="low">
          <Collapsible
            defaultIsOpen={false}
            trigger={
              <VStack gap={0.5}>
                <Text weight="semibold">{mobileCollapsibleCharts.title}</Text>
                {mobileCollapsibleCharts.summary && (
                  <Text type="supporting" color="secondary" textWrap="pretty">
                    {mobileCollapsibleCharts.summary}
                  </Text>
                )}
              </VStack>
            }
          >
            <VStack paddingBlockStart={3}>{chartsBlock}</VStack>
          </Collapsible>
        </Card>
      ) : (
        chartsBlock
      )}
    </VStack>
  );
}

export function MetricTile({
  label,
  value,
  sub,
  variant = 'default',
  icon,
}: {
  label: string;
  value: ReactNode;
  sub?: string;
  variant?: CardVariant;
  icon?: IconType;
}) {
  const {isPhone, isCompact} = useMobileLayout();
  return (
    <Card variant={variant} padding={isPhone && isCompact ? 3 : 4} elevation="low">
      <VStack gap={1.5}>
        <HStack gap={1.5} vAlign="center">
          {icon && <Icon icon={icon} size="sm" color="secondary" />}
          <Text type="supporting" color="secondary" textWrap={isPhone ? 'pretty' : 'nowrap'}>{label}</Text>
        </HStack>
        <Text type="large" weight="bold" hasTabularNumbers textWrap="nowrap">{value}</Text>
        {sub && <Text type="supporting" color="secondary" textWrap="pretty">{sub}</Text>}
      </VStack>
    </Card>
  );
}

export function Stat({label, value, sub}: {label: string; value: ReactNode; sub?: string}) {
  return (
    <VStack gap={0.5}>
      <Text size="xsm" color="secondary" textWrap="pretty">{label}</Text>
      <Text size="2xl" weight="semibold" hasTabularNumbers textWrap="nowrap">{value}</Text>
      {sub && <Text size="xsm" color="secondary" textWrap="pretty">{sub}</Text>}
    </VStack>
  );
}

/** C17 Stat pair card: two related figures side by side in one grouped card. */
export function StatPair({
  left,
  right,
}: {
  left: {label: string; value: ReactNode; sub?: string};
  right: {label: string; value: ReactNode; sub?: string};
}) {
  const {isVeryNarrow, isLargeText} = useMobileLayout();
  const stack = isVeryNarrow || isLargeText;
  return (
    <Card variant="group" padding={4}>
      {stack ? (
        <VStack gap={3}>
          <Stat {...left} />
          <Divider />
          <Stat {...right} />
        </VStack>
      ) : (
        <HStack gap={4} vAlign="stretch">
          <StackItem size="fill"><Stat {...left} /></StackItem>
          <Divider orientation="vertical" />
          <StackItem size="fill"><Stat {...right} /></StackItem>
        </HStack>
      )}
    </Card>
  );
}

/** C05 + C04 Signature Fund Card: dark wallet card with BalanceHero, hide toggle, and monthly delta. */
export function FundCard({
  balance,
  monthDelta,
  activeCount,
  updatedAgo,
  isCompact = false,
}: {
  balance: number;
  monthDelta: number;
  activeCount?: number;
  updatedAgo?: string;
  isCompact?: boolean;
}) {
  const [hidden, toggleHidden] = useHideBalance();
  const formattedDigits = inr(balance).replace(/^₹/, '');
  const deltaPositive = monthDelta >= 0;
  const deltaLabel = `${deltaPositive ? '+' : '−'}${inr(Math.abs(monthDelta))} this month`;

  return (
    <Card
      variant="signature"
      padding={isCompact ? 4 : 5}
      aria-label={hidden ? 'PRTU Welfare Fund, balance hidden' : `PRTU Welfare Fund, balance ${inr(balance)}`}
    >
      <MediaTheme mode="dark">
        <VStack gap={isCompact ? 2 : 3}>
          <HStack gap={2} vAlign="center" hAlign="between">
            <HStack gap={2} vAlign="center">
              <LogoMark size={24} tone="inverse" />
              <Text size="xsm" weight="semibold" color="secondary">PRTU Welfare Fund</Text>
            </HStack>
            <IconButton
              label={hidden ? 'Show balance' : 'Hide balance'}
              tooltip={hidden ? 'Show balance' : 'Hide balance'}
              variant="ghost"
              size="md"
              icon={<Icon icon={hidden ? AccountEyeClosed1 : AccountEyeOpen} size="md" />}
              onClick={toggleHidden}
            />
          </HStack>

          <HStack gap={1} vAlign="end" aria-label={hidden ? 'Balance hidden' : `Fund balance ${inr(balance)}`}>
            <Text size="2xl" weight="semibold" color="secondary" aria-hidden="true">₹</Text>
            <Text type="display-1" weight="semibold" color="primary" hasTabularNumbers textWrap="nowrap">
              {hidden ? '••••••' : formattedDigits}
            </Text>
          </HStack>

          <HStack gap={2} vAlign="center" wrap="wrap">
            <Token
              size="sm"
              color="on-card"
              icon={<Icon icon={deltaPositive ? TradeArrowTrendUp : TradeArrowTrendDown} size="xsm" color="inherit" />}
              label={deltaLabel}
            />
          </HStack>

          {!isCompact && (activeCount !== undefined || updatedAgo) && (
            <Text type="supporting" color="secondary" textWrap="pretty">
              {activeCount !== undefined ? `${activeCount} active teachers` : ''}
              {activeCount !== undefined && updatedAgo ? ' · ' : ''}
              {updatedAgo ? `Updated ${updatedAgo}` : ''}
            </Text>
          )}
        </VStack>
      </MediaTheme>
    </Card>
  );
}

/** C07 Icon action row: 3–4 equal action tiles under a card, member, or case. */
export interface IconActionItem {
  key: string;
  label: string;
  icon: IconType;
  href?: string;
  onClick?: () => void;
}

export function IconActionRow({
  items,
  moreItems,
}: {
  items: IconActionItem[];
  moreItems?: DropdownMenuOption[];
}) {
  return (
    <Grid columns={{minWidth: 72, max: 4}} gap={2}>
      {items.map((item) => (
        <ClickableCard
          key={item.key}
          variant="action-tile"
          padding={2}
          label={item.label}
          href={item.href}
          onClick={item.onClick}
        >
          <VStack gap={1.5} hAlign="center" vAlign="center" height="100%">
            <Icon icon={item.icon} size="lg" color="accent" />
            <Text size="xsm" weight="medium" color="primary" textWrap="nowrap">{item.label}</Text>
          </VStack>
        </ClickableCard>
      ))}
      {moreItems && moreItems.length > 0 && (
        <Card variant="action-tile" padding={2}>
          <VStack gap={1} hAlign="center" vAlign="center" height="100%">
            <MoreMenu
              items={moreItems}
              label="More options"
              presentation="bottom-sheet"
              variant="ghost"
              size="md"
              icon={<Icon icon={BasicMore} size="lg" color="accent" />}
            />
            <Text size="xsm" weight="medium" color="primary" textWrap="nowrap">More</Text>
          </VStack>
        </Card>
      )}
    </Grid>
  );
}

/** C19 Search field: pill-shaped 44px muted search bar. */
export function SearchField({
  label,
  placeholder,
  value,
  onChange,
}: {
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <TextInput
      label={label}
      isLabelHidden
      size="lg"
      type="search"
      startIcon="search"
      placeholder={placeholder}
      value={value}
      onChange={onChange}
      hasClear
      enterKeyHint="search"
      autoCapitalize="none"
    />
  );
}

/** C18 Horizontally scrolling filter chips with optional trailing Filters button and removable active chips. */
export interface FilterChipOption {
  value: string;
  label: string;
  count?: number;
}

export function FilterChips({
  label,
  options,
  value,
  onChange,
  onOpenFilters,
  hasActiveFilters = false,
  activeRemovable,
}: {
  label: string;
  options: readonly FilterChipOption[];
  value: string;
  onChange: (value: string) => void;
  onOpenFilters?: () => void;
  hasActiveFilters?: boolean;
  activeRemovable?: {key: string; label: string; onRemove: () => void}[];
}) {
  return (
    <VStack gap={2}>
      <HStack gap={2} vAlign="center">
        <StackItem size="fill">
          <Carousel hasButtons={false} hasSnap gap={2} label={label}>
            {options.map((opt) => {
              const chipText = opt.count !== undefined ? `${opt.label} ${opt.count}` : opt.label;
              return (
                <ToggleButton
                  key={opt.value}
                  size="sm"
                  label={chipText}
                  isPressed={value === opt.value}
                  onPressedChange={() => onChange(opt.value)}
                />
              );
            })}
          </Carousel>
        </StackItem>
        {onOpenFilters && (
          <HStack gap={0.5} vAlign="start">
            <IconButton
              label={hasActiveFilters ? 'Filters (active)' : 'Filters'}
              tooltip="Filters"
              variant="secondary"
              size="md"
              icon={<Icon icon={TradeFilters2} />}
              onClick={onOpenFilters}
            />
            {hasActiveFilters && <StatusDot variant="accent" label="Filters active" />}
          </HStack>
        )}
      </HStack>
      {activeRemovable && activeRemovable.length > 0 && (
        <HStack gap={1.5} wrap="wrap" vAlign="center">
          {activeRemovable.map((chip) => (
            <Token
              key={chip.key}
              size="sm"
              color="blue"
              label={chip.label}
              onRemove={chip.onRemove}
            />
          ))}
        </HStack>
      )}
    </VStack>
  );
}

/** C18 + C22 Filters bottom sheet with RadioList sections and pinned result count CTA. */
export interface FilterSection {
  key: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: {value: string; label: string; icon?: IconType}[];
}

export function FiltersSheet({
  isOpen,
  onClose,
  sections,
  resultCount,
  onReset,
  hasActiveFilters = false,
}: {
  isOpen: boolean;
  onClose: () => void;
  sections: FilterSection[];
  resultCount: number;
  onReset?: () => void;
  hasActiveFilters?: boolean;
}) {
  const {isPhone, isVeryNarrow} = useMobileLayout();
  const pad = isVeryNarrow ? 3 : 4;

  const content = (
    <VStack gap={5}>
      {sections.map((sec) => (
        <VStack key={sec.key} gap={2}>
          <Text weight="semibold">{sec.label}</Text>
          <Card variant="group" padding={2}>
            <RadioList label={sec.label} isLabelHidden value={sec.value} onChange={sec.onChange}>
              {sec.options.map((o) => (
                <RadioListItem
                  key={o.value}
                  value={o.value}
                  label={o.label}
                  startContent={o.icon ? <Icon icon={o.icon} size="sm" color="secondary" /> : undefined}
                />
              ))}
            </RadioList>
          </Card>
        </VStack>
      ))}
    </VStack>
  );

  if (isPhone) {
    return (
      <BottomSheet isOpen={isOpen} onOpenChange={(o) => !o && onClose()} label="Filters" purpose="info" height="hug" padding={0}>
        <Layout
          height="auto"
          header={
            <HStack gap={2} vAlign="center" hAlign="between" paddingInline={pad} paddingBlock={3}>
              <HStack width={92} hAlign="start">
                <Button label="Done" variant="ghost" size="md" onClick={onClose} />
              </HStack>
              <StackItem size="fill">
                <Heading level={2} justify="center">Filters</Heading>
              </StackItem>
              <HStack width={92} hAlign="end">
                {hasActiveFilters && onReset ? (
                  <Button label="Reset" variant="ghost" size="md" onClick={onReset} />
                ) : null}
              </HStack>
            </HStack>
          }
          content={<LayoutContent padding={pad}>{content}</LayoutContent>}
          footer={
            <LayoutFooter hasDivider padding={pad}>
              <VStack width="100%" hAlign="stretch">
                <Button
                  label={`Show ${resultCount} result${resultCount === 1 ? '' : 's'}`}
                  variant="primary"
                  size="lg"
                  width="full"
                  onClick={onClose}
                />
              </VStack>
            </LayoutFooter>
          }
        />
      </BottomSheet>
    );
  }

  return (
    <Dialog isOpen={isOpen} onOpenChange={(o) => !o && onClose()} purpose="info" width={440}>
      <Layout
        header={<DialogHeader title="Filters" onOpenChange={(o) => !o && onClose()} hasDivider />}
        content={<LayoutContent>{content}</LayoutContent>}
        footer={
          <LayoutFooter hasDivider>
            <HStack gap={2} hAlign="between">
              {hasActiveFilters && onReset ? <Button label="Reset" variant="ghost" onClick={onReset} /> : <Text aria-hidden="true"> </Text>}
              <Button label={`Show ${resultCount} result${resultCount === 1 ? '' : 's'}`} variant="primary" onClick={onClose} />
            </HStack>
          </LayoutFooter>
        }
      />
    </Dialog>
  );
}

/** C21 Sticky action bar (glass surface sitting above the tab bar or bottom of a form). */
export function StickyActions({
  primary,
  secondary,
}: {
  primary: ReactNode;
  secondary?: ReactNode;
}) {
  const reducedTransparency = useReducedTransparency();
  const {isVeryNarrow} = useMobileLayout();
  return (
    <Card variant={reducedTransparency ? 'sticky-glass-solid' : 'sticky-glass'} padding={isVeryNarrow ? 3 : 4} width="100%">
      {secondary ? (
        <Grid columns={{minWidth: 136, max: 2}} gap={2} width="100%">
          {secondary}
          {primary}
        </Grid>
      ) : (
        <VStack width="100%" hAlign="stretch">
          {primary}
        </VStack>
      )}
    </Card>
  );
}

/** C24 Success state view (used after Pay dues, Record payment, Submit case, Disburse, Handover). */
export interface SuccessStateProps {
  title: string;
  subtitle?: string;
  timestamp?: string;
  reference?: string;
  shareText?: string;
  doneLabel?: string;
  secondaryLabel?: string;
  secondaryHref?: string;
  onSecondary?: () => void;
  onDone: () => void;
}

export function SuccessState({
  title,
  subtitle,
  timestamp,
  reference,
  shareText,
  doneLabel = 'Done',
  secondaryLabel,
  secondaryHref,
  onSecondary,
  onDone,
}: SuccessStateProps) {
  const copyRef = async () => {
    if (!reference) return;
    try {
      await navigator.clipboard.writeText(reference);
      toast({text: 'UTR copied', tone: 'info', uniqueId: `copy-${reference}`});
    } catch {
      toast({text: `Reference: ${reference}`, tone: 'info', uniqueId: `copy-${reference}`});
    }
  };

  const shareReceipt = async () => {
    const text = shareText ?? `${title}${subtitle ? ` · ${subtitle}` : ''}${reference ? ` · Ref ${reference}` : ''}`;
    if (typeof navigator !== 'undefined' && 'share' in navigator && typeof navigator.share === 'function') {
      try {
        await navigator.share({title, text});
        return;
      } catch {
        // user cancelled or unavailable — fall back to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      toast({text: 'Receipt copied to clipboard', tone: 'info', uniqueId: 'share-receipt'});
    } catch {
      toast({text, tone: 'info', uniqueId: 'share-receipt'});
    }
  };

  return (
    <VStack gap={5} hAlign="center" paddingBlock={3} aria-live="polite">
      <IconPlate icon={BasicCheckCircle} tone="success" shape="circle" size={72} />
      <VStack gap={1} hAlign="center">
        <Heading level={2} type="display-2" textWrap="balance">{title}</Heading>
        {subtitle && <Text type="supporting" color="secondary" justify="center" textWrap="pretty">{subtitle}</Text>}
        {timestamp && <Text size="xsm" color="secondary" justify="center">{timestamp}</Text>}
      </VStack>
      {reference && (
        <Card variant="muted" padding={3} width="100%">
          <HStack gap={2} vAlign="center" hAlign="between">
            <VStack gap={0}>
              <Text size="xsm" color="secondary">Reference / UTR</Text>
              <Text type="code" hasTabularNumbers>{reference}</Text>
            </VStack>
            <IconButton
              label="Copy reference"
              tooltip="Copy UTR"
              variant="ghost"
              size="md"
              icon={<Icon icon={BasicCopy} />}
              onClick={copyRef}
            />
          </HStack>
        </Card>
      )}
      <VStack gap={2} width="100%" hAlign="stretch">
        <Button label={doneLabel} variant="primary" size="lg" width="full" onClick={onDone} />
        {secondaryLabel && (secondaryHref || onSecondary) ? (
          <Button
            label={secondaryLabel}
            variant="secondary"
            size="lg"
            width="full"
            href={secondaryHref}
            onClick={() => {
              onSecondary?.();
              onDone();
            }}
          />
        ) : shareText ? (
          <Button
            label="Share receipt"
            variant="secondary"
            size="lg"
            width="full"
            icon={<Icon icon={BasicShare1} />}
            onClick={shareReceipt}
          />
        ) : null}
      </VStack>
    </VStack>
  );
}

/** C14 Two-step Poll Card (RadioList + Cast vote; neutral options, admin-only results). */
const VOTE_LABELS: Record<Vote, string> = {
  yes: 'Yes, support',
  no: 'No',
  na: 'Not applicable (abstain)',
};

const VOTE_SHORT: Record<Vote, string> = {
  yes: 'Yes',
  no: 'No',
  na: 'N/A',
};

export function PollCard({
  c,
  applicant,
  me,
  isActiveMember,
  activeAfter = 3,
  eligibleCount,
  showHeader = true,
}: {
  c: Case;
  applicant?: Member;
  me: Member;
  isActiveMember: boolean;
  activeAfter?: number;
  eligibleCount?: number;
  showHeader?: boolean;
}) {
  const p = lastPoll(c);
  const myVote = p ? p.votes[me.id] : undefined;
  const [choice, setChoice] = useState<Vote | ''>(myVote ?? '');
  const [editing, setEditing] = useState(!myVote);

  useEffect(() => {
    setChoice(myVote ?? '');
    setEditing(!myVote);
  }, [c.id, myVote]);

  if (!p) return null;

  const isOwn = c.memberId === me.id;
  const isOpen = new Date().toISOString() < p.endsAt;
  const canVote = isActiveMember && !isOwn && isOpen;
  const showResults = canViewPollResults(me.role);
  const t = showResults ? (p.result ?? tally(p)) : undefined;
  const counted = t ? t.yes + t.no : 0;
  const totalVotes = t ? counted + t.na : 0;
  const yesPct = t && counted ? Math.round((t.yes / counted) * 100) : 0;
  const turnoutPct = eligibleCount && eligibleCount > 0 ? Math.min(100, Math.round((totalVotes / eligibleCount) * 100)) : 0;

  const cast = () => {
    if (!choice || !canVote) return;
    const ok = act(
      {type: 'vote', caseId: c.id, vote: choice},
      {
        text: myVote ? `Vote updated to ${VOTE_SHORT[choice]}` : `Vote recorded (${VOTE_SHORT[choice]})`,
        tone: 'success',
        uniqueId: `vote-${c.id}`,
      },
    );
    if (ok) setEditing(false);
  };

  return (
    <Card variant="group" padding={4}>
      <VStack gap={3}>
        {showHeader && (
          <List>
            <ListItem
              href={`#/cases/${c.id}`}
              startContent={
                <Avatar
                  src={photo(CATEGORY_PHOTO[c.category])}
                  name={c.title}
                  shape="rounded"
                  size="md"
                  tooltip={false}
                />
              }
              label={<Text weight="semibold" textWrap="pretty">{c.title}</Text>}
              description={
                <Text type="supporting" color="secondary" hasTabularNumbers>
                  #{c.no} · {inr(c.amount)}{applicant ? ` · ${applicant.name}` : ''}
                </Text>
              }
              endContent={<Icon icon={TradeChevronRight} size="sm" color="secondary" />}
            />
          </List>
        )}

        {isOwn ? (
          <Text type="supporting" color="secondary">
            You cannot vote on your own case. Voting closes {date(p.endsAt)}.
          </Text>
        ) : !isActiveMember ? (
          <Banner
            status="info"
            title="Only active members can vote"
            description={`Members become active after ${activeAfter} continuous month${activeAfter === 1 ? '' : 's'} paid.`}
            endContent={<Link href="#/me">Your membership</Link>}
          />
        ) : !isOpen ? (
          <Text type="supporting" color="secondary">
            Voting has ended. Results are visible to admins only.
          </Text>
        ) : myVote && !editing ? (
          <HStack gap={2} vAlign="center" hAlign="between" wrap="wrap">
            <HStack gap={1.5} vAlign="center">
              <Icon icon={BasicCheckCircle} size="md" color="success" />
              <Text weight="semibold" color="success">
                You voted {VOTE_SHORT[myVote]}
              </Text>
            </HStack>
            <Button
              label="Change"
              variant="section-link"
              size="md"
              onClick={() => {
                setChoice(myVote);
                setEditing(true);
              }}
            />
          </HStack>
        ) : (
          <VStack gap={3}>
            <Text weight="semibold">Should the fund support this case?</Text>
            <RadioList
              label="Your vote"
              isLabelHidden
              value={choice}
              onChange={(val) => setChoice(val as Vote)}
            >
              <RadioListItem value="yes" label={VOTE_LABELS.yes} />
              <RadioListItem value="no" label={VOTE_LABELS.no} />
              <RadioListItem value="na" label={VOTE_LABELS.na} />
            </RadioList>
            <Button
              label={myVote ? 'Update vote' : 'Cast vote'}
              variant="primary"
              size="lg"
              width="full"
              isDisabled={!choice || choice === myVote}
              onClick={cast}
            />
            <HStack gap={1.5} vAlign="center">
              <Icon icon={AccountClock} size="xsm" color="secondary" />
              <Text size="xsm" color="secondary" textWrap="pretty">
                Closes {date(p.endsAt)} · You can change your vote until the poll closes.
              </Text>
            </HStack>
          </VStack>
        )}

        {showResults && t && (
          <VStack gap={2} paddingBlockStart={1}>
            <Divider />
            <HStack gap={2} vAlign="center" hAlign="between" wrap="wrap">
              <Text type="supporting" weight="semibold" hasTabularNumbers>
                {yesPct}% Yes · {t.yes} yes, {t.no} no, {t.na} N/A
              </Text>
              {eligibleCount !== undefined && (
                <Text size="xsm" color="secondary" hasTabularNumbers>
                  {turnoutPct}% turnout ({totalVotes}/{eligibleCount})
                </Text>
              )}
            </HStack>
            <ProgressBar
              label="Yes share of Yes + No votes"
              isLabelHidden
              value={yesPct}
              max={100}
              variant={yesPct > 50 ? 'success' : 'neutral'}
              marks={[{value: 50, label: 'Pass line'}]}
            />
            <HStack gap={1} vAlign="center">
              <Icon icon={AccountLock} size="xsm" color="secondary" />
              <Text size="xsm" color="secondary">Visible to admins</Text>
            </HStack>
          </VStack>
        )}
      </VStack>
    </Card>
  );
}

/* ---------- adaptive sheet: C22 bottom sheet on phones, dialog elsewhere ---------- */

export function ActionSheet({
  isOpen,
  onClose,
  title,
  subtitle,
  submitLabel,
  cancelLabel = 'Cancel',
  isDanger,
  isSubmitDisabled,
  purpose = 'form',
  width = 480,
  bottomSheetHeight = 'hug',
  errorMessage,
  review,
  success,
  keepOpenOnSuccess = false,
  onSubmit,
  children,
}: {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  submitLabel: string;
  cancelLabel?: string;
  isDanger?: boolean;
  isSubmitDisabled?: boolean;
  purpose?: DialogPurpose;
  width?: number | string;
  bottomSheetHeight?: 'hug' | 'capped' | 'tall';
  errorMessage?: string;
  review?: ReactNode;
  success?: SuccessStateProps | null;
  keepOpenOnSuccess?: boolean;
  onSubmit: () => boolean | Promise<boolean>;
  children: ReactNode;
}) {
  const {isPhone, isVeryNarrow} = useMobileLayout();
  const [busy, setBusy] = useState(false);
  const formId = useId();
  const pad = isVeryNarrow ? 3 : 4;

  const submit = async (e?: FormEvent) => {
    e?.preventDefault();
    if (busy || isSubmitDisabled) return;
    setBusy(true);
    try {
      const ok = await onSubmit();
      if (ok && !keepOpenOnSuccess) onClose();
    } finally {
      setBusy(false);
    }
  };
  const change = (open: boolean) => { if (!open && !busy) onClose(); };
  const body = (
    <VStack gap={4}>
      {review}
      {errorMessage && <Banner status="error" title={errorMessage} />}
      {children}
    </VStack>
  );

  if (isPhone) {
    return (
      <BottomSheet
        isOpen={isOpen}
        onOpenChange={change}
        label={title}
        purpose={success ? 'info' : purpose}
        height={bottomSheetHeight}
        padding={0}
      >
        {success ? (
          <VStack padding={pad}>
            <SuccessState {...success} />
          </VStack>
        ) : (
          <Layout
            height="auto"
            header={
              <VStack gap={0.5} paddingInline={pad} paddingBlockStart={2} paddingBlockEnd={3}>
                <HStack gap={2} vAlign="center" hAlign="between">
                  <HStack width={92} hAlign="start">
                    <Button
                      label={cancelLabel}
                      variant="ghost"
                      size="md"
                      onClick={onClose}
                      isDisabled={busy}
                    />
                  </HStack>
                  <StackItem size="fill">
                    <Heading level={2} justify="center" textWrap="balance">{title}</Heading>
                  </StackItem>
                  <HStack width={92} hAlign="end" aria-hidden="true" />
                </HStack>
                {subtitle && (
                  <Text size="xsm" color="secondary" justify="center" textWrap="pretty">
                    {subtitle}
                  </Text>
                )}
              </VStack>
            }
            content={
              <LayoutContent padding={pad}>
                <form id={formId} onSubmit={submit} noValidate>
                  {body}
                </form>
              </LayoutContent>
            }
            footer={
              <LayoutFooter hasDivider padding={pad}>
                <VStack width="100%" hAlign="stretch">
                  <Button
                    label={submitLabel}
                    variant={isDanger ? 'destructive' : 'primary'}
                    size="lg"
                    width="full"
                    type="button"
                    onClick={() => { void submit(); }}
                    isLoading={busy}
                    isDisabled={isSubmitDisabled}
                  />
                </VStack>
              </LayoutFooter>
            }
          />
        )}
      </BottomSheet>
    );
  }
  return (
    <Dialog isOpen={isOpen} onOpenChange={change} purpose={success ? 'info' : purpose} width={width}>
      {success ? (
        <Layout content={<LayoutContent><SuccessState {...success} /></LayoutContent>} />
      ) : (
        <Layout
          header={
            <DialogHeader
              title={title}
              subtitle={subtitle}
              onOpenChange={busy ? undefined : change}
              hasDivider
            />
          }
          content={
            <LayoutContent>
              <form id={formId} onSubmit={submit} noValidate>
                {body}
              </form>
            </LayoutContent>
          }
          footer={
            <LayoutFooter hasDivider>
              <HStack gap={2} hAlign="end" wrap="wrap">
                <Button label={cancelLabel} variant="secondary" onClick={onClose} isDisabled={busy} />
                <Button
                  label={submitLabel}
                  variant={isDanger ? 'destructive' : 'primary'}
                  type="submit"
                  form={formId}
                  isLoading={busy}
                  isDisabled={isSubmitDisabled}
                />
              </HStack>
            </LayoutFooter>
          }
        />
      )}
    </Dialog>
  );
}

/* ---------- documents ---------- */

async function shrink(f: File) {
  // shortcut: photos are kept as small JPEG data URLs in localStorage; upload to object storage in production.
  try {
    const b = await createImageBitmap(f);
    const s = Math.min(1, 640 / Math.max(b.width, b.height));
    const c = document.createElement('canvas');
    c.width = Math.round(b.width * s);
    c.height = Math.round(b.height * s);
    c.getContext('2d')!.drawImage(b, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.7);
  } catch {
    return undefined;
  }
}

export const toDocs = (files: File[], kind: Doc['kind'], by: string): Promise<Doc[]> =>
  Promise.all(files.map(async (f) => ({
    id: uid(), name: f.name, kind, by, at: new Date().toISOString(), img: f.type.startsWith('image/') ? await shrink(f) : undefined,
  })));

export const asFiles = (v: File | File[] | null) => (v == null ? [] : Array.isArray(v) ? v : [v]);

export interface DocCaseContext {
  no: number;
  title: string;
  beneficiary: string;
  relation: string;
  amount: number;
  category: Category;
  applicantName?: string;
  applicantSchool?: string;
  applicantDistrict?: string;
}

export function DocGallery({
  docs,
  caseRef,
  viewerName,
}: {
  docs: Doc[];
  caseRef?: DocCaseContext;
  viewerName?: string;
}) {
  const images = docs.filter((d) => Boolean(d.img));
  const files = docs.filter((d) => !d.img);
  const orderedDocs = [...images, ...files];
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  if (!docs.length) return <Text color="secondary">No documents attached yet.</Text>;

  return (
    <VStack gap={3}>
      {images.length > 0 && (
        <VStack gap={2}>
          <HStack gap={2} vAlign="center" wrap="wrap">
            <Icon icon={BasicImage} size="sm" color="secondary" />
            <Text type="supporting" color="secondary">
              Photos ({images.length}) · Tap to inspect in protected view-only mode
            </Text>
          </HStack>
          <HStack gap={3} wrap="wrap">
            {images.map((d, i) => (
              <Thumbnail
                key={d.id}
                src={d.img}
                alt={`${DOC_KIND[d.kind]}: ${d.name}`}
                label={`${DOC_KIND[d.kind]} · ${date(d.at)}`}
                onClick={() => setOpenIndex(i)}
              />
            ))}
          </HStack>
        </VStack>
      )}
      {files.length > 0 && (
        <Card padding={0} variant="muted">
          <List hasDividers>
            {files.map((d, i) => (
              <ListItem
                key={d.id}
                label={<Text weight="medium">{d.name}</Text>}
                description={`${DOC_KIND[d.kind]} · ${date(d.at)} · Protected view-only`}
                startContent={<Icon icon={CommunityFileText} color="accent" />}
                endContent={
                  <Token
                    size="sm"
                    color="blue"
                    icon={<Icon icon={AccountEyeOpen} size="xsm" color="inherit" />}
                    label="View"
                  />
                }
                onClick={() => setOpenIndex(images.length + i)}
              />
            ))}
          </List>
        </Card>
      )}
      <SecureDocViewer
        docs={orderedDocs}
        index={openIndex}
        onChangeIndex={setOpenIndex}
        caseRef={caseRef}
        viewerName={viewerName ?? 'PRTU Member'}
      />
    </VStack>
  );
}

function drawWatermarkGrid(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  stamp: string,
  color: string,
) {
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.rotate((-24 * Math.PI) / 180);
  ctx.font = '600 18px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  for (let y = -h; y <= h; y += 110) {
    for (let x = -w; x <= w; x += 360) {
      ctx.fillText(stamp, x + ((y / 110) % 2 === 0 ? 0 : 180), y);
    }
  }
  ctx.restore();
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
) {
  const words = text.split(/\s+/);
  let line = '';
  let cy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, cy);
      line = word;
      cy += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, cy);
  return cy + lineHeight;
}

function SecureDocViewer({
  docs,
  index,
  onChangeIndex,
  caseRef,
  viewerName,
}: {
  docs: Doc[];
  index: number | null;
  onChangeIndex: (next: number | null) => void;
  caseRef?: DocCaseContext;
  viewerName: string;
}) {
  const isOpen = index !== null && Boolean(docs[index]);
  const doc = index !== null ? docs[index] : undefined;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [shield, setShield] = useState<'none' | 'blur' | 'capture'>('none');
  const {token, mode} = useTheme();
  const {isPhone, isVeryNarrow} = useMobileLayout();

  useEffect(() => {
    setZoom(1);
    setShield('none');
  }, [index, isOpen]);

  // Active view-only privacy shield: blocks print/save/copy/PrintScreen shortcuts and
  // immediately obscures the document whenever window focus leaves (e.g. Snipping Tool / task switcher).
  useEffect(() => {
    if (!isOpen) return;

    const triggerCaptureShield = () => {
      setShield('capture');
      toast({
        title: 'Protected view-only document',
        text: 'Screenshots, printing, copying, and saving are restricted for member privacy.',
        tone: 'warning',
        uniqueId: 'doc-protect',
      });
    };

    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      const mod = e.ctrlKey || e.metaKey;
      const isPrintScreen = e.key === 'PrintScreen' || e.code === 'PrintScreen';
      const isMacShot = e.metaKey && e.shiftKey && (k === '3' || k === '4' || k === '5');
      const isWinSnip = e.metaKey && e.shiftKey && k === 's';
      const isRestrictedCombo = mod && (k === 'p' || k === 's' || k === 'c' || (e.shiftKey && k === 's'));

      if (isPrintScreen || isMacShot || isWinSnip || isRestrictedCombo) {
        e.preventDefault();
        e.stopPropagation();
        if (isPrintScreen && navigator.clipboard?.writeText) {
          navigator.clipboard.writeText('').catch(() => {});
        }
        triggerCaptureShield();
      }
    };

    const onBlur = () => setShield((s) => (s === 'capture' ? 'capture' : 'blur'));
    const onVisibility = () => {
      if (document.visibilityState !== 'visible') setShield('blur');
    };
    const onBeforePrint = () => triggerCaptureShield();

    window.addEventListener('keydown', onKey, true);
    window.addEventListener('keyup', onKey, true);
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('beforeprint', onBeforePrint);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('keyup', onKey, true);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('beforeprint', onBeforePrint);
    };
  }, [isOpen]);

  // Render photo or verified document sheet onto non-exportable canvas with baked watermark
  useEffect(() => {
    if (!isOpen || !doc || shield !== 'none') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 960;
    const H = 600;
    const bgSurface = token('--color-background-card');
    const bgMuted = token('--color-background-muted');
    const inkPrimary = token('--color-text-primary');
    const inkSecondary = token('--color-text-secondary');
    const accent = token('--color-accent');
    const success = token('--color-success');
    const border = token('--color-border-emphasized');
    const watermarkColor = mode === 'dark' ? 'rgba(255, 255, 255, 0.14)' : 'rgba(24, 24, 48, 0.10)';
    const stamp = `VIEW ONLY · ${viewerName.toUpperCase()} · PRTU WELFARE`;

    let cancelled = false;

    if (doc.img) {
      const image = new Image();
      image.crossOrigin = 'anonymous';
      image.onload = () => {
        if (cancelled) return;
        ctx.fillStyle = bgMuted;
        ctx.fillRect(0, 0, W, H);
        const scale = Math.min(W / image.width, H / image.height) * zoom;
        const dw = image.width * scale;
        const dh = image.height * scale;
        ctx.drawImage(image, (W - dw) / 2, (H - dh) / 2, dw, dh);
        drawWatermarkGrid(ctx, W, H, stamp, 'rgba(255, 255, 255, 0.24)');
      };
      image.src = doc.img;
    } else {
      // Structured verified document preview rendered on canvas (non-selectable, non-exportable)
      ctx.fillStyle = bgMuted;
      ctx.fillRect(0, 0, W, H);

      // Document sheet frame
      const sx = 48;
      const sy = 28;
      const sw = W - 96;
      const sh = H - 56;
      ctx.fillStyle = bgSurface;
      ctx.fillRect(sx, sy, sw, sh);
      ctx.strokeStyle = border;
      ctx.lineWidth = 2;
      ctx.strokeRect(sx, sy, sw, sh);

      // Top official accent band
      ctx.fillStyle = accent;
      ctx.fillRect(sx, sy, sw, 10);

      // Header block
      ctx.fillStyle = accent;
      ctx.font = '700 13px system-ui, -apple-system, sans-serif';
      ctx.fillText('PRTU TEACHERS’ WELFARE FUND · PROTECTED VERIFICATION COPY', sx + 36, sy + 46);

      ctx.fillStyle = inkPrimary;
      ctx.font = '700 24px system-ui, -apple-system, sans-serif';
      ctx.fillText(doc.name, sx + 36, sy + 82);

      ctx.fillStyle = inkSecondary;
      ctx.font = '500 14px system-ui, -apple-system, sans-serif';
      ctx.fillText(
        `${DOC_KIND[doc.kind]}  ·  Uploaded ${date(doc.at)}  ·  Document ID ${doc.id.toUpperCase()}`,
        sx + 36,
        sy + 108,
      );

      // Verified pill
      ctx.fillStyle = success;
      ctx.font = '700 13px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('● VIEW-ONLY VERIFIED', sx + sw - 36, sy + 46);
      ctx.textAlign = 'left';

      // Horizontal divider
      ctx.strokeStyle = border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sx + 36, sy + 130);
      ctx.lineTo(sx + sw - 36, sy + 130);
      ctx.stroke();

      // Metadata grid
      const rows: [string, string][] = caseRef
        ? [
            ['Case Reference', `#${caseRef.no} — ${caseRef.title}`],
            ['Category & Support Ask', `${CATEGORY_LABEL[caseRef.category]} · ${inr(caseRef.amount)}`],
            ['Beneficiary', `${caseRef.beneficiary} (${caseRef.relation})`],
            [
              'Applicant',
              [caseRef.applicantName, caseRef.applicantSchool, caseRef.applicantDistrict].filter(Boolean).join(' · ') || 'PRTU Member',
            ],
          ]
        : [
            ['Attachment Type', DOC_KIND[doc.kind]],
            ['Uploaded On', date(doc.at)],
          ];

      let y = sy + 166;
      for (const [label, val] of rows) {
        ctx.fillStyle = inkSecondary;
        ctx.font = '600 12px system-ui, -apple-system, sans-serif';
        ctx.fillText(label.toUpperCase(), sx + 36, y);
        ctx.fillStyle = inkPrimary;
        ctx.font = '600 16px system-ui, -apple-system, sans-serif';
        y = drawWrappedText(ctx, val, sx + 240, y, sw - 280, 22) + 14;
      }

      // Attestation summary box
      const boxY = Math.max(y + 8, sy + 350);
      ctx.fillStyle = bgMuted;
      ctx.fillRect(sx + 36, boxY, sw - 72, 112);
      ctx.strokeStyle = border;
      ctx.strokeRect(sx + 36, boxY, sw - 72, 112);

      ctx.fillStyle = inkPrimary;
      ctx.font = '700 14px system-ui, -apple-system, sans-serif';
      ctx.fillText('Document Verification Summary', sx + 56, boxY + 30);

      ctx.fillStyle = inkSecondary;
      ctx.font = '400 14px system-ui, -apple-system, sans-serif';
      drawWrappedText(
        ctx,
        `Submitted to PRTU Welfare Committee for confidential member review. This file is streamed in view-only mode for ${viewerName} and watermarked to protect personal medical and family privacy under DPDP guidelines.`,
        sx + 56,
        boxY + 56,
        sw - 112,
        20,
      );

      // Footer line
      ctx.fillStyle = inkSecondary;
      ctx.font = '500 12px system-ui, -apple-system, sans-serif';
      ctx.fillText(`Viewed by ${viewerName} · ${date(new Date().toISOString())}`, sx + 36, sy + sh - 22);
      ctx.textAlign = 'right';
      ctx.fillText('CONFIDENTIAL · DO NOT CAPTURE OR REDISTRIBUTE', sx + sw - 36, sy + sh - 22);
      ctx.textAlign = 'left';

      drawWatermarkGrid(ctx, W, H, stamp, watermarkColor);
    }

    return () => {
      cancelled = true;
    };
  }, [isOpen, doc, zoom, shield, caseRef, viewerName, token, mode]);

  if (!doc || index === null) return null;

  const hasPrev = index > 0;
  const hasNext = index < docs.length - 1;

  const docSurface = (
    <Card
      variant="protected-surface"
      padding={2}
      onContextMenu={(e) => e.preventDefault()}
      onCopy={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
    >
      {shield !== 'none' ? (
        <Center minHeight={isPhone ? 240 : 360} padding={isPhone ? 4 : 6}>
          <VStack gap={3} hAlign="center" maxWidth={420}>
            <Icon icon={AccountLock} size="lg" color="warning" />
            <Heading level={3} textWrap="balance">
              {shield === 'capture' ? 'Capture attempt blocked' : 'Protected view paused'}
            </Heading>
            <Text color="secondary" justify="center" textWrap="pretty">
              {shield === 'capture'
                ? 'Screenshots, printing, and saving are restricted in view-only mode to protect member privacy.'
                : 'The document was automatically hidden when window focus left this tab.'}
            </Text>
            <Button
              label="Resume viewing"
              variant="primary"
              size={isPhone ? 'md' : 'sm'}
              onClick={() => setShield('none')}
            />
          </VStack>
        </Center>
      ) : (
        <AspectRatio ratio={16 / 10} fit="contain">
          <canvas
            ref={canvasRef}
            width={960}
            height={600}
            role="img"
            aria-label={`Protected view-only preview of ${doc.name}`}
            onContextMenu={(e) => e.preventDefault()}
          />
        </AspectRatio>
      )}
    </Card>
  );

  if (isPhone) {
    return (
      <BottomSheet
        isOpen={isOpen}
        onOpenChange={(o) => !o && onChangeIndex(null)}
        label={doc.name}
        purpose="info"
        height="tall"
        padding={isVeryNarrow ? 3 : 4}
      >
        <VStack gap={3}>
          <HStack gap={2} vAlign="start">
            <StackItem size="fill">
              <VStack gap={1}>
                <HStack gap={2} vAlign="center" wrap="wrap">
                  <Heading level={2} textWrap="balance">{doc.name}</Heading>
                  <Token
                    size="sm"
                    color="gray"
                    icon={<Icon icon={AccountLock} size="xsm" color="inherit" />}
                    label="View only"
                  />
                </HStack>
                <Text type="supporting" color="secondary">
                  {DOC_KIND[doc.kind]} · {date(doc.at)} · {index + 1} of {docs.length}
                </Text>
              </VStack>
            </StackItem>
            <IconButton
              icon={<Icon icon={BasicClose} />}
              label="Close document"
              variant="ghost"
              size="md"
              onClick={() => onChangeIndex(null)}
            />
          </HStack>
          <Divider isFullBleed />
          {docSurface}
          {doc.img && shield === 'none' && (
            <HStack gap={2} vAlign="center" hAlign="center">
              <Button
                label="Zoom out"
                variant="secondary"
                size="sm"
                icon={<Icon icon={TradeSearchZoomOut} />}
                isDisabled={zoom <= 1}
                onClick={() => setZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))))}
              />
              <Text type="supporting" color="secondary" hasTabularNumbers>{Math.round(zoom * 100)}%</Text>
              <Button
                label="Zoom in"
                variant="secondary"
                size="sm"
                icon={<Icon icon={TradeSearchZoomIn} />}
                isDisabled={zoom >= 2}
                onClick={() => setZoom((z) => Math.min(2, Number((z + 0.25).toFixed(2))))}
              />
            </HStack>
          )}
          <Divider isFullBleed />
          <VStack gap={2} hAlign="stretch">
            {docs.length > 1 && (
              <Grid columns={2} gap={2}>
                <Button
                  label="Previous"
                  variant="secondary"
                  size="lg"
                  width="full"
                  icon={<Icon icon={TradeChevronLeft} />}
                  isDisabled={!hasPrev}
                  onClick={() => hasPrev && onChangeIndex(index - 1)}
                />
                <Button
                  label="Next"
                  variant="secondary"
                  size="lg"
                  width="full"
                  endContent={<Icon icon={TradeChevronRight} size="sm" />}
                  isDisabled={!hasNext}
                  onClick={() => hasNext && onChangeIndex(index + 1)}
                />
              </Grid>
            )}
            <Button label="Done" variant="primary" size="lg" width="full" onClick={() => onChangeIndex(null)} />
          </VStack>
        </VStack>
      </BottomSheet>
    );
  }

  return (
    <Dialog
      isOpen={isOpen}
      onOpenChange={(o) => !o && onChangeIndex(null)}
      purpose="info"
      width={780}
      maxHeight="90dvh"
    >
      <Layout
        header={
          <DialogHeader
            title={doc.name}
            subtitle={`${DOC_KIND[doc.kind]} · ${date(doc.at)} · ${index + 1} of ${docs.length}`}
            endContent={
              <Token
                size="sm"
                color="gray"
                icon={<Icon icon={AccountLock} size="xsm" color="inherit" />}
                label="View only"
              />
            }
            onOpenChange={(o) => !o && onChangeIndex(null)}
            hasDivider
          />
        }
        content={
          <LayoutContent>
            {docSurface}
          </LayoutContent>
        }
        footer={
          <LayoutFooter hasDivider>
            <HStack gap={2} vAlign="center" hAlign="between" wrap="wrap">
              <HStack gap={2} vAlign="center" wrap="wrap">
                {docs.length > 1 && (
                  <>
                    <Button
                      label="Previous"
                      variant="secondary"
                      size="sm"
                      icon={<Icon icon={TradeChevronLeft} />}
                      isDisabled={!hasPrev}
                      onClick={() => hasPrev && onChangeIndex(index - 1)}
                    />
                    <Button
                      label="Next"
                      variant="secondary"
                      size="sm"
                      endContent={<Icon icon={TradeChevronRight} size="sm" />}
                      isDisabled={!hasNext}
                      onClick={() => hasNext && onChangeIndex(index + 1)}
                    />
                  </>
                )}
                {doc.img && shield === 'none' && (
                  <>
                    <IconButton
                      label="Zoom out"
                      tooltip="Zoom out"
                      variant="ghost"
                      size="sm"
                      icon={<Icon icon={TradeSearchZoomOut} />}
                      isDisabled={zoom <= 1}
                      onClick={() => setZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))))}
                    />
                    <Text type="supporting" color="secondary" hasTabularNumbers>{Math.round(zoom * 100)}%</Text>
                    <IconButton
                      label="Zoom in"
                      tooltip="Zoom in"
                      variant="ghost"
                      size="sm"
                      icon={<Icon icon={TradeSearchZoomIn} />}
                      isDisabled={zoom >= 2}
                      onClick={() => setZoom((z) => Math.min(2, Number((z + 0.25).toFixed(2))))}
                    />
                  </>
                )}
              </HStack>
              <Button label="Close" variant="primary" size="sm" onClick={() => onChangeIndex(null)} />
            </HStack>
          </LayoutFooter>
        }
      />
    </Dialog>
  );
}

const DOC_KIND: Record<Doc['kind'], string> = {request: 'With the request', evidence: 'Supporting evidence', handover: 'Handover moment'};
