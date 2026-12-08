export const lightColors = {
  // Winter Wonderland / Candy Cane & Evergreen Frost
  background: '#F4F9FF',
  surface: '#FFFFFF',
  surfaceSubtle: '#EAF3FB',
  card: '#FFFFFF',
  primary: '#C81E2B', // Festive Holly Crimson
  primarySubtle: '#FEF2F2',
  accentLight: '#FEE2E2',
  absent: '#C81E2B',
  absentBg: '#FEF2F2',
  absentBorder: '#FECACA',
  absentText: '#991B1B',
  present: '#15803D', // Pine Evergreen
  presentBg: '#ECFDF5',
  presentBorder: '#A7F3D0',
  presentText: '#166534',
  star: '#D97706', // Christmas Tree Star Gold
  starBg: '#FEF3C7',
  textPrimary: '#0E241C',
  textSecondary: '#435E53',
  textMuted: '#738C82',
  textTertiary: '#8DA399',
  border: '#D5E3DC',
  borderLight: '#E7F0EB',
  borderStrong: '#B5CCC0',
  divider: '#E2ECE7',
  searchBg: '#EBF3F0',
  inputBg: '#F4F9F6',
  // Holiday accent tokens
  festiveRed: '#C81E2B',
  festiveRedDark: '#991B1B',
  festiveGreen: '#15803D',
  festiveGreenSubtle: '#ECFDF5',
  festiveGold: '#D97706',
  festiveGoldLight: '#FDE68A',
  frostBlue: '#38BDF8',
  frostIce: '#E0F2FE',
  snowCap: '#FFFFFF',
};

/**
 * Christmas Eve Hearth & Northern Lights dark theme.
 * Deep midnight pine-forest background (#0A1612) with spruce card surfaces (#12241D),
 * glowing ornament red (#EF4444), evergreen (#4ADE80), and warm starlight gold (#FBBF24).
 */
export const darkColors: typeof lightColors = {
  background: '#0A1612',
  surface: '#12241D',
  surfaceSubtle: '#1A3229',
  card: '#12241D',
  primary: '#EF4444',
  primarySubtle: 'rgba(239, 68, 68, 0.16)',
  accentLight: 'rgba(239, 68, 68, 0.12)',
  absent: '#F87171',
  absentBg: 'rgba(248, 113, 113, 0.16)',
  absentBorder: 'rgba(248, 113, 113, 0.32)',
  absentText: '#FCA5A5',
  present: '#4ADE80',
  presentBg: 'rgba(74, 222, 128, 0.15)',
  presentBorder: 'rgba(74, 222, 128, 0.30)',
  presentText: '#86EFAC',
  star: '#FBBF24',
  starBg: 'rgba(251, 191, 36, 0.18)',
  textPrimary: '#F3FAF6',
  textSecondary: '#A4C2B5',
  textMuted: '#6E8E80',
  textTertiary: '#4E6B5F',
  border: '#234034',
  borderLight: '#1A3229',
  borderStrong: '#305747',
  divider: '#1F3A2F',
  searchBg: '#162B23',
  inputBg: '#162B23',
  // Holiday accent tokens
  festiveRed: '#EF4444',
  festiveRedDark: '#B91C1C',
  festiveGreen: '#22C55E',
  festiveGreenSubtle: 'rgba(34, 197, 94, 0.14)',
  festiveGold: '#FBBF24',
  festiveGoldLight: '#FDE68A',
  frostBlue: '#7DD3FC',
  frostIce: 'rgba(125, 211, 252, 0.18)',
  snowCap: '#E2F1FF',
};

export type ThemeColors = typeof lightColors;

export const theme = {
  colors: lightColors,
  typography: {
    sizes: {
      screenTitle: 22,
      sectionTitle: 13,
      body: 15,
      bodySmall: 13,
      caption: 11,
      periodNumber: 15,
      tabularNum: 14,
    },
    weights: {
      bold: '700' as const,
      semibold: '600' as const,
      medium: '500' as const,
      regular: '400' as const,
    },
  },
  spacing: {
    xxs: 2,
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    xxl: 24,
    xxxl: 32,
  },
  borderRadius: {
    xs: 3,
    sm: 4,
    md: 6,
    lg: 8,
    full: 9999,
  },
  layout: {
    maxContentWidth: 640,
  },
};
