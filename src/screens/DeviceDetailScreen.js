import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import demoDevices from '../data/demoDevices';

export default function DeviceDetailScreen({ navigation, route }) {
  const { deviceId } = route.params;
  const device = demoDevices.find((item) => item.id === deviceId);

  if (!device) {
    return (
      <View style={styles.container}>
        <Text style={styles.emptyText}>Cihaz bulunamadı.</Text>
      </View>
    );
  }

  const hasPorts = device.ports && device.ports.length > 0;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.name}>{device.name}</Text>

      <View style={styles.infoCard}>
        <InfoRow label="Tür" value={device.type} />
        <InfoRow label="Marka / Model" value={`${device.brand} ${device.model}`} />
        <InfoRow label="Yönetim IP" value={device.managementIp} />
        <InfoRow label="Konum" value={device.location} />
        <InfoRow label="Rack" value={device.rack} />
        <InfoRow label="Durum" value={device.status} last />
      </View>

      <Pressable
        style={styles.faultButton}
        onPress={() => navigation.navigate('CreateFault', { deviceId })}
      >
        <Text style={styles.faultButtonText}>Arıza Kaydı Oluştur</Text>
      </Pressable>

      <Pressable
        style={styles.maintenanceButton}
        onPress={() => navigation.navigate('MaintenanceCreate', { deviceId })}
      >
        <Text style={styles.maintenanceButtonText}>Bakım Başlat</Text>
      </Pressable>

      <Pressable
        style={styles.historyButton}
        onPress={() => navigation.navigate('DeviceTimeline', { deviceId })}
      >
        <Text style={styles.historyButtonText}>Geçmiş</Text>
      </Pressable>

      <Text style={styles.sectionTitle}>Port / VLAN Bilgileri</Text>

      {hasPorts ? (
        device.ports.map((port) => (
          <View key={port.number} style={styles.portCard}>
            <Text style={styles.portTitle}>Port {port.number}</Text>
            <InfoRow label="VLAN" value={port.vlan} />
            <InfoRow label="Mod" value={port.mode} />
            <InfoRow label="Uç Nokta" value={port.endpoint} last />
          </View>
        ))
      ) : (
        <Text style={styles.emptyText}>
          Bu cihaz için henüz port bilgisi bulunmuyor.
        </Text>
      )}
    </ScrollView>
  );
}

function InfoRow({ label, value, last }) {
  return (
    <View style={[styles.infoRow, last && styles.infoRowLast]}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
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
  name: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1a2332',
    marginBottom: 16,
  },
  infoCard: {
    backgroundColor: '#ffffff',
    borderRadius: 10,
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#dde3ea',
    marginBottom: 16,
  },
  faultButton: {
    backgroundColor: '#2f5f9e',
    borderRadius: 10,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 12,
  },
  faultButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
  maintenanceButton: {
    backgroundColor: '#2f5f9e',
    borderRadius: 10,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 12,
  },
  maintenanceButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
  historyButton: {
    backgroundColor: '#ffffff',
    borderRadius: 10,
    paddingVertical: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#dde3ea',
    marginBottom: 28,
  },
  historyButtonText: {
    color: '#1a2332',
    fontSize: 16,
    fontWeight: '700',
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1a2332',
    marginBottom: 12,
  },
  portCard: {
    backgroundColor: '#ffffff',
    borderRadius: 10,
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#dde3ea',
    marginBottom: 12,
  },
  portTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1a2332',
    marginTop: 8,
    marginBottom: 4,
  },
  infoRow: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#eef1f5',
  },
  infoRowLast: {
    borderBottomWidth: 0,
  },
  infoLabel: {
    fontSize: 13,
    color: '#5a6a7a',
    marginBottom: 2,
  },
  infoValue: {
    fontSize: 15,
    color: '#1a2332',
    fontWeight: '500',
  },
  emptyText: {
    fontSize: 15,
    color: '#5a6a7a',
    lineHeight: 22,
  },
});
