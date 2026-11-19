import { FlatList, StyleSheet, Text, View } from 'react-native';

import AppCard from '../components/AppCard';
import SectionHeader from '../components/SectionHeader';
import StatusChip from '../components/StatusChip';
import demoDevices from '../data/demoDevices';
import { colors, spacing, typography } from '../theme/theme';

function statusVariant(status) {
  if (status === 'Aktif') {
    return 'success';
  }

  return 'neutral';
}

export default function DevicesScreen({ navigation }) {
  return (
    <View style={styles.container}>
      <SectionHeader
        title="Cihazlar"
        subtitle="Demo ağ cihazlarını görüntüleyin."
      />

      <FlatList
        data={demoDevices}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    padding: spacing.xxl,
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
