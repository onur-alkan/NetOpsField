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

export default function DeviceTimelineScreen({ navigation, route }) {
  const { deviceId } = route.params;
  const db = useSQLiteContext();
  const device = demoDevices.find((item) => item.id === deviceId);

  const [faults, setFaults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  useFocusEffect(
    useCallback(() => {
      let active = true;

      async function loadFaults() {
        setLoading(true);
        setErrorMessage('');

        try {
          const rows = await getFaultsByDevice(db, deviceId);
          if (active) {
            setFaults(rows);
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

      loadFaults();

      return () => {
        active = false;
      };
    }, [db, deviceId])
  );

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

      {!loading && !errorMessage && faults.length === 0 ? (
        <Text style={styles.emptyText}>
          Bu cihaz için henüz geçmiş kaydı bulunmuyor.
        </Text>
      ) : null}

      {!loading && faults.length > 0 ? (
        <FlatList
          data={faults}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <Pressable
              style={styles.card}
              onPress={() =>
                navigation.navigate('FaultDetail', { faultId: item.id })
              }
            >
              <Text style={styles.cardTitle}>{item.fault_type_title}</Text>
              <Text style={styles.cardLine}>{item.result_title}</Text>
              <Text style={styles.cardStatus}>{statusLabel(item.status)}</Text>
              <Text style={styles.cardDate}>
                {formatDateTime(item.completed_at)}
              </Text>
            </Pressable>
          )}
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
