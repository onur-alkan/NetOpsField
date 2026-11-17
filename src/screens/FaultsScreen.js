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
import { getAllFaults } from '../database/faultRepository';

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

function getDeviceName(deviceId) {
  const device = demoDevices.find((item) => item.id === deviceId);
  return device ? device.name : deviceId;
}

export default function FaultsScreen({ navigation }) {
  const db = useSQLiteContext();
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

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Arızalar</Text>
      <Text style={styles.description}>
        Kaydedilmiş arıza geçmişini görüntüleyin.
      </Text>

      {loading ? (
        <ActivityIndicator color="#2f5f9e" style={styles.loader} />
      ) : null}

      {errorMessage ? (
        <Text style={styles.errorText}>{errorMessage}</Text>
      ) : null}

      {!loading && !errorMessage && faults.length === 0 ? (
        <Text style={styles.emptyText}>Henüz arıza kaydı bulunmuyor.</Text>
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
              <Text style={styles.cardTitle}>
                {getDeviceName(item.device_id)}
              </Text>
              <Text style={styles.cardLine}>{item.fault_type_title}</Text>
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
  description: {
    fontSize: 15,
    color: '#5a6a7a',
    lineHeight: 22,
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
    marginBottom: 4,
  },
  cardStatus: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2f5f9e',
    marginTop: 6,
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
