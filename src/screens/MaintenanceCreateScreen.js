import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { usePreventRemove } from '@react-navigation/native';
import { useSQLiteContext } from 'expo-sqlite';

import demoDevices from '../data/demoDevices';
import maintenanceChecklist from '../data/maintenanceChecklist';
import { saveMaintenance } from '../database/maintenanceRepository';
import { applyMaintenanceReminderAfterCommit } from '../services/maintenanceReminderLifecycle';
import {
  colors,
  pressableOpacity,
  radius,
  spacing,
  typography,
} from '../theme/theme';
import { parseNextDueDate } from '../utils/dateUtils';
import {
  selectionHaptic,
  successHaptic,
  warningHaptic,
} from '../utils/haptics';

export default function MaintenanceCreateScreen({ navigation, route }) {
  const { deviceId } = route.params;
  const db = useSQLiteContext();
  const saveLockRef = useRef(false);
  const exitRequestedRef = useRef(false);
  const device = demoDevices.find((item) => item.id === deviceId);

  const [checkedItems, setCheckedItems] = useState({});
  const [notes, setNotes] = useState('');
  const [nextDueText, setNextDueText] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [leaveAllowed, setLeaveAllowed] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const preventLeave = !leaveAllowed && saving;

  useEffect(() => {
    if (!leaveAllowed || !exitRequestedRef.current) {
      return;
    }

    exitRequestedRef.current = false;
    navigation.popTo('DeviceDetail', { deviceId });
  }, [leaveAllowed, navigation, deviceId]);

  usePreventRemove(preventLeave, () => {});

  const requestReturnToDeviceDetail = useCallback(() => {
    exitRequestedRef.current = true;
    setLeaveAllowed(true);
  }, []);

  if (!device) {
    return (
      <View style={styles.container}>
        <Text style={styles.emptyText}>Cihaz bulunamadı.</Text>
      </View>
    );
  }

  function toggleCheck(key) {
    if (saving || saved) {
      return;
    }

    selectionHaptic();
    setCheckedItems((current) => ({
      ...current,
      [key]: !current[key],
    }));
  }

  async function handleComplete() {
    if (saving || saved || saveLockRef.current) {
      return;
    }

    setErrorMessage('');

    const parsedDate = parseNextDueDate(nextDueText);

    if (!parsedDate.ok) {
      warningHaptic();
      setErrorMessage(parsedDate.error);
      return;
    }

    saveLockRef.current = true;
    setSaving(true);

    try {
      const completedAt = new Date().toISOString();
      const checks = maintenanceChecklist.map((item, index) => ({
        itemKey: item.key,
        itemLabel: item.label,
        isCompleted: !!checkedItems[item.key],
        sequenceNo: index + 1,
      }));

      const maintenanceId = await saveMaintenance(
        db,
        {
          deviceId,
          completedAt,
          nextDueAt: parsedDate.iso,
          notes: notes.trim(),
          notificationId: null,
        },
        checks
      );

      // DB commit succeeded. Keep saveLock/saved so CREATE cannot duplicate-write.
      setSaved(true);
      successHaptic();

      // Notification reconcile/schedule is post-commit and not atomic with SQLite.
      let reminderMessage = '';

      try {
        const reminderResult = await applyMaintenanceReminderAfterCommit({
          db,
          deviceId,
          deviceLabel: device.name,
          maintenanceId,
          nextDueDate: parsedDate.date || null,
        });

        if (reminderResult?.warning) {
          reminderMessage = reminderResult.warning;
        }
      } catch (error) {
        reminderMessage =
          'Bakım kaydedildi ancak hatırlatma oluşturulurken bir sorun oluştu.';
      }

      if (reminderMessage) {
        Alert.alert('Bilgi', reminderMessage, [
          {
            text: 'Tamam',
            onPress: () => {
              requestReturnToDeviceDetail();
            },
          },
        ]);
      } else {
        requestReturnToDeviceDetail();
      }
    } catch (error) {
      saveLockRef.current = false;
      warningHaptic();
      setErrorMessage(
        'Bakım kaydı kaydedilirken bir hata oluştu. Lütfen tekrar deneyin.'
      );
      setSaving(false);
    }
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Bakım İşlemi</Text>
      <Text style={styles.deviceName}>{device.name}</Text>

      <Text style={styles.sectionTitle}>Kontrol Listesi</Text>

      {maintenanceChecklist.map((item) => {
        const checked = !!checkedItems[item.key];

        return (
          <Pressable
            key={item.key}
            style={({ pressed }) => [
              styles.checkRow,
              checked ? styles.checkRowChecked : null,
              pressed && !saving && !saved ? styles.checkRowPressed : null,
            ]}
            onPress={() => toggleCheck(item.key)}
            disabled={saving || saved}
          >
            <Text style={styles.checkMark}>{checked ? '✓' : '○'}</Text>
            <Text style={styles.checkLabel}>{item.label}</Text>
          </Pressable>
        );
      })}

      <Text style={styles.sectionTitle}>Bakım notu</Text>
      <TextInput
        style={styles.input}
        multiline
        numberOfLines={4}
        textAlignVertical="top"
        placeholder="Kısa not yazın..."
        placeholderTextColor="#8a97a6"
        value={notes}
        onChangeText={setNotes}
        editable={!saving && !saved}
      />

      <Text style={styles.sectionTitle}>Sonraki bakım tarihi</Text>
      <TextInput
        style={styles.dateInput}
        placeholder="GG.AA.YYYY"
        placeholderTextColor="#8a97a6"
        value={nextDueText}
        onChangeText={setNextDueText}
        editable={!saving && !saved}
        keyboardType="numbers-and-punctuation"
      />
      <Text style={styles.hint}>İsteğe bağlıdır.</Text>

      {errorMessage ? (
        <Text style={styles.errorText}>{errorMessage}</Text>
      ) : null}

      <Pressable
        style={({ pressed }) => [
          styles.primaryButton,
          (saving || saved) && styles.primaryButtonDisabled,
          pressed && !saving && !saved ? styles.primaryButtonPressed : null,
        ]}
        onPress={handleComplete}
        disabled={saving || saved}
      >
        <Text style={styles.primaryButtonText}>
          {saved ? 'Kaydedildi' : saving ? 'Kaydediliyor...' : 'Bakımı Tamamla'}
        </Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.xxl,
    paddingBottom: 40,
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
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.md,
    marginTop: spacing.sm,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    minHeight: 44,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.md,
  },
  checkRowChecked: {
    borderColor: colors.primary,
    backgroundColor: '#DBEAFE',
  },
  checkRowPressed: {
    opacity: pressableOpacity.pressed,
  },
  checkMark: {
    width: 28,
    fontSize: 18,
    fontWeight: '700',
    color: colors.primary,
  },
  checkLabel: {
    flex: 1,
    fontSize: 15,
    color: colors.textPrimary,
    lineHeight: 22,
  },
  input: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    minHeight: 100,
    fontSize: 15,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  dateInput: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    fontSize: 15,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  hint: {
    ...typography.meta,
    marginBottom: spacing.lg,
  },
  errorText: {
    fontSize: 14,
    color: colors.danger,
    lineHeight: 20,
    marginBottom: spacing.md,
  },
  primaryButton: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    minHeight: 44,
    paddingVertical: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonPressed: {
    opacity: pressableOpacity.pressed,
  },
  primaryButtonDisabled: {
    opacity: pressableOpacity.disabled,
  },
  primaryButtonText: {
    ...typography.button,
    fontSize: 16,
  },
  emptyText: {
    ...typography.body,
    padding: spacing.xxl,
  },
});
