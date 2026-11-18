import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';

import demoDevices from '../data/demoDevices';
import {
  getMaintenanceById,
  getMaintenanceChecks,
} from '../database/maintenanceRepository';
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
        <ActivityIndicator color="#2f5f9e" />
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
      <Text style={styles.title}>Bakım Detayı</Text>

      <View style={styles.infoCard}>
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
      </View>

      <Text style={styles.sectionTitle}>Bakım notu</Text>
      <Text style={styles.bodyText}>{notesText}</Text>

      <Text style={styles.sectionTitle}>Kontrol Listesi</Text>

      {checks.map((item) => (
        <View key={item.id} style={styles.checkRow}>
          <Text style={styles.checkMark}>
            {item.is_completed ? '✓' : '✗'}
          </Text>
          <Text style={styles.checkLabel}>{item.item_label}</Text>
        </View>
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
    backgroundColor: '#f5f7fa',
  },
  content: {
    padding: 24,
    paddingBottom: 40,
  },
  centered: {
    flex: 1,
    backgroundColor: '#f5f7fa',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1a2332',
    marginBottom: 16,
  },
  infoCard: {
    backgroundColor: '#ffffff',
    borderRadius: 10,
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#dde3ea',
    marginBottom: 20,
  },
  infoRow: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#eef1f5',
  },
  infoRowLast: {
    borderBottomWidth: 0,
  },
  infoLabel: {
    fontSize: 13,
    color: '#5a6a7a',
    marginBottom: 2,
  },
  infoValue: {
    fontSize: 15,
    color: '#1a2332',
    fontWeight: '500',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1a2332',
    marginBottom: 8,
    marginTop: 8,
  },
  bodyText: {
    fontSize: 15,
    color: '#5a6a7a',
    lineHeight: 22,
    marginBottom: 12,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#dde3ea',
    paddingVertical: 14,
    paddingHorizontal: 14,
    marginBottom: 10,
  },
  checkMark: {
    width: 28,
    fontSize: 18,
    fontWeight: '700',
    color: '#2f5f9e',
  },
  checkLabel: {
    flex: 1,
    fontSize: 15,
    color: '#1a2332',
    lineHeight: 22,
  },
  errorText: {
    fontSize: 15,
    color: '#a33a3a',
    lineHeight: 22,
    textAlign: 'center',
  },
});
