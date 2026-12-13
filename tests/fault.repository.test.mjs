import { after, afterEach, beforeEach, describe, it } from 'node:test';

import {
  deleteFault,
  getAllFaults,
  getFaultAnswers,
  getFaultById,
  getFaultsByDevice,
  getPhotosByFault,
  saveFault,
  updateFaultInterventionNote,
} from '../src/database/faultRepository.js';
import { assert, getAssertionCount } from './helpers/assertCount.mjs';
import {
  buildAnswers,
  buildFaultPayload,
  countRows,
  insertCompleteFault,
  insertMaintenance,
} from './helpers/fixtures.mjs';
import {
  createInitializedTestDatabase,
  disposeTestDatabase,
  withFailingExclusiveRun,
} from './helpers/sqliteAdapter.mjs';

let handle;

beforeEach(async () => {
  handle = await createInitializedTestDatabase('fault');
});

afterEach(() => {
  disposeTestDatabase(handle);
  handle = null;
});

describe('faultRepository CREATE', () => {
  it('creates fault with answers, photo and intervention note', async () => {
    const { db } = handle;
    const { faultId, fault, answers, photo } = await insertCompleteFault(db, {
      prefix: 'create',
    });

    assert.ok(Number.isInteger(faultId) && faultId > 0);
    const stored = await getFaultById(db, faultId);
    assert.equal(stored.device_id, fault.deviceId);
    assert.equal(stored.intervention_note, fault.interventionNote);
    assert.equal(stored.status, 'open');

    const storedAnswers = await getFaultAnswers(db, faultId);
    assert.equal(storedAnswers.length, answers.length);
    assert.equal(storedAnswers[0].sequence_no, 1);
    assert.equal(storedAnswers[1].sequence_no, 2);

    const photos = await getPhotosByFault(db, faultId);
    assert.equal(photos.length, 1);
    assert.equal(photos[0].uri, photo.uri);
    assert.equal(photos[0].device_id, fault.deviceId);
  });

  it('allows optional photo omission and nullish optional fields', async () => {
    const { db } = handle;
    const faultId = await saveFault(
      db,
      buildFaultPayload({
        resultDescription: null,
        recommendation: null,
        interventionNote: '',
      }),
      buildAnswers('opt'),
      null
    );

    const stored = await getFaultById(db, faultId);
    assert.equal(stored.intervention_note, '');
    assert.equal(await countRows(db, 'photos', 'fault_id = ?', [faultId]), 0);
  });

  it('rolls back CREATE on controlled failure with no orphan children', async () => {
    const { db } = handle;
    const restore = withFailingExclusiveRun(db, {
      matchSql: 'INSERT INTO fault_answers',
      failAfter: 1,
    });

    await assert.rejects(
      () =>
        saveFault(db, buildFaultPayload({ deviceId: 'ap-lab-01' }), buildAnswers('rb'), {
          deviceId: 'ap-lab-01',
          uri: 'file:///tmp/rollback.jpg',
          createdAt: '2026-12-01T10:05:00.000Z',
        }),
      /controlled_insert_failure/
    );

    restore();

    assert.equal(await countRows(db, 'faults'), 0);
    assert.equal(await countRows(db, 'fault_answers'), 0);
    assert.equal(await countRows(db, 'photos'), 0);
  });
});

describe('faultRepository READ', () => {
  it('looks up existing and missing faults; lists and orders answers', async () => {
    const { db } = handle;
    const first = await insertCompleteFault(db, {
      prefix: 'r1',
      fault: { completedAt: '2026-12-02T10:00:00.000Z' },
    });
    const second = await insertCompleteFault(db, {
      prefix: 'r2',
      fault: {
        deviceId: 'rtr-lab-01',
        completedAt: '2026-12-03T10:00:00.000Z',
      },
      photoUri: 'file:///tmp/r2.jpg',
    });

    assert.equal((await getFaultById(db, first.faultId)).id, first.faultId);
    assert.equal(await getFaultById(db, 999999), null);

    const all = await getAllFaults(db);
    assert.equal(all[0].id, second.faultId);

    const byDevice = await getFaultsByDevice(db, 'rtr-lab-01');
    assert.equal(byDevice.length, 1);
    assert.equal(byDevice[0].id, second.faultId);

    const answers = await getFaultAnswers(db, first.faultId);
    assert.deepEqual(
      answers.map((row) => row.sequence_no),
      [1, 2]
    );

    const photos = await getPhotosByFault(db, second.faultId);
    assert.equal(photos[0].uri, 'file:///tmp/r2.jpg');
  });
});

describe('faultRepository UPDATE', () => {
  it('updates only intervention note and preserves other fields and children', async () => {
    const { db } = handle;
    const { faultId } = await insertCompleteFault(db, { prefix: 'u1' });
    const before = await getFaultById(db, faultId);
    const answersBefore = await getFaultAnswers(db, faultId);
    const photosBefore = await getPhotosByFault(db, faultId);

    const other = await insertCompleteFault(db, {
      prefix: 'u2',
      fault: { interventionNote: 'dokunulmamalı' },
    });

    const turkish = "Bağlantı düzeltildi — 'port' kontrolü; O'Connor & co";
    const result = await updateFaultInterventionNote(db, faultId, `  ${turkish}  `);
    assert.deepEqual(
      { ok: result.ok, reason: result.reason, changes: result.changes },
      { ok: true, reason: 'updated', changes: 1 }
    );
    assert.equal(result.interventionNote, turkish);

    const after = await getFaultById(db, faultId);
    assert.equal(after.intervention_note, turkish);
    assert.equal(after.device_id, before.device_id);
    assert.equal(after.fault_type_id, before.fault_type_id);
    assert.equal(after.result_id, before.result_id);
    assert.equal(after.status, before.status);
    assert.equal(after.started_at, before.started_at);
    assert.equal(after.completed_at, before.completed_at);

    assert.deepEqual(await getFaultAnswers(db, faultId), answersBefore);
    assert.deepEqual(await getPhotosByFault(db, faultId), photosBefore);
    assert.equal(
      (await getFaultById(db, other.faultId)).intervention_note,
      'dokunulmamalı'
    );
  });

  it('handles empty optional note and rejects invalid inputs / missing rows', async () => {
    const { db } = handle;
    const { faultId } = await insertCompleteFault(db, { prefix: 'u3' });

    assert.deepEqual(await updateFaultInterventionNote(db, faultId, '   '), {
      ok: true,
      reason: 'updated',
      changes: 1,
      interventionNote: '',
    });
    assert.equal((await getFaultById(db, faultId)).intervention_note, '');

    assert.deepEqual(await updateFaultInterventionNote(db, 0, 'x'), {
      ok: false,
      reason: 'invalid_id',
    });
    assert.deepEqual(await updateFaultInterventionNote(db, 'abc', 'x'), {
      ok: false,
      reason: 'invalid_id',
    });
    assert.deepEqual(await updateFaultInterventionNote(db, faultId, null), {
      ok: false,
      reason: 'invalid_note',
    });
    assert.deepEqual(await updateFaultInterventionNote(db, 999999, 'x'), {
      ok: false,
      reason: 'not_found',
    });
  });
});

describe('faultRepository DELETE', () => {
  it('deletes target parent/children and preserves unrelated + maintenance', async () => {
    const { db } = handle;
    const target = await insertCompleteFault(db, {
      prefix: 'd1',
      photoUri: 'file:///tmp/d1.jpg',
    });
    const other = await insertCompleteFault(db, {
      prefix: 'd2',
      fault: { deviceId: 'ap-lab-01' },
      photoUri: 'file:///tmp/d2.jpg',
    });
    const maintenanceId = await insertMaintenance(db);

    const result = await deleteFault(db, target.faultId);
    assert.equal(result.ok, true);
    assert.equal(result.reason, 'deleted');
    assert.equal(result.faultId, target.faultId);
    assert.deepEqual(result.photoUris, ['file:///tmp/d1.jpg']);

    assert.equal(await getFaultById(db, target.faultId), null);
    assert.equal(await countRows(db, 'fault_answers', 'fault_id = ?', [target.faultId]), 0);
    assert.equal(await countRows(db, 'photos', 'fault_id = ?', [target.faultId]), 0);

    assert.ok(await getFaultById(db, other.faultId));
    assert.equal(await countRows(db, 'fault_answers', 'fault_id = ?', [other.faultId]), 2);
    assert.equal(await countRows(db, 'photos', 'fault_id = ?', [other.faultId]), 1);

    assert.equal(await countRows(db, 'maintenance_logs', 'id = ?', [maintenanceId]), 1);
    assert.equal(
      await countRows(db, 'maintenance_checks', 'maintenance_id = ?', [maintenanceId]),
      2
    );
  });

  it('handles missing, invalid and repeated deletion', async () => {
    const { db } = handle;
    const { faultId } = await insertCompleteFault(db, { prefix: 'd3' });

    assert.deepEqual(await deleteFault(db, 0), { ok: false, reason: 'invalid_id' });
    assert.deepEqual(await deleteFault(db, 'nope'), { ok: false, reason: 'invalid_id' });
    assert.deepEqual(await deleteFault(db, 999999), { ok: false, reason: 'not_found' });

    const first = await deleteFault(db, faultId);
    assert.equal(first.ok, true);
    const second = await deleteFault(db, faultId);
    assert.deepEqual(second, { ok: false, reason: 'not_found' });
  });

  it('deduplicates photo URIs and returns them only after successful commit', async () => {
    const { db } = handle;
    const { faultId } = await insertCompleteFault(db, {
      prefix: 'd4',
      photoUri: 'file:///tmp/shared-dup.jpg',
    });
    await db.runAsync(
      `INSERT INTO photos (device_id, fault_id, uri, created_at) VALUES (?, ?, ?, ?)`,
      ['sw-lab-01', faultId, 'file:///tmp/shared-dup.jpg', '2026-12-01T11:00:00.000Z']
    );

    const result = await deleteFault(db, faultId);
    assert.equal(result.ok, true);
    assert.deepEqual(result.photoUris, ['file:///tmp/shared-dup.jpg']);
  });
});

describe('FK OFF exclusive connection and deleteFault regressions', () => {
  it('uses separate connections: main FK ON, exclusive FK OFF', async () => {
    const { db } = handle;
    assert.equal(db.getForeignKeysEnabled(), true);

    let exclusiveFk = null;
    await db.withExclusiveTransactionAsync(async (txn) => {
      exclusiveFk = txn.getForeignKeysEnabled();
      assert.equal(exclusiveFk, false);
    });
    assert.equal(exclusiveFk, false);
    assert.equal(db.getForeignKeysEnabled(), true);
  });

  it('CASCADE-only parent delete is unsafe when exclusive FK is OFF', async () => {
    const { db } = handle;
    const { faultId } = await insertCompleteFault(db, { prefix: 'fk1' });

    const probe = db.openRawConnection({ foreignKeys: false });
    try {
      assert.equal(probe.getForeignKeysEnabled(), false);
      await probe.execAsync('BEGIN IMMEDIATE');
      await probe.runAsync(`DELETE FROM faults WHERE id = ?`, [faultId]);
      const orphans = await probe.getAllAsync(
        `SELECT id FROM fault_answers WHERE fault_id = ?`,
        [faultId]
      );
      assert.equal(orphans.length, 2);
      await probe.execAsync('ROLLBACK');
    } finally {
      probe._unsafeSync().close();
    }

    assert.ok(await getFaultById(db, faultId));
    assert.equal(await countRows(db, 'fault_answers', 'fault_id = ?', [faultId]), 2);
  });

  it('PRAGMA foreign_keys inside an open transaction does not enable enforcement', async () => {
    const { db } = handle;
    const { faultId } = await insertCompleteFault(db, { prefix: 'fk2' });
    const probe = db.openRawConnection({ foreignKeys: false });

    try {
      await probe.execAsync('BEGIN IMMEDIATE');
      assert.equal(probe.getForeignKeysEnabled(), false);
      await probe.execAsync('PRAGMA foreign_keys = ON');
      assert.equal(probe.getForeignKeysEnabled(), false);
      await probe.runAsync(`DELETE FROM faults WHERE id = ?`, [faultId]);
      assert.equal(
        await countRows(probe, 'fault_answers', 'fault_id = ?', [faultId]),
        2
      );
      await probe.execAsync('ROLLBACK');
    } finally {
      probe._unsafeSync().close();
    }
  });

  it('corrected deleteFault removes parent+children with FK OFF exclusive path', async () => {
    const { db } = handle;
    const target = await insertCompleteFault(db, { prefix: 'fk3' });
    const other = await insertCompleteFault(db, {
      prefix: 'fk3b',
      fault: { deviceId: 'ap-lab-01' },
    });

    const result = await deleteFault(db, target.faultId);
    assert.equal(result.ok, true);
    assert.equal(await getFaultById(db, target.faultId), null);
    assert.equal(await countRows(db, 'fault_answers', 'fault_id = ?', [target.faultId]), 0);
    assert.ok(await getFaultById(db, other.faultId));
  });

  it('integrity failure from pre-existing orphans rolls back the delete transaction', async () => {
    const { db } = handle;
    const corrupt = await insertCompleteFault(db, { prefix: 'corrupt' });
    const target = await insertCompleteFault(db, {
      prefix: 'victim',
      photoUri: 'file:///tmp/victim.jpg',
    });

    const poison = db.openRawConnection({ foreignKeys: false });
    try {
      await poison.execAsync('BEGIN IMMEDIATE');
      await poison.runAsync(`DELETE FROM faults WHERE id = ?`, [corrupt.faultId]);
      await poison.execAsync('COMMIT');
    } finally {
      poison._unsafeSync().close();
    }

    assert.equal(
      await countRows(db, 'fault_answers', 'fault_id = ?', [corrupt.faultId]),
      2
    );

    const result = await deleteFault(db, target.faultId);
    assert.deepEqual(result, { ok: false, reason: 'integrity_failed' });

    assert.ok(await getFaultById(db, target.faultId));
    assert.equal(await countRows(db, 'fault_answers', 'fault_id = ?', [target.faultId]), 2);
    assert.equal(await countRows(db, 'photos', 'fault_id = ?', [target.faultId]), 1);
  });

  it('unrelated committed writes survive a rolled-back delete transaction', async () => {
    const { db } = handle;
    const corrupt = await insertCompleteFault(db, { prefix: 'c2' });
    const target = await insertCompleteFault(db, { prefix: 't2' });
    const survivor = await insertCompleteFault(db, {
      prefix: 's2',
      fault: { deviceId: 'rtr-lab-01', interventionNote: 'survivor' },
    });

    const poison = db.openRawConnection({ foreignKeys: false });
    try {
      await poison.execAsync('BEGIN IMMEDIATE');
      await poison.runAsync(`DELETE FROM faults WHERE id = ?`, [corrupt.faultId]);
      await poison.execAsync('COMMIT');
    } finally {
      poison._unsafeSync().close();
    }

    const result = await deleteFault(db, target.faultId);
    assert.equal(result.reason, 'integrity_failed');
    assert.equal(
      (await getFaultById(db, survivor.faultId)).intervention_note,
      'survivor'
    );
  });

  it('maps database lock/busy to database_busy without false success', async () => {
    const { db } = handle;
    db.busyTimeoutMs = 0;
    const { faultId } = await insertCompleteFault(db, { prefix: 'busy' });

    const locker = db.openRawConnection({ foreignKeys: true });
    try {
      locker._unsafeSync().exec('PRAGMA busy_timeout = 0');
      await locker.execAsync('BEGIN EXCLUSIVE');

      const result = await deleteFault(db, faultId);
      assert.deepEqual(result, { ok: false, reason: 'database_busy' });
      assert.ok(await getFaultById(db, faultId));

      await locker.execAsync('ROLLBACK');
    } finally {
      locker._unsafeSync().close();
    }
  });

  it('file-backed close/reopen confirms delete persistence', async () => {
    const { db, filePath, tempDir } = handle;
    const { faultId } = await insertCompleteFault(db, { prefix: 'persist' });
    const deleted = await deleteFault(db, faultId);
    assert.equal(deleted.ok, true);

    db.close();

    const { TestSqliteDatabase } = await import('./helpers/sqliteAdapter.mjs');
    const reopened = new TestSqliteDatabase(filePath);
    try {
      assert.equal(await reopened.getFirstAsync(`SELECT id FROM faults WHERE id = ?`, [faultId]), null);
      assert.equal(
        await countRows(reopened, 'fault_answers', 'fault_id = ?', [faultId]),
        0
      );
    } finally {
      reopened.close();
      // Restore handle shape for afterEach cleanup without double-close crash.
      handle = { db: null, filePath, tempDir };
    }
  });

  it('PRAGMA foreign_key_check is clean after corrected deleteFault', async () => {
    const { db } = handle;
    const a = await insertCompleteFault(db, { prefix: 'clean-a' });
    await insertCompleteFault(db, { prefix: 'clean-b' });
    await insertMaintenance(db);

    assert.equal((await deleteFault(db, a.faultId)).ok, true);
    const violations = await db.getAllAsync(`PRAGMA foreign_key_check`);
    assert.deepEqual(violations, []);
  });
});

after(() => {
  console.log(`[assert-count] fault.repository.test.mjs=${getAssertionCount()}`);
});
