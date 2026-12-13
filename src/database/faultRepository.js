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
