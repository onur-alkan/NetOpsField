import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import demoDevices from '../data/demoDevices';
import { getFaultTypes } from '../data/troubleshootingRules';

export default function CreateFaultScreen({ navigation, route }) {
  const { deviceId } = route.params;
  const device = demoDevices.find((item) => item.id === deviceId);
  const faultTypes = getFaultTypes();
  const [selectedFaultTypeId, setSelectedFaultTypeId] = useState(null);

  if (!device) {
    return (
      <View style={styles.container}>
        <Text style={styles.emptyText}>Cihaz bulunamadı.</Text>
      </View>
    );
  }

  function handleStart() {
    const startedAt = new Date().toISOString();

    navigation.navigate('Troubleshooting', {
      deviceId,
      faultTypeId: selectedFaultTypeId,
      startedAt,
    });
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Arıza Kaydı Oluştur</Text>
      <Text style={styles.deviceName}>{device.name}</Text>
      <Text style={styles.hint}>Arıza türünü seçin:</Text>

      <View style={styles.list}>
        {faultTypes.map((faultType) => {
          const selected = selectedFaultTypeId === faultType.id;

          return (
            <Pressable
              key={faultType.id}
              style={[styles.card, selected && styles.cardSelected]}
              onPress={() => setSelectedFaultTypeId(faultType.id)}
            >
              <Text
                style={[styles.cardText, selected && styles.cardTextSelected]}
              >
                {faultType.title}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {selectedFaultTypeId ? (
        <Pressable style={styles.primaryButton} onPress={handleStart}>
          <Text style={styles.primaryButtonText}>Kontrole Başla</Text>
        </Pressable>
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
  hint: {
    fontSize: 15,
    color: '#5a6a7a',
    marginBottom: 12,
  },
  list: {
    gap: 12,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 10,
    paddingVertical: 18,
    paddingHorizontal: 18,
    borderWidth: 1,
    borderColor: '#dde3ea',
  },
  cardSelected: {
    borderColor: '#2f5f9e',
    backgroundColor: '#eef4fb',
  },
  cardText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1a2332',
  },
  cardTextSelected: {
    color: '#2f5f9e',
  },
  primaryButton: {
    marginTop: 28,
    backgroundColor: '#2f5f9e',
    borderRadius: 10,
    paddingVertical: 16,
    alignItems: 'center',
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
  },
});
