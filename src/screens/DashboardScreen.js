import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSQLiteContext } from 'expo-sqlite';

import AppCard from '../components/AppCard';
import EmptyState from '../components/EmptyState';
import StatusChip from '../components/StatusChip';
import {
  getDashboardStats,
  getFaultTypeDistribution,
  getMaintenanceOverview,
  getRecentOperations,
} from '../database/dashboardRepository';
import {
  colors,
  pressableOpacity,
  radius,
  shadow,
  spacing,
  typography,
} from '../theme/theme';
import { formatDateOnly, formatDateTime } from '../utils/dateUtils';

const QUICK_ACTIONS = [
  { key: 'devices', title: 'Cihazlar', route: 'Devices' },
  { key: 'faults', title: 'Arıza Kayıtları', route: 'Faults' },
  { key: 'maintenance', title: 'Bakım', route: 'Maintenance' },
];

const EMPTY_STATS = {
  deviceCount: 0,
  faultTotal: 0,
  upcomingMaintenance: 0,
  operationsLast7Days: 0,
};

export default function DashboardScreen({ navigation }) {
  const db = useSQLiteContext();
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [stats, setStats] = useState(EMPTY_STATS);
  const [maintenanceItems, setMaintenanceItems] = useState([]);
  const [recentOperations, setRecentOperations] = useState([]);
  const [faultDistribution, setFaultDistribution] = useState({
    total: 0,
    maxCount: 0,
    items: [],
  });

  useFocusEffect(
    useCallback(() => {
      let active = true;

      async function loadDashboard() {
        setLoading(true);
        setErrorMessage('');

        try {
          const [nextStats, nextMaintenance, nextRecent, nextDistribution] =
            await Promise.all([
              getDashboardStats(db),
              getMaintenanceOverview(db, 3),
              getRecentOperations(db, 5),
              getFaultTypeDistribution(db),
            ]);

          if (!active) {
            return;
          }

          setStats(nextStats);
          setMaintenanceItems(nextMaintenance);
          setRecentOperations(nextRecent);
          setFaultDistribution(nextDistribution);
        } catch (error) {
          if (active) {
            setErrorMessage('Gösterge paneli verileri yüklenirken bir hata oluştu.');
            setStats(EMPTY_STATS);
            setMaintenanceItems([]);
            setRecentOperations([]);
            setFaultDistribution({ total: 0, maxCount: 0, items: [] });
          }
        } finally {
          if (active) {
            setLoading(false);
          }
        }
      }

      loadDashboard();

      return () => {
        active = false;
      };
    }, [db])
  );

  function handleRecentPress(item) {
    if (item.type === 'fault') {
      navigation.navigate('FaultDetail', { faultId: item.id });
      return;
    }

    navigation.navigate('MaintenanceDetail', {
      maintenanceId: item.id,
    });
  }

  const kpiCards = [
    {
      key: 'devices',
      label: 'Cihazlar',
      value: stats.deviceCount,
      accent: colors.primary,
    },
    {
      key: 'faults',
      label: 'Arıza Kayıtları',
      value: stats.faultTotal,
      accent: colors.danger,
    },
    {
      key: 'upcoming',
      label: 'Yaklaşan Bakım',
      value: stats.upcomingMaintenance,
      accent: colors.warning,
    },
    {
      key: 'recent',
      label: 'Son 7 Gün İşlem',
      value: stats.operationsLast7Days,
      accent: colors.accent,
    },
  ];

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.hero}>
        <Text style={styles.heroEyebrow}>OPERASYON ÖZETİ</Text>
        <Text style={styles.heroTitle}>Ağ Saha Operasyon Merkezi</Text>
        <Text style={styles.heroSubtitle}>
          Cihaz, arıza ve bakım operasyonlarını tek ekrandan yönetin.
        </Text>
      </View>

      {loading ? (
        <ActivityIndicator color={colors.primary} style={styles.loader} />
      ) : null}

      {errorMessage ? (
        <AppCard style={styles.errorCard}>
          <Text style={styles.errorText}>{errorMessage}</Text>
        </AppCard>
      ) : null}

      {!loading ? (
        <>
          <View style={styles.kpiGrid}>
            {kpiCards.map((item) => (
              <View key={item.key} style={styles.kpiCard}>
                <View
                  style={[styles.kpiAccent, { backgroundColor: item.accent }]}
                />
                <Text style={styles.kpiLabel}>{item.label}</Text>
                <Text style={styles.kpiValue}>{item.value}</Text>
              </View>
            ))}
          </View>

          <Pressable
            style={({ pressed }) => [
              styles.qrCta,
              pressed ? styles.qrCtaPressed : null,
            ]}
            onPress={() => navigation.navigate('QRScan')}
          >
            <Text style={styles.qrCtaTitle}>QR ile Cihaz Tara</Text>
            <Text style={styles.qrCtaSubtitle}>
              Sahadaki cihazı hızlıca tanımlayın.
            </Text>
          </Pressable>

          <Text style={styles.sectionTitle}>Hızlı Erişim</Text>
          <View style={styles.quickRow}>
            {QUICK_ACTIONS.map((item) => (
              <Pressable
                key={item.key}
                style={({ pressed }) => [
                  styles.quickAction,
                  pressed ? styles.quickActionPressed : null,
                ]}
                onPress={() => navigation.navigate(item.route)}
              >
                <Text style={styles.quickActionText}>{item.title}</Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.sectionTitle}>Bakım Durumu</Text>
          {maintenanceItems.length === 0 ? (
            <EmptyState
              title="Planlı bakım yok"
              description="Yaklaşan veya gecikmiş bakım kaydı bulunmuyor."
              style={styles.sectionBlock}
            />
          ) : (
            <View style={styles.sectionList}>
              {maintenanceItems.map((item) => (
                <AppCard
                  key={item.id}
                  onPress={() =>
                    navigation.navigate('MaintenanceDetail', {
                      maintenanceId: item.id,
                    })
                  }
                >
                  <View style={styles.rowHeader}>
                    <Text style={styles.rowTitle}>{item.deviceName}</Text>
                    <StatusChip
                      label={
                        item.dueState.kind === 'overdue'
                          ? 'Gecikmiş'
                          : item.dueState.kind === 'today'
                            ? 'Bugün'
                            : 'Yaklaşan'
                      }
                      variant={item.dueState.chipVariant}
                    />
                  </View>
                  <Text style={styles.rowMeta}>
                    Sonraki bakım: {formatDateOnly(item.nextDueAt)}
                  </Text>
                  <Text style={styles.rowState}>{item.dueState.label}</Text>
                </AppCard>
              ))}
            </View>
          )}

          <Text style={styles.sectionTitle}>Son İşlemler</Text>
          {recentOperations.length === 0 ? (
            <EmptyState
              title="Henüz işlem yok"
              description="Arıza veya bakım kaydı oluşturduğunuzda burada görünür."
              style={styles.sectionBlock}
            />
          ) : (
            <View style={styles.sectionList}>
              {recentOperations.map((item) => (
                <AppCard
                  key={item.key}
                  onPress={() => handleRecentPress(item)}
                >
                  <View style={styles.rowHeader}>
                    <StatusChip
                      label={item.type === 'fault' ? 'ARIZA' : 'BAKIM'}
                      variant={item.type === 'fault' ? 'danger' : 'accent'}
                    />
                    {item.type === 'fault' ? (
                      <StatusChip
                        label={
                          item.status === 'resolved' ? 'Çözüldü' : 'Açık'
                        }
                        variant={
                          item.status === 'resolved' ? 'success' : 'danger'
                        }
                      />
                    ) : null}
                  </View>
                  <Text style={styles.rowTitle}>{item.deviceName}</Text>
                  <Text style={styles.rowMeta}>{item.title}</Text>
                  <Text style={styles.rowState}>
                    {formatDateTime(item.date)}
                  </Text>
                </AppCard>
              ))}
            </View>
          )}

          <Text style={styles.sectionTitle}>Arıza Türü Dağılımı</Text>
          {faultDistribution.total === 0 ? (
            <EmptyState
              title="Dağılım için veri yok"
              description="Arıza kaydı oluştukça tür dağılımı burada gösterilir."
              style={styles.sectionBlock}
            />
          ) : (
            <AppCard style={styles.chartCard}>
              {faultDistribution.items.map((item) => {
                const widthPercent =
                  faultDistribution.maxCount > 0
                    ? Math.max(
                        (item.count / faultDistribution.maxCount) * 100,
                        item.count > 0 ? 8 : 0
                      )
                    : 0;

                return (
                  <View key={item.id} style={styles.chartRow}>
                    <Text style={styles.chartLabel} numberOfLines={2}>
                      {item.title}
                    </Text>
                    <View style={styles.chartTrack}>
                      <View
                        style={[
                          styles.chartBar,
                          { width: `${widthPercent}%` },
                        ]}
                      />
                    </View>
                    <Text style={styles.chartCount}>{item.count}</Text>
                  </View>
                );
              })}
            </AppCard>
          )}
        </>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.xxl,
    paddingBottom: spacing.xxxl,
  },
  hero: {
    marginBottom: spacing.xl,
    paddingBottom: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  heroEyebrow: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
    marginBottom: spacing.xs,
    letterSpacing: 0.3,
  },
  heroTitle: {
    ...typography.title,
    fontSize: 24,
    marginBottom: spacing.sm,
  },
  heroSubtitle: {
    ...typography.body,
  },
  loader: {
    marginVertical: spacing.xxl,
  },
  errorCard: {
    marginBottom: spacing.lg,
  },
  errorText: {
    fontSize: 14,
    color: colors.danger,
    lineHeight: 20,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  kpiCard: {
    width: '47.5%',
    flexGrow: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    overflow: 'hidden',
    ...shadow.card,
  },
  kpiAccent: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
  },
  kpiLabel: {
    ...typography.label,
    marginLeft: spacing.sm,
    marginBottom: spacing.sm,
  },
  kpiValue: {
    marginLeft: spacing.sm,
    fontSize: 28,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  qrCta: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    minHeight: 44,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.xl,
    justifyContent: 'center',
  },
  qrCtaPressed: {
    backgroundColor: colors.primaryDark,
    opacity: pressableOpacity.pressed,
  },
  qrCtaTitle: {
    ...typography.button,
    fontSize: 17,
    marginBottom: spacing.xs,
  },
  qrCtaSubtitle: {
    color: '#DBEAFE',
    fontSize: 13,
    lineHeight: 18,
  },
  sectionTitle: {
    ...typography.section,
    fontSize: 17,
    marginBottom: spacing.md,
    marginTop: spacing.sm,
  },
  quickRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.xl,
  },
  quickAction: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    minHeight: 44,
    paddingVertical: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickActionPressed: {
    backgroundColor: colors.borderSubtle,
    opacity: pressableOpacity.pressed,
  },
  quickActionText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  sectionList: {
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  sectionBlock: {
    marginBottom: spacing.xl,
  },
  rowHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  rowTitle: {
    ...typography.cardTitle,
    flex: 1,
  },
  rowMeta: {
    ...typography.meta,
    marginBottom: spacing.xs,
  },
  rowState: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  chartCard: {
    marginBottom: spacing.lg,
  },
  chartRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  chartLabel: {
    width: 108,
    fontSize: 12,
    fontWeight: '600',
    color: colors.textPrimary,
    lineHeight: 16,
  },
  chartTrack: {
    flex: 1,
    height: 10,
    borderRadius: radius.sm,
    backgroundColor: colors.borderSubtle,
    overflow: 'hidden',
  },
  chartBar: {
    height: '100%',
    borderRadius: radius.sm,
    backgroundColor: colors.primary,
  },
  chartCount: {
    width: 24,
    textAlign: 'right',
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
  },
});
