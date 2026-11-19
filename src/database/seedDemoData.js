import maintenanceChecklist from '../data/maintenanceChecklist';
import { getFaultTypeById } from '../data/troubleshootingRules';
import { startOfLocalDay } from '../utils/dateUtils';
import { saveFault } from './faultRepository';
import { saveMaintenance } from './maintenanceRepository';

function shiftLocalDays(days, now = new Date()) {
  const date = startOfLocalDay(now);
  date.setDate(date.getDate() + days);
  return date;
}

function localDateTimeIso(daysOffset, hours = 10, minutes = 0, now = new Date()) {
  const date = shiftLocalDays(daysOffset, now);
  date.setHours(hours, minutes, 0, 0);
  return date.toISOString();
}

function buildChecklist(completedKeys) {
  const completed = new Set(completedKeys);

  return maintenanceChecklist.map((item, index) => ({
    itemKey: item.key,
    itemLabel: item.label,
    isCompleted: completed.has(item.key),
    sequenceNo: index + 1,
  }));
}

function buildFaultSeed({
  deviceId,
  faultTypeId,
  resultId,
  status,
  interventionNote,
  answers,
  daysAgo,
  hour,
  minute,
  now,
}) {
  const faultType = getFaultTypeById(faultTypeId);
  const result = faultType?.results?.[resultId];

  if (!faultType || !result) {
    throw new Error(`Invalid demo fault definition: ${faultTypeId}/${resultId}`);
  }

  const completedAt = localDateTimeIso(-daysAgo, hour, minute, now);
  const startedAt = localDateTimeIso(-daysAgo, hour - 1, Math.max(minute - 15, 0), now);

  return {
    fault: {
      deviceId,
      faultTypeId: faultType.id,
      faultTypeTitle: faultType.title,
      resultId: result.id,
      resultTitle: result.title,
      resultDescription: result.description,
      recommendation: result.recommendation,
      interventionNote,
      status,
      startedAt,
      completedAt,
    },
    answers: answers.map((answer, index) => ({
      stepId: answer.stepId,
      question: faultType.steps[answer.stepId]?.question || answer.stepId,
      answer: answer.answer,
      sequenceNo: index + 1,
    })),
  };
}

async function isDatabaseEmpty(db) {
  const faultCountRow = await db.getFirstAsync(
    `SELECT COUNT(*) AS count FROM faults`
  );
  const maintenanceCountRow = await db.getFirstAsync(
    `SELECT COUNT(*) AS count FROM maintenance_logs`
  );

  const faultCount = Number(faultCountRow?.count || 0);
  const maintenanceCount = Number(maintenanceCountRow?.count || 0);

  return faultCount === 0 && maintenanceCount === 0;
}

async function seedFaults(db, now) {
  const seeds = [
    buildFaultSeed({
      deviceId: 'sw-lab-01',
      faultTypeId: 'no-port-link',
      resultId: 'p-vlan',
      status: 'resolved',
      interventionNote:
        'Patch kablo değiştirildi ve port bağlantısı yeniden doğrulandı.',
      answers: [
        { stepId: 'p1', answer: 'Evet' },
        { stepId: 'p2', answer: 'Evet' },
        { stepId: 'p5', answer: 'Hayır' },
      ],
      daysAgo: 1,
      hour: 14,
      minute: 20,
      now,
    }),
    buildFaultSeed({
      deviceId: 'ap-lab-01',
      faultTypeId: 'no-network-access',
      resultId: 'n-gateway',
      status: 'resolved',
      interventionNote:
        'Gateway erişimi doğrulandı; uç cihaz IP ayarları kontrol edilerek bağlantı sağlandı.',
      answers: [
        { stepId: 'n1', answer: 'Evet' },
        { stepId: 'n2', answer: 'Evet' },
        { stepId: 'n3', answer: 'Hayır' },
      ],
      daysAgo: 2,
      hour: 11,
      minute: 5,
      now,
    }),
    buildFaultSeed({
      deviceId: 'rtr-lab-01',
      faultTypeId: 'uplink-problem',
      resultId: 'u-alt-cable',
      status: 'resolved',
      interventionNote:
        'Uplink kablosu yenilendi ve karşı portta link durumu doğrulandı.',
      answers: [
        { stepId: 'u1', answer: 'Evet' },
        { stepId: 'u2', answer: 'Hayır' },
        { stepId: 'u3', answer: 'Hayır' },
      ],
      daysAgo: 4,
      hour: 16,
      minute: 40,
      now,
    }),
    buildFaultSeed({
      deviceId: 'sw-lab-01',
      faultTypeId: 'device-no-power',
      resultId: 'd-power-cable',
      status: 'open',
      interventionNote:
        'Güç kablosu yeniden bağlandı; cihazın güç göstergesi izlemeye alındı.',
      answers: [{ stepId: 'd1', answer: 'Hayır' }],
      daysAgo: 5,
      hour: 9,
      minute: 30,
      now,
    }),
  ];

  for (const seed of seeds) {
    await saveFault(db, seed.fault, seed.answers, null);
  }
}

async function seedMaintenance(db, now) {
  const records = [
    {
      deviceId: 'sw-lab-01',
      completedAt: localDateTimeIso(-3, 10, 15, now),
      nextDueAt: localDateTimeIso(5, 9, 0, now),
      notes:
        'Periyodik saha bakımı tamamlandı. Fiziksel bağlantılar ve uplink kontrol edildi.',
      checks: buildChecklist([
        'physical_condition',
        'power_connections',
        'uplink_connection',
        'cables_connectors',
        'port_vlan_documentation',
        'label_rack',
      ]),
    },
    {
      deviceId: 'ap-lab-01',
      completedAt: localDateTimeIso(-10, 13, 45, now),
      nextDueAt: localDateTimeIso(-2, 9, 0, now),
      notes:
        'Access Point için planlı bakım yapıldı. Sonraki bakım tarihi aşıldığı için yeniden planlanması önerilir.',
      checks: buildChecklist([
        'physical_condition',
        'power_connections',
        'uplink_connection',
        'cables_connectors',
        'label_rack',
      ]),
    },
    {
      deviceId: 'rtr-lab-01',
      completedAt: localDateTimeIso(-6, 15, 10, now),
      nextDueAt: null,
      notes:
        'Rutin kontrol tamamlandı. Sonraki bakım tarihi bu kayıtta planlanmadı.',
      checks: buildChecklist([
        'physical_condition',
        'power_connections',
        'uplink_connection',
        'cables_connectors',
        'port_vlan_documentation',
      ]),
    },
  ];

  for (const record of records) {
    await saveMaintenance(
      db,
      {
        deviceId: record.deviceId,
        completedAt: record.completedAt,
        nextDueAt: record.nextDueAt,
        notes: record.notes,
        notificationId: null,
      },
      record.checks
    );
  }
}

export default async function seedDemoData(db) {
  if (!__DEV__) {
    return { seeded: false, reason: 'production' };
  }

  try {
    const empty = await isDatabaseEmpty(db);

    if (!empty) {
      return { seeded: false, reason: 'existing_data' };
    }

    const now = new Date();
    await seedFaults(db, now);
    await seedMaintenance(db, now);

    return { seeded: true, reason: 'empty_database' };
  } catch (error) {
    return { seeded: false, reason: 'error' };
  }
}
