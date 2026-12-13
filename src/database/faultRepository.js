export async function saveFault(db, fault, answers, photo = null) {
  let faultId = null;

  await db.withExclusiveTransactionAsync(async (txn) => {
    const result = await txn.runAsync(
      `INSERT INTO faults (
        device_id,
        fault_type_id,
        fault_type_title,
        result_id,
        result_title,
        result_description,
        recommendation,
        intervention_note,
        status,
        started_at,
        completed_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        fault.deviceId,
        fault.faultTypeId,
        fault.faultTypeTitle,
        fault.resultId,
        fault.resultTitle,
        fault.resultDescription,
        fault.recommendation,
        fault.interventionNote,
        fault.status,
        fault.startedAt,
        fault.completedAt,
      ]
    );

    faultId = result.lastInsertRowId;

    for (const answer of answers) {
      await txn.runAsync(
        `INSERT INTO fault_answers (
          fault_id,
          step_id,
          question,
          answer,
          sequence_no
        ) VALUES (?, ?, ?, ?, ?)`,
        [
          faultId,
          answer.stepId,
          answer.question,
          answer.answer,
          answer.sequenceNo,
        ]
      );
    }

    if (photo) {
      await txn.runAsync(
        `INSERT INTO photos (
          device_id,
          fault_id,
          uri,
          created_at
        ) VALUES (?, ?, ?, ?)`,
        [photo.deviceId, faultId, photo.uri, photo.createdAt]
      );
    }
  });

  return faultId;
}

export async function saveFaultPhoto(db, photo) {
  const result = await db.runAsync(
    `INSERT INTO photos (
      device_id,
      fault_id,
      uri,
      created_at
    ) VALUES (?, ?, ?, ?)`,
    [photo.deviceId, photo.faultId, photo.uri, photo.createdAt]
  );

  return result.lastInsertRowId;
}

export async function getPhotosByFault(db, faultId) {
  return db.getAllAsync(
    `SELECT *
     FROM photos
     WHERE fault_id = ?
     ORDER BY id ASC`,
    [faultId]
  );
}

export async function getAllFaults(db) {
  return db.getAllAsync(
    `SELECT *
     FROM faults
     ORDER BY datetime(completed_at) DESC, id DESC`
  );
}

export async function getFaultsByDevice(db, deviceId) {
  return db.getAllAsync(
    `SELECT *
     FROM faults
     WHERE device_id = ?
     ORDER BY datetime(completed_at) DESC, id DESC`,
    [deviceId]
  );
}

export async function getFaultById(db, faultId) {
  return db.getFirstAsync(`SELECT * FROM faults WHERE id = ?`, [faultId]);
}

export async function getFaultAnswers(db, faultId) {
  return db.getAllAsync(
    `SELECT *
     FROM fault_answers
     WHERE fault_id = ?
     ORDER BY sequence_no ASC`,
    [faultId]
  );
}

function normalizeFaultId(faultId) {
  const id = typeof faultId === 'number' ? faultId : Number(faultId);

  if (!Number.isInteger(id) || id <= 0) {
    return null;
  }

  return id;
}

/**
 * Updates only the intervention note for an existing fault.
 * Status and diagnostic fields remain unchanged.
 */
export async function updateFaultInterventionNote(db, faultId, interventionNote) {
  const id = normalizeFaultId(faultId);

  if (id === null) {
    return { ok: false, reason: 'invalid_id' };
  }

  if (typeof interventionNote !== 'string') {
    return { ok: false, reason: 'invalid_note' };
  }

  const normalizedNote = interventionNote.trim();

  const existing = await getFaultById(db, id);

  if (!existing) {
    return { ok: false, reason: 'not_found' };
  }

  const result = await db.runAsync(
    `UPDATE faults
     SET intervention_note = ?
     WHERE id = ?`,
    [normalizedNote, id]
  );

  const changes = Number(result?.changes || 0);

  if (changes < 1) {
    return { ok: false, reason: 'not_found' };
  }

  return {
    ok: true,
    reason: 'updated',
    changes,
    interventionNote: normalizedNote,
  };
}

function countValue(row) {
  if (!row || typeof row !== 'object') {
    return 0;
  }

  if (row.count != null) {
    return Number(row.count || 0);
  }

  const first = Object.values(row)[0];
  return Number(first || 0);
}

function isDatabaseBusyError(error) {
  const message = String(error?.message || error || '').toLowerCase();
  return (
    message.includes('database is locked') ||
    message.includes('database locked') ||
    message.includes('sqlite_busy') ||
    message.includes('sqlite_locked')
  );
}

/**
 * Deletes one fault by primary key.
 *
 * Strategy (Expo SQLite SDK 58):
 * - withExclusiveTransactionAsync isolates writes on a dedicated connection so
 *   unrelated queries on the provider connection cannot join this transaction.
 * - That exclusive connection does NOT inherit PRAGMA foreign_keys from onInit,
 *   and enabling foreign_keys after BEGIN is a no-op. Therefore dependent rows
 *   are deleted explicitly; CASCADE is never relied upon.
 * - All transactional statements run on the callback `txn` connection.
 * - photo URIs are returned only after successful commit for post-commit FS cleanup.
 *
 * Note: PRAGMA foreign_key_check is global. Unrelated pre-existing corruption
 * fails this delete with integrity_failed; unrelated rows are not repaired.
 */
export async function deleteFault(db, faultId) {
  const id = normalizeFaultId(faultId);

  if (id === null) {
    return { ok: false, reason: 'invalid_id' };
  }

  let photoUris = [];

  try {
    await db.withExclusiveTransactionAsync(async (txn) => {
      const existing = await txn.getFirstAsync(
        `SELECT id
         FROM faults
         WHERE id = ?`,
        [id]
      );

      if (!existing) {
        const error = new Error('Fault not found');
        error.code = 'not_found';
        throw error;
      }

      const photoRows = await txn.getAllAsync(
        `SELECT uri
         FROM photos
         WHERE fault_id = ?`,
        [id]
      );

      photoUris = [];
      const seen = new Set();

      for (const row of photoRows) {
        if (typeof row?.uri !== 'string' || !row.uri || seen.has(row.uri)) {
          continue;
        }

        seen.add(row.uri);
        photoUris.push(row.uri);
      }

      // Explicit dependent deletes for this fault only. Do not rely on CASCADE.
      // Schema dependents of faults: fault_answers, photos.
      // maintenance_* tables reference devices/logs, not faults.
      await txn.runAsync(`DELETE FROM fault_answers WHERE fault_id = ?`, [id]);
      await txn.runAsync(`DELETE FROM photos WHERE fault_id = ?`, [id]);

      const result = await txn.runAsync(`DELETE FROM faults WHERE id = ?`, [id]);
      const changes = Number(result?.changes || 0);

      if (changes !== 1) {
        const error = new Error('Unexpected delete changes');
        error.code = 'unexpected_changes';
        error.changes = changes;
        throw error;
      }

      const remainingFault = await txn.getFirstAsync(
        `SELECT id
         FROM faults
         WHERE id = ?`,
        [id]
      );
      const remainingAnswers = await txn.getFirstAsync(
        `SELECT COUNT(*) AS count
         FROM fault_answers
         WHERE fault_id = ?`,
        [id]
      );
      const remainingPhotos = await txn.getFirstAsync(
        `SELECT COUNT(*) AS count
         FROM photos
         WHERE fault_id = ?`,
        [id]
      );

      if (
        remainingFault ||
        countValue(remainingAnswers) > 0 ||
        countValue(remainingPhotos) > 0
      ) {
        const error = new Error('Delete integrity check failed');
        error.code = 'integrity_failed';
        throw error;
      }

      // Detect orphaned FK rows (including unrelated pre-existing corruption).
      // Do not attempt to repair unrelated records here.
      const foreignKeyViolations = await txn.getAllAsync(
        `PRAGMA foreign_key_check`
      );

      if (
        Array.isArray(foreignKeyViolations) &&
        foreignKeyViolations.length > 0
      ) {
        const error = new Error('Foreign key check failed');
        error.code = 'integrity_failed';
        throw error;
      }
    });
  } catch (error) {
    if (error?.code === 'not_found') {
      return { ok: false, reason: 'not_found' };
    }

    if (error?.code === 'unexpected_changes') {
      return { ok: false, reason: 'unexpected_changes' };
    }

    if (error?.code === 'integrity_failed') {
      return { ok: false, reason: 'integrity_failed' };
    }

    if (isDatabaseBusyError(error)) {
      return { ok: false, reason: 'database_busy' };
    }

    throw error;
  }

  return {
    ok: true,
    reason: 'deleted',
    faultId: id,
    photoUris,
  };
}
