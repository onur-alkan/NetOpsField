import { Pressable, StyleSheet, View } from 'react-native';

import { colors, pressableOpacity, radius, shadow, spacing } from '../theme/theme';

export default function AppCard({
  children,
  onPress,
  style,
  contentStyle,
  disabled = false,
}) {
  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        disabled={disabled}
        style={({ pressed }) => [
          styles.card,
          shadow.card,
          style,
          pressed && !disabled ? styles.pressed : null,
          disabled ? styles.disabled : null,
        ]}
      >
        <View style={contentStyle}>{children}</View>
      </Pressable>
    );
  }

  return <View style={[styles.card, shadow.card, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.lg,
  },
  pressed: {
    opacity: pressableOpacity.pressed,
    backgroundColor: colors.borderSubtle,
  },
  disabled: {
    opacity: pressableOpacity.disabled,
  },
});
