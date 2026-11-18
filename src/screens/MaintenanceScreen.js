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
import { getAllMaintenance } from '../database/maintenanceRepository';
import { scheduleTestNotification } from '../services/notificationService';
import { formatDateOnly, formatDateTime } from '../utils/dateUtils';

function getDeviceName(deviceId) {
  const device = demoDevices.find((item) => item.id === deviceId);
  return device ? device.name : deviceId;
}

export default function MaintenanceScreen({ navigation }) {
  const db = useSQLiteContext();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [testMessage, setTestMessage] = useState('');
  const [testing, setTesting] = useState(false);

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

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Bakım</Text>
      <Text style={styles.description}>
        Kaydedilmiş bakım işlemlerini görüntüleyin.
      </Text>

      {__DEV__ ? (
        <View style={styles.testBox}>
          <Text style={styles.testTitle}>Geliştirici Testi</Text>
          <Pressable
            style={[styles.testButton, testing && styles.testButtonDisabled]}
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
        </View>
      ) : null}

      {loading ? (
        <ActivityIndicator color="#2f5f9e" style={styles.loader} />
      ) : null}

      {errorMessage ? (
        <Text style={styles.errorText}>{errorMessage}</Text>
      ) : null}

      {!loading && !errorMessage && records.length === 0 ? (
        <Text style={styles.emptyText}>Henüz bakım kaydı bulunmuyor.</Text>
      ) : null}

      {!loading && records.length > 0 ? (
        <FlatList
          data={records}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <Pressable
              style={styles.card}
              onPress={() =>
                navigation.navigate('MaintenanceDetail', {
                  maintenanceId: item.id,
                })
              }
            >
              <Text style={styles.cardTitle}>
                {getDeviceName(item.device_id)}
              </Text>
              <Text style={styles.cardLine}>
                Tamamlanma: {formatDateTime(item.completed_at)}
              </Text>
              <Text style={styles.cardLine}>
                Sonraki bakım: {formatDateOnly(item.next_due_at)}
              </Text>
              <Text style={styles.cardStatus}>
                Kontrol: {item.completed_count}/{item.total_count}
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
    marginBottom: 16,
  },
  testBox: {
    backgroundColor: '#ffffff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#dde3ea',
    padding: 14,
    marginBottom: 16,
  },
  testTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1a2332',
    marginBottom: 10,
  },
  testButton: {
    backgroundColor: '#3a6fad',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  testButtonDisabled: {
    opacity: 0.7,
  },
  testButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  testMessage: {
    marginTop: 10,
    fontSize: 13,
    color: '#5a6a7a',
    lineHeight: 18,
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
    marginBottom: 6,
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
