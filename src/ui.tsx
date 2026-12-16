import {useEffect, useId, useRef, useState, type FormEvent, type ReactNode} from 'react';
import {AspectRatio} from '@astryxdesign/core/AspectRatio';
import {Avatar, type AvatarProps} from '@astryxdesign/core/Avatar';
import {Banner} from '@astryxdesign/core/Banner';
import {BottomSheet} from '@astryxdesign/core/BottomSheet';
import {Button} from '@astryxdesign/core/Button';
import {Card, type CardVariant} from '@astryxdesign/core/Card';
import {Center} from '@astryxdesign/core/Center';
import {ClickableCard} from '@astryxdesign/core/ClickableCard';
import {Collapsible} from '@astryxdesign/core/Collapsible';
import {Dialog, DialogHeader, type DialogPurpose} from '@astryxdesign/core/Dialog';
import {Divider} from '@astryxdesign/core/Divider';
import {Grid} from '@astryxdesign/core/Grid';
import {Heading} from '@astryxdesign/core/Heading';
import {Icon} from '@astryxdesign/core/Icon';
import {IconButton} from '@astryxdesign/core/IconButton';
import {HStack, Layout, LayoutContent, LayoutFooter, StackItem, VStack} from '@astryxdesign/core/Layout';
import {Link} from '@astryxdesign/core/Link';
import {List, ListItem} from '@astryxdesign/core/List';
import {Overlay} from '@astryxdesign/core/Overlay';
import {StatusDot} from '@astryxdesign/core/StatusDot';
import {Text} from '@astryxdesign/core/Text';
import {Thumbnail} from '@astryxdesign/core/Thumbnail';
import {Token, type TokenColor} from '@astryxdesign/core/Token';
import {useMediaQuery} from '@astryxdesign/core/hooks';
import {MediaTheme, useTheme} from '@astryxdesign/core/theme';
import {
  AcademicCapIcon,
  ArrowDownRightIcon,
  ArrowLeftIcon,
  ArrowUpRightIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CloudIcon,
  DocumentTextIcon,
  EyeIcon,
  EyeSlashIcon,
  GiftIcon,
  HeartIcon,
  LockClosedIcon,
  MagnifyingGlassMinusIcon,
  MagnifyingGlassPlusIcon,
  PhotoIcon,
  ShieldExclamationIcon,
  SparklesIcon,
  Squares2X2Icon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import {addMonths, CATEGORY_LABEL, caseLabel, inr, monthKey, ROLE_LABEL, uid} from './domain';
import {memberAvatarUri} from './avatars';
import {toast, useStore} from './store';
import type {Case, Category, Doc, LedgerEntry, Role} from './types';

/* ---------- responsive mobile viewport helpers (desktop >= 768px stays untouched) ---------- */

export function useMobileLayout() {
  const isPhone = useMediaQuery('(max-width: 767px)', false);
  const isCompact = useMediaQuery('(max-width: 419px)', false);
  const isVeryNarrow = useMediaQuery('(max-width: 369px)', false);
  const {textScale} = useStore();
  const isLargeText = isPhone && textScale !== 'standard';
  return {isPhone, isCompact, isVeryNarrow, isLargeText, textScale};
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

/** Open-source illustrated portrait avatar (DiceBear Personas), unique and deterministic per individual. */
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
  children: ReactNode;
  alt?: string;
  isPriority?: boolean;
}) {
  return (
    <Card padding={0}>
      <Overlay
        position="bottom"
        align="start"
        scrim="dark"
        content={<MediaTheme mode="dark">{children}</MediaTheme>}
      >
        <AspectRatio ratio={ratio} fit="cover">
          <img
            src={photo(id)}
            alt={alt}
            loading={isPriority ? 'eager' : 'lazy'}
            decoding="async"
          />
        </AspectRatio>
      </Overlay>
    </Card>
  );
}

/* ---------- semantic color & icon registries ---------- */

export const CATEGORY_COLOR: Record<Category, TokenColor> = {
  medical: 'red',
  accident: 'orange',
  death: 'purple',
  education: 'blue',
  marriage: 'pink',
  calamity: 'teal',
  other: 'cyan',
};

export const CATEGORY_ICON: Record<Category, typeof HeartIcon> = {
  medical: HeartIcon,
  accident: ShieldExclamationIcon,
  death: SparklesIcon,
  education: AcademicCapIcon,
  marriage: GiftIcon,
  calamity: CloudIcon,
  other: Squares2X2Icon,
};

export const ROLE_COLOR: Record<Role, TokenColor> = {
  admin: 'purple',
  president: 'blue',
  secretary: 'cyan',
  treasurer: 'green',
  committee: 'orange',
  member: 'teal',
};

const STAGE_COLOR: Record<string, TokenColor> = {
  submitted: 'yellow',
  polling: 'blue',
  review: 'orange',
  evidence: 'red',
  sanction: 'purple',
  disbursement: 'teal',
  handover: 'cyan',
  completed: 'green',
  rejected: 'red',
  no_evidence: 'gray',
};

export const caseStageColor = (c: Case): TokenColor =>
  STAGE_COLOR[c.status === 'closed' ? c.closedAs! : c.status] ?? 'blue';

export const caseCardVariant = (c: Case): CardVariant => {
  const key = c.status === 'closed' ? c.closedAs! : c.status;
  if (key === 'completed') return 'green';
  if (key === 'rejected' || key === 'evidence') return 'red';
  if (key === 'submitted' || key === 'review') return 'yellow';
  if (key === 'sanction') return 'purple';
  if (key === 'disbursement') return 'teal';
  if (key === 'handover') return 'cyan';
  return 'blue';
};

export function CategoryToken({category, size = 'sm'}: {category: Category; size?: 'sm' | 'md'}) {
  return (
    <Token
      size={size}
      color={CATEGORY_COLOR[category]}
      icon={<Icon icon={CATEGORY_ICON[category]} size="xsm" color="inherit" />}
      label={CATEGORY_LABEL[category]}
    />
  );
}

export function RoleToken({role, size = 'sm'}: {role: Role; size?: 'sm' | 'md'}) {
  return <Token size={size} color={ROLE_COLOR[role]} label={ROLE_LABEL[role]} />;
}

/* ---------- case status ---------- */

type Tone = 'success' | 'warning' | 'error' | 'accent' | 'neutral';
const TONE: Record<string, Tone> = {
  submitted: 'warning', polling: 'accent', review: 'warning', evidence: 'error', sanction: 'accent', disbursement: 'accent', handover: 'accent',
  completed: 'success', rejected: 'neutral', no_evidence: 'neutral',
};
export const caseTone = (c: Case) => TONE[c.status === 'closed' ? c.closedAs! : c.status];

/** Quiet status for rows: dot + text. */
export function CaseStatus({c}: {c: Case}) {
  return (
    <HStack gap={1.5} vAlign="center">
      <StatusDot variant={caseTone(c)} label={caseLabel(c)} isPulsing={c.status === 'polling'} />
      <Text type="supporting" color="secondary" textWrap="nowrap">{caseLabel(c)}</Text>
    </HStack>
  );
}

/** Prominent colorful stage chip for record headers (Tokens for status text; Badges stay counts-only). */
export function CaseBadge({c}: {c: Case}) {
  return <Token size="sm" color={caseStageColor(c)} label={caseLabel(c)} />;
}

/* ---------- navigation ---------- */

export function BackLink({href, label}: {href: string; label: string}) {
  const {isPhone} = useMobileLayout();
  if (isPhone) {
    return (
      <HStack hAlign="start">
        <Button
          label={`Back to ${label}`}
          variant="ghost"
          size="sm"
          icon={<Icon icon={ArrowLeftIcon} />}
          href={href}
        />
      </HStack>
    );
  }
  return (
    <Link href={href} color="secondary">
      <HStack gap={1} vAlign="center">
        <Icon icon={ArrowLeftIcon} size="sm" color="inherit" />
        {label}
      </HStack>
    </Link>
  );
}

export function PageTitle({title, subtitle, action}: {title: string; subtitle?: ReactNode; action?: ReactNode}) {
  const {isPhone, isCompact, isLargeText} = useMobileLayout();
  if (isPhone) {
    const stackAction = Boolean(action) && (isCompact || isLargeText);
    if (stackAction) {
      return (
        <VStack gap={3} hAlign="stretch">
          <VStack gap={1}>
            <Heading level={1} textWrap="balance">{title}</Heading>
            {subtitle && <Text type="supporting" color="secondary" textWrap="pretty">{subtitle}</Text>}
          </VStack>
          <HStack hAlign="start">{action}</HStack>
        </VStack>
      );
    }
    return (
      <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
        <StackItem size="fill">
          <VStack gap={0.5}>
            <Heading level={1} textWrap="balance">{title}</Heading>
            {subtitle && <Text type="supporting" color="secondary" textWrap="pretty">{subtitle}</Text>}
          </VStack>
        </StackItem>
        {action}
      </HStack>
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

/* ---------- dates ---------- */

export const date = (iso: string) => new Date(iso).toLocaleDateString('en-IN', {day: 'numeric', month: 'short', year: 'numeric'});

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
            ? '700 16px Figtree, system-ui, -apple-system, sans-serif'
            : '600 13px Figtree, system-ui, -apple-system, sans-serif';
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
              icon={<Icon icon={hidden ? EyeSlashIcon : EyeIcon} size="xsm" />}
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
            icon={item.trend === 'up' ? ArrowUpRightIcon : ArrowDownRightIcon}
            size="sm"
            color={item.trend === 'up' ? 'success' : 'error'}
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
  icon?: typeof HeartIcon;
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

export function Stat({label, value}: {label: string; value: ReactNode}) {
  return (
    <VStack gap={0.5}>
      <Text type="supporting" color="secondary" textWrap="nowrap">{label}</Text>
      <Text weight="semibold" hasTabularNumbers textWrap="nowrap">{value}</Text>
    </VStack>
  );
}

/* ---------- adaptive sheet: bottom sheet on phones, dialog elsewhere ---------- */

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
  bottomSheetHeight = 'capped',
  errorMessage,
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
  onSubmit: () => boolean | Promise<boolean>;
  children: ReactNode;
}) {
  const {isPhone, isVeryNarrow} = useMobileLayout();
  const [busy, setBusy] = useState(false);
  const formId = useId();
  const submit = async (e?: FormEvent) => {
    e?.preventDefault();
    if (busy || isSubmitDisabled) return;
    setBusy(true);
    try { if (await onSubmit()) onClose(); } finally { setBusy(false); }
  };
  const change = (open: boolean) => { if (!open && !busy) onClose(); };
  const body = (
    <VStack gap={4}>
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
        purpose={purpose}
        height={bottomSheetHeight}
        padding={isVeryNarrow ? 4 : 5}
      >
        <form id={formId} onSubmit={submit} noValidate>
          <VStack gap={4}>
            <HStack gap={2} vAlign="start">
              <StackItem size="fill">
                <VStack gap={0.5}>
                  <Heading level={2} textWrap="balance">{title}</Heading>
                  {subtitle && <Text type="supporting" color="secondary" textWrap="pretty">{subtitle}</Text>}
                </VStack>
              </StackItem>
              <IconButton
                icon={<Icon icon={XMarkIcon} />}
                label={`Close ${title}`}
                variant="ghost"
                size="md"
                onClick={onClose}
                isDisabled={busy}
              />
            </HStack>
            <Divider isFullBleed />
            {body}
            <Divider isFullBleed />
            <VStack gap={2} hAlign="stretch">
              <Button
                label={submitLabel}
                variant={isDanger ? 'destructive' : 'primary'}
                size="lg"
                width="full"
                type="submit"
                isLoading={busy}
                isDisabled={isSubmitDisabled}
              />
              <Button
                label={cancelLabel}
                variant="secondary"
                size="lg"
                width="full"
                onClick={onClose}
                isDisabled={busy}
              />
            </VStack>
          </VStack>
        </form>
      </BottomSheet>
    );
  }
  return (
    <Dialog isOpen={isOpen} onOpenChange={change} purpose={purpose} width={width}>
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
            <Icon icon={PhotoIcon} size="sm" color="secondary" />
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
                startContent={<Icon icon={DocumentTextIcon} color="accent" />}
                endContent={
                  <Token
                    size="sm"
                    color="blue"
                    icon={<Icon icon={EyeIcon} size="xsm" color="inherit" />}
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
            <Icon icon={LockClosedIcon} size="lg" color="warning" />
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
                    color="purple"
                    icon={<Icon icon={LockClosedIcon} size="xsm" color="inherit" />}
                    label="View only"
                  />
                </HStack>
                <Text type="supporting" color="secondary">
                  {DOC_KIND[doc.kind]} · {date(doc.at)} · {index + 1} of {docs.length}
                </Text>
              </VStack>
            </StackItem>
            <IconButton
              icon={<Icon icon={XMarkIcon} />}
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
                icon={<Icon icon={MagnifyingGlassMinusIcon} />}
                isDisabled={zoom <= 1}
                onClick={() => setZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))))}
              />
              <Text type="supporting" color="secondary" hasTabularNumbers>{Math.round(zoom * 100)}%</Text>
              <Button
                label="Zoom in"
                variant="secondary"
                size="sm"
                icon={<Icon icon={MagnifyingGlassPlusIcon} />}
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
                  icon={<Icon icon={ChevronLeftIcon} />}
                  isDisabled={!hasPrev}
                  onClick={() => hasPrev && onChangeIndex(index - 1)}
                />
                <Button
                  label="Next"
                  variant="secondary"
                  size="lg"
                  width="full"
                  endContent={<Icon icon={ChevronRightIcon} size="sm" />}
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
                color="purple"
                icon={<Icon icon={LockClosedIcon} size="xsm" color="inherit" />}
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
                      icon={<Icon icon={ChevronLeftIcon} />}
                      isDisabled={!hasPrev}
                      onClick={() => hasPrev && onChangeIndex(index - 1)}
                    />
                    <Button
                      label="Next"
                      variant="secondary"
                      size="sm"
                      endContent={<Icon icon={ChevronRightIcon} size="sm" />}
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
                      icon={<Icon icon={MagnifyingGlassMinusIcon} />}
                      isDisabled={zoom <= 1}
                      onClick={() => setZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))))}
                    />
                    <Text type="supporting" color="secondary" hasTabularNumbers>{Math.round(zoom * 100)}%</Text>
                    <IconButton
                      label="Zoom in"
                      tooltip="Zoom in"
                      variant="ghost"
                      size="sm"
                      icon={<Icon icon={MagnifyingGlassPlusIcon} />}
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
