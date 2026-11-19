import { StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing } from '../theme/theme';

const VARIANTS = {
  success: {
    backgroundColor: '#DCFCE7',
    textColor: colors.success,
  },
  danger: {
    backgroundColor: '#FEE2E2',
    textColor: colors.danger,
  },
  warning: {
    backgroundColor: '#FEF3C7',
    textColor: colors.warning,
  },
  primary: {
    backgroundColor: '#DBEAFE',
    textColor: colors.primary,
  },
  accent: {
    backgroundColor: '#CFFAFE',
    textColor: colors.accent,
  },
  neutral: {
    backgroundColor: colors.borderSubtle,
    textColor: colors.textSecondary,
  },
};

export default function StatusChip({ label, variant = 'neutral', style }) {
  const palette = VARIANTS[variant] || VARIANTS.neutral;

  return (
    <View
      style={[
        styles.chip,
        {
          backgroundColor: palette.backgroundColor,
        },
        style,
      ]}
    >
      <Text style={[styles.label, { color: palette.textColor }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    alignSelf: 'flex-start',
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
  },
});
