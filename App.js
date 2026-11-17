import { SQLiteProvider } from 'expo-sqlite';

import initializeDatabase from './src/database/initializeDatabase';
import AppNavigator from './src/navigation/AppNavigator';

export default function App() {
  return (
    <SQLiteProvider databaseName="netopsfield.db" onInit={initializeDatabase}>
      <AppNavigator />
    </SQLiteProvider>
  );
}
