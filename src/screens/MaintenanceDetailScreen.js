import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';

import AppCard from '../components/AppCard';
import StatusChip from '../components/StatusChip';
import demoDevices from '../data/demoDevices';
import {
  getMaintenanceById,
  getMaintenanceChecks,
} from '../database/maintenanceRepository';
import { colors, spacing, typography } from '../theme/theme';
import { formatDateOnly, formatDateTime } from '../utils/dateUtils';

export default function MaintenanceDetailScreen({ route }) {
  const { maintenanceId } = route.params;
  const db = useSQLiteContext();

  const [maintenance, setMaintenance] = useState(null);
  const [checks, setChecks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    let active = true;

    async function loadDetail() {
      setLoading(true);
      setErrorMessage('');

      try {
        const maintenanceRow = await getMaintenanceById(db, maintenanceId);
        const checkRows = await getMaintenanceChecks(db, maintenanceId);

        if (!active) {
          return;
        }

        if (!maintenanceRow) {
          setErrorMessage('Bakım kaydı bulunamadı.');
          setMaintenance(null);
          setChecks([]);
          return;
        }

        setMaintenance(maintenanceRow);
        setChecks(checkRows);
      } catch (error) {
        if (active) {
          setErrorMessage('Bakım detayı yüklenirken bir hata oluştu.');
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
  }, [db, maintenanceId]);

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (errorMessage || !maintenance) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>
          {errorMessage || 'Bakım kaydı bulunamadı.'}
        </Text>
      </View>
    );
  }

  const device = demoDevices.find((item) => item.id === maintenance.device_id);
  const deviceName = device ? device.name : maintenance.device_id;
  const notesText =
    maintenance.notes && maintenance.notes.trim()
      ? maintenance.notes.trim()
      : 'Not girilmedi.';

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.title}>Bakım Detayı</Text>
        <StatusChip label="Tamamlandı" variant="success" />
      </View>

      <AppCard style={styles.infoCard}>
        <InfoRow label="Cihaz" value={deviceName} />
        <InfoRow
          label="Bakım tamamlanma zamanı"
          value={formatDateTime(maintenance.completed_at)}
        />
        <InfoRow
          label="Sonraki bakım tarihi"
          value={formatDateOnly(maintenance.next_due_at)}
          last
        />
      </AppCard>

      <Text style={styles.sectionTitle}>Bakım notu</Text>
      <Text style={styles.bodyText}>{notesText}</Text>

      <Text style={styles.sectionTitle}>Kontrol Listesi</Text>

      {checks.map((item) => (
        <AppCard key={item.id} style={styles.checkRow}>
          <View style={styles.checkContent}>
            <Text
              style={[
                styles.checkMark,
                item.is_completed ? styles.checkDone : styles.checkMissing,
              ]}
            >
              {item.is_completed ? '✓' : '✗'}
            </Text>
            <Text style={styles.checkLabel}>{item.item_label}</Text>
          </View>
        </AppCard>
      ))}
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
  checkRow: {
    marginBottom: spacing.md,
    paddingVertical: spacing.md,
  },
  checkContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkMark: {
    width: 28,
    fontSize: 18,
    fontWeight: '700',
  },
  checkDone: {
    color: colors.success,
  },
  checkMissing: {
    color: colors.danger,
  },
  checkLabel: {
    flex: 1,
    fontSize: 15,
    color: colors.textPrimary,
    lineHeight: 22,
  },
  errorText: {
    fontSize: 15,
    color: colors.danger,
    lineHeight: 22,
    textAlign: 'center',
  },
});
