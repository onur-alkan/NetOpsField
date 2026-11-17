import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { CameraView, useCameraPermissions } from 'expo-camera';

import demoDevices from '../data/demoDevices';

export default function QRScanScreen({ navigation }) {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [notFound, setNotFound] = useState(false);

  useFocusEffect(
    useCallback(() => {
      setScanned(false);
      setNotFound(false);
    }, [])
  );

  function handleBarcodeScanned({ data }) {
    if (scanned) {
      return;
    }

    setScanned(true);

    const device = demoDevices.find((item) => item.qrCode === data);

    if (!device) {
      setNotFound(true);
      return;
    }

    setNotFound(false);
    navigation.navigate('DeviceDetail', { deviceId: device.id });
  }

  function handleScanAgain() {
    setScanned(false);
    setNotFound(false);
  }

  if (!permission) {
    return (
      <View style={styles.centered}>
        <Text style={styles.bodyText}>Kamera izni kontrol ediliyor...</Text>
      </View>
    );
  }

  if (!permission.granted) {
    if (permission.canAskAgain === false) {
      return (
        <View style={styles.centered}>
          <Text style={styles.title}>Kamera İzni Reddedildi</Text>
          <Text style={styles.bodyText}>
            QR tarama için kamera izni gerekli. İzin reddedildiği için tarama
            yapılamıyor. Lütfen cihaz ayarlarından kamera iznini açın.
          </Text>
        </View>
      );
    }

    return (
      <View style={styles.centered}>
        <Text style={styles.title}>QR Tara</Text>
        <Text style={styles.bodyText}>
          Cihazları QR kod ile tanımak için kamera iznine ihtiyaç vardır.
        </Text>
        <Pressable style={styles.primaryButton} onPress={requestPermission}>
          <Text style={styles.primaryButtonText}>Kamera İzni Ver</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView
        style={styles.camera}
        facing="back"
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={scanned ? undefined : handleBarcodeScanned}
      />

      <View style={styles.overlay}>
        <Text style={styles.overlayTitle}>QR Tara</Text>
        <Text style={styles.overlayText}>
          Cihaz QR kodunu kamera görüş alanına getirin.
        </Text>
      </View>

      {notFound ? (
        <View style={styles.messageBox}>
          <Text style={styles.messageText}>
            Bu QR koduna bağlı bir cihaz bulunamadı.
          </Text>
          <Pressable style={styles.primaryButton} onPress={handleScanAgain}>
            <Text style={styles.primaryButtonText}>Tekrar Tara</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  centered: {
    flex: 1,
    backgroundColor: '#f5f7fa',
    padding: 24,
    justifyContent: 'center',
  },
  camera: {
    flex: 1,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1a2332',
    marginBottom: 12,
  },
  bodyText: {
    fontSize: 15,
    color: '#5a6a7a',
    lineHeight: 22,
    marginBottom: 20,
  },
  overlay: {
    position: 'absolute',
    top: 24,
    left: 24,
    right: 24,
    backgroundColor: 'rgba(26, 35, 50, 0.72)',
    borderRadius: 10,
    padding: 16,
  },
  overlayTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 6,
  },
  overlayText: {
    color: '#ffffff',
    fontSize: 14,
    lineHeight: 20,
  },
  messageBox: {
    position: 'absolute',
    left: 24,
    right: 24,
    bottom: 40,
    backgroundColor: '#ffffff',
    borderRadius: 10,
    padding: 18,
    borderWidth: 1,
    borderColor: '#dde3ea',
  },
  messageText: {
    fontSize: 15,
    color: '#1a2332',
    lineHeight: 22,
    marginBottom: 16,
  },
  primaryButton: {
    backgroundColor: '#2f5f9e',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
});
