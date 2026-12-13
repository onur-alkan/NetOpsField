import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { randomBytes } from 'node:crypto';

const MARKER = 'netopsfield-test-owned';

function resolveRoot() {
  if (process.env.NETOPS_TEST_TEMP) {
    return path.resolve(process.env.NETOPS_TEST_TEMP);
  }

  if (fs.existsSync('D:\\')) {
    return 'D:\\NetOpsField-test-temp';
  }

  return path.join(os.tmpdir(), 'netopsfield-tests');
}

/**
 * Creates a unique test-owned temporary directory.
 * Only paths under the configured root (or OS temp netopsfield-tests) are cleaned.
 */
export function createTestTempDir(label = 'case') {
  const root = resolveRoot();
  fs.mkdirSync(root, { recursive: true });

  const dir = path.join(
    root,
    `${MARKER}-${label}-${Date.now()}-${randomBytes(4).toString('hex')}`
  );
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

export function listSqliteSidecars(dbPath) {
  return [`${dbPath}-wal`, `${dbPath}-shm`, `${dbPath}-journal`].filter((p) =>
    fs.existsSync(p)
  );
}

/**
 * Deletes only a test-owned directory created by createTestTempDir.
 * Refuses to delete anything outside the test root or without the ownership marker.
 */
export function cleanupTestTempDir(dirPath) {
  if (typeof dirPath !== 'string' || !dirPath) {
    return;
  }

  const resolved = path.resolve(dirPath);
  const root = path.resolve(resolveRoot());
  const base = path.basename(resolved);

  if (!resolved.startsWith(root + path.sep) && resolved !== root) {
    throw new Error(`Refusing to delete non-test path: ${resolved}`);
  }

  if (!base.includes(MARKER)) {
    throw new Error(`Refusing to delete unmarked directory: ${resolved}`);
  }

  fs.rmSync(resolved, { recursive: true, force: true });
}

export function writeTempFile(dirPath, fileName, contents = 'fixture') {
  const filePath = path.join(dirPath, fileName);
  fs.writeFileSync(filePath, contents);
  return filePath;
}

export function toFileUri(filePath) {
  const normalized = path.resolve(filePath).replace(/\\/g, '/');
  if (/^[A-Za-z]:/.test(normalized)) {
    return `file:///${normalized}`;
  }
  return `file://${normalized}`;
}
