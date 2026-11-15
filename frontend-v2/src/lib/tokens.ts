/**
 * MM Education Suite (MMES)
 * Centralized Design Token System
 * Inspired by Minimal Apple Craftmanship
 */

export const BRAND_TOKENS = {
  colors: {
    // Primary Brand Palette
    walnut: '#76533E',
    walnutHover: '#5C3E2D',
    walnutActive: '#4A3022',
    walnutLight: '#F2ECE7',
    walnutBorder: '#E5D8CF',

    // Canvas & Surfaces
    warmIvory: '#F7F4EF',
    ivoryMuted: '#EFEBE4',
    white: '#FFFFFF',

    // Typographical Hierarchy
    espresso: '#33271F',       // Primary Headings & Critical Values
    espressoMuted: '#524339',  // Secondary Subheadings
    taupe: '#7E6C60',          // Body Text & Descriptions
    taupeMuted: '#A58A73',     // Metadata, Captions, Timestamps
    taupeLight: '#C4B2A3',     // Placeholder Text

    // Architectural Borders & Dividers
    sandstone: '#D8C5B3',      // Card Borders, Active Outlines
    sandstoneLight: '#EBE3DA', // Hairline Grid & Table Dividers
    sandstoneMuted: '#F4EFEB', // Subtle Nested Containers

    // Functional & Semantic States
    success: {
      text: '#225939',
      bg: '#EAF4EE',
      border: '#BCDCC7',
      dot: '#2E7D4E',
    },
    warning: {
      text: '#7A4D12',
      bg: '#FDF6E9',
      border: '#F4D8A6',
      dot: '#B7741E',
    },
    error: {
      text: '#7F231C',
      bg: '#FDF0EE',
      border: '#F7C6C2',
      dot: '#B33026',
    },
    info: {
      text: '#1E4968',
      bg: '#EDF5FB',
      border: '#BAD7EE',
      dot: '#2A6691',
    },
  },

  typography: {
    fontFamily: {
      sans: 'var(--font-inter, "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif)',
      mono: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
    },
    features: {
      tabularNums: '"tnum"',
      cv02: '"cv02"',
      cv03: '"cv03"',
      cv04: '"cv04"',
      cv11: '"cv11"',
    },
  },

  radius: {
    xs: '4px',
    sm: '6px',
    md: '10px',
    lg: '14px',
    xl: '18px',
    full: '9999px',
  },

  shadows: {
    subtle: '0 1px 2px 0 rgba(51, 39, 31, 0.04)',
    card: '0 2px 6px 0 rgba(51, 39, 31, 0.05), 0 1px 2px 0 rgba(51, 39, 31, 0.03)',
    float: '0 10px 30px -10px rgba(51, 39, 31, 0.12), 0 4px 6px -2px rgba(51, 39, 31, 0.04)',
    drawer: '-8px 0 24px -4px rgba(51, 39, 31, 0.12)',
    command: '0 20px 48px -12px rgba(51, 39, 31, 0.18), 0 1px 2px 0 rgba(51, 39, 31, 0.04)',
  },

  transitions: {
    swift: '140ms cubic-bezier(0.16, 1, 0.3, 1)',
    normal: '220ms cubic-bezier(0.16, 1, 0.3, 1)',
    smooth: '340ms cubic-bezier(0.16, 1, 0.3, 1)',
  },
} as const;

export type BrandColors = typeof BRAND_TOKENS.colors;

