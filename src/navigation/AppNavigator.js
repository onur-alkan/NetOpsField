import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import '../services/notificationService';

import CreateFaultScreen from '../screens/CreateFaultScreen';
import DashboardScreen from '../screens/DashboardScreen';
import DeviceDetailScreen from '../screens/DeviceDetailScreen';
import DeviceTimelineScreen from '../screens/DeviceTimelineScreen';
import DevicesScreen from '../screens/DevicesScreen';
import FaultDetailScreen from '../screens/FaultDetailScreen';
import FaultResultScreen from '../screens/FaultResultScreen';
import FaultsScreen from '../screens/FaultsScreen';
import MaintenanceCreateScreen from '../screens/MaintenanceCreateScreen';
import MaintenanceDetailScreen from '../screens/MaintenanceDetailScreen';
import MaintenanceScreen from '../screens/MaintenanceScreen';
import QRScanScreen from '../screens/QRScanScreen';
import TroubleshootingScreen from '../screens/TroubleshootingScreen';

const Stack = createNativeStackNavigator();

export default function AppNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="Dashboard">
        <Stack.Screen
          name="Dashboard"
          component={DashboardScreen}
          options={{ title: 'NetOps Field' }}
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
    </NavigationContainer>
  );
}
