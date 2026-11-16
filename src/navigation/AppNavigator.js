import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import DashboardScreen from '../screens/DashboardScreen';
import DeviceDetailScreen from '../screens/DeviceDetailScreen';
import DevicesScreen from '../screens/DevicesScreen';
import FaultsScreen from '../screens/FaultsScreen';
import MaintenanceScreen from '../screens/MaintenanceScreen';
import QRScanScreen from '../screens/QRScanScreen';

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
          name="QRScan"
          component={QRScanScreen}
          options={{ title: 'QR Tara' }}
        />
        <Stack.Screen
          name="Faults"
          component={FaultsScreen}
          options={{ title: 'Arızalar' }}
        />
        <Stack.Screen
          name="Maintenance"
          component={MaintenanceScreen}
          options={{ title: 'Bakım' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
