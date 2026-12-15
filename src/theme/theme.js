export const colors = {
  background: '#F8FAFC',
  surface: '#FFFFFF',
  textPrimary: '#0F172A',
  textSecondary: '#64748B',
  // Lighter muted meta text (~2.9:1 on white). Not for placeholders.
  textMuted: '#94A3B8',
  // Placeholder on white/surface backgrounds (~4.6:1) — prefer over textMuted.
  placeholder: '#64748B',
  primary: '#2563EB',
  primaryDark: '#1D4ED8',
  accent: '#0891B2',
  success: '#16A34A',
  warning: '#D97706',
  danger: '#DC2626',
  border: '#E2E8F0',
  borderSubtle: '#F1F5F9',
  overlay: 'rgba(15, 23, 42, 0.04)',
  // Soft status fills shared by chips and pressed states.
  softPrimary: '#DBEAFE',
  softDanger: '#FEE2E2',
  softSuccess: '#DCFCE7',
  softWarning: '#FEF3C7',
  softAccent: '#CFFAFE',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

export const radius = {
  sm: 8,
  md: 14,
  lg: 16,
  xl: 18,
};

export const typography = {
  hero: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  section: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  body: {
    fontSize: 15,
    fontWeight: '400',
    color: colors.textSecondary,
    lineHeight: 22,
  },
  label: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.textSecondary,
  },
  meta: {
    fontSize: 13,
    fontWeight: '400',
    color: colors.textSecondary,
  },
  button: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.surface,
  },
};

export const shadow = {
  card: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 1,
  },
};

export const pressableOpacity = {
  pressed: 0.88,
  disabled: 0.65,
};

const theme = {
  colors,
  spacing,
  radius,
  typography,
  shadow,
  pressableOpacity,
};

export default theme;
