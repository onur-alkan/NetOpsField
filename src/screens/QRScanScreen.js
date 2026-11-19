import { useCallback, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { CameraView, useCameraPermissions } from 'expo-camera';

import demoDevices from '../data/demoDevices';
import { colors, pressableOpacity, radius, spacing, typography } from '../theme/theme';
import {
  selectionHaptic,
  successHaptic,
  warningHaptic,
} from '../utils/haptics';

export default function QRScanScreen({ navigation }) {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const scanLockRef = useRef(false);

  useFocusEffect(
    useCallback(() => {
      scanLockRef.current = false;
      setScanned(false);
      setNotFound(false);
    }, [])
  );

  function handleBarcodeScanned({ data }) {
    if (scanLockRef.current || scanned) {
      return;
    }

    scanLockRef.current = true;
    setScanned(true);

    const normalizedData = typeof data === 'string' ? data.trim() : '';
    const device = demoDevices.find((item) => item.qrCode === normalizedData);

    if (!device) {
      warningHaptic();
      setNotFound(true);
      return;
    }

    setNotFound(false);
    successHaptic();
    navigation.navigate('DeviceDetail', { deviceId: device.id });
  }

  function handleScanAgain() {
    scanLockRef.current = false;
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
        <Pressable
          style={({ pressed }) => [
            styles.primaryButton,
            pressed ? styles.primaryButtonPressed : null,
          ]}
          onPress={requestPermission}
        >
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
          <Pressable
            style={({ pressed }) => [
              styles.primaryButton,
              pressed ? styles.primaryButtonPressed : null,
            ]}
            onPress={() => {
              selectionHaptic();
              handleScanAgain();
            }}
          >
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
    backgroundColor: colors.background,
    padding: spacing.xxl,
    justifyContent: 'center',
  },
  camera: {
    flex: 1,
  },
  title: {
    ...typography.title,
    marginBottom: spacing.md,
  },
  bodyText: {
    ...typography.body,
    marginBottom: spacing.xl,
  },
  overlay: {
    position: 'absolute',
    top: spacing.xxl,
    left: spacing.xxl,
    right: spacing.xxl,
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
    borderRadius: radius.md,
    padding: spacing.lg,
  },
  overlayTitle: {
    color: colors.surface,
    fontSize: 18,
    fontWeight: '700',
    marginBottom: spacing.sm,
  },
  overlayText: {
    color: colors.surface,
    fontSize: 14,
    lineHeight: 20,
  },
  messageBox: {
    position: 'absolute',
    left: spacing.xxl,
    right: spacing.xxl,
    bottom: 40,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  messageText: {
    fontSize: 15,
    color: colors.textPrimary,
    lineHeight: 22,
    marginBottom: spacing.lg,
  },
  primaryButton: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    minHeight: 44,
    paddingVertical: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonPressed: {
    opacity: pressableOpacity.pressed,
  },
  primaryButtonText: {
    ...typography.button,
    fontSize: 16,
  },
});
