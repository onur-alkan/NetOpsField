export async function saveMaintenance(db, maintenance, checks) {
  let maintenanceId = null;

  await db.withExclusiveTransactionAsync(async (txn) => {
    const result = await txn.runAsync(
      `INSERT INTO maintenance_logs (
        device_id,
        completed_at,
        next_due_at,
        notes,
        notification_id
      ) VALUES (?, ?, ?, ?, ?)`,
      [
        maintenance.deviceId,
        maintenance.completedAt,
        maintenance.nextDueAt,
        maintenance.notes,
        maintenance.notificationId,
      ]
    );

    maintenanceId = result.lastInsertRowId;

    for (const check of checks) {
      await txn.runAsync(
        `INSERT INTO maintenance_checks (
          maintenance_id,
          item_key,
          item_label,
          is_completed,
          sequence_no
        ) VALUES (?, ?, ?, ?, ?)`,
        [
          maintenanceId,
          check.itemKey,
          check.itemLabel,
          check.isCompleted ? 1 : 0,
          check.sequenceNo,
        ]
      );
    }
  });

  return maintenanceId;
}

export async function updateMaintenanceNotificationId(
  db,
  maintenanceId,
  notificationId
) {
  const result = await db.runAsync(
    `UPDATE maintenance_logs
     SET notification_id = ?
     WHERE id = ?`,
    [notificationId, maintenanceId]
  );

  return {
    changes: Number(result?.changes || 0),
  };
}

export async function clearMaintenanceNotificationId(db, maintenanceId) {
  const result = await db.runAsync(
    `UPDATE maintenance_logs
     SET notification_id = NULL
     WHERE id = ?`,
    [maintenanceId]
  );

  return {
    changes: Number(result?.changes || 0),
  };
}

export async function getAllMaintenance(db) {
  return db.getAllAsync(
    `SELECT
       m.*,
       (
         SELECT COUNT(*)
         FROM maintenance_checks c
         WHERE c.maintenance_id = m.id AND c.is_completed = 1
       ) AS completed_count,
       (
         SELECT COUNT(*)
         FROM maintenance_checks c
         WHERE c.maintenance_id = m.id
       ) AS total_count
     FROM maintenance_logs m
     ORDER BY datetime(m.completed_at) DESC, m.id DESC`
  );
}

export async function getMaintenanceById(db, id) {
  return db.getFirstAsync(`SELECT * FROM maintenance_logs WHERE id = ?`, [id]);
}

export async function getMaintenanceByDevice(db, deviceId) {
  return db.getAllAsync(
    `SELECT
       m.*,
       (
         SELECT COUNT(*)
         FROM maintenance_checks c
         WHERE c.maintenance_id = m.id AND c.is_completed = 1
       ) AS completed_count,
       (
         SELECT COUNT(*)
         FROM maintenance_checks c
         WHERE c.maintenance_id = m.id
       ) AS total_count
     FROM maintenance_logs m
     WHERE m.device_id = ?
     ORDER BY datetime(m.completed_at) DESC, m.id DESC`,
    [deviceId]
  );
}

export async function getMaintenanceChecks(db, maintenanceId) {
  return db.getAllAsync(
    `SELECT *
     FROM maintenance_checks
     WHERE maintenance_id = ?
     ORDER BY sequence_no ASC`,
    [maintenanceId]
  );
}
