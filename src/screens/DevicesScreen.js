import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import demoDevices from '../data/demoDevices';

export default function DevicesScreen({ navigation }) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Cihazlar</Text>
      <Text style={styles.description}>
        Demo ağ cihazlarını görüntüleyin.
      </Text>

      <FlatList
        data={demoDevices}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <Pressable
            style={styles.card}
            onPress={() =>
              navigation.navigate('DeviceDetail', { deviceId: item.id })
            }
          >
            <Text style={styles.deviceName}>{item.name}</Text>
            <Text style={styles.deviceType}>{item.type}</Text>
            <Text style={styles.deviceMeta}>
              {item.brand} {item.model}
            </Text>
            <Text style={styles.deviceMeta}>{item.location}</Text>
            <Text style={styles.deviceStatus}>{item.status}</Text>
          </Pressable>
        )}
      />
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
  deviceName: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1a2332',
    marginBottom: 4,
  },
  deviceType: {
    fontSize: 15,
    fontWeight: '600',
    color: '#3a4a5a',
    marginBottom: 6,
  },
  deviceMeta: {
    fontSize: 14,
    color: '#5a6a7a',
    marginBottom: 2,
  },
  deviceStatus: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1a7a3a',
    marginTop: 8,
  },
});
