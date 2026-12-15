import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import demoDevices from '../data/demoDevices';
import { getFaultTypes } from '../data/troubleshootingRules';
import {
  colors,
  pressableOpacity,
  radius,
  spacing,
  typography,
} from '../theme/theme';
import { selectionHaptic } from '../utils/haptics';

export default function CreateFaultScreen({ navigation, route }) {
  const { deviceId } = route.params;
  const device = demoDevices.find((item) => item.id === deviceId);
  const faultTypes = getFaultTypes();
  const [selectedFaultTypeId, setSelectedFaultTypeId] = useState(null);

  if (!device) {
    return (
      <View style={styles.container}>
        <Text style={styles.emptyText}>Cihaz bulunamadı.</Text>
      </View>
    );
  }

  function handleStart() {
    const startedAt = new Date().toISOString();

    navigation.navigate('Troubleshooting', {
      deviceId,
      faultTypeId: selectedFaultTypeId,
      startedAt,
    });
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Arıza Kaydı Oluştur</Text>
      <Text style={styles.deviceName}>{device.name}</Text>
      <Text style={styles.hint}>Arıza türünü seçin:</Text>

      <View style={styles.list}>
        {faultTypes.map((faultType) => {
          const selected = selectedFaultTypeId === faultType.id;

          return (
            <Pressable
              key={faultType.id}
              style={({ pressed }) => [
                styles.card,
                selected && styles.cardSelected,
                pressed ? styles.cardPressed : null,
              ]}
              onPress={() => {
                selectionHaptic();
                setSelectedFaultTypeId(faultType.id);
              }}
            >
              <Text
                style={[styles.cardText, selected && styles.cardTextSelected]}
              >
                {faultType.title}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {selectedFaultTypeId ? (
        <Pressable
          style={({ pressed }) => [
            styles.primaryButton,
            pressed ? styles.primaryButtonPressed : null,
          ]}
          onPress={handleStart}
        >
          <Text style={styles.primaryButtonText}>Kontrole Başla</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    padding: spacing.xxl,
  },
  title: {
    ...typography.title,
    marginBottom: spacing.sm,
  },
  deviceName: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: spacing.xl,
  },
  hint: {
    ...typography.body,
    marginBottom: spacing.md,
  },
  list: {
    gap: spacing.md,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.softPrimary,
  },
  cardPressed: {
    opacity: pressableOpacity.pressed,
  },
  cardText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  cardTextSelected: {
    color: colors.primary,
  },
  primaryButton: {
    marginTop: spacing.xxxl,
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    minHeight: 48,
    paddingVertical: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonPressed: {
    backgroundColor: colors.primaryDark,
    opacity: pressableOpacity.pressed,
  },
  primaryButtonText: {
    ...typography.button,
    fontSize: 16,
  },
  emptyText: {
    ...typography.body,
  },
});
