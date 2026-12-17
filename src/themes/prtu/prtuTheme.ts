import {themePalette} from '@astryxdesign/core/palette';
import {defineTheme} from '@astryxdesign/core/theme';
import {neutralTheme} from '@astryxdesign/theme-neutral';
import {prtuIconRegistry} from './prtuIcons';

const SYSTEM_FONT =
  '-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", system-ui, Roboto, "Noto Sans", "Segoe UI", sans-serif';

// PRTU Welfare Design System v2 ("Apple base"):
// - iOS systemGroupedBackground (#F2F2F7 light / #000000 dark), pure white / #1C1C1E grouped cells
// - System font stack (zero webfont downloads), 17px mobile body, 12px floor
// - Semantic color discipline: indigo = interactive, green/orange/red/gray = status only
// - Opaque content cards; translucent glass strictly on floating bars & popovers
export const prtuTheme = defineTheme({
  name: 'prtu',
  extends: neutralTheme,
  icons: prtuIconRegistry,
  typography: {
    body: {
      family: '-apple-system',
      fallbacks:
        'BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", system-ui, Roboto, "Noto Sans", "Segoe UI", sans-serif',
    },
    heading: {
      family: '-apple-system',
      fallbacks:
        'BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", system-ui, Roboto, "Noto Sans", "Segoe UI", sans-serif',
    },
  },
  palette: themePalette({
    accent: '#4F46E5',
    neutral: '#5E5E63',
    success: '#34C759',
    warning: '#FF9500',
    danger: '#D70015',
    info: '#4F46E5',
    vibrancy: 72,
    recipe: 'astryx-oklch-v2',
  }),
  motion: {
    character: 'crisp',
    tempo: 0.9,
  },
  localTokens: {
    '--prtu-text-tertiary': ['#8A8A8E', '#8E8E93'],
    '--prtu-card-ink': ['#111114', '#2C2C2E'],
    '--prtu-card-ink-2': ['#2A2A31', '#3A3A3C'],
    '--prtu-glass-bg': ['color-mix(in srgb, #FFFFFF 72%, transparent)', 'color-mix(in srgb, #1C1C1E 72%, transparent)'],
    '--prtu-glass-blur': 'blur(20px) saturate(180%)',
  },
  tokens: {
    // Typography: native system stack everywhere
    '--font-family-body': SYSTEM_FONT,
    '--font-family-heading': SYSTEM_FONT,

    // Surfaces (01-FOUNDATIONS.md §3.2)
    '--color-background-body': ['#F2F2F7', '#000000'],
    '--color-background-surface': ['#F2F2F7', '#000000'],
    '--color-background-card': ['#FFFFFF', '#1C1C1E'],
    '--color-background-popover': ['#FFFFFF', '#2C2C2E'],
    '--color-background-muted': ['#E9E9EE', '#2C2C2E'],
    '--color-background-inverted': ['#1C1C1E', '#FFFFFF'],

    // Text & icons (WCAG AA+ verified in both light & dark)
    '--color-text-primary': ['#000000', '#FFFFFF'],
    '--color-text-secondary': ['#5E5E63', '#AEAEB2'],
    '--color-icon-primary': ['#000000', '#FFFFFF'],
    '--color-icon-secondary': ['#5E5E63', '#AEAEB2'],
    '--color-border': ['#C6C6C8', '#38383A'],

    // Accent (interactive only — never status)
    '--color-accent': ['#4F46E5', '#5E5CE6'],
    '--color-on-accent': ['#FFFFFF', '#FFFFFF'],
    '--color-text-accent': ['#4F46E5', '#8E8CFF'],
    '--color-icon-accent': ['#4F46E5', '#8E8CFF'],

    // Status colors with proper light & dark values (fixes F-28)
    '--color-success': ['#34C759', '#30D158'],
    '--color-text-success': ['#1E7A34', '#30D158'],
    '--color-icon-success': ['#1E7A34', '#30D158'],
    '--color-error': ['#FF3B30', '#FF453A'],
    '--color-on-error': ['#FFFFFF', '#000000'],
    '--color-text-error': ['#D70015', '#FF6961'],
    '--color-icon-error': ['#D70015', '#FF6961'],
    '--color-warning': ['#FF9500', '#FF9F0A'],
    '--color-text-warning': ['#B25000', '#FF9F0A'],
    '--color-icon-warning': ['#B25000', '#FF9F0A'],
    '--color-info': ['#4F46E5', '#5E5CE6'],
    '--color-text-info': ['#4F46E5', '#8E8CFF'],
    '--color-icon-info': ['#4F46E5', '#8E8CFF'],

    // C15 status-pill token tints (five semantic hues only)
    '--color-background-green': [
      'color-mix(in srgb, #34C759 14%, #FFFFFF)',
      'color-mix(in srgb, #30D158 18%, #1C1C1E)',
    ],
    '--color-text-green': ['#1E7A34', '#30D158'],
    '--color-icon-green': ['#1E7A34', '#30D158'],
    '--color-background-orange': [
      'color-mix(in srgb, #FF9500 14%, #FFFFFF)',
      'color-mix(in srgb, #FF9F0A 18%, #1C1C1E)',
    ],
    '--color-text-orange': ['#B25000', '#FF9F0A'],
    '--color-icon-orange': ['#B25000', '#FF9F0A'],
    '--color-background-red': [
      'color-mix(in srgb, #FF3B30 12%, #FFFFFF)',
      'color-mix(in srgb, #FF453A 18%, #1C1C1E)',
    ],
    '--color-text-red': ['#D70015', '#FF6961'],
    '--color-icon-red': ['#D70015', '#FF6961'],
    '--color-background-gray': ['#E9E9EE', '#2C2C2E'],
    '--color-text-gray': ['#5E5E63', '#AEAEB2'],
    '--color-icon-gray': ['#5E5E63', '#AEAEB2'],
    '--color-background-blue': [
      'color-mix(in srgb, #4F46E5 10%, #FFFFFF)',
      'color-mix(in srgb, #5E5CE6 20%, #1C1C1E)',
    ],
    '--color-text-blue': ['#4F46E5', '#8E8CFF'],
    '--color-icon-blue': ['#4F46E5', '#8E8CFF'],

    // Shape (01-FOUNDATIONS.md §6)
    '--radius-element': '0.75rem',
    '--radius-container': '1.25rem',
    '--radius-page': '1.75rem',
  },
  // Mobile-only typography, spacing, and touch-target adaptations (desktop >= 768px stays intact).
  adaptations: {
    widthBreakpoints: {
      sm: 375,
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
            // Apple HIG Large (Default) mobile type scale (01-FOUNDATIONS.md §4.2, 12px floor)
            '--font-size-2xs': '0.75rem',
            '--font-size-xs': '0.8125rem',
            '--font-size-sm': '0.9375rem',
            '--font-size-base': '1.0625rem',
            '--font-size-lg': '1.0625rem',
            '--font-size-xl': '1.25rem',
            '--font-size-2xl': '1.375rem',
            '--font-size-3xl': '1.75rem',
            '--font-size-4xl': '2.125rem',
            '--font-size-5xl': '2.5rem',
            '--text-heading-1-size': 'var(--font-size-4xl)',
            '--text-heading-1-weight': 'var(--font-weight-bold)',
            '--text-heading-1-leading': '1.206',
            '--text-heading-2-size': 'var(--font-size-2xl)',
            '--text-heading-2-weight': 'var(--font-weight-bold)',
            '--text-heading-2-leading': '1.273',
            '--text-heading-3-size': 'var(--font-size-xl)',
            '--text-heading-3-weight': 'var(--font-weight-semibold)',
            '--text-heading-3-leading': '1.25',
            '--text-body-leading': '1.294',
            '--text-supporting-leading': '1.333',
            '--text-label-leading': '1.294',
            '--text-display-1-size': 'var(--font-size-5xl)',
            '--text-display-1-weight': 'var(--font-weight-semibold)',
            '--text-display-1-leading': '1.15',
            '--text-display-2-size': 'var(--font-size-3xl)',
            '--text-display-2-weight': 'var(--font-weight-bold)',
            '--text-display-2-leading': '1.214',
            // 44px+ touch targets for every interactive control (01-FOUNDATIONS.md §10)
            '--size-element-sm': '2.25rem',
            '--size-element-md': '2.75rem',
            '--size-element-lg': '3.25rem',
          },
          components: {
            'app-shell-header': {
              'variant:surface': {
                backgroundColor: 'transparent',
                backdropFilter: 'none',
                WebkitBackdropFilter: 'none',
                borderBottomWidth: '0px',
              },
            },
            toast: {
              base: {
                width: 'calc(100vw - 32px)',
                maxWidth: '420px',
              },
            },
          },
        },
      },
      {
        // Narrow phones (< 375px, e.g. 320px): step down large display figures so INR amounts never clip
        when: {width: {below: 'sm'}},
        value: {
          tokens: {
            '--font-size-3xs': '0.6875rem',
            '--font-size-3xl': '1.5rem',
            '--font-size-4xl': '1.75rem',
            '--font-size-5xl': '2.125rem',
          },
        },
      },
      {
        // Coarse touch pointers always get >= 44px medium/large controls
        when: {pointer: 'coarse'},
        value: {
          tokens: {
            '--size-element-md': '2.75rem',
            '--size-element-lg': '3.25rem',
          },
        },
      },
      {
        // High-contrast accessibility preference (01-FOUNDATIONS.md §3.2)
        when: {contrast: 'more'},
        value: {
          tokens: {
            '--color-border': ['#8E8E93', '#8E8E93'],
            '--color-border-emphasized': ['#3C3C43', '#D1D1D6'],
            '--color-text-secondary': ['#3C3C43', '#D1D1D6'],
          },
          localTokens: {
            '--prtu-glass-bg': ['#FFFFFF', '#1C1C1E'],
            '--prtu-glass-blur': 'none',
          },
          components: {
            card: {
              base: {
                borderWidth: '1px',
                borderStyle: 'solid',
                borderColor: 'var(--color-border)',
              },
            },
          },
        },
      },
    ],
  },
  components: {
    'app-shell': {
      base: {
        backgroundColor: 'var(--color-background-surface)',
      },
      'variant:surface-scrolled': {
        backgroundColor: 'var(--color-background-surface)',
      },
      'variant:surface-scrolled-solid': {
        backgroundColor: 'var(--color-background-surface)',
      },
    },
    center: {
      base: {
        backgroundColor: 'var(--color-background-surface)',
      },
    },
    'app-shell-header': {
      base: {
        backgroundColor: 'var(--prtu-glass-bg)',
        backdropFilter: 'var(--prtu-glass-blur)',
        WebkitBackdropFilter: 'var(--prtu-glass-blur)',
        transition:
          'background-color var(--duration-fast) var(--ease-move), border-color var(--duration-fast) var(--ease-move)',
      },
      'variant:surface-scrolled': {
        backgroundColor: 'var(--prtu-glass-bg)',
        backdropFilter: 'var(--prtu-glass-blur)',
        WebkitBackdropFilter: 'var(--prtu-glass-blur)',
        borderBottomWidth: '0.5px',
        borderBottomStyle: 'solid',
        borderBottomColor: 'var(--color-border)',
      },
      'variant:surface-scrolled-solid': {
        backgroundColor: 'var(--color-background-card)',
        backdropFilter: 'none',
        WebkitBackdropFilter: 'none',
        borderBottomWidth: '0.5px',
        borderBottomStyle: 'solid',
        borderBottomColor: 'var(--color-border)',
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
        ':active': {
          transform: 'scale(0.97)',
        },
      },
      'variant:secondary': {
        backgroundColor: 'var(--color-background-muted)',
        color: 'var(--color-text-primary)',
      },
      'variant:destructive': {
        backgroundColor: '#D70015',
        color: '#FFFFFF',
      },
      'variant:section-link': {
        backgroundColor: 'transparent',
        color: 'var(--color-text-accent)',
        fontWeight: '600',
        minHeight: '44px',
        paddingLeft: '4px',
        paddingRight: '4px',
        boxShadow: 'none',
      },
      // C02 floating capsule tab cells (semantic <a> links via Button href)
      'variant:dock-tab': {
        borderRadius: '9999px',
        backgroundColor: 'transparent',
        color: 'var(--color-text-secondary)',
        borderWidth: '0px',
        boxShadow: 'none',
        minHeight: '56px',
        paddingTop: '4px',
        paddingBottom: '4px',
        paddingLeft: '2px',
        paddingRight: '2px',
        ':active': {
          transform: 'scale(0.96)',
        },
      },
      'variant:dock-tab-active': {
        borderRadius: '9999px',
        backgroundColor: 'light-dark(#E9E9EE, #3A3A3C)',
        color: 'var(--color-text-accent)',
        borderWidth: '0px',
        boxShadow: 'none',
        minHeight: '56px',
        paddingTop: '4px',
        paddingBottom: '4px',
        paddingLeft: '2px',
        paddingRight: '2px',
        ':active': {
          transform: 'scale(0.96)',
        },
      },
    },
    link: {
      base: {
        fontWeight: '500',
      },
    },
    card: {
      base: {
        borderRadius: 'var(--radius-container)',
        transition:
          'transform var(--duration-fast) var(--ease-move), box-shadow var(--duration-fast) var(--ease-move), border-color var(--duration-fast) var(--ease-move), background-color var(--duration-fast) var(--ease-move)',
      },
      // Opaque content cards (fixes F-20: no blur on content layer)
      'variant:default': {
        backgroundColor: 'var(--color-background-card)',
        backdropFilter: 'none',
        WebkitBackdropFilter: 'none',
      },
      // C09 grouped inset section card (white on #F2F2F7 in light, #1C1C1E on #000 in dark, no shadow)
      'variant:group': {
        borderRadius: 'var(--radius-container)',
        backgroundColor: 'var(--color-background-card)',
        borderWidth: '0px',
        boxShadow: 'none',
        overflow: 'hidden',
      },
      // C05 signature dark Fund Card / Membership Card
      'variant:signature': {
        borderRadius: 'var(--radius-page)',
        backgroundColor: 'var(--prtu-card-ink)',
        backgroundImage:
          'radial-gradient(circle at 92% 10%, rgba(79, 70, 229, 0.22) 0%, transparent 55%), linear-gradient(160deg, var(--prtu-card-ink) 0%, var(--prtu-card-ink-2) 100%)',
        color: '#FFFFFF',
        borderWidth: '0px',
        boxShadow: 'var(--shadow-high)',
        '@dark': {
          boxShadow: 'none',
        },
      },
      // C34 icon plates (40px circles / rounded-12 tiles / 32px settings tiles)
      'variant:icon-plate': {
        borderRadius: '9999px',
        backgroundColor: 'var(--color-background-muted)',
        color: 'var(--color-text-secondary)',
        borderWidth: '0px',
        boxShadow: 'none',
        flexShrink: '0',
      },
      'variant:icon-plate-accent': {
        borderRadius: '9999px',
        backgroundColor: 'color-mix(in srgb, var(--color-accent) 12%, var(--color-background-card))',
        color: 'var(--color-text-accent)',
        borderWidth: '0px',
        boxShadow: 'none',
        flexShrink: '0',
      },
      'variant:icon-plate-tile': {
        borderRadius: 'var(--radius-element)',
        backgroundColor: 'color-mix(in srgb, var(--color-accent) 12%, var(--color-background-card))',
        color: 'var(--color-text-accent)',
        borderWidth: '0px',
        boxShadow: 'none',
        flexShrink: '0',
      },
      'variant:icon-plate-success': {
        borderRadius: '9999px',
        backgroundColor: 'color-mix(in srgb, var(--color-success) 14%, var(--color-background-card))',
        color: 'var(--color-text-success)',
        borderWidth: '0px',
        boxShadow: 'none',
        flexShrink: '0',
      },
      'variant:icon-plate-warning': {
        borderRadius: '9999px',
        backgroundColor: 'color-mix(in srgb, var(--color-warning) 14%, var(--color-background-card))',
        color: 'var(--color-text-warning)',
        borderWidth: '0px',
        boxShadow: 'none',
        flexShrink: '0',
      },
      'variant:icon-plate-warning-tile': {
        borderRadius: 'var(--radius-element)',
        backgroundColor: 'color-mix(in srgb, var(--color-warning) 14%, var(--color-background-card))',
        color: 'var(--color-text-warning)',
        borderWidth: '0px',
        boxShadow: 'none',
        flexShrink: '0',
      },
      'variant:icon-plate-error': {
        borderRadius: '9999px',
        backgroundColor: 'color-mix(in srgb, var(--color-error) 12%, var(--color-background-card))',
        color: 'var(--color-text-error)',
        borderWidth: '0px',
        boxShadow: 'none',
        flexShrink: '0',
      },
      'variant:icon-plate-settings': {
        borderRadius: '0.5rem',
        backgroundColor: 'var(--color-background-muted)',
        color: 'var(--color-text-secondary)',
        borderWidth: '0px',
        boxShadow: 'none',
        flexShrink: '0',
      },
      // C06 quick-action tiles & C07 icon action tiles & C26 choice tiles
      'variant:quick-tile': {
        borderRadius: 'var(--radius-container)',
        backgroundColor: 'var(--color-background-card)',
        borderWidth: '0px',
        boxShadow: 'none',
        minHeight: '112px',
      },
      'variant:action-tile': {
        borderRadius: '0.875rem',
        backgroundColor: 'var(--color-background-card)',
        borderWidth: '0px',
        boxShadow: 'none',
        minHeight: '72px',
      },
      'variant:choice-tile': {
        borderRadius: 'var(--radius-element)',
        backgroundColor: 'var(--color-background-card)',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: 'var(--color-border)',
        boxShadow: 'none',
        minHeight: '72px',
      },
      'variant:choice-tile-selected': {
        borderRadius: 'var(--radius-element)',
        backgroundColor: 'color-mix(in srgb, var(--color-accent) 10%, var(--color-background-card))',
        borderWidth: '2px',
        borderStyle: 'solid',
        borderColor: 'var(--color-accent)',
        boxShadow: 'none',
        minHeight: '72px',
      },
      // C21 sticky action bar & sticky filter/month header
      'variant:sticky-glass': {
        borderRadius: 'var(--radius-container)',
        backgroundColor: 'var(--prtu-glass-bg)',
        backdropFilter: 'var(--prtu-glass-blur)',
        WebkitBackdropFilter: 'var(--prtu-glass-blur)',
        borderWidth: '0.5px',
        borderStyle: 'solid',
        borderColor: 'var(--color-border)',
        boxShadow: 'var(--shadow-low)',
        position: 'sticky',
        bottom: '0px',
        zIndex: '10',
      },
      'variant:sticky-glass-solid': {
        borderRadius: 'var(--radius-container)',
        backgroundColor: 'var(--color-background-card)',
        backdropFilter: 'none',
        WebkitBackdropFilter: 'none',
        borderWidth: '0.5px',
        borderStyle: 'solid',
        borderColor: 'var(--color-border)',
        boxShadow: 'var(--shadow-low)',
        position: 'sticky',
        bottom: '0px',
        zIndex: '10',
      },
      'variant:sticky-header': {
        borderRadius: '0px',
        backgroundColor: 'var(--prtu-glass-bg)',
        backdropFilter: 'var(--prtu-glass-blur)',
        WebkitBackdropFilter: 'var(--prtu-glass-blur)',
        borderWidth: '0px',
        boxShadow: 'none',
        position: 'sticky',
        top: '0px',
        zIndex: '10',
      },
      // C02 floating glass capsule tab bar (replaces dark gradient dock)
      'variant:dock-shell': {
        borderRadius: '9999px',
        backgroundColor: 'var(--prtu-glass-bg)',
        backdropFilter: 'var(--prtu-glass-blur)',
        WebkitBackdropFilter: 'var(--prtu-glass-blur)',
        borderWidth: '0.5px',
        borderStyle: 'solid',
        borderColor: 'var(--color-border)',
        boxShadow: 'var(--shadow-med)',
        minHeight: '64px',
        overflow: 'hidden',
        '@dark': {
          boxShadow: 'none',
        },
      },
      'variant:dock-shell-solid': {
        borderRadius: '9999px',
        backgroundColor: 'var(--color-background-card)',
        backdropFilter: 'none',
        WebkitBackdropFilter: 'none',
        borderWidth: '0.5px',
        borderStyle: 'solid',
        borderColor: 'var(--color-border)',
        boxShadow: 'var(--shadow-med)',
        minHeight: '64px',
        overflow: 'hidden',
        '@dark': {
          boxShadow: 'none',
        },
      },
      'variant:dock-track': {
        borderRadius: '9999px',
        backgroundColor: 'transparent',
        borderWidth: '0px',
        boxShadow: 'none',
      },
      'variant:dock-tab': {
        borderRadius: '9999px',
        backgroundColor: 'transparent',
        borderWidth: '0px',
        boxShadow: 'none',
        color: 'var(--color-text-secondary)',
        minWidth: '0px',
        minHeight: '56px',
      },
      'variant:dock-tab-active': {
        borderRadius: '9999px',
        backgroundColor: 'light-dark(#E9E9EE, #3A3A3C)',
        backgroundImage: 'none',
        borderWidth: '0px',
        boxShadow: 'none',
        color: 'var(--color-text-accent)',
        minWidth: '0px',
        minHeight: '56px',
      },
      // C28 month tiles (64px tall, radius 12, status tints)
      'variant:month-tile-paid': {
        borderRadius: 'var(--radius-element)',
        backgroundColor: 'color-mix(in srgb, var(--color-success) 14%, var(--color-background-card))',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: 'color-mix(in srgb, var(--color-success) 32%, transparent)',
        minHeight: '64px',
      },
      'variant:month-tile-due': {
        borderRadius: 'var(--radius-element)',
        backgroundColor: 'color-mix(in srgb, var(--color-warning) 14%, var(--color-background-card))',
        borderWidth: '1.5px',
        borderStyle: 'solid',
        borderColor: 'var(--color-warning)',
        minHeight: '64px',
      },
      'variant:month-tile-missed': {
        borderRadius: 'var(--radius-element)',
        backgroundColor: 'color-mix(in srgb, var(--color-error) 12%, var(--color-background-card))',
        borderWidth: '1.5px',
        borderStyle: 'solid',
        borderColor: 'var(--color-error)',
        minHeight: '64px',
      },
      'variant:month-tile-empty': {
        borderRadius: 'var(--radius-element)',
        backgroundColor: 'var(--color-background-muted)',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: 'transparent',
        minHeight: '64px',
      },
      // Desktop GitHub-style contribution heatmap cells (kept for desktop layout)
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
      'variant:gpay-poll': {
        borderRadius: 'var(--radius-container)',
        backgroundColor: 'var(--color-background-card)',
        borderWidth: '0px',
        boxShadow: 'none',
        overflow: 'hidden',
      },
    },
    'clickable-card': {
      base: {
        transition:
          'transform var(--duration-fast) var(--ease-move), box-shadow var(--duration-fast) var(--ease-move), background-color var(--duration-fast) var(--ease-move)',
        ':active': {
          transform: 'scale(0.97)',
        },
      },
    },
    dialog: {
      base: {
        borderRadius: 'var(--radius-page)',
        backgroundColor: 'var(--color-background-card)',
        backdropFilter: 'none',
        WebkitBackdropFilter: 'none',
      },
    },
    'bottom-sheet': {
      base: {
        borderTopLeftRadius: 'var(--radius-page)',
        borderTopRightRadius: 'var(--radius-page)',
        backgroundColor: 'var(--color-background-card)',
        backdropFilter: 'none',
        WebkitBackdropFilter: 'none',
      },
    },
    popover: {
      base: {
        borderRadius: 'var(--radius-container)',
        backgroundColor: 'var(--prtu-glass-bg)',
        backdropFilter: 'var(--prtu-glass-blur)',
        WebkitBackdropFilter: 'var(--prtu-glass-blur)',
        boxShadow: 'var(--shadow-med)',
        '@dark': {
          boxShadow: 'none',
        },
      },
    },
    toast: {
      base: {
        borderRadius: '0.875rem',
        backgroundColor: 'var(--color-background-inverted)',
        color: 'var(--color-background-card)',
      },
    },
    text: {
      'color:success': {
        color: 'var(--color-text-success)',
      },
      'color:warning': {
        color: 'var(--color-text-warning)',
      },
      'color:error': {
        color: 'var(--color-text-error)',
      },
    },
    token: {
      base: {
        borderRadius: '9999px',
        fontWeight: '600',
        transition:
          'transform var(--duration-fast) var(--ease-move), background-color var(--duration-fast) var(--ease-move), color var(--duration-fast) var(--ease-move)',
      },
      'color:green': {
        backgroundColor: 'color-mix(in srgb, var(--color-success) 14%, var(--color-background-card))',
        color: 'var(--color-text-success)',
      },
      'color:orange': {
        backgroundColor: 'color-mix(in srgb, var(--color-warning) 14%, var(--color-background-card))',
        color: 'var(--color-text-warning)',
      },
      'color:red': {
        backgroundColor: 'color-mix(in srgb, var(--color-error) 12%, var(--color-background-card))',
        color: 'var(--color-text-error)',
      },
      'color:gray': {
        backgroundColor: 'var(--color-background-muted)',
        color: 'var(--color-text-secondary)',
      },
      'color:blue': {
        backgroundColor: 'color-mix(in srgb, var(--color-accent) 10%, var(--color-background-card))',
        color: 'var(--color-text-accent)',
      },
      'color:verb': {
        backgroundColor: 'var(--color-accent)',
        color: 'var(--color-on-accent)',
        fontWeight: '600',
      },
      'color:on-card': {
        backgroundColor: 'rgba(255, 255, 255, 0.16)',
        color: '#FFFFFF',
        fontWeight: '600',
      },
    },
    'toggle-button': {
      base: {
        borderRadius: '9999px',
        minHeight: '36px',
        backgroundColor: 'var(--color-background-card)',
        borderWidth: '0.5px',
        borderStyle: 'solid',
        borderColor: 'var(--color-border)',
        color: 'var(--color-text-primary)',
      },
      isPressed: {
        backgroundColor: 'var(--color-text-primary)',
        borderColor: 'var(--color-text-primary)',
        color: 'var(--color-background-card)',
      },
    },
    'text-input': {
      base: {
        borderRadius: 'var(--radius-element)',
      },
      'size:lg': {
        minHeight: '44px',
        borderRadius: '9999px',
        backgroundColor: 'var(--color-background-muted)',
        borderColor: 'transparent',
        fontSize: 'var(--font-size-base)',
      },
    },
    'number-input': {
      base: {
        borderRadius: 'var(--radius-element)',
      },
      'size:lg': {
        minHeight: '60px',
        borderRadius: 'var(--radius-element)',
        fontSize: 'var(--font-size-4xl)',
        fontWeight: '600',
        textAlign: 'center',
        fontVariantNumeric: 'tabular-nums',
      },
    },
    'segmented-control': {
      base: {
        borderRadius: '9999px',
        backgroundColor: 'var(--color-background-muted)',
      },
      'size:lg': {
        minHeight: '44px',
      },
    },
    'segmented-control-item': {
      base: {
        borderRadius: '9999px',
      },
      'size:lg': {
        minHeight: '40px',
      },
    },
    'progress-bar-track': {
      base: {
        height: '8px',
        borderRadius: '9999px',
        backgroundColor: 'var(--color-background-muted)',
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
