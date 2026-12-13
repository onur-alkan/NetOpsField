import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';

import initializeDatabase from '../../src/database/initializeDatabase.js';
import {
  cleanupTestTempDir,
  createTestTempDir,
  listSqliteSidecars,
} from './tempFiles.mjs';

/**
 * Test-only Expo SQLite-compatible adapter backed by Node.js node:sqlite.
 *
 * Fidelity notes (documented differences vs native expo-sqlite):
 * - Uses DatabaseSync instead of native async SQLite bindings.
 * - Main connection enables PRAGMA foreign_keys=ON (mirrors onInit).
 * - withExclusiveTransactionAsync opens a *separate* file-backed connection
 *   with foreign_keys explicitly OFF (Expo exclusive connections do not inherit
 *   onInit PRAGMA foreign_keys).
 * - withTransactionAsync runs on the main connection (FK ON), matching Expo.
 * - PRAGMA foreign_keys toggled inside an open transaction does not change
 *   enforcement for that transaction (SQLite rule; asserted in tests).
 * - busy_timeout is configurable for lock/busy mapping tests.
 * - Does not implement the full Expo SQLite surface (prepareAsync, etc.).
 */

function wrapSyncConnection(dbSync) {
  return {
    async runAsync(sql, params = []) {
      const statement = dbSync.prepare(sql);
      const result =
        Array.isArray(params) && params.length > 0
          ? statement.run(...params)
          : statement.run();

      return {
        lastInsertRowId: Number(result.lastInsertRowid),
        changes: Number(result.changes),
      };
    },

    async getFirstAsync(sql, params = []) {
      const statement = dbSync.prepare(sql);
      const row =
        Array.isArray(params) && params.length > 0
          ? statement.get(...params)
          : statement.get();
      return row ?? null;
    },

    async getAllAsync(sql, params = []) {
      const statement = dbSync.prepare(sql);
      const rows =
        Array.isArray(params) && params.length > 0
          ? statement.all(...params)
          : statement.all();
      return rows;
    },

    async execAsync(sql) {
      dbSync.exec(sql);
    },

    getForeignKeysEnabled() {
      const row = dbSync.prepare('PRAGMA foreign_keys').get();
      return Number(row.foreign_keys) === 1;
    },

    /**
     * Low-level access for regression probes only.
     * Production repository code should not call this.
     */
    _unsafeSync() {
      return dbSync;
    },
  };
}

export class TestSqliteDatabase {
  constructor(filePath, options = {}) {
    this.filePath = filePath;
    this.busyTimeoutMs = options.busyTimeoutMs ?? 50;
    this._mainSync = new DatabaseSync(filePath);
    this._applyConnectionPragmas(this._mainSync, { foreignKeys: true });
    this._main = wrapSyncConnection(this._mainSync);
  }

  _applyConnectionPragmas(dbSync, { foreignKeys }) {
    dbSync.exec(`PRAGMA busy_timeout = ${Number(this.busyTimeoutMs)}`);
    dbSync.exec(foreignKeys ? 'PRAGMA foreign_keys = ON' : 'PRAGMA foreign_keys = OFF');
  }

  async runAsync(sql, params) {
    return this._main.runAsync(sql, params);
  }

  async getFirstAsync(sql, params) {
    return this._main.getFirstAsync(sql, params);
  }

  async getAllAsync(sql, params) {
    return this._main.getAllAsync(sql, params);
  }

  async execAsync(sql) {
    return this._main.execAsync(sql);
  }

  getForeignKeysEnabled() {
    return this._main.getForeignKeysEnabled();
  }

  /**
   * Mirrors expo-sqlite withTransactionAsync: BEGIN/COMMIT/ROLLBACK on the
   * *same* main connection (FK ON).
   */
  async withTransactionAsync(task) {
    try {
      this._mainSync.exec('BEGIN');
      await task();
      this._mainSync.exec('COMMIT');
    } catch (error) {
      try {
        this._mainSync.exec('ROLLBACK');
      } catch {
        // Preserve original error.
      }
      throw error;
    }
  }

  /**
   * Mirrors expo-sqlite withExclusiveTransactionAsync:
   * - Separate connection to the same database file
   * - foreign_keys OFF (does not inherit main onInit FK ON)
   * - BEGIN / task(txn) / COMMIT|ROLLBACK / close
   */
  async withExclusiveTransactionAsync(task) {
    const exclusiveSync = new DatabaseSync(this.filePath);
    this._applyConnectionPragmas(exclusiveSync, { foreignKeys: false });
    const txn = wrapSyncConnection(exclusiveSync);

    let error;
    try {
      exclusiveSync.exec('BEGIN IMMEDIATE');
      await task(txn);
      exclusiveSync.exec('COMMIT');
    } catch (caught) {
      try {
        exclusiveSync.exec('ROLLBACK');
      } catch {
        // Preserve original error.
      }
      error = caught;
    } finally {
      exclusiveSync.close();
    }

    if (error) {
      throw error;
    }
  }

  /**
   * Opens a second raw connection for lock/busy and FK-OFF probes.
   * Caller must close it.
   */
  openRawConnection({ foreignKeys }) {
    const sync = new DatabaseSync(this.filePath);
    this._applyConnectionPragmas(sync, { foreignKeys });
    return wrapSyncConnection(sync);
  }

  close() {
    this._mainSync.close();
  }
}

/**
 * Creates an initialized file-backed test database using production schema.
 */
export async function createInitializedTestDatabase(label = 'db') {
  const tempDir = createTestTempDir(label);
  const filePath = path.join(tempDir, 'netops-test.db');
  const db = new TestSqliteDatabase(filePath);
  await initializeDatabase(db);
  return { db, filePath, tempDir };
}

export function disposeTestDatabase(handle) {
  if (!handle) {
    return;
  }

  try {
    handle.db?.close();
  } catch {
    // Already closed.
  }

  // Touch sidecars listing for diagnostics; cleanup removes them with the dir.
  if (handle.filePath) {
    listSqliteSidecars(handle.filePath);
  }

  if (handle.tempDir) {
    cleanupTestTempDir(handle.tempDir);
  }
}

/**
 * Wraps withExclusiveTransactionAsync so a controlled failure can be injected
 * after N matching runAsync calls. Used only for CREATE rollback tests.
 */
export function withFailingExclusiveRun(db, { matchSql, failAfter }) {
  const original = db.withExclusiveTransactionAsync.bind(db);

  db.withExclusiveTransactionAsync = async (task) => {
    await original(async (txn) => {
      let hits = 0;
      const originalRun = txn.runAsync.bind(txn);

      txn.runAsync = async (sql, params) => {
        if (typeof sql === 'string' && sql.includes(matchSql)) {
          hits += 1;
          if (hits > failAfter) {
            throw new Error('controlled_insert_failure');
          }
        }
        return originalRun(sql, params);
      };

      await task(txn);
    });
  };

  return () => {
    db.withExclusiveTransactionAsync = original;
  };
}
