import {themePalette} from '@astryxdesign/core/palette';
import {defineTheme} from '@astryxdesign/core/theme';
import {neutralTheme} from '@astryxdesign/theme-neutral';

// Subtle teacher's register + finance ledger pattern:
// - Warm indigo & emerald ambient corner glows
// - Fine dot intersections (28px grid) evoking precision fintech + chalkboard graph paper
// - Subtle ruled ledger lines (28px horizontal rhythm + 112px major vertical ledger columns)
const TEACHER_FINANCE_BG = [
  'radial-gradient(680px circle at 92% -4%, color-mix(in srgb, var(--color-accent) 14%, transparent), transparent 62%)',
  'radial-gradient(580px circle at 6% 104%, color-mix(in srgb, var(--color-success) 11%, transparent), transparent 60%)',
  'radial-gradient(circle at 1px 1px, color-mix(in srgb, var(--color-accent) 20%, transparent) 1px, transparent 0)',
  'linear-gradient(to bottom, color-mix(in srgb, var(--color-border-emphasized) 28%, transparent) 1px, transparent 1px)',
  'linear-gradient(to right, color-mix(in srgb, var(--color-accent) 12%, transparent) 1px, transparent 1px)',
].join(', ');

const TEACHER_FINANCE_BG_SIZE = '100% 100%, 100% 100%, 28px 28px, 100% 28px, 112px 100%';

// Vibrant indigo-led teachers' community fintech theme for PRTU Welfare:
// - Warm off-white archival ledger paper in light mode (#F6F3EC) & deep chalkboard indigo-slate in dark mode (#111722)
// - Subtle teacher-register & finance ledger pattern across both modes
// - Tasteful frosted glassmorphism on floating navigation, popovers, dialogs, and base cards
// - Expressive, responsive motion timing and GitHub-style membership contribution heatmap cells
export const prtuTheme = defineTheme({
  name: 'prtu',
  extends: neutralTheme,
  palette: themePalette({
    accent: '#4f46e5',
    neutral: '#5c6478',
    success: '#059669',
    warning: '#d97706',
    danger: '#e11d48',
    info: '#0284c7',
    vibrancy: 78,
    recipe: 'astryx-oklch-v2',
  }),
  motion: {
    character: 'expressive',
    tempo: 0.95,
  },
  tokens: {
    // Warm archival off-white paper (light) & deep chalkboard slate (dark) — never harsh pure white
    '--color-background-body': ['#F5F2EA', '#0E131D'],
    '--color-background-surface': ['#F6F3EC', '#111722'],
    '--color-background-card': ['#FCFBF7', '#182132'],
    '--color-background-popover': ['#FCFBF7', '#1B2538'],
    '--color-background-muted': ['#EDE8DC', '#141C2B'],
    '--radius-element': '0.875rem',
    '--radius-container': '1.25rem',
    '--radius-page': '2rem',
  },
  // Mobile-only typography, spacing, and touch-target adaptations (desktop >= 768px stays untouched).
  // Built for age-inclusive readability (ages 22–65+) and small-to-large phones (320px–767px).
  adaptations: {
    widthBreakpoints: {
      sm: 400,
      md: 768,
      lg: 1024,
      xl: 1280,
      '2xl': 1536,
    },
    rules: [
      {
        when: {width: {below: 'md'}},
        value: {
          tokens: {
            // 16px body & labels (prevents iOS auto-zoom, comfortable across age groups)
            '--font-size-xs': '0.75rem',
            '--font-size-sm': '0.875rem',
            '--font-size-base': '1rem',
            '--font-size-lg': '1.125rem',
            '--font-size-xl': '1.25rem',
            '--font-size-2xl': '1.5rem',
            '--font-size-3xl': '1.5rem',
            '--font-size-4xl': '1.75rem',
            '--font-size-5xl': '2rem',
            // Generous line heights for calm scanning and senior readability
            '--text-body-leading': '1.55',
            '--text-supporting-leading': '1.5',
            '--text-label-leading': '1.45',
            '--text-heading-1-leading': '1.25',
            '--text-heading-2-leading': '1.3',
            '--text-heading-3-leading': '1.35',
            // 44px+ WCAG / Apple HIG touch targets for every interactive control
            '--size-element-sm': '2.375rem',
            '--size-element-md': '2.75rem',
            '--size-element-lg': '3.125rem',
          },
          components: {
            'app-shell': {
              base: {
                // Disable fixed background attachment on mobile to prevent scroll jank
                backgroundAttachment: 'scroll',
              },
            },
            center: {
              base: {
                backgroundAttachment: 'scroll',
              },
            },
          },
        },
      },
      {
        // Compact / narrow phones (320px–399px): refine display figures so large INR values never clip
        when: {width: {below: 'sm'}},
        value: {
          tokens: {
            '--font-size-2xl': '1.375rem',
            '--font-size-3xl': '1.3125rem',
            '--font-size-4xl': '1.5625rem',
          },
        },
      },
      {
        // Touch devices always get comfortable tap heights
        when: {pointer: 'coarse'},
        value: {
          tokens: {
            '--size-element-sm': '2.5rem',
            '--size-element-md': '2.75rem',
            '--size-element-lg': '3.125rem',
          },
        },
      },
      {
        // High-contrast accessibility preference: sharper borders & clear text separation
        when: {contrast: 'more'},
        value: {
          tokens: {
            '--color-border': ['#64748b', '#94a3b8'],
            '--color-border-emphasized': ['#334155', '#cbd5e1'],
          },
        },
      },
    ],
  },
  components: {
    'app-shell': {
      base: {
        backgroundColor: 'var(--color-background-surface)',
        backgroundImage: TEACHER_FINANCE_BG,
        backgroundSize: TEACHER_FINANCE_BG_SIZE,
        backgroundAttachment: 'fixed',
      },
    },
    center: {
      base: {
        backgroundColor: 'var(--color-background-surface)',
        backgroundImage: TEACHER_FINANCE_BG,
        backgroundSize: TEACHER_FINANCE_BG_SIZE,
        backgroundAttachment: 'fixed',
      },
    },
    'app-shell-header': {
      base: {
        backgroundColor: 'color-mix(in srgb, var(--color-background-card) 76%, transparent)',
        backdropFilter: 'blur(18px) saturate(170%)',
        WebkitBackdropFilter: 'blur(18px) saturate(170%)',
      },
    },
    'top-nav': {
      base: {
        backgroundColor: 'transparent',
      },
    },
    'layout-footer': {
      base: {
        backgroundColor: 'transparent',
        paddingBottom: 'env(safe-area-inset-bottom)',
      },
    },
    button: {
      base: {
        borderRadius: '9999px',
        transition:
          'transform var(--duration-fast) var(--ease-move), box-shadow var(--duration-fast) var(--ease-move), background-color var(--duration-fast) var(--ease-move), border-color var(--duration-fast) var(--ease-move)',
      },
    },
    card: {
      base: {
        borderRadius: 'var(--radius-container)',
        transition:
          'transform var(--duration-fast) var(--ease-move), box-shadow var(--duration-fast) var(--ease-move), border-color var(--duration-fast) var(--ease-move), background-color var(--duration-fast) var(--ease-move)',
      },
      'variant:default': {
        backgroundColor: 'color-mix(in srgb, var(--color-background-card) 88%, transparent)',
        backdropFilter: 'blur(12px) saturate(140%)',
        WebkitBackdropFilter: 'blur(12px) saturate(140%)',
      },
      // GitHub-style contribution heatmap cells (progressive streak intensity + status colors)
      'variant:contrib-empty': {
        borderRadius: 'var(--radius-inner)',
        backgroundColor: 'color-mix(in srgb, var(--color-background-muted) 80%, var(--color-border))',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: 'var(--color-border)',
      },
      'variant:contrib-l1': {
        borderRadius: 'var(--radius-inner)',
        backgroundColor: 'color-mix(in srgb, var(--color-success) 26%, var(--color-background-card))',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: 'color-mix(in srgb, var(--color-success) 34%, transparent)',
      },
      'variant:contrib-l2': {
        borderRadius: 'var(--radius-inner)',
        backgroundColor: 'color-mix(in srgb, var(--color-success) 52%, var(--color-background-card))',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: 'color-mix(in srgb, var(--color-success) 58%, transparent)',
      },
      'variant:contrib-l3': {
        borderRadius: 'var(--radius-inner)',
        backgroundColor: 'color-mix(in srgb, var(--color-success) 76%, var(--color-background-card))',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: 'color-mix(in srgb, var(--color-success) 82%, transparent)',
      },
      'variant:contrib-l4': {
        borderRadius: 'var(--radius-inner)',
        backgroundColor: 'var(--color-success)',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: 'color-mix(in srgb, var(--color-text-primary) 14%, transparent)',
      },
      'variant:contrib-due': {
        borderRadius: 'var(--radius-inner)',
        backgroundColor: 'var(--color-warning)',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: 'color-mix(in srgb, var(--color-text-primary) 16%, transparent)',
      },
      'variant:contrib-missed': {
        borderRadius: 'var(--radius-inner)',
        backgroundColor: 'var(--color-error)',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: 'color-mix(in srgb, var(--color-text-primary) 16%, transparent)',
      },
      'variant:protected-surface': {
        borderRadius: 'var(--radius-element)',
        backgroundColor: 'var(--color-background-muted)',
        userSelect: 'none',
        WebkitUserSelect: 'none',
      },
      // Google Pay–inspired clean request/poll card: crisp solid surface in both light & dark modes, 24px corners
      'variant:gpay-poll': {
        borderRadius: '1.5rem',
        backgroundColor: 'var(--color-background-card)',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: 'color-mix(in srgb, var(--color-border) 90%, transparent)',
        boxShadow: 'var(--shadow-low)',
        overflow: 'hidden',
      },
      // Floating mobile bottom navigation dock (squarish rounded container matching section cards + concentric active box)
      'variant:dock-shell': {
        borderRadius: 'var(--radius-container)',
        backgroundColor: 'color-mix(in srgb, var(--color-background-card) 94%, transparent)',
        backdropFilter: 'blur(20px) saturate(165%)',
        WebkitBackdropFilter: 'blur(20px) saturate(165%)',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: 'color-mix(in srgb, var(--color-border) 88%, transparent)',
        boxShadow:
          '0 14px 32px -6px color-mix(in srgb, var(--color-text-primary) 18%, transparent), 0 4px 12px -2px color-mix(in srgb, var(--color-text-primary) 8%, transparent)',
      },
      'variant:dock-track': {
        borderRadius: 'var(--radius-element)',
        backgroundColor: 'color-mix(in srgb, var(--color-background-muted) 84%, transparent)',
        borderWidth: '0px',
        boxShadow: 'inset 0 2px 6px color-mix(in srgb, var(--color-text-primary) 8%, transparent)',
      },
      'variant:dock-tab': {
        borderRadius: 'calc(var(--radius-element) - 0.125rem)',
        backgroundColor: 'transparent',
        borderWidth: '0px',
        boxShadow: 'none',
        color: 'var(--color-text-secondary)',
        minWidth: '0px',
        minHeight: '54px',
      },
      'variant:dock-tab-active': {
        borderRadius: 'calc(var(--radius-element) - 0.125rem)',
        backgroundColor: 'var(--color-text-primary)',
        backgroundImage:
          'linear-gradient(180deg, color-mix(in srgb, var(--color-background-card) 18%, transparent) 0%, transparent 58%)',
        borderWidth: '0px',
        color: 'var(--color-background-card)',
        boxShadow: '0 8px 18px -4px color-mix(in srgb, var(--color-text-primary) 42%, transparent)',
        minWidth: '0px',
        minHeight: '54px',
      },
      // Accessible monthly tile buttons on mobile membership calendar (clear 48px+ tap targets)
      'variant:month-tile-paid': {
        borderRadius: 'var(--radius-element)',
        backgroundColor: 'color-mix(in srgb, var(--color-success) 16%, var(--color-background-card))',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: 'color-mix(in srgb, var(--color-success) 48%, transparent)',
        minHeight: '52px',
      },
      'variant:month-tile-due': {
        borderRadius: 'var(--radius-element)',
        backgroundColor: 'color-mix(in srgb, var(--color-warning) 18%, var(--color-background-card))',
        borderWidth: '1.5px',
        borderStyle: 'solid',
        borderColor: 'var(--color-warning)',
        minHeight: '52px',
      },
      'variant:month-tile-missed': {
        borderRadius: 'var(--radius-element)',
        backgroundColor: 'color-mix(in srgb, var(--color-error) 16%, var(--color-background-card))',
        borderWidth: '1.5px',
        borderStyle: 'solid',
        borderColor: 'var(--color-error)',
        minHeight: '52px',
      },
      'variant:month-tile-empty': {
        borderRadius: 'var(--radius-element)',
        backgroundColor: 'var(--color-background-muted)',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: 'var(--color-border)',
        minHeight: '52px',
      },
    },
    'clickable-card': {
      base: {
        transition:
          'transform var(--duration-fast) var(--ease-move), box-shadow var(--duration-fast) var(--ease-move)',
      },
    },
    dialog: {
      base: {
        borderRadius: 'var(--radius-container)',
        backgroundColor: 'color-mix(in srgb, var(--color-background-card) 90%, transparent)',
        backdropFilter: 'blur(20px) saturate(165%)',
        WebkitBackdropFilter: 'blur(20px) saturate(165%)',
      },
    },
    'bottom-sheet': {
      base: {
        backgroundColor: 'color-mix(in srgb, var(--color-background-card) 90%, transparent)',
        backdropFilter: 'blur(20px) saturate(165%)',
        WebkitBackdropFilter: 'blur(20px) saturate(165%)',
      },
    },
    popover: {
      base: {
        borderRadius: 'var(--radius-container)',
        backgroundColor: 'color-mix(in srgb, var(--color-background-popover) 86%, transparent)',
        backdropFilter: 'blur(20px) saturate(170%)',
        WebkitBackdropFilter: 'blur(20px) saturate(170%)',
        boxShadow: 'var(--shadow-high)',
      },
    },
    token: {
      base: {
        transition:
          'transform var(--duration-fast) var(--ease-move), background-color var(--duration-fast) var(--ease-move), color var(--duration-fast) var(--ease-move)',
      },
    },
    'progress-bar-track': {
      base: {
        height: '6px',
        borderRadius: '9999px',
        backgroundColor: 'color-mix(in srgb, var(--color-border) 72%, transparent)',
      },
    },
    'progress-bar-fill': {
      base: {
        borderRadius: '9999px',
        transition: 'width var(--duration-medium) var(--ease-entrance)',
      },
    },
  },
});
