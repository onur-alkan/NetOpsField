import demoDevices from '../data/demoDevices';
import { getFaultTypes } from '../data/troubleshootingRules';
import {
  getMaintenanceDueState,
  isWithinLastLocalDays,
} from '../utils/dateUtils';

function getDeviceName(deviceId) {
  const device = demoDevices.find((item) => item.id === deviceId);
  return device ? device.name : deviceId;
}

function isNewerMaintenance(candidate, current) {
  const candidateTime = new Date(candidate.completed_at).getTime();
  const currentTime = new Date(current.completed_at).getTime();

  if (candidateTime !== currentTime) {
    return candidateTime > currentTime;
  }

  return candidate.id > current.id;
}

function selectLatestMaintenancePerDevice(rows) {
  const latestByDevice = new Map();

  for (const row of rows) {
    const existing = latestByDevice.get(row.device_id);

    if (!existing || isNewerMaintenance(row, existing)) {
      latestByDevice.set(row.device_id, row);
    }
  }

  return Array.from(latestByDevice.values());
}

async function getCurrentMaintenanceStates(db) {
  const rows = await db.getAllAsync(
    `SELECT id, device_id, next_due_at, completed_at
     FROM maintenance_logs
     ORDER BY datetime(completed_at) DESC, id DESC`
  );

  const latestRows = selectLatestMaintenancePerDevice(rows);

  return latestRows
    .map((row) => {
      const dueState = getMaintenanceDueState(row.next_due_at);

      return {
        id: row.id,
        deviceId: row.device_id,
        deviceName: getDeviceName(row.device_id),
        nextDueAt: row.next_due_at,
        completedAt: row.completed_at,
        dueState,
      };
    })
    .filter(
      (item) =>
        item.dueState.kind === 'overdue' ||
        item.dueState.kind === 'today' ||
        item.dueState.kind === 'upcoming'
    );
}

export async function getDashboardStats(db) {
  const [faultCountRow, recentFaultRows, recentMaintenanceRows, currentStates] =
    await Promise.all([
      db.getFirstAsync(`SELECT COUNT(*) AS count FROM faults`),
      db.getAllAsync(`SELECT completed_at FROM faults`),
      db.getAllAsync(`SELECT completed_at FROM maintenance_logs`),
      getCurrentMaintenanceStates(db),
    ]);

  const faultTotal = Number(faultCountRow?.count || 0);

  let operationsLast7Days = 0;

  for (const row of recentFaultRows) {
    if (isWithinLastLocalDays(row.completed_at, 7)) {
      operationsLast7Days += 1;
    }
  }

  for (const row of recentMaintenanceRows) {
    if (isWithinLastLocalDays(row.completed_at, 7)) {
      operationsLast7Days += 1;
    }
  }

  let upcomingMaintenance = 0;

  for (const item of currentStates) {
    if (item.dueState.kind === 'upcoming') {
      upcomingMaintenance += 1;
    }
  }

  return {
    deviceCount: demoDevices.length,
    faultTotal,
    upcomingMaintenance,
    operationsLast7Days,
  };
}

export async function getMaintenanceOverview(db, limit = 3) {
  const currentStates = await getCurrentMaintenanceStates(db);

  currentStates.sort((a, b) => {
    const rank = {
      overdue: 0,
      today: 1,
      upcoming: 2,
    };

    const rankDiff = rank[a.dueState.kind] - rank[b.dueState.kind];
    if (rankDiff !== 0) {
      return rankDiff;
    }

    return new Date(a.nextDueAt).getTime() - new Date(b.nextDueAt).getTime();
  });

  return currentStates.slice(0, limit);
}

export async function getRecentOperations(db, limit = 5) {
  const [faultRows, maintenanceRows] = await Promise.all([
    db.getAllAsync(
      `SELECT id, device_id, fault_type_title, status, completed_at
       FROM faults
       ORDER BY datetime(completed_at) DESC, id DESC
       LIMIT ?`,
      [limit]
    ),
    db.getAllAsync(
      `SELECT id, device_id, notes, completed_at
       FROM maintenance_logs
       ORDER BY datetime(completed_at) DESC, id DESC
       LIMIT ?`,
      [limit]
    ),
  ]);

  const merged = [
    ...faultRows.map((item) => ({
      key: `fault-${item.id}`,
      type: 'fault',
      id: item.id,
      deviceId: item.device_id,
      deviceName: getDeviceName(item.device_id),
      title: item.fault_type_title,
      status: item.status,
      date: item.completed_at,
    })),
    ...maintenanceRows.map((item) => ({
      key: `maintenance-${item.id}`,
      type: 'maintenance',
      id: item.id,
      deviceId: item.device_id,
      deviceName: getDeviceName(item.device_id),
      title: 'Bakım kaydı',
      status: null,
      date: item.completed_at,
    })),
  ];

  merged.sort((a, b) => {
    const timeDiff = new Date(b.date).getTime() - new Date(a.date).getTime();
    if (timeDiff !== 0) {
      return timeDiff;
    }
    return b.id - a.id;
  });

  return merged.slice(0, limit);
}

export async function getFaultTypeDistribution(db) {
  const knownTypes = getFaultTypes();
  const rows = await db.getAllAsync(
    `SELECT fault_type_id, fault_type_title, COUNT(*) AS count
     FROM faults
     GROUP BY fault_type_id, fault_type_title`
  );

  const countById = {};
  let total = 0;

  for (const row of rows) {
    const count = Number(row.count || 0);
    countById[row.fault_type_id] = {
      id: row.fault_type_id,
      title: row.fault_type_title,
      count,
    };
    total += count;
  }

  const distribution = knownTypes.map((type) => ({
    id: type.id,
    title: type.title,
    count: countById[type.id]?.count || 0,
  }));

  for (const row of Object.values(countById)) {
    if (!knownTypes.some((type) => type.id === row.id)) {
      distribution.push(row);
    }
  }

  distribution.sort((a, b) => {
    if (b.count !== a.count) {
      return b.count - a.count;
    }
    return a.title.localeCompare(b.title, 'tr');
  });

  const maxCount = distribution.reduce(
    (max, item) => (item.count > max ? item.count : max),
    0
  );

  return {
    total,
    maxCount,
    items: distribution,
  };
}
