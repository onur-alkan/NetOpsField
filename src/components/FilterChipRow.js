import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';

import { colors, pressableOpacity, radius, spacing } from '../theme/theme';
import { selectionHaptic } from '../utils/haptics';

export default function FilterChipRow({ options, selectedKey, onSelect, style }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={[styles.scroll, style]}
      contentContainerStyle={styles.row}
    >
      {options.map((option) => {
        const selected = option.key === selectedKey;

        return (
          <Pressable
            key={option.key}
            onPress={() => {
              selectionHaptic();
              onSelect(option.key);
            }}
            style={({ pressed }) => [
              styles.chip,
              selected ? styles.chipSelected : null,
              pressed ? styles.chipPressed : null,
            ]}
          >
            <Text
              style={[styles.chipText, selected ? styles.chipTextSelected : null]}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 0,
    flexShrink: 0,
    marginBottom: spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  chip: {
    height: 44,
    paddingHorizontal: 15,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
  },
  chipSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipPressed: {
    opacity: pressableOpacity.pressed,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
    lineHeight: 16,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  chipTextSelected: {
    color: colors.surface,
  },
});
