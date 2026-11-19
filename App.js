import { SQLiteProvider } from 'expo-sqlite';

import initializeDatabase from './src/database/initializeDatabase';
import seedDemoData from './src/database/seedDemoData';
import AppNavigator from './src/navigation/AppNavigator';

async function prepareDatabase(db) {
  await initializeDatabase(db);
  await seedDemoData(db);
}

export default function App() {
  return (
    <SQLiteProvider databaseName="netopsfield.db" onInit={prepareDatabase}>
      <AppNavigator />
    </SQLiteProvider>
  );
}
