import { getMaintenanceDueState } from './dateUtils';

const FAULT_CATEGORY_BY_TYPE_ID = {
  'no-port-link': 'port',
  'no-network-access': 'network',
  'uplink-problem': 'uplink',
  'device-no-power': 'power',
};

export function normalizeSearchText(value) {
  return String(value || '')
    .trim()
    .toLocaleLowerCase('tr-TR');
}

export function includesSearch(haystack, query) {
  if (!query) {
    return true;
  }

  return normalizeSearchText(haystack).includes(query);
}

export function getFaultFilterCategory(fault) {
  return FAULT_CATEGORY_BY_TYPE_ID[fault?.fault_type_id] || null;
}

export function selectLatestMaintenancePerDevice(records) {
  const latestByDevice = new Map();

  for (const row of records) {
    const existing = latestByDevice.get(row.device_id);

    if (!existing) {
      latestByDevice.set(row.device_id, row);
      continue;
    }

    const rowTime = new Date(row.completed_at).getTime();
    const existingTime = new Date(existing.completed_at).getTime();

    if (rowTime > existingTime) {
      latestByDevice.set(row.device_id, row);
      continue;
    }

    if (rowTime === existingTime && row.id > existing.id) {
      latestByDevice.set(row.device_id, row);
    }
  }

  return Array.from(latestByDevice.values());
}

export function filterMaintenanceByDueState(records, filterKey) {
  if (filterKey === 'all') {
    return records;
  }

  const latestRows = selectLatestMaintenancePerDevice(records);

  return latestRows.filter((row) => {
    const state = getMaintenanceDueState(row.next_due_at);

    if (filterKey === 'upcoming') {
      return state.kind === 'upcoming';
    }

    if (filterKey === 'overdue') {
      return state.kind === 'overdue';
    }

    return false;
  });
}
