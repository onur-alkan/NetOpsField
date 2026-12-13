import { useState } from 'react';
import { SQLiteProvider } from 'expo-sqlite';

import initializeDatabase from './src/database/initializeDatabase';
import seedDemoData from './src/database/seedDemoData';
import AppNavigator from './src/navigation/AppNavigator';

async function prepareDatabase(db) {
  await initializeDatabase(db);
  await seedDemoData(db);
}

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  function handleLoginSuccess() {
    setIsAuthenticated(true);
  }

  function handleLogout() {
    setIsAuthenticated(false);
  }

  return (
    <SQLiteProvider databaseName="netopsfield.db" onInit={prepareDatabase}>
      <AppNavigator
        isAuthenticated={isAuthenticated}
        onLoginSuccess={handleLoginSuccess}
        onLogout={handleLogout}
      />
    </SQLiteProvider>
  );
}
