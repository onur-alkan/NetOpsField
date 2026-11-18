export default async function initializeDatabase(db) {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS faults (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      device_id TEXT NOT NULL,
      fault_type_id TEXT NOT NULL,
      fault_type_title TEXT NOT NULL,
      result_id TEXT NOT NULL,
      result_title TEXT NOT NULL,
      result_description TEXT,
      recommendation TEXT,
      intervention_note TEXT,
      status TEXT NOT NULL,
      started_at TEXT NOT NULL,
      completed_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS fault_answers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      fault_id INTEGER NOT NULL,
      step_id TEXT NOT NULL,
      question TEXT NOT NULL,
      answer TEXT NOT NULL,
      sequence_no INTEGER NOT NULL,
      FOREIGN KEY (fault_id) REFERENCES faults(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS photos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      device_id TEXT NOT NULL,
      fault_id INTEGER NOT NULL,
      uri TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (fault_id) REFERENCES faults(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS maintenance_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      device_id TEXT NOT NULL,
      completed_at TEXT NOT NULL,
      next_due_at TEXT,
      notes TEXT,
      notification_id TEXT
    );

    CREATE TABLE IF NOT EXISTS maintenance_checks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      maintenance_id INTEGER NOT NULL,
      item_key TEXT NOT NULL,
      item_label TEXT NOT NULL,
      is_completed INTEGER NOT NULL DEFAULT 0,
      sequence_no INTEGER NOT NULL,
      FOREIGN KEY (maintenance_id) REFERENCES maintenance_logs(id) ON DELETE CASCADE
    );
  `);
}
