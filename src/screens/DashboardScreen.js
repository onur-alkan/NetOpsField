import { Pressable, StyleSheet, Text, View } from 'react-native';

export default function DashboardScreen({ navigation }) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>NetOps Field</Text>
      <Text style={styles.subtitle}>Ağ Arıza ve Bakım Takip Uygulaması</Text>

      <View style={styles.menu}>
        <Pressable
          style={styles.card}
          onPress={() => navigation.navigate('Devices')}
        >
          <Text style={styles.cardText}>Cihazlar</Text>
        </Pressable>

        <Pressable
          style={styles.card}
          onPress={() => navigation.navigate('QRScan')}
        >
          <Text style={styles.cardText}>QR Tara</Text>
        </Pressable>

        <Pressable
          style={styles.card}
          onPress={() => navigation.navigate('Faults')}
        >
          <Text style={styles.cardText}>Arızalar</Text>
        </Pressable>

        <Pressable
          style={styles.card}
          onPress={() => navigation.navigate('Maintenance')}
        >
          <Text style={styles.cardText}>Bakım</Text>
        </Pressable>
      </View>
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
    fontSize: 28,
    fontWeight: '700',
    color: '#1a2332',
    marginTop: 16,
  },
  subtitle: {
    fontSize: 15,
    color: '#5a6a7a',
    marginTop: 8,
    marginBottom: 32,
  },
  menu: {
    gap: 12,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 10,
    paddingVertical: 20,
    paddingHorizontal: 18,
    borderWidth: 1,
    borderColor: '#dde3ea',
  },
  cardText: {
    fontSize: 17,
    fontWeight: '600',
    color: '#1a2332',
  },
});
