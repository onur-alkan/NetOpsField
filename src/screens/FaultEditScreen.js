import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { usePreventRemove } from '@react-navigation/native';
import { useSQLiteContext } from 'expo-sqlite';

import AppCard from '../components/AppCard';
import demoDevices from '../data/demoDevices';
import {
  getFaultById,
  updateFaultInterventionNote,
} from '../database/faultRepository';
import {
  colors,
  pressableOpacity,
  radius,
  spacing,
  typography,
} from '../theme/theme';
import { createConfirmDialogGuard } from '../utils/confirmDialogGuard';
import { successHaptic, warningHaptic } from '../utils/haptics';

function normalizeNote(value) {
  return typeof value === 'string' ? value.trim() : '';
}

export default function FaultEditScreen({ navigation, route }) {
  const { faultId } = route.params;
  const db = useSQLiteContext();
  const saveLockRef = useRef(false);
  const discardGuardRef = useRef(null);
  const exitRequestedRef = useRef(false);

  if (discardGuardRef.current === null) {
    discardGuardRef.current = createConfirmDialogGuard();
  }

  const [fault, setFault] = useState(null);
  const [note, setNote] = useState('');
  const [initialNote, setInitialNote] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [leaveAllowed, setLeaveAllowed] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [loadError, setLoadError] = useState('');

  const isDirty = normalizeNote(note) !== normalizeNote(initialNote);
  const preventLeave = !leaveAllowed && (isDirty || saving);

  useEffect(() => {
    let active = true;

    async function loadFault() {
      setLoading(true);
      setLoadError('');

      try {
        const faultRow = await getFaultById(db, faultId);

        if (!active) {
          return;
        }

        if (!faultRow) {
          setFault(null);
          setLoadError('Arıza kaydı bulunamadı.');
          return;
        }

        const currentNote =
          typeof faultRow.intervention_note === 'string'
            ? faultRow.intervention_note
            : '';

        setFault(faultRow);
        setNote(currentNote);
        setInitialNote(currentNote);
      } catch (error) {
        if (active) {
          setFault(null);
          setLoadError('Arıza kaydı yüklenirken bir hata oluştu.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadFault();

    return () => {
      active = false;
    };
  }, [db, faultId]);

  useEffect(() => {
    if (!leaveAllowed || !exitRequestedRef.current) {
      return;
    }

    exitRequestedRef.current = false;
    navigation.goBack();
  }, [leaveAllowed, navigation]);

  usePreventRemove(preventLeave, ({ data }) => {
    if (saving) {
      return;
    }

    const session = discardGuardRef.current.tryBegin();

    if (!session) {
      return;
    }

    try {
      Alert.alert(
        'Kaydedilmemiş değişiklikler',
        'Değişiklikler kaydedilmeden çıkmak istiyor musunuz?',
        [
          {
            text: 'Vazgeç',
            style: 'cancel',
            onPress: () => {
              session.release();
            },
          },
          {
            text: 'Çık',
            style: 'destructive',
            onPress: () => {
              session.confirm(() => {
                navigation.dispatch(data.action);
              });
            },
          },
        ],
        {
          cancelable: true,
          onDismiss: () => {
            session.release();
          },
        }
      );
    } catch (error) {
      session.release();
    }
  });

  const requestSafeExit = useCallback(() => {
    exitRequestedRef.current = true;
    setLeaveAllowed(true);
  }, []);

  async function handleSave() {
    if (saveLockRef.current || saving || saved || !fault) {
      return;
    }

    setErrorMessage('');

    const nextNote = normalizeNote(note);

    if (nextNote === normalizeNote(initialNote)) {
      requestSafeExit();
      return;
    }

    saveLockRef.current = true;
    setSaving(true);

    try {
      const result = await updateFaultInterventionNote(db, faultId, nextNote);

      if (!result.ok) {
        saveLockRef.current = false;
        setSaving(false);
        warningHaptic();

        if (result.reason === 'not_found' || result.reason === 'invalid_id') {
          setErrorMessage('Arıza kaydı bulunamadı.');
          return;
        }

        setErrorMessage(
          'Not güncellenirken bir hata oluştu. Lütfen tekrar deneyin.'
        );
        return;
      }

      setSaved(true);
      setInitialNote(nextNote);
      setSaving(false);
      successHaptic();
      requestSafeExit();
    } catch (error) {
      saveLockRef.current = false;
      setSaving(false);
      warningHaptic();
      setErrorMessage(
        'Not güncellenirken bir hata oluştu. Lütfen tekrar deneyin.'
      );
    }
  }

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (loadError || !fault) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>
          {loadError || 'Arıza kaydı bulunamadı.'}
        </Text>
        <Pressable
          style={({ pressed }) => [
            styles.secondaryButton,
            pressed ? styles.secondaryButtonPressed : null,
          ]}
          onPress={() => navigation.goBack()}
          accessibilityRole="button"
          accessibilityLabel="Geri dön"
        >
          <Text style={styles.secondaryButtonText}>Geri Dön</Text>
        </Pressable>
      </View>
    );
  }

  const device = demoDevices.find((item) => item.id === fault.device_id);
  const deviceName = device ? device.name : fault.device_id;

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.title} accessibilityRole="header">
          Arıza Kaydını Düzenle
        </Text>

        <AppCard style={styles.infoCard}>
          <InfoRow label="Cihaz" value={deviceName} />
          <InfoRow label="Arıza türü" value={fault.fault_type_title} />
          <InfoRow label="Sonuç" value={fault.result_title} last />
        </AppCard>

        <Text style={styles.readOnlyHint}>
          Tanı sonucu ve kontrol adımları değiştirilemez. Yalnızca müdahale
          notu güncellenir.
        </Text>

        <Text style={styles.sectionTitle}>Yapılan müdahale / not</Text>
        <TextInput
          style={styles.input}
          multiline
          numberOfLines={5}
          textAlignVertical="top"
          placeholder="Kısa not yazın..."
          placeholderTextColor={colors.textMuted}
          value={note}
          onChangeText={setNote}
          editable={!saving && !saved}
          accessibilityLabel="Yapılan müdahale notu"
        />

        {errorMessage ? (
          <Text style={styles.errorText} accessibilityLiveRegion="polite">
            {errorMessage}
          </Text>
        ) : null}

        <Pressable
          style={({ pressed }) => [
            styles.primaryButton,
            saving || saved ? styles.primaryButtonDisabled : null,
            pressed && !saving && !saved ? styles.primaryButtonPressed : null,
          ]}
          onPress={handleSave}
          disabled={saving || saved}
          accessibilityRole="button"
          accessibilityLabel="Değişiklikleri kaydet"
          accessibilityState={{ disabled: saving || saved }}
        >
          <Text style={styles.primaryButtonText}>
            {saved
              ? 'Kaydedildi'
              : saving
                ? 'Kaydediliyor...'
                : 'Değişiklikleri Kaydet'}
          </Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [
            styles.secondaryButton,
            saving || saved ? styles.secondaryButtonDisabled : null,
            pressed && !saving && !saved
              ? styles.secondaryButtonPressed
              : null,
          ]}
          onPress={() => navigation.goBack()}
          disabled={saving || saved}
          accessibilityRole="button"
          accessibilityLabel="İptal"
        >
          <Text style={styles.secondaryButtonText}>İptal</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function InfoRow({ label, value, last }) {
  return (
    <View style={[styles.infoRow, last && styles.infoRowLast]}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.xxl,
    paddingBottom: 40,
  },
  centered: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xxl,
  },
  title: {
    ...typography.title,
    marginBottom: spacing.lg,
  },
  infoCard: {
    marginBottom: spacing.md,
    paddingVertical: spacing.sm,
  },
  infoRow: {
    paddingVertical: spacing.md - 2,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  infoRowLast: {
    borderBottomWidth: 0,
  },
  infoLabel: {
    ...typography.label,
    marginBottom: 2,
  },
  infoValue: {
    fontSize: 15,
    color: colors.textPrimary,
    fontWeight: '500',
  },
  readOnlyHint: {
    ...typography.meta,
    lineHeight: 20,
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  input: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    minHeight: 120,
    fontSize: 15,
    color: colors.textPrimary,
    marginBottom: spacing.lg,
  },
  primaryButton: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    minHeight: 48,
    paddingVertical: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  primaryButtonPressed: {
    backgroundColor: colors.primaryDark,
    opacity: pressableOpacity.pressed,
  },
  primaryButtonDisabled: {
    opacity: pressableOpacity.disabled,
  },
  primaryButtonText: {
    ...typography.button,
    fontSize: 16,
  },
  secondaryButton: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    minHeight: 48,
    paddingVertical: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonPressed: {
    backgroundColor: colors.borderSubtle,
    opacity: pressableOpacity.pressed,
  },
  secondaryButtonDisabled: {
    opacity: pressableOpacity.disabled,
  },
  secondaryButtonText: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  errorText: {
    fontSize: 14,
    color: colors.danger,
    lineHeight: 20,
    marginBottom: spacing.md,
    textAlign: 'center',
  },
});
