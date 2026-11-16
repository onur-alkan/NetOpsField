import { StyleSheet, Text, View } from 'react-native';

export default function QRScanScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>QR Tara</Text>
      <Text style={styles.description}>
        Bu ekranda QR kod ile cihaz tanımlama yapılacaktır.
      </Text>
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
    marginBottom: 12,
  },
  description: {
    fontSize: 15,
    color: '#5a6a7a',
    lineHeight: 22,
  },
});
