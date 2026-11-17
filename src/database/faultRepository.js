export async function saveFault(db, fault, answers) {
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
  });

  return faultId;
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
