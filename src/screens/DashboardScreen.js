import { StyleSheet, Text, View } from 'react-native';

import AppCard from '../components/AppCard';
import SectionHeader from '../components/SectionHeader';
import { colors, spacing, typography } from '../theme/theme';

const MENU_ITEMS = [
  {
    key: 'devices',
    title: 'Cihazlar',
    description: 'Demo ağ cihazlarını görüntüleyin.',
    route: 'Devices',
  },
  {
    key: 'qr',
    title: 'QR Tara',
    description: 'QR kod ile cihaz tanımlayın.',
    route: 'QRScan',
  },
  {
    key: 'faults',
    title: 'Arızalar',
    description: 'Kayıtlı arıza geçmişine gidin.',
    route: 'Faults',
  },
  {
    key: 'maintenance',
    title: 'Bakım',
    description: 'Bakım geçmişi ve hatırlatmalar.',
    route: 'Maintenance',
  },
];

export default function DashboardScreen({ navigation }) {
  return (
    <View style={styles.container}>
      <View style={styles.hero}>
        <Text style={styles.brand}>NetOps Field</Text>
        <Text style={styles.tagline}>Ağ Arıza ve Bakım Takip Uygulaması</Text>
      </View>

      <SectionHeader
        title="Hızlı Erişim"
        subtitle="Saha işlemlerine buradan başlayın."
        style={styles.section}
      />

      <View style={styles.menu}>
        {MENU_ITEMS.map((item) => (
          <AppCard
            key={item.key}
            onPress={() => navigation.navigate(item.route)}
          >
            <Text style={styles.cardTitle}>{item.title}</Text>
            <Text style={styles.cardDescription}>{item.description}</Text>
          </AppCard>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    padding: spacing.xxl,
  },
  hero: {
    marginTop: spacing.lg,
    marginBottom: spacing.xxxl,
    paddingBottom: spacing.xl,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  brand: {
    ...typography.hero,
  },
  tagline: {
    ...typography.body,
    marginTop: spacing.sm,
  },
  section: {
    marginBottom: spacing.lg,
  },
  menu: {
    gap: spacing.md,
  },
  cardTitle: {
    ...typography.cardTitle,
    marginBottom: spacing.xs,
  },
  cardDescription: {
    ...typography.meta,
  },
});
