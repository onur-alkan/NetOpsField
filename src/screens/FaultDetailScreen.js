import { useCallback, useState } from 'react';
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
import { useFocusEffect } from '@react-navigation/native';
import { useSQLiteContext } from 'expo-sqlite';

import AppCard from '../components/AppCard';
import StatusChip from '../components/StatusChip';
import demoDevices from '../data/demoDevices';
import {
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
import { warningHaptic } from '../utils/haptics';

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

  const [fault, setFault] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [photo, setPhoto] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [exporting, setExporting] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      async function loadDetail() {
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
    }, [db, faultId])
  );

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

  async function handleExportPdf() {
    if (exporting || loading) {
      return;
    }

    setExporting(true);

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
      setExporting(false);
    }
  }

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
          pressed ? styles.editButtonPressed : null,
        ]}
        onPress={() => navigation.navigate('FaultEdit', { faultId })}
        accessibilityRole="button"
        accessibilityLabel="Arıza kaydını düzenle"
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

      <Pressable
        style={({ pressed }) => [
          styles.reportButton,
          exporting ? styles.reportButtonDisabled : null,
          pressed && !exporting ? styles.reportButtonPressed : null,
        ]}
        onPress={handleExportPdf}
        disabled={exporting}
      >
        <Text style={styles.reportButtonText}>
          {exporting ? 'PDF hazırlanıyor...' : 'PDF Saha Raporu'}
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
    minHeight: 44,
    paddingVertical: spacing.lg,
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
  errorText: {
    fontSize: 15,
    color: colors.danger,
    lineHeight: 22,
    textAlign: 'center',
  },
});
