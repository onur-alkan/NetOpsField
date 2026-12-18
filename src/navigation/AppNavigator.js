import { useRef } from 'react';
import { Alert, Pressable, StyleSheet, Text } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import '../services/notificationService';

import CreateFaultScreen from '../screens/CreateFaultScreen';
import DashboardScreen from '../screens/DashboardScreen';
import DeviceDetailScreen from '../screens/DeviceDetailScreen';
import DeviceTimelineScreen from '../screens/DeviceTimelineScreen';
import DevicesScreen from '../screens/DevicesScreen';
import FaultDetailScreen from '../screens/FaultDetailScreen';
import FaultEditScreen from '../screens/FaultEditScreen';
import FaultResultScreen from '../screens/FaultResultScreen';
import FaultsScreen from '../screens/FaultsScreen';
import LoginScreen from '../screens/LoginScreen';
import MaintenanceCreateScreen from '../screens/MaintenanceCreateScreen';
import MaintenanceDetailScreen from '../screens/MaintenanceDetailScreen';
import MaintenanceScreen from '../screens/MaintenanceScreen';
import QRScanScreen from '../screens/QRScanScreen';
import TroubleshootingScreen from '../screens/TroubleshootingScreen';
import { colors, pressableOpacity, spacing } from '../theme/theme';
import { createLogoutDialogGuard } from '../utils/logoutDialogGuard';

const Stack = createNativeStackNavigator();

function LogoutHeaderButton({ onPress }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Çıkış Yap"
      hitSlop={8}
      style={({ pressed }) => [
        styles.logoutButton,
        pressed ? styles.logoutButtonPressed : null,
      ]}
    >
      <Text style={styles.logoutButtonText}>Çıkış Yap</Text>
    </Pressable>
  );
}

function LoginStack({ onLoginSuccess }) {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Login">
        {() => <LoginScreen onLoginSuccess={onLoginSuccess} />}
      </Stack.Screen>
    </Stack.Navigator>
  );
}

function AppStack({ onLogout }) {
  const logoutGuardRef = useRef(null);

  if (logoutGuardRef.current === null) {
    logoutGuardRef.current = createLogoutDialogGuard();
  }

  function requestLogout() {
    const guard = logoutGuardRef.current;
    const session = guard.tryBegin();

    if (!session) {
      return;
    }

    try {
      Alert.alert(
        'Çıkış Yap',
        'Oturumu kapatmak istiyor musunuz? Kayıtlı veriler silinmez.',
        [
          {
            text: 'Vazgeç',
            style: 'cancel',
            onPress: () => {
              session.release();
            },
          },
          {
            text: 'Çıkış Yap',
            style: 'destructive',
            onPress: () => {
              session.confirm(onLogout);
            },
          },
        ],
        {
          cancelable: true,
          onDismiss: () => {
            session.release();
          },
        }
      );
    } catch (error) {
      session.release();
    }
  }

  return (
    <Stack.Navigator initialRouteName="Dashboard">
      <Stack.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{
          title: 'NetOps Field',
          headerRight: () => <LogoutHeaderButton onPress={requestLogout} />,
        }}
      />
      <Stack.Screen
        name="Devices"
        component={DevicesScreen}
        options={{ title: 'Cihazlar' }}
      />
      <Stack.Screen
        name="DeviceDetail"
        component={DeviceDetailScreen}
        options={{ title: 'Cihaz Detayı' }}
      />
      <Stack.Screen
        name="DeviceTimeline"
        component={DeviceTimelineScreen}
        options={{ title: 'Cihaz Geçmişi' }}
      />
      <Stack.Screen
        name="CreateFault"
        component={CreateFaultScreen}
        options={{ title: 'Arıza Kaydı' }}
      />
      <Stack.Screen
        name="Troubleshooting"
        component={TroubleshootingScreen}
        options={{ title: 'Kontrol Adımları' }}
      />
      <Stack.Screen
        name="FaultResult"
        component={FaultResultScreen}
        options={{ title: 'Kontrol Sonucu' }}
      />
      <Stack.Screen
        name="FaultDetail"
        component={FaultDetailScreen}
        options={{ title: 'Arıza Detayı' }}
      />
      <Stack.Screen
        name="FaultEdit"
        component={FaultEditScreen}
        options={{ title: 'Arıza Kaydını Düzenle' }}
      />
      <Stack.Screen
        name="QRScan"
        component={QRScanScreen}
        options={{ title: 'QR Tara' }}
      />
      <Stack.Screen
        name="Faults"
        component={FaultsScreen}
        options={{ title: 'Arıza Kayıtları' }}
      />
      <Stack.Screen
        name="Maintenance"
        component={MaintenanceScreen}
        options={{ title: 'Bakım' }}
      />
      <Stack.Screen
        name="MaintenanceCreate"
        component={MaintenanceCreateScreen}
        options={{ title: 'Bakım İşlemi' }}
      />
      <Stack.Screen
        name="MaintenanceDetail"
        component={MaintenanceDetailScreen}
        options={{ title: 'Bakım Detayı' }}
      />
    </Stack.Navigator>
  );
}

export default function AppNavigator({
  isAuthenticated,
  onLoginSuccess,
  onLogout,
}) {
  return (
    <SafeAreaProvider>
      <NavigationContainer>
        {isAuthenticated ? (
          <AppStack onLogout={onLogout} />
        ) : (
          <LoginStack onLoginSuccess={onLoginSuccess} />
        )}
      </NavigationContainer>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  logoutButton: {
    minHeight: 44,
    minWidth: 44,
    paddingHorizontal: spacing.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoutButtonPressed: {
    opacity: pressableOpacity.pressed,
  },
  logoutButtonText: {
    color: colors.primary,
    fontSize: 15,
    fontWeight: '700',
  },
});
