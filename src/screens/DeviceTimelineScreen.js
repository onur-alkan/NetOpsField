import { useCallback, useState } from 'react';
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
import SectionHeader from '../components/SectionHeader';
import StatusChip from '../components/StatusChip';
import demoDevices from '../data/demoDevices';
import { getFaultsByDevice } from '../database/faultRepository';
import { getMaintenanceByDevice } from '../database/maintenanceRepository';
import { colors, spacing, typography } from '../theme/theme';
import { formatDateTime } from '../utils/dateUtils';

function statusLabel(status) {
  return status === 'resolved' ? 'Çözüldü' : 'Açık';
}

export default function DeviceTimelineScreen({ navigation, route }) {
  const { deviceId } = route.params;
  const db = useSQLiteContext();
  const device = demoDevices.find((item) => item.id === deviceId);

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  useFocusEffect(
    useCallback(() => {
      let active = true;

      async function loadTimeline() {
        setLoading(true);
        setErrorMessage('');

        try {
          const [faultRows, maintenanceRows] = await Promise.all([
            getFaultsByDevice(db, deviceId),
            getMaintenanceByDevice(db, deviceId),
          ]);

          const merged = [
            ...faultRows.map((item) => ({
              type: 'fault',
              id: `fault-${item.id}`,
              eventId: item.id,
              date: item.completed_at,
              data: item,
            })),
            ...maintenanceRows.map((item) => ({
              type: 'maintenance',
              id: `maintenance-${item.id}`,
              eventId: item.id,
              date: item.completed_at,
              data: item,
            })),
          ];

          merged.sort((a, b) => {
            const timeDiff = new Date(b.date).getTime() - new Date(a.date).getTime();
            if (timeDiff !== 0) {
              return timeDiff;
            }
            return b.eventId - a.eventId;
          });

          if (active) {
            setEvents(merged);
          }
        } catch (error) {
          if (active) {
            setErrorMessage('Geçmiş kayıtları yüklenirken bir hata oluştu.');
          }
        } finally {
          if (active) {
            setLoading(false);
          }
        }
      }

      loadTimeline();

      return () => {
        active = false;
      };
    }, [db, deviceId])
  );

  function handlePress(item) {
    if (item.type === 'fault') {
      navigation.navigate('FaultDetail', { faultId: item.eventId });
      return;
    }

    navigation.navigate('MaintenanceDetail', {
      maintenanceId: item.eventId,
    });
  }

  return (
    <View style={styles.container}>
      <SectionHeader
        title="Cihaz Geçmişi"
        subtitle={device ? device.name : deviceId}
      />

      {loading ? (
        <ActivityIndicator color={colors.primary} style={styles.loader} />
      ) : null}

      {errorMessage ? (
        <Text style={styles.errorText}>{errorMessage}</Text>
      ) : null}

      {!loading && !errorMessage && events.length === 0 ? (
        <EmptyState
          title="Geçmiş kaydı yok"
          description="Bu cihaz için henüz arıza veya bakım kaydı bulunmuyor."
        />
      ) : null}

      {!loading && events.length > 0 ? (
        <FlatList
          data={events}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => {
            if (item.type === 'fault') {
              return (
                <AppCard onPress={() => handlePress(item)}>
                  <View style={styles.cardHeader}>
                    <StatusChip label="Arıza" variant="danger" />
                    <StatusChip
                      label={statusLabel(item.data.status)}
                      variant={
                        item.data.status === 'resolved' ? 'success' : 'danger'
                      }
                    />
                  </View>
                  <Text style={styles.cardTitle}>
                    {item.data.fault_type_title}
                  </Text>
                  <Text style={styles.cardLine}>{item.data.result_title}</Text>
                  <Text style={styles.cardDate}>
                    {formatDateTime(item.data.completed_at)}
                  </Text>
                </AppCard>
              );
            }

            return (
              <AppCard onPress={() => handlePress(item)}>
                <StatusChip
                  label="Bakım"
                  variant="accent"
                  style={styles.typeChip}
                />
                <Text style={styles.cardTitle}>Bakım kaydı</Text>
                <Text style={styles.cardLine}>
                  Kontrol: {item.data.completed_count}/{item.data.total_count}
                </Text>
                <Text style={styles.cardDate}>
                  {formatDateTime(item.data.completed_at)}
                </Text>
              </AppCard>
            );
          }}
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
    marginTop: spacing.xxl,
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
  typeChip: {
    marginBottom: spacing.sm,
  },
  cardTitle: {
    ...typography.cardTitle,
    marginBottom: spacing.xs,
  },
  cardLine: {
    ...typography.meta,
    marginBottom: spacing.sm,
  },
  cardDate: {
    ...typography.meta,
  },
  errorText: {
    fontSize: 15,
    color: colors.danger,
    lineHeight: 22,
  },
});
