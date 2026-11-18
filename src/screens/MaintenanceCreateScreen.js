import { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';

import demoDevices from '../data/demoDevices';
import maintenanceChecklist from '../data/maintenanceChecklist';
import {
  saveMaintenance,
  updateMaintenanceNotificationId,
} from '../database/maintenanceRepository';
import {
  requestNotificationPermission,
  scheduleMaintenanceReminder,
} from '../services/notificationService';
import { parseNextDueDate } from '../utils/dateUtils';

export default function MaintenanceCreateScreen({ navigation, route }) {
  const { deviceId } = route.params;
  const db = useSQLiteContext();
  const device = demoDevices.find((item) => item.id === deviceId);

  const [checkedItems, setCheckedItems] = useState({});
  const [notes, setNotes] = useState('');
  const [nextDueText, setNextDueText] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  if (!device) {
    return (
      <View style={styles.container}>
        <Text style={styles.emptyText}>Cihaz bulunamadı.</Text>
      </View>
    );
  }

  function toggleCheck(key) {
    if (saving || saved) {
      return;
    }

    setCheckedItems((current) => ({
      ...current,
      [key]: !current[key],
    }));
  }

  async function handleComplete() {
    if (saving || saved) {
      return;
    }

    setErrorMessage('');

    const parsedDate = parseNextDueDate(nextDueText);

    if (!parsedDate.ok) {
      setErrorMessage(parsedDate.error);
      return;
    }

    setSaving(true);

    try {
      const completedAt = new Date().toISOString();
      const checks = maintenanceChecklist.map((item, index) => ({
        itemKey: item.key,
        itemLabel: item.label,
        isCompleted: !!checkedItems[item.key],
        sequenceNo: index + 1,
      }));

      const maintenanceId = await saveMaintenance(
        db,
        {
          deviceId,
          completedAt,
          nextDueAt: parsedDate.iso,
          notes: notes.trim(),
          notificationId: null,
        },
        checks
      );

      setSaved(true);

      let reminderMessage = '';

      if (parsedDate.date) {
        try {
          const permission = await requestNotificationPermission();

          if (!permission.granted) {
            reminderMessage =
              'Bakım kaydedildi ancak bildirim izni verilmediği için hatırlatma oluşturulamadı.';
          } else {
            const notificationId = await scheduleMaintenanceReminder(
              device.name,
              deviceId,
              parsedDate.date
            );

            if (notificationId) {
              await updateMaintenanceNotificationId(
                db,
                maintenanceId,
                notificationId
              );
            } else {
              reminderMessage =
                'Bakım kaydedildi ancak hatırlatma zamanı uygun olmadığı için bildirim planlanamadı.';
            }
          }
        } catch (error) {
          reminderMessage =
            'Bakım kaydedildi ancak hatırlatma oluşturulurken bir sorun oluştu.';
        }
      }

      if (reminderMessage) {
        Alert.alert('Bilgi', reminderMessage, [
          {
            text: 'Tamam',
            onPress: () =>
              navigation.navigate('DeviceDetail', { deviceId }),
          },
        ]);
      } else {
        navigation.navigate('DeviceDetail', { deviceId });
      }
    } catch (error) {
      setErrorMessage(
        'Bakım kaydı kaydedilirken bir hata oluştu. Lütfen tekrar deneyin.'
      );
      setSaving(false);
    }
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Bakım İşlemi</Text>
      <Text style={styles.deviceName}>{device.name}</Text>

      <Text style={styles.sectionTitle}>Kontrol Listesi</Text>

      {maintenanceChecklist.map((item) => {
        const checked = !!checkedItems[item.key];

        return (
          <Pressable
            key={item.key}
            style={[styles.checkRow, checked && styles.checkRowChecked]}
            onPress={() => toggleCheck(item.key)}
            disabled={saving || saved}
          >
            <Text style={styles.checkMark}>{checked ? '✓' : '○'}</Text>
            <Text style={styles.checkLabel}>{item.label}</Text>
          </Pressable>
        );
      })}

      <Text style={styles.sectionTitle}>Bakım notu</Text>
      <TextInput
        style={styles.input}
        multiline
        numberOfLines={4}
        textAlignVertical="top"
        placeholder="Kısa not yazın..."
        placeholderTextColor="#8a97a6"
        value={notes}
        onChangeText={setNotes}
        editable={!saving && !saved}
      />

      <Text style={styles.sectionTitle}>Sonraki bakım tarihi</Text>
      <TextInput
        style={styles.dateInput}
        placeholder="GG.AA.YYYY"
        placeholderTextColor="#8a97a6"
        value={nextDueText}
        onChangeText={setNextDueText}
        editable={!saving && !saved}
        keyboardType="numbers-and-punctuation"
      />
      <Text style={styles.hint}>İsteğe bağlıdır.</Text>

      {errorMessage ? (
        <Text style={styles.errorText}>{errorMessage}</Text>
      ) : null}

      <Pressable
        style={[
          styles.primaryButton,
          (saving || saved) && styles.primaryButtonDisabled,
        ]}
        onPress={handleComplete}
        disabled={saving || saved}
      >
        <Text style={styles.primaryButtonText}>
          {saved ? 'Kaydedildi' : saving ? 'Kaydediliyor...' : 'Bakımı Tamamla'}
        </Text>
      </Pressable>
    </ScrollView>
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
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1a2332',
    marginBottom: 10,
    marginTop: 8,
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
  checkRowChecked: {
    borderColor: '#2f5f9e',
    backgroundColor: '#eef4fb',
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
  input: {
    backgroundColor: '#ffffff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#dde3ea',
    padding: 14,
    minHeight: 100,
    fontSize: 15,
    color: '#1a2332',
    marginBottom: 12,
  },
  dateInput: {
    backgroundColor: '#ffffff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#dde3ea',
    padding: 14,
    fontSize: 15,
    color: '#1a2332',
    marginBottom: 6,
  },
  hint: {
    fontSize: 13,
    color: '#5a6a7a',
    marginBottom: 16,
  },
  errorText: {
    fontSize: 14,
    color: '#a33a3a',
    lineHeight: 20,
    marginBottom: 12,
  },
  primaryButton: {
    backgroundColor: '#2f5f9e',
    borderRadius: 10,
    paddingVertical: 16,
    alignItems: 'center',
  },
  primaryButtonDisabled: {
    opacity: 0.7,
  },
  primaryButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
  emptyText: {
    fontSize: 15,
    color: '#5a6a7a',
    lineHeight: 22,
    padding: 24,
  },
});
