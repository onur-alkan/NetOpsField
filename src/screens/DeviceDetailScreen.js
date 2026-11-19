import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import AppCard from '../components/AppCard';
import EmptyState from '../components/EmptyState';
import StatusChip from '../components/StatusChip';
import demoDevices from '../data/demoDevices';
import {
  colors,
  pressableOpacity,
  radius,
  spacing,
  typography,
} from '../theme/theme';

export default function DeviceDetailScreen({ navigation, route }) {
  const { deviceId } = route.params;
  const device = demoDevices.find((item) => item.id === deviceId);

  if (!device) {
    return (
      <View style={styles.container}>
        <EmptyState
          title="Cihaz bulunamadı"
          description="Seçilen cihaz demo listesinde yer almıyor."
        />
      </View>
    );
  }

  const hasPorts = device.ports && device.ports.length > 0;

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.name}>{device.name}</Text>
        <StatusChip
          label={device.status}
          variant={device.status === 'Aktif' ? 'success' : 'neutral'}
        />
      </View>

      <AppCard style={styles.infoCard}>
        <InfoRow label="Tür" value={device.type} />
        <InfoRow label="Marka / Model" value={`${device.brand} ${device.model}`} />
        <InfoRow label="Yönetim IP" value={device.managementIp} />
        <InfoRow label="Konum" value={device.location} />
        <InfoRow label="Rack" value={device.rack} last />
      </AppCard>

      <Pressable
        style={({ pressed }) => [
          styles.primaryButton,
          pressed ? styles.primaryButtonPressed : null,
        ]}
        onPress={() => navigation.navigate('CreateFault', { deviceId })}
      >
        <Text style={styles.primaryButtonText}>Arıza Kaydı Oluştur</Text>
      </Pressable>

      <Pressable
        style={({ pressed }) => [
          styles.primaryButton,
          pressed ? styles.primaryButtonPressed : null,
        ]}
        onPress={() => navigation.navigate('MaintenanceCreate', { deviceId })}
      >
        <Text style={styles.primaryButtonText}>Bakım Başlat</Text>
      </Pressable>

      <Pressable
        style={({ pressed }) => [
          styles.secondaryButton,
          pressed ? styles.secondaryButtonPressed : null,
        ]}
        onPress={() => navigation.navigate('DeviceTimeline', { deviceId })}
      >
        <Text style={styles.secondaryButtonText}>Geçmiş</Text>
      </Pressable>

      <Text style={styles.sectionTitle}>Port / VLAN Bilgileri</Text>

      {hasPorts ? (
        device.ports.map((port) => (
          <AppCard key={port.number} style={styles.portCard}>
            <Text style={styles.portTitle}>Port {port.number}</Text>
            <InfoRow label="VLAN" value={port.vlan} />
            <InfoRow label="Mod" value={port.mode} />
            <InfoRow label="Uç Nokta" value={port.endpoint} last />
          </AppCard>
        ))
      ) : (
        <EmptyState
          title="Port bilgisi yok"
          description="Bu cihaz için henüz port / VLAN kaydı bulunmuyor."
        />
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
    backgroundColor: colors.background,
    padding: spacing.xxl,
  },
  scroll: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.xxl,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  name: {
    ...typography.title,
    fontSize: 24,
    flex: 1,
  },
  infoCard: {
    marginBottom: spacing.lg,
    paddingVertical: spacing.sm,
  },
  primaryButton: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    minHeight: 44,
    paddingVertical: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  primaryButtonPressed: {
    backgroundColor: colors.primaryDark,
    opacity: pressableOpacity.pressed,
  },
  primaryButtonText: {
    ...typography.button,
    fontSize: 16,
  },
  secondaryButton: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    minHeight: 44,
    paddingVertical: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.xxxl,
  },
  secondaryButtonPressed: {
    backgroundColor: colors.borderSubtle,
  },
  secondaryButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  sectionTitle: {
    ...typography.section,
    marginBottom: spacing.md,
  },
  portCard: {
    marginBottom: spacing.md,
    paddingVertical: spacing.sm,
  },
  portTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textPrimary,
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  infoRow: {
    paddingVertical: spacing.md - 2,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  infoRowLast: {
    borderBottomWidth: 0,
  },
  infoLabel: {
    ...typography.label,
    marginBottom: 2,
  },
  infoValue: {
    fontSize: 15,
    color: colors.textPrimary,
    fontWeight: '500',
  },
});
