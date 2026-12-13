import {
  saveFault,
  saveFaultPhoto,
} from '../../src/database/faultRepository.js';

export function buildFaultPayload(overrides = {}) {
  return {
    deviceId: 'sw-lab-01',
    faultTypeId: 'port-no-link',
    faultTypeTitle: 'Portta bağlantı yok',
    resultId: 'result-check-cable',
    resultTitle: 'Kablo kontrolü önerilir',
    resultDescription: 'Fiziksel bağlantı kontrol edilmesi önerilir.',
    recommendation: 'Olası neden: gevşek kablo.',
    interventionNote: 'İlk müdahale notu',
    status: 'open',
    startedAt: '2026-12-01T10:00:00.000Z',
    completedAt: '2026-12-01T10:05:00.000Z',
    ...overrides,
  };
}

export function buildAnswers(faultPrefix = 'a') {
  return [
    {
      stepId: `${faultPrefix}-step-1`,
      question: 'Link LED yanıyor mu?',
      answer: 'Hayır',
      sequenceNo: 1,
    },
    {
      stepId: `${faultPrefix}-step-2`,
      question: 'Kablo yeniden takıldı mı?',
      answer: 'Evet',
      sequenceNo: 2,
    },
  ];
}

export async function insertCompleteFault(db, options = {}) {
  const fault = buildFaultPayload(options.fault);
  const answers = options.answers || buildAnswers(options.prefix || 'f');
  const photo =
    options.photo === null
      ? null
      : options.photo || {
          deviceId: fault.deviceId,
          uri: options.photoUri || `file:///tmp/netops-test/${options.prefix || 'f'}.jpg`,
          createdAt: fault.completedAt,
        };

  const faultId = await saveFault(db, fault, answers, photo);
  return { faultId, fault, answers, photo };
}

export async function insertMaintenance(db, {
  deviceId = 'sw-lab-01',
  completedAt = '2026-11-01T09:00:00.000Z',
  nextDueAt = '2026-12-20T09:00:00.000Z',
  notes = 'Periyodik bakım',
  checks = [
    { item_key: 'power', item_label: 'Güç', is_completed: 1, sequence_no: 1 },
    { item_key: 'ports', item_label: 'Portlar', is_completed: 1, sequence_no: 2 },
  ],
} = {}) {
  const result = await db.runAsync(
    `INSERT INTO maintenance_logs (device_id, completed_at, next_due_at, notes, notification_id)
     VALUES (?, ?, ?, ?, ?)`,
    [deviceId, completedAt, nextDueAt, notes, null]
  );

  const maintenanceId = result.lastInsertRowId;

  for (const check of checks) {
    await db.runAsync(
      `INSERT INTO maintenance_checks (
        maintenance_id, item_key, item_label, is_completed, sequence_no
      ) VALUES (?, ?, ?, ?, ?)`,
      [
        maintenanceId,
        check.item_key,
        check.item_label,
        check.is_completed,
        check.sequence_no,
      ]
    );
  }

  return maintenanceId;
}

export async function countRows(db, table, whereSql = '', params = []) {
  const sql = whereSql
    ? `SELECT COUNT(*) AS count FROM ${table} WHERE ${whereSql}`
    : `SELECT COUNT(*) AS count FROM ${table}`;
  const row = await db.getFirstAsync(sql, params);
  return Number(row?.count || 0);
}

export { saveFaultPhoto };
