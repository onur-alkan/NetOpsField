import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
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
import { getAllFaults } from '../database/faultRepository';
import { colors, spacing, typography } from '../theme/theme';
import {
  getFaultFilterCategory,
  includesSearch,
  normalizeSearchText,
} from '../utils/listFilters';

const FAULT_FILTERS = [
  { key: 'all', label: 'Tümü' },
  { key: 'port', label: 'Port' },
  { key: 'network', label: 'Ağ' },
  { key: 'uplink', label: 'Uplink' },
  { key: 'power', label: 'Güç' },
];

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

function statusVariant(status) {
  return status === 'resolved' ? 'success' : 'danger';
}

function getDeviceName(deviceId) {
  const device = demoDevices.find((item) => item.id === deviceId);
  return device ? device.name : deviceId;
}

function matchesFaultSearch(fault, query) {
  if (!query) {
    return true;
  }

  const deviceName = getDeviceName(fault.device_id);
  const fields = [
    fault.device_id,
    deviceName,
    fault.fault_type_id,
    fault.fault_type_title,
    fault.result_title,
    fault.result_description,
    fault.recommendation,
    fault.intervention_note,
    statusLabel(fault.status),
  ];

  return fields.some((field) => includesSearch(field, query));
}

export default function FaultsScreen({ navigation }) {
  const db = useSQLiteContext();
  const [faults, setFaults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [searchText, setSearchText] = useState('');
  const [filterKey, setFilterKey] = useState('all');

  useFocusEffect(
    useCallback(() => {
      let active = true;

      async function loadFaults() {
        setLoading(true);
        setErrorMessage('');

        try {
          const rows = await getAllFaults(db);
          if (active) {
            setFaults(rows);
          }
        } catch (error) {
          if (active) {
            setErrorMessage('Arıza kayıtları yüklenirken bir hata oluştu.');
          }
        } finally {
          if (active) {
            setLoading(false);
          }
        }
      }

      loadFaults();

      return () => {
        active = false;
      };
    }, [db])
  );

  const query = useMemo(
    () => normalizeSearchText(searchText),
    [searchText]
  );

  const filteredFaults = useMemo(() => {
    return faults.filter((fault) => {
      const category = getFaultFilterCategory(fault);
      const matchesFilter =
        filterKey === 'all' ? true : category === filterKey;

      return matchesFilter && matchesFaultSearch(fault, query);
    });
  }, [faults, filterKey, query]);

  const isFiltered = query.length > 0 || filterKey !== 'all';

  return (
    <View style={styles.container}>
      <SectionHeader
        title={`Arıza Kayıtları (${filteredFaults.length})`}
        subtitle="Kaydedilmiş arıza geçmişini görüntüleyin."
      />

      <SearchField
        value={searchText}
        onChangeText={setSearchText}
        placeholder="Cihaz veya arıza ara"
      />

      <FilterChipRow
        options={FAULT_FILTERS}
        selectedKey={filterKey}
        onSelect={setFilterKey}
      />

      {loading ? (
        <ActivityIndicator color={colors.primary} style={styles.loader} />
      ) : null}

      {errorMessage ? (
        <Text style={styles.errorText}>{errorMessage}</Text>
      ) : null}

      {!loading && !errorMessage && faults.length === 0 ? (
        <EmptyState
          title="Henüz arıza kaydı yok"
          description="Cihaz detayından arıza kaydı oluşturduğunuzda burada listelenir."
        />
      ) : null}

      {!loading && !errorMessage && faults.length > 0 && isFiltered ? (
        <Text style={styles.resultCount}>{filteredFaults.length} kayıt</Text>
      ) : null}

      {!loading &&
      !errorMessage &&
      faults.length > 0 &&
      filteredFaults.length === 0 ? (
        <EmptyState
          title="Arıza kaydı bulunamadı"
          description="Arama veya filtre kriterlerinizi değiştirin."
        />
      ) : null}

      {!loading && !errorMessage && filteredFaults.length > 0 ? (
        <FlatList
          data={filteredFaults}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => (
            <AppCard
              onPress={() =>
                navigation.navigate('FaultDetail', { faultId: item.id })
              }
            >
              <View style={styles.cardHeader}>
                <Text style={styles.cardTitle}>
                  {getDeviceName(item.device_id)}
                </Text>
                <StatusChip
                  label={statusLabel(item.status)}
                  variant={statusVariant(item.status)}
                />
              </View>
              <Text style={styles.cardLine}>{item.fault_type_title}</Text>
              <Text style={styles.cardLine}>{item.result_title}</Text>
              <Text style={styles.cardDate}>
                {formatDateTime(item.completed_at)}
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
  cardDate: {
    ...typography.meta,
    marginTop: spacing.sm,
  },
  errorText: {
    fontSize: 15,
    color: colors.danger,
    lineHeight: 22,
  },
});
