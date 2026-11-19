import { useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';

import AppCard from '../components/AppCard';
import EmptyState from '../components/EmptyState';
import FilterChipRow from '../components/FilterChipRow';
import SearchField from '../components/SearchField';
import SectionHeader from '../components/SectionHeader';
import StatusChip from '../components/StatusChip';
import demoDevices from '../data/demoDevices';
import { colors, spacing, typography } from '../theme/theme';
import { includesSearch, normalizeSearchText } from '../utils/listFilters';

const DEVICE_FILTERS = [
  { key: 'all', label: 'Tümü' },
  { key: 'Switch', label: 'Switch' },
  { key: 'Access Point', label: 'Access Point' },
  { key: 'Router', label: 'Router' },
];

function statusVariant(status) {
  if (status === 'Aktif') {
    return 'success';
  }

  return 'neutral';
}

function matchesDeviceSearch(device, query) {
  if (!query) {
    return true;
  }

  const fields = [
    device.id,
    device.name,
    device.type,
    device.brand,
    device.model,
    `${device.brand} ${device.model}`,
    device.managementIp,
    device.location,
    device.rack,
  ];

  return fields.some((field) => includesSearch(field, query));
}

export default function DevicesScreen({ navigation }) {
  const [searchText, setSearchText] = useState('');
  const [filterKey, setFilterKey] = useState('all');

  const query = useMemo(
    () => normalizeSearchText(searchText),
    [searchText]
  );

  const filteredDevices = useMemo(() => {
    return demoDevices.filter((device) => {
      const matchesType =
        filterKey === 'all' ? true : device.type === filterKey;

      return matchesType && matchesDeviceSearch(device, query);
    });
  }, [filterKey, query]);

  const isFiltered = query.length > 0 || filterKey !== 'all';

  return (
    <View style={styles.container}>
      <SectionHeader
        title={`Cihazlar (${filteredDevices.length})`}
        subtitle="Cihaz envanterini görüntüleyin ve yönetin."
      />

      <SearchField
        value={searchText}
        onChangeText={setSearchText}
        placeholder="Cihaz ID, model veya konum ara"
      />

      <FilterChipRow
        options={DEVICE_FILTERS}
        selectedKey={filterKey}
        onSelect={setFilterKey}
      />

      {isFiltered ? (
        <Text style={styles.resultCount}>{filteredDevices.length} kayıt</Text>
      ) : null}

      {filteredDevices.length === 0 ? (
        <EmptyState
          title="Cihaz bulunamadı"
          description="Arama veya filtre kriterlerinizi değiştirin."
        />
      ) : (
        <FlatList
          data={filteredDevices}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => (
            <AppCard
              onPress={() =>
                navigation.navigate('DeviceDetail', { deviceId: item.id })
              }
            >
              <View style={styles.cardHeader}>
                <Text style={styles.deviceName}>{item.name}</Text>
                <StatusChip
                  label={item.status}
                  variant={statusVariant(item.status)}
                />
              </View>
              <Text style={styles.deviceType}>{item.type}</Text>
              <Text style={styles.deviceMeta}>
                {item.brand} {item.model}
              </Text>
              <Text style={styles.deviceMeta}>{item.location}</Text>
            </AppCard>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    padding: spacing.xxl,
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
  deviceName: {
    ...typography.cardTitle,
    flex: 1,
  },
  deviceType: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  deviceMeta: {
    ...typography.meta,
    marginBottom: 2,
  },
});
