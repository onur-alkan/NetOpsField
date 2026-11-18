import { useCallback, useState } from 'react';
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

import demoDevices from '../data/demoDevices';
import { getFaultsByDevice } from '../database/faultRepository';
import { getMaintenanceByDevice } from '../database/maintenanceRepository';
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
      <Text style={styles.title}>Cihaz Geçmişi</Text>
      <Text style={styles.deviceName}>
        {device ? device.name : deviceId}
      </Text>

      {loading ? (
        <ActivityIndicator color="#2f5f9e" style={styles.loader} />
      ) : null}

      {errorMessage ? (
        <Text style={styles.errorText}>{errorMessage}</Text>
      ) : null}

      {!loading && !errorMessage && events.length === 0 ? (
        <Text style={styles.emptyText}>
          Bu cihaz için henüz geçmiş kaydı bulunmuyor.
        </Text>
      ) : null}

      {!loading && events.length > 0 ? (
        <FlatList
          data={events}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => {
            if (item.type === 'fault') {
              return (
                <Pressable
                  style={styles.card}
                  onPress={() => handlePress(item)}
                >
                  <Text style={styles.typeLabel}>Arıza</Text>
                  <Text style={styles.cardTitle}>
                    {item.data.fault_type_title}
                  </Text>
                  <Text style={styles.cardLine}>{item.data.result_title}</Text>
                  <Text style={styles.cardStatus}>
                    {statusLabel(item.data.status)}
                  </Text>
                  <Text style={styles.cardDate}>
                    {formatDateTime(item.data.completed_at)}
                  </Text>
                </Pressable>
              );
            }

            return (
              <Pressable style={styles.card} onPress={() => handlePress(item)}>
                <Text style={[styles.typeLabel, styles.typeLabelMaintenance]}>
                  Bakım
                </Text>
                <Text style={styles.cardTitle}>Bakım kaydı</Text>
                <Text style={styles.cardLine}>
                  Kontrol: {item.data.completed_count}/{item.data.total_count}
                </Text>
                <Text style={styles.cardDate}>
                  {formatDateTime(item.data.completed_at)}
                </Text>
              </Pressable>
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
    backgroundColor: '#f5f7fa',
    padding: 24,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1a2332',
    marginBottom: 8,
  },
  deviceName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#3a4a5a',
    marginBottom: 20,
  },
  loader: {
    marginTop: 24,
  },
  list: {
    gap: 12,
    paddingBottom: 24,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 10,
    paddingVertical: 18,
    paddingHorizontal: 18,
    borderWidth: 1,
    borderColor: '#dde3ea',
  },
  typeLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#a33a3a',
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  typeLabelMaintenance: {
    color: '#1a7a3a',
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1a2332',
    marginBottom: 4,
  },
  cardLine: {
    fontSize: 14,
    color: '#5a6a7a',
    marginBottom: 8,
  },
  cardStatus: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2f5f9e',
    marginBottom: 4,
  },
  cardDate: {
    fontSize: 13,
    color: '#5a6a7a',
  },
  emptyText: {
    fontSize: 15,
    color: '#5a6a7a',
    lineHeight: 22,
  },
  errorText: {
    fontSize: 15,
    color: '#a33a3a',
    lineHeight: 22,
  },
});
