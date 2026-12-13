import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { usePreventRemove } from '@react-navigation/native';
import { useSQLiteContext } from 'expo-sqlite';

import demoDevices from '../data/demoDevices';
import { saveFault } from '../database/faultRepository';
import { getFaultTypeById } from '../data/troubleshootingRules';
import {
  colors,
  pressableOpacity,
  radius,
  spacing,
  typography,
} from '../theme/theme';
import { successHaptic, warningHaptic } from '../utils/haptics';
import {
  deletePersistedFaultPhoto,
  persistFaultPhoto,
} from '../utils/photoStorage';

export default function FaultResultScreen({ navigation, route }) {
  const { deviceId, faultTypeId, resultId, startedAt, answers = [] } =
    route.params;
  const db = useSQLiteContext();
  const saveLockRef = useRef(false);
  const pickerLockRef = useRef(false);
  const exitRequestedRef = useRef(false);

  const device = demoDevices.find((item) => item.id === deviceId);
  const faultType = getFaultTypeById(faultTypeId);
  const result = faultType?.results?.[resultId];

  const [note, setNote] = useState('');
  const [status, setStatus] = useState(null);
  const [photoUri, setPhotoUri] = useState(null);
  const [showPhotoActions, setShowPhotoActions] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [pickerBusy, setPickerBusy] = useState(false);
  const [leaveAllowed, setLeaveAllowed] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const preventLeave = !leaveAllowed && saving;
  const photoActionsLocked = saving || saved || pickerBusy;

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

  if (!device || !faultType || !result) {
    return (
      <View style={styles.container}>
        <Text style={styles.emptyText}>Sonuç bulunamadı.</Text>
      </View>
    );
  }

  async function takePhoto() {
    if (saving || saved || pickerLockRef.current || saveLockRef.current) {
      return;
    }

    pickerLockRef.current = true;
    setPickerBusy(true);
    setErrorMessage('');

    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();

      if (!permission.granted) {
        warningHaptic();
        setErrorMessage('Fotoğraf çekmek için kamera izni gerekli.');
        return;
      }

      const resultPicker = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        quality: 0.8,
      });

      if (
        !saving &&
        !saved &&
        !saveLockRef.current &&
        !resultPicker.canceled &&
        resultPicker.assets?.[0]?.uri
      ) {
        setPhotoUri(resultPicker.assets[0].uri);
        setShowPhotoActions(false);
      }
    } catch (error) {
      warningHaptic();
      setErrorMessage(
        'Kamera açılırken bir hata oluştu. Lütfen tekrar deneyin.'
      );
    } finally {
      pickerLockRef.current = false;
      setPickerBusy(false);
    }
  }

  async function pickFromGallery() {
    if (saving || saved || pickerLockRef.current || saveLockRef.current) {
      return;
    }

    pickerLockRef.current = true;
    setPickerBusy(true);
    setErrorMessage('');

    try {
      const resultPicker = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.8,
      });

      if (
        !saving &&
        !saved &&
        !saveLockRef.current &&
        !resultPicker.canceled &&
        resultPicker.assets?.[0]?.uri
      ) {
        setPhotoUri(resultPicker.assets[0].uri);
        setShowPhotoActions(false);
      }
    } catch (error) {
      warningHaptic();
      setErrorMessage(
        'Galeri açılırken bir hata oluştu. Lütfen tekrar deneyin.'
      );
    } finally {
      pickerLockRef.current = false;
      setPickerBusy(false);
    }
  }

  function removePhoto() {
    if (saving || saved || pickerLockRef.current || saveLockRef.current) {
      return;
    }

    setPhotoUri(null);
    setShowPhotoActions(false);
  }

  async function handleComplete() {
    if (
      !status ||
      saving ||
      saved ||
      saveLockRef.current ||
      pickerLockRef.current
    ) {
      return;
    }

    saveLockRef.current = true;
    setSaving(true);
    setErrorMessage('');

    let createdPhotoUri = null;

    try {
      const completedAt = new Date().toISOString();
      let persistentPhotoUri = null;

      if (photoUri) {
        persistentPhotoUri = await persistFaultPhoto(photoUri);
        createdPhotoUri = persistentPhotoUri;
      }

      await saveFault(
        db,
        {
          deviceId,
          faultTypeId,
          faultTypeTitle: faultType.title,
          resultId,
          resultTitle: result.title,
          resultDescription: result.description,
          recommendation: result.recommendation,
          interventionNote: note.trim(),
          status,
          startedAt: startedAt || completedAt,
          completedAt,
        },
        answers,
        persistentPhotoUri
          ? {
              deviceId,
              uri: persistentPhotoUri,
              createdAt: completedAt,
            }
          : null
      );

      createdPhotoUri = null;
      setSaved(true);
      successHaptic();
      requestReturnToDeviceDetail();
    } catch (error) {
      if (createdPhotoUri) {
        deletePersistedFaultPhoto(createdPhotoUri);
      }

      saveLockRef.current = false;
      warningHaptic();
      setErrorMessage(
        'Kayıt veya fotoğraf kaydedilirken bir hata oluştu. Lütfen tekrar deneyin.'
      );
      setSaving(false);
    }
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Kontrol Sonucu</Text>

      <View style={styles.infoCard}>
        <InfoRow label="Cihaz" value={device.name} />
        <InfoRow label="Arıza türü" value={faultType.title} />
        <InfoRow label="Sonuç" value={result.title} last />
      </View>

      <Text style={styles.sectionTitle}>Açıklama</Text>
      <Text style={styles.bodyText}>{result.description}</Text>

      <Text style={styles.sectionTitle}>Öneri</Text>
      <Text style={styles.bodyText}>{result.recommendation}</Text>

      <Text style={styles.sectionTitle}>Yapılan müdahale / not</Text>
      <TextInput
        style={styles.input}
        multiline
        numberOfLines={4}
        textAlignVertical="top"
        placeholder="Kısa not yazın..."
        placeholderTextColor="#8a97a6"
        value={note}
        onChangeText={setNote}
        editable={!saving && !saved}
      />

      <Text style={styles.sectionTitle}>Fotoğraf (isteğe bağlı)</Text>

      {!photoUri ? (
        <Pressable
          style={styles.secondaryButton}
          onPress={() => !photoActionsLocked && setShowPhotoActions(true)}
          disabled={photoActionsLocked}
        >
          <Text style={styles.secondaryButtonText}>Fotoğraf Ekle</Text>
        </Pressable>
      ) : (
        <View style={styles.photoPreviewBox}>
          <Image source={{ uri: photoUri }} style={styles.photoPreview} />
          <View style={styles.photoActionsRow}>
            <Pressable
              style={styles.secondaryButton}
              onPress={() => !photoActionsLocked && setShowPhotoActions(true)}
              disabled={photoActionsLocked}
            >
              <Text style={styles.secondaryButtonText}>Değiştir</Text>
            </Pressable>
            <Pressable
              style={styles.dangerButton}
              onPress={() => !photoActionsLocked && removePhoto()}
              disabled={photoActionsLocked}
            >
              <Text style={styles.dangerButtonText}>Kaldır</Text>
            </Pressable>
          </View>
        </View>
      )}

      {showPhotoActions && !photoActionsLocked ? (
        <View style={styles.photoChoiceBox}>
          <Pressable
            style={({ pressed }) => [
              styles.primaryButton,
              pressed ? styles.primaryButtonPressed : null,
            ]}
            onPress={takePhoto}
            disabled={photoActionsLocked}
          >
            <Text style={styles.primaryButtonText}>Fotoğraf Çek</Text>
          </Pressable>
          <Pressable
            style={({ pressed }) => [
              styles.primaryButton,
              styles.galleryButton,
              pressed ? styles.primaryButtonPressed : null,
            ]}
            onPress={pickFromGallery}
            disabled={photoActionsLocked}
          >
            <Text style={styles.primaryButtonText}>Galeriden Seç</Text>
          </Pressable>
          <Pressable
            style={({ pressed }) => [
              styles.secondaryButton,
              pressed ? styles.secondaryButtonPressed : null,
            ]}
            onPress={() => setShowPhotoActions(false)}
            disabled={photoActionsLocked}
          >
            <Text style={styles.secondaryButtonText}>Vazgeç</Text>
          </Pressable>
        </View>
      ) : null}

      <Text style={styles.sectionTitle}>Durum</Text>
      <View style={styles.statusRow}>
        <Pressable
          style={({ pressed }) => [
            styles.statusButton,
            status === 'resolved' ? styles.statusButtonSelected : null,
            pressed && !saving && !saved ? styles.statusButtonPressed : null,
          ]}
          onPress={() => !saving && !saved && setStatus('resolved')}
        >
          <Text
            style={[
              styles.statusButtonText,
              status === 'resolved' && styles.statusButtonTextSelected,
            ]}
          >
            Çözüldü
          </Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [
            styles.statusButton,
            status === 'open' ? styles.statusButtonSelected : null,
            pressed && !saving && !saved ? styles.statusButtonPressed : null,
          ]}
          onPress={() => !saving && !saved && setStatus('open')}
        >
          <Text
            style={[
              styles.statusButtonText,
              status === 'open' && styles.statusButtonTextSelected,
            ]}
          >
            Açık Kaldı
          </Text>
        </Pressable>
      </View>

      {status ? (
        <View style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>Özet</Text>
          <Text style={styles.summaryLine}>Cihaz: {device.name}</Text>
          <Text style={styles.summaryLine}>Arıza: {faultType.title}</Text>
          <Text style={styles.summaryLine}>Sonuç: {result.title}</Text>
          <Text style={styles.summaryLine}>
            Durum: {status === 'resolved' ? 'Çözüldü' : 'Açık Kaldı'}
          </Text>
          <Text style={styles.summaryLine}>
            Not: {note.trim() ? note.trim() : 'Not girilmedi'}
          </Text>
          <Text style={styles.summaryLine}>
            Fotoğraf: {photoUri ? 'Eklendi' : 'Yok'}
          </Text>
          <Text style={styles.summaryNote}>
            Tamamla ile kayıt SQLite veritabanına kaydedilecektir.
          </Text>
        </View>
      ) : null}

      {errorMessage ? (
        <Text style={styles.errorText}>{errorMessage}</Text>
      ) : null}

      {status ? (
        <Pressable
          style={({ pressed }) => [
            styles.primaryButton,
            (saving || saved || pickerBusy) && styles.primaryButtonDisabled,
            pressed && !saving && !saved && !pickerBusy
              ? styles.primaryButtonPressed
              : null,
          ]}
          onPress={handleComplete}
          disabled={saving || saved || pickerBusy}
        >
          <Text style={styles.primaryButtonText}>
            {saved ? 'Kaydedildi' : saving ? 'Kaydediliyor...' : 'Tamamla'}
          </Text>
        </Pressable>
      ) : null}
    </ScrollView>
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
    marginBottom: spacing.lg,
  },
  infoCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.xl,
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
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.sm,
    marginTop: spacing.sm,
  },
  bodyText: {
    ...typography.body,
    marginBottom: spacing.md,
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
  photoPreviewBox: {
    marginBottom: spacing.md,
  },
  photoPreview: {
    width: '100%',
    height: 220,
    borderRadius: radius.md,
    backgroundColor: colors.border,
    marginBottom: spacing.md,
  },
  photoActionsRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  photoChoiceBox: {
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  statusRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  statusButton: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    minHeight: 44,
    paddingVertical: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusButtonSelected: {
    borderColor: colors.primary,
    backgroundColor: '#DBEAFE',
  },
  statusButtonPressed: {
    opacity: pressableOpacity.pressed,
  },
  statusButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  statusButtonTextSelected: {
    color: colors.primary,
  },
  summaryCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.xl,
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  summaryLine: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
    lineHeight: 20,
  },
  summaryNote: {
    marginTop: spacing.sm,
    ...typography.meta,
    lineHeight: 20,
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
    marginBottom: spacing.md,
  },
  galleryButton: {
    backgroundColor: colors.accent,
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
  secondaryButton: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    minHeight: 44,
    paddingVertical: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  secondaryButtonPressed: {
    backgroundColor: colors.borderSubtle,
  },
  secondaryButtonText: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '600',
  },
  dangerButton: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: '#FECACA',
    minHeight: 44,
    paddingVertical: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  dangerButtonText: {
    color: colors.danger,
    fontSize: 15,
    fontWeight: '600',
  },
  emptyText: {
    ...typography.body,
    padding: spacing.xxl,
  },
});
