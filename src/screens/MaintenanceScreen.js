import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSQLiteContext } from 'expo-sqlite';

import AppCard from '../components/AppCard';
import EmptyState from '../components/EmptyState';
import FilterChipRow from '../components/FilterChipRow';
import SearchField from '../components/SearchField';
import SectionHeader from '../components/SectionHeader';
import StatusChip from '../components/StatusChip';
import demoDevices from '../data/demoDevices';
import { getAllMaintenance } from '../database/maintenanceRepository';
import { scheduleTestNotification } from '../services/notificationService';
import {
  colors,
  pressableOpacity,
  radius,
  spacing,
  typography,
} from '../theme/theme';
import { formatDateOnly, formatDateTime } from '../utils/dateUtils';
import {
  filterMaintenanceByDueState,
  includesSearch,
  normalizeSearchText,
} from '../utils/listFilters';

const MAINTENANCE_FILTERS = [
  { key: 'all', label: 'Tümü' },
  { key: 'upcoming', label: 'Yaklaşan' },
  { key: 'overdue', label: 'Gecikmiş' },
];

function getDeviceName(deviceId) {
  const device = demoDevices.find((item) => item.id === deviceId);
  return device ? device.name : deviceId;
}

function matchesMaintenanceSearch(record, query) {
  if (!query) {
    return true;
  }

  const deviceName = getDeviceName(record.device_id);
  const fields = [
    record.device_id,
    deviceName,
    record.notes,
    formatDateTime(record.completed_at),
    formatDateOnly(record.next_due_at),
  ];

  return fields.some((field) => includesSearch(field, query));
}

export default function MaintenanceScreen({ navigation }) {
  const db = useSQLiteContext();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [testMessage, setTestMessage] = useState('');
  const [testing, setTesting] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [filterKey, setFilterKey] = useState('all');

  useFocusEffect(
    useCallback(() => {
      let active = true;

      async function loadRecords() {
        setLoading(true);
        setErrorMessage('');

        try {
          const rows = await getAllMaintenance(db);
          if (active) {
            setRecords(rows);
          }
        } catch (error) {
          if (active) {
            setErrorMessage('Bakım kayıtları yüklenirken bir hata oluştu.');
          }
        } finally {
          if (active) {
            setLoading(false);
          }
        }
      }

      loadRecords();

      return () => {
        active = false;
      };
    }, [db])
  );

  async function handleTestNotification() {
    if (testing) {
      return;
    }

    setTesting(true);
    setTestMessage('');

    try {
      const result = await scheduleTestNotification();

      if (result.success === true) {
        setTestMessage('Test bildirimi 10 saniye sonrasına planlandı.');
      } else {
        setTestMessage('Test bildirimi planlanırken bir hata oluştu.');
      }
    } catch (error) {
      setTestMessage('Test bildirimi planlanırken bir hata oluştu.');
    } finally {
      setTesting(false);
    }
  }

  const query = useMemo(
    () => normalizeSearchText(searchText),
    [searchText]
  );

  const filteredRecords = useMemo(() => {
    const dueFiltered = filterMaintenanceByDueState(records, filterKey);
    return dueFiltered.filter((record) =>
      matchesMaintenanceSearch(record, query)
    );
  }, [records, filterKey, query]);

  const isFiltered = query.length > 0 || filterKey !== 'all';

  return (
    <View style={styles.container}>
      <SectionHeader
        title={`Bakım Kayıtları (${filteredRecords.length})`}
        subtitle="Kaydedilmiş bakım işlemlerini görüntüleyin."
      />

      {__DEV__ ? (
        <AppCard style={styles.testBox}>
          <Text style={styles.testTitle}>Geliştirici Testi</Text>
          <Pressable
            style={({ pressed }) => [
              styles.testButton,
              testing ? styles.testButtonDisabled : null,
              pressed && !testing ? styles.testButtonPressed : null,
            ]}
            onPress={handleTestNotification}
            disabled={testing}
          >
            <Text style={styles.testButtonText}>
              {testing ? 'Planlanıyor...' : 'Test Bildirimi (10 sn)'}
            </Text>
          </Pressable>
          {testMessage ? (
            <Text style={styles.testMessage}>{testMessage}</Text>
          ) : null}
        </AppCard>
      ) : null}

      <SearchField
        value={searchText}
        onChangeText={setSearchText}
        placeholder="Cihaz veya bakım ara"
      />

      <FilterChipRow
        options={MAINTENANCE_FILTERS}
        selectedKey={filterKey}
        onSelect={setFilterKey}
      />

      {loading ? (
        <ActivityIndicator color={colors.primary} style={styles.loader} />
      ) : null}

      {errorMessage ? (
        <Text style={styles.errorText}>{errorMessage}</Text>
      ) : null}

      {!loading && !errorMessage && records.length === 0 ? (
        <EmptyState
          title="Henüz bakım kaydı yok"
          description="Cihaz detayından bakım başlattığınızda kayıtlar burada görünür."
        />
      ) : null}

      {!loading && !errorMessage && records.length > 0 && isFiltered ? (
        <Text style={styles.resultCount}>{filteredRecords.length} kayıt</Text>
      ) : null}

      {!loading &&
      !errorMessage &&
      records.length > 0 &&
      filteredRecords.length === 0 ? (
        <EmptyState
          title="Bakım kaydı bulunamadı"
          description="Arama veya filtre kriterlerinizi değiştirin."
        />
      ) : null}

      {!loading && !errorMessage && filteredRecords.length > 0 ? (
        <FlatList
          data={filteredRecords}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => (
            <AppCard
              onPress={() =>
                navigation.navigate('MaintenanceDetail', {
                  maintenanceId: item.id,
                })
              }
            >
              <View style={styles.cardHeader}>
                <Text style={styles.cardTitle}>
                  {getDeviceName(item.device_id)}
                </Text>
                <StatusChip label="Tamamlandı" variant="success" />
              </View>
              <Text style={styles.cardLine}>
                Tamamlanma: {formatDateTime(item.completed_at)}
              </Text>
              <Text style={styles.cardLine}>
                Sonraki bakım: {formatDateOnly(item.next_due_at)}
              </Text>
              <Text style={styles.cardStatus}>
                Kontrol: {item.completed_count}/{item.total_count}
              </Text>
            </AppCard>
          )}
        />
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
  testBox: {
    marginBottom: spacing.lg,
  },
  testTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  testButton: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  testButtonPressed: {
    backgroundColor: colors.primaryDark,
  },
  testButtonDisabled: {
    opacity: pressableOpacity.disabled,
  },
  testButtonText: {
    ...typography.button,
    fontSize: 14,
  },
  testMessage: {
    marginTop: spacing.md,
    ...typography.meta,
    lineHeight: 18,
  },
  loader: {
    marginTop: spacing.lg,
  },
  resultCount: {
    ...typography.meta,
    marginBottom: spacing.md,
  },
  list: {
    gap: spacing.md,
    paddingBottom: spacing.xxl,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  cardTitle: {
    ...typography.cardTitle,
    flex: 1,
  },
  cardLine: {
    ...typography.meta,
    marginBottom: spacing.xs,
  },
  cardStatus: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.accent,
    marginTop: spacing.sm,
  },
  errorText: {
    fontSize: 15,
    color: colors.danger,
    lineHeight: 22,
  },
});
