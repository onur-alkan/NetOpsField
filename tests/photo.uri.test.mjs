import { after, describe, it, mock } from 'node:test';
import fs from 'node:fs';

import { assert, getAssertionCount } from './helpers/assertCount.mjs';
import {
  createInitializedTestDatabase,
  disposeTestDatabase,
} from './helpers/sqliteAdapter.mjs';
import {
  cleanupTestTempDir,
  createTestTempDir,
  toFileUri,
  writeTempFile,
} from './helpers/tempFiles.mjs';

const MOCK_DOC = 'file:///mock-document';
const FAULT_PHOTOS_DIR = `${MOCK_DOC}/netopsfield/fault-photos`;

const deleteCalls = [];
const existingFiles = new Set();

function resetFsMock() {
  deleteCalls.length = 0;
  existingFiles.clear();
}

// Narrow mock must register before photoStorage is imported.
mock.module('expo-file-system', {
  exports: {
    Paths: {
      document: MOCK_DOC,
    },
    Directory: class Directory {
      constructor(...parts) {
        const segments = parts.map((part) => {
          if (part && typeof part === 'object' && part.uri) {
            return String(part.uri).replace(/\/+$/, '');
          }
          return String(part);
        });
        let joined = segments[0] || '';
        for (let i = 1; i < segments.length; i += 1) {
          const next = String(segments[i]).replace(/^\/+|\/+$/g, '');
          joined = `${joined.replace(/\/+$/, '')}/${next}`;
        }
        this.uri = joined.endsWith('/') ? joined : `${joined}/`;
      }

      create() {
        return this;
      }
    },
    File: class File {
      constructor(a, b) {
        if (typeof a === 'string') {
          this.uri = a;
        } else {
          const base = String(a.uri || '').replace(/\/+$/, '');
          this.uri = `${base}/${b}`;
        }
        this.exists = existingFiles.has(this.uri);
      }

      delete() {
        deleteCalls.push(this.uri);
        existingFiles.delete(this.uri);
        this.exists = false;
      }

      async copy() {
        existingFiles.add(this.uri);
        this.exists = true;
        return undefined;
      }
    },
  },
});

const {
  getStrictOwnedFileIdentity,
  isUriContainedInDirectory,
  mayShareOwnedFileIdentity,
} = await import('../src/utils/uriPath.js');
const {
  cleanupDeletedFaultPhotoUris,
  isAppOwnedFaultPhotoUri,
} = await import('../src/utils/photoStorage.js');

async function insertFaultWithPhoto(db, uri) {
  await db.runAsync(
    `INSERT INTO faults (
      device_id, fault_type_id, fault_type_title, result_id, result_title,
      result_description, recommendation, intervention_note, status,
      started_at, completed_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      'sw-lab-01',
      't',
      'T',
      'r',
      'R',
      null,
      null,
      'n',
      'open',
      '2026-12-01T10:00:00.000Z',
      '2026-12-01T10:00:00.000Z',
    ]
  );
  const faultId = (
    await db.getFirstAsync(`SELECT id FROM faults ORDER BY id DESC LIMIT 1`)
  ).id;

  await db.runAsync(
    `INSERT INTO photos (device_id, fault_id, uri, created_at) VALUES (?, ?, ?, ?)`,
    ['sw-lab-01', faultId, uri, '2026-12-01T10:00:00.000Z']
  );

  return faultId;
}

describe('uriPath strict owned identity', () => {
  const dir = 'file:///data/netopsfield/fault-photos/';

  it('accepts a valid app-owned file URI', () => {
    assert.equal(
      isUriContainedInDirectory(`${dir}fault-1.jpg`, dir),
      true
    );
    assert.equal(
      getStrictOwnedFileIdentity(`${dir}fault-1.jpg`, dir),
      `${dir}fault-1.jpg`
    );
  });

  it('rejects external gallery, camera-original and sibling prefix paths', () => {
    assert.equal(
      isUriContainedInDirectory('file:///storage/DCIM/camera.jpg', dir),
      false
    );
    assert.equal(
      isUriContainedInDirectory('file:///data/netopsfield/fault-photos-extra/x.jpg', dir),
      false
    );
    assert.equal(
      isUriContainedInDirectory('file:///data/netopsfield/other/x.jpg', dir),
      false
    );
  });

  it('rejects directory root and nested paths', () => {
    assert.equal(isUriContainedInDirectory(dir, dir), false);
    assert.equal(
      isUriContainedInDirectory(`${dir}nested/fault.jpg`, dir),
      false
    );
  });

  it('rejects traversal and encoded traversal', () => {
    assert.equal(
      isUriContainedInDirectory(`${dir}../secrets.txt`, dir),
      false
    );
    assert.equal(
      isUriContainedInDirectory(`${dir}%2e%2e/secrets.txt`, dir),
      false
    );
  });

  it('rejects directory aliases, encoded dots, controls and double encoding', () => {
    assert.equal(isUriContainedInDirectory(`${dir}.`, dir), false);
    assert.equal(isUriContainedInDirectory(`${dir}%2e`, dir), false);
    assert.equal(isUriContainedInDirectory(`${dir}%252e%252e`, dir), false);
    assert.equal(isUriContainedInDirectory(`${dir}fault%00.jpg`, dir), false);
    assert.equal(isUriContainedInDirectory(`${dir}..`, dir), false);
    assert.equal(isUriContainedInDirectory(`${dir}fault-1%2ejpg`, dir), false);
  });

  it('rejects query, fragment and whitespace aliases', () => {
    assert.equal(
      isUriContainedInDirectory(`${dir}fault-1.jpg?x=1`, dir),
      false
    );
    assert.equal(
      isUriContainedInDirectory(`${dir}fault-1.jpg#abc`, dir),
      false
    );
    assert.equal(
      isUriContainedInDirectory(`${dir}fault-1.jpg `, dir),
      false
    );
    assert.equal(
      isUriContainedInDirectory(` ${dir}fault-1.jpg`, dir),
      false
    );
  });

  it('rejects malformed percent encoding', () => {
    assert.equal(
      isUriContainedInDirectory(`${dir}fault%2.jpg`, dir),
      false
    );
  });

  it('normalizes backslashes for otherwise canonical paths', () => {
    assert.equal(
      isUriContainedInDirectory('file:///data/netopsfield/fault-photos\\fault-1.jpg', dir),
      true
    );
  });

  it('rejects non-file schemes and empty inputs', () => {
    assert.equal(isUriContainedInDirectory('content://media/1', dir), false);
    assert.equal(isUriContainedInDirectory('http://example/a.jpg', dir), false);
    assert.equal(isUriContainedInDirectory('', dir), false);
    assert.equal(isUriContainedInDirectory(`${dir}a.jpg`, ''), false);
    assert.equal(isUriContainedInDirectory(null, dir), false);
  });

  it('detects shared identity between canonical and encoded aliases', () => {
    assert.equal(
      mayShareOwnedFileIdentity(
        `${dir}fault-1.jpg`,
        `${dir}fault-1%2ejpg`,
        dir
      ),
      true
    );
    assert.equal(
      mayShareOwnedFileIdentity(
        `${dir}fault-1.jpg`,
        `${dir}fault-2.jpg`,
        dir
      ),
      false
    );
  });
});

describe('photoStorage ownership and cleanup (narrow expo-file-system mock)', () => {
  it('detects app-owned URIs via mocked document directory', () => {
    assert.equal(
      isAppOwnedFaultPhotoUri(`${FAULT_PHOTOS_DIR}/fault-abc.jpg`),
      true
    );
    assert.equal(
      isAppOwnedFaultPhotoUri('file:///storage/emulated/0/DCIM/x.jpg'),
      false
    );
  });

  it('skips non-owned URIs and protects exact shared references', async () => {
    resetFsMock();
    const handle = await createInitializedTestDatabase('photo');
    try {
      const sharedUri = `${FAULT_PHOTOS_DIR}/shared.jpg`;
      existingFiles.add(sharedUri);
      await insertFaultWithPhoto(handle.db, sharedUri);

      const results = await cleanupDeletedFaultPhotoUris(handle.db, [
        'file:///storage/DCIM/external.jpg',
        sharedUri,
        sharedUri,
        `${FAULT_PHOTOS_DIR}/missing-unreferenced.jpg`,
      ]);

      const byUri = Object.fromEntries(results.map((row) => [row.uri, row]));
      assert.equal(byUri['file:///storage/DCIM/external.jpg'].reason, 'not_owned');
      assert.equal(byUri[sharedUri].reason, 'still_referenced');
      assert.equal(byUri[sharedUri].deleted, false);
      assert.equal(
        byUri[`${FAULT_PHOTOS_DIR}/missing-unreferenced.jpg`].reason,
        'deleted_or_missing'
      );
      assert.equal(results.length, 3);
      assert.equal(deleteCalls.includes(sharedUri), false);
    } finally {
      disposeTestDatabase(handle);
      resetFsMock();
    }
  });

  it('blocks canonical delete when an encoded alias remains in SQLite', async () => {
    resetFsMock();
    const handle = await createInitializedTestDatabase('photo-alias');
    try {
      const canonical = `${FAULT_PHOTOS_DIR}/fault-1.jpg`;
      const encodedAlias = `${FAULT_PHOTOS_DIR}/fault-1%2ejpg`;
      existingFiles.add(canonical);

      await insertFaultWithPhoto(handle.db, encodedAlias);

      const results = await cleanupDeletedFaultPhotoUris(handle.db, [canonical]);
      assert.equal(results[0].deleted, false);
      assert.equal(results[0].reason, 'still_referenced');
      assert.deepEqual(deleteCalls, []);
      assert.equal(existingFiles.has(canonical), true);
    } finally {
      disposeTestDatabase(handle);
      resetFsMock();
    }
  });

  it('rejects query/fragment/whitespace candidates without deleting', async () => {
    resetFsMock();
    const handle = await createInitializedTestDatabase('photo-alias2');
    try {
      const canonical = `${FAULT_PHOTOS_DIR}/fault-2.jpg`;
      existingFiles.add(canonical);

      const results = await cleanupDeletedFaultPhotoUris(handle.db, [
        `${canonical}?x=1`,
        `${canonical}#abc`,
        `${canonical} `,
      ]);

      assert.equal(results.every((row) => row.reason === 'not_owned'), true);
      assert.deepEqual(deleteCalls, []);
    } finally {
      disposeTestDatabase(handle);
      resetFsMock();
    }
  });

  it('deletes unreferenced canonical owned files and records mock delete', async () => {
    resetFsMock();
    const handle = await createInitializedTestDatabase('photo-delete');
    try {
      const uri = `${FAULT_PHOTOS_DIR}/orphan-only.jpg`;
      existingFiles.add(uri);

      const results = await cleanupDeletedFaultPhotoUris(handle.db, [uri]);
      assert.equal(results[0].deleted, true);
      assert.equal(results[0].reason, 'deleted_or_missing');
      assert.deepEqual(deleteCalls, [uri]);
      assert.equal(existingFiles.has(uri), false);
    } finally {
      disposeTestDatabase(handle);
      resetFsMock();
    }
  });

  it('reference query failure prevents physical deletion', async () => {
    resetFsMock();
    const brokenDb = {
      async getAllAsync() {
        throw new Error('query failed');
      },
    };

    const uri = `${FAULT_PHOTOS_DIR}/blocked.jpg`;
    existingFiles.add(uri);
    const results = await cleanupDeletedFaultPhotoUris(brokenDb, [uri]);
    assert.deepEqual(results, [
      { uri, deleted: false, reason: 'reference_check_failed' },
    ]);
    assert.deepEqual(deleteCalls, []);
  });

  it('does not delete isolated temp files outside the mock owned directory', () => {
    const tempDir = createTestTempDir('photo-fs');
    try {
      const filePath = writeTempFile(tempDir, 'keep-me.jpg', 'bytes');
      const uri = toFileUri(filePath);
      assert.equal(isAppOwnedFaultPhotoUri(uri), false);
      assert.equal(fs.existsSync(filePath), true);
    } finally {
      cleanupTestTempDir(tempDir);
    }
  });
});

after(() => {
  console.log(`[assert-count] photo.uri.test.mjs=${getAssertionCount()}`);
});
