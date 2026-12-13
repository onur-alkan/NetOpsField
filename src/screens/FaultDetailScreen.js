import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect, usePreventRemove } from '@react-navigation/native';
import { useSQLiteContext } from 'expo-sqlite';

import AppCard from '../components/AppCard';
import StatusChip from '../components/StatusChip';
import demoDevices from '../data/demoDevices';
import {
  deleteFault,
  getFaultAnswers,
  getFaultById,
  getPhotosByFault,
} from '../database/faultRepository';
import { generateFaultReport } from '../services/reportService';
import {
  colors,
  pressableOpacity,
  radius,
  spacing,
  typography,
} from '../theme/theme';
import { createConfirmDialogGuard } from '../utils/confirmDialogGuard';
import { successHaptic, warningHaptic } from '../utils/haptics';
import { cleanupDeletedFaultPhotoUris } from '../utils/photoStorage';

function formatDateTime(isoString) {
  if (!isoString) {
    return '-';
  }

  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }

  return date.toLocaleString('tr-TR');
}

function statusLabel(status) {
  return status === 'resolved' ? 'Çözüldü' : 'Açık';
}

export default function FaultDetailScreen({ navigation, route }) {
  const { faultId } = route.params;
  const db = useSQLiteContext();

  const deleteDialogGuardRef = useRef(null);
  const deleteLockRef = useRef(false);
  const exportLockRef = useRef(false);
  const editLockRef = useRef(false);
  const exitRequestedRef = useRef(false);

  if (deleteDialogGuardRef.current === null) {
    deleteDialogGuardRef.current = createConfirmDialogGuard();
  }

  const [fault, setFault] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [photo, setPhoto] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [exporting, setExporting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleted, setDeleted] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [leaveAllowed, setLeaveAllowed] = useState(false);
  const [actionError, setActionError] = useState('');

  const preventLeave = !leaveAllowed && deleting;

  function isIncompatibleActionActive() {
    const snapshot = deleteDialogGuardRef.current?.getSnapshot();

    return (
      loading ||
      exporting ||
      deleting ||
      deleted ||
      deleteLockRef.current ||
      exportLockRef.current ||
      editLockRef.current ||
      !!snapshot?.dialogOpen ||
      deleteDialogOpen
    );
  }

  useFocusEffect(
    useCallback(() => {
      let active = true;

      // Returning from FaultEdit restores edit availability.
      editLockRef.current = false;

      async function loadDetail() {
        if (deleted || deleteLockRef.current) {
          return;
        }

        setLoading(true);
        setErrorMessage('');

        try {
          const faultRow = await getFaultById(db, faultId);
          const answerRows = await getFaultAnswers(db, faultId);
          const photoRows = await getPhotosByFault(db, faultId);

          if (!active) {
            return;
          }

          if (!faultRow) {
            setErrorMessage('Arıza kaydı bulunamadı.');
            setFault(null);
            setAnswers([]);
            setPhoto(null);
            return;
          }

          setFault(faultRow);
          setAnswers(answerRows);
          setPhoto(photoRows.length > 0 ? photoRows[0] : null);
        } catch (error) {
          if (active) {
            setErrorMessage('Arıza detayı yüklenirken bir hata oluştu.');
          }
        } finally {
          if (active) {
            setLoading(false);
          }
        }
      }

      loadDetail();

      return () => {
        active = false;
      };
    }, [db, faultId, deleted])
  );

  useEffect(() => {
    if (!leaveAllowed || !exitRequestedRef.current) {
      return;
    }

    exitRequestedRef.current = false;
    navigation.goBack();
  }, [leaveAllowed, navigation]);

  usePreventRemove(preventLeave, () => {
    // Deletion in progress: block navigation-controlled removal silently.
  });

  const requestSafeExit = useCallback(() => {
    exitRequestedRef.current = true;
    setLeaveAllowed(true);
  }, []);

  async function performDelete() {
    if (
      deleteLockRef.current ||
      deleting ||
      deleted ||
      !fault ||
      exportLockRef.current ||
      exporting ||
      editLockRef.current
    ) {
      deleteDialogGuardRef.current?.resetForRetry();
      setDeleteDialogOpen(false);
      return;
    }

    deleteLockRef.current = true;
    setDeleting(true);
    setDeleteDialogOpen(false);
    setActionError('');

    try {
      const result = await deleteFault(db, faultId);

      if (!result.ok) {
        deleteLockRef.current = false;
        setDeleting(false);
        warningHaptic();

        if (result.reason === 'not_found' || result.reason === 'invalid_id') {
          setActionError('Arıza kaydı bulunamadı.');
          setFault(null);
          setErrorMessage('Arıza kaydı bulunamadı.');
          // Record is gone: keep dialog guard locked; no retry of a missing row.
          return;
        }

        // Transient persistence failure: allow a later confirmation retry.
        deleteDialogGuardRef.current?.resetForRetry();
        setActionError(
          'Arıza kaydı silinirken bir hata oluştu. Lütfen tekrar deneyin.'
        );
        return;
      }

      setDeleted(true);

      try {
        await cleanupDeletedFaultPhotoUris(db, result.photoUris);
      } catch (cleanupError) {
        // DB delete already committed. Cleanup failure must not retry SQL DELETE.
      }

      successHaptic();
      setDeleting(false);
      requestSafeExit();
    } catch (error) {
      deleteLockRef.current = false;
      setDeleting(false);
      deleteDialogGuardRef.current?.resetForRetry();
      warningHaptic();
      setActionError(
        'Arıza kaydı silinirken bir hata oluştu. Lütfen tekrar deneyin.'
      );
    }
  }

  function requestDelete() {
    if (isIncompatibleActionActive() || !fault) {
      return;
    }

    const guard = deleteDialogGuardRef.current;
    const session = guard.tryBegin();

    if (!session) {
      return;
    }

    setDeleteDialogOpen(true);

    try {
      Alert.alert(
        'Arıza kaydı silinsin mi?',
        'Bu arıza kaydı, ilişkili kontrol cevapları ve uygulamada saklanan fotoğraflarıyla birlikte silinecektir. Bu işlem geri alınamaz.',
        [
          {
            text: 'Vazgeç',
            style: 'cancel',
            onPress: () => {
              session.release();
              setDeleteDialogOpen(false);
            },
          },
          {
            text: 'Kaydı Sil',
            style: 'destructive',
            onPress: () => {
              session.confirm(() => {
                if (
                  exportLockRef.current ||
                  exporting ||
                  editLockRef.current
                ) {
                  deleteDialogGuardRef.current?.resetForRetry();
                  setDeleteDialogOpen(false);
                  setActionError(
                    'Başka bir işlem sürerken silme tamamlanamadı. Lütfen tekrar deneyin.'
                  );
                  return;
                }

                performDelete();
              });
            },
          },
        ],
        {
          cancelable: true,
          onDismiss: () => {
            session.release();
            setDeleteDialogOpen(false);
          },
        }
      );
    } catch (error) {
      session.release();
      setDeleteDialogOpen(false);
    }
  }

  function requestEdit() {
    if (isIncompatibleActionActive() || !fault) {
      return;
    }

    editLockRef.current = true;
    navigation.navigate('FaultEdit', { faultId });
  }

  async function handleExportPdf() {
    if (
      exportLockRef.current ||
      isIncompatibleActionActive()
    ) {
      return;
    }

    exportLockRef.current = true;
    setExporting(true);
    setActionError('');

    try {
      const [faultRow, answerRows] = await Promise.all([
        getFaultById(db, faultId),
        getFaultAnswers(db, faultId),
      ]);

      if (!faultRow) {
        warningHaptic();
        Alert.alert(
          'Rapor oluşturulamadı',
          'Arıza kaydı bulunamadı. PDF için güncel veri yüklenemedi.'
        );
        return;
      }

      const reportDevice = demoDevices.find(
        (item) => item.id === faultRow.device_id
      );
      const reportDeviceName = reportDevice
        ? reportDevice.name
        : faultRow.device_id;

      await generateFaultReport({
        device: reportDevice || {
          id: faultRow.device_id,
          name: reportDeviceName,
        },
        fault: faultRow,
        answers: answerRows,
      });
    } catch (error) {
      warningHaptic();
      Alert.alert(
        'Rapor oluşturulamadı',
        'PDF saha raporu hazırlanırken bir hata oluştu.'
      );
    } finally {
      exportLockRef.current = false;
      setExporting(false);
    }
  }

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (errorMessage || !fault) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>
          {errorMessage || 'Arıza kaydı bulunamadı.'}
        </Text>
      </View>
    );
  }

  const device = demoDevices.find((item) => item.id === fault.device_id);
  const deviceName = device ? device.name : fault.device_id;
  const noteText =
    fault.intervention_note && fault.intervention_note.trim()
      ? fault.intervention_note.trim()
      : 'Not girilmedi.';
  const actionsDisabled =
    exporting || deleting || deleted || deleteDialogOpen;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.title}>Arıza Detayı</Text>
        <StatusChip
          label={statusLabel(fault.status)}
          variant={fault.status === 'resolved' ? 'success' : 'danger'}
        />
      </View>

      <AppCard style={styles.infoCard}>
        <InfoRow label="Cihaz" value={deviceName} />
        <InfoRow label="Arıza türü" value={fault.fault_type_title} />
        <InfoRow label="Sonuç" value={fault.result_title} />
        <InfoRow label="Başlangıç" value={formatDateTime(fault.started_at)} />
        <InfoRow
          label="Tamamlanma"
          value={formatDateTime(fault.completed_at)}
          last
        />
      </AppCard>

      <Text style={styles.sectionTitle}>Açıklama</Text>
      <Text style={styles.bodyText}>
        {fault.result_description || 'Açıklama bulunmuyor.'}
      </Text>

      <Text style={styles.sectionTitle}>Öneri</Text>
      <Text style={styles.bodyText}>
        {fault.recommendation || 'Öneri bulunmuyor.'}
      </Text>

      <Text style={styles.sectionTitle}>Yapılan müdahale / not</Text>
      <Text style={styles.bodyText}>{noteText}</Text>

      <Pressable
        style={({ pressed }) => [
          styles.editButton,
          actionsDisabled ? styles.editButtonDisabled : null,
          pressed && !actionsDisabled ? styles.editButtonPressed : null,
        ]}
        onPress={requestEdit}
        disabled={actionsDisabled}
        accessibilityRole="button"
        accessibilityLabel="Arıza kaydını düzenle"
        accessibilityState={{ disabled: actionsDisabled }}
      >
        <Text style={styles.editButtonText}>Notu Düzenle</Text>
      </Pressable>

      {photo?.uri ? (
        <>
          <Text style={styles.sectionTitle}>Müdahale Fotoğrafı</Text>
          <Image source={{ uri: photo.uri }} style={styles.photo} />
        </>
      ) : null}

      <Text style={styles.sectionTitle}>Yapılan Kontroller</Text>

      {answers.length === 0 ? (
        <Text style={styles.bodyText}>Kontrol cevabı bulunmuyor.</Text>
      ) : (
        answers.map((item) => (
          <AppCard key={item.id} style={styles.answerCard}>
            <Text style={styles.answerQuestion}>
              {item.sequence_no}. {item.question}
            </Text>
            <Text style={styles.answerValue}>{item.answer}</Text>
          </AppCard>
        ))
      )}

      {actionError ? (
        <Text style={styles.actionErrorText} accessibilityLiveRegion="polite">
          {actionError}
        </Text>
      ) : null}

      <Pressable
        style={({ pressed }) => [
          styles.reportButton,
          actionsDisabled ? styles.reportButtonDisabled : null,
          pressed && !actionsDisabled ? styles.reportButtonPressed : null,
        ]}
        onPress={handleExportPdf}
        disabled={actionsDisabled}
        accessibilityRole="button"
        accessibilityLabel="PDF saha raporu"
        accessibilityState={{ disabled: actionsDisabled }}
      >
        <Text style={styles.reportButtonText}>
          {exporting ? 'PDF hazırlanıyor...' : 'PDF Saha Raporu'}
        </Text>
      </Pressable>

      <Pressable
        style={({ pressed }) => [
          styles.deleteButton,
          actionsDisabled ? styles.deleteButtonDisabled : null,
          pressed && !actionsDisabled ? styles.deleteButtonPressed : null,
        ]}
        onPress={requestDelete}
        disabled={actionsDisabled}
        accessibilityRole="button"
        accessibilityLabel="Arıza kaydını sil"
        accessibilityState={{ disabled: actionsDisabled }}
      >
        <Text style={styles.deleteButtonText}>
          {deleted ? 'Silindi' : deleting ? 'Siliniyor...' : 'Kaydı Sil'}
        </Text>
      </Pressable>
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
  centered: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xxl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  title: {
    ...typography.title,
    flex: 1,
  },
  infoCard: {
    marginBottom: spacing.xl,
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
  photo: {
    width: '100%',
    height: 240,
    borderRadius: radius.md,
    backgroundColor: colors.border,
    marginBottom: spacing.lg,
  },
  answerCard: {
    marginBottom: spacing.md,
  },
  answerQuestion: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: spacing.sm,
    lineHeight: 22,
  },
  answerValue: {
    fontSize: 14,
    color: colors.primary,
    fontWeight: '600',
  },
  editButton: {
    marginBottom: spacing.lg,
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    minHeight: 48,
    paddingVertical: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editButtonPressed: {
    backgroundColor: colors.primaryDark,
    opacity: pressableOpacity.pressed,
  },
  editButtonDisabled: {
    opacity: pressableOpacity.disabled,
  },
  editButtonText: {
    ...typography.button,
    fontSize: 15,
  },
  reportButton: {
    marginTop: spacing.xl,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.primary,
    minHeight: 48,
    paddingVertical: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reportButtonPressed: {
    backgroundColor: '#DBEAFE',
    opacity: pressableOpacity.pressed,
  },
  reportButtonDisabled: {
    opacity: pressableOpacity.disabled,
  },
  reportButtonText: {
    color: colors.primary,
    fontSize: 15,
    fontWeight: '700',
  },
  deleteButton: {
    marginTop: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.danger,
    minHeight: 48,
    paddingVertical: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteButtonPressed: {
    backgroundColor: '#FEE2E2',
    opacity: pressableOpacity.pressed,
  },
  deleteButtonDisabled: {
    opacity: pressableOpacity.disabled,
  },
  deleteButtonText: {
    color: colors.danger,
    fontSize: 15,
    fontWeight: '700',
  },
  actionErrorText: {
    fontSize: 14,
    color: colors.danger,
    lineHeight: 20,
    marginTop: spacing.md,
    textAlign: 'center',
  },
  errorText: {
    fontSize: 15,
    color: colors.danger,
    lineHeight: 22,
    textAlign: 'center',
  },
});
