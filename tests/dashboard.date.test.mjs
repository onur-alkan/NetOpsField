import { after, afterEach, beforeEach, describe, it } from 'node:test';

import demoDevices from '../src/data/demoDevices.js';
import {
  getDashboardStats,
  getMaintenanceOverview,
  getRecentOperations,
} from '../src/database/dashboardRepository.js';
import {
  diffLocalCalendarDays,
  getMaintenanceDueState,
  isWithinLastLocalDays,
  parseNextDueDate,
  toLocalDateKey,
} from '../src/utils/dateUtils.js';
import { assert, getAssertionCount } from './helpers/assertCount.mjs';
import {
  insertCompleteFault,
  insertMaintenance,
} from './helpers/fixtures.mjs';
import {
  createInitializedTestDatabase,
  disposeTestDatabase,
} from './helpers/sqliteAdapter.mjs';

function localIsoDaysFrom(base, dayOffset, hour = 12) {
  const d = new Date(
    base.getFullYear(),
    base.getMonth(),
    base.getDate() + dayOffset,
    hour,
    0,
    0,
    0
  );
  return d.toISOString();
}

function formatDdMmYyyy(date) {
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  return `${dd}.${mm}.${yyyy}`;
}

describe('dateUtils local calendar semantics', () => {
  const now = new Date(2026, 5, 15, 14, 30, 0, 0); // 15 Jun 2026 local

  it('computes local date keys and day differences', () => {
    assert.equal(toLocalDateKey(now), '2026-06-15');
    assert.equal(diffLocalCalendarDays(localIsoDaysFrom(now, 0), now), 0);
    assert.equal(diffLocalCalendarDays(localIsoDaysFrom(now, 3), now), 3);
    assert.equal(diffLocalCalendarDays(localIsoDaysFrom(now, -2), now), -2);
    assert.equal(toLocalDateKey('not-a-date'), null);
    assert.equal(diffLocalCalendarDays('bad', now), null);
  });

  it('evaluates last-7-day window boundaries (inclusive today, exclusive day-8)', () => {
    assert.equal(isWithinLastLocalDays(localIsoDaysFrom(now, 0), 7, now), true);
    assert.equal(isWithinLastLocalDays(localIsoDaysFrom(now, -6), 7, now), true);
    assert.equal(isWithinLastLocalDays(localIsoDaysFrom(now, -7), 7, now), false);
    assert.equal(isWithinLastLocalDays(localIsoDaysFrom(now, 1), 7, now), false);
    assert.equal(isWithinLastLocalDays(null, 7, now), false);
  });

  it('classifies maintenance due states including today vs upcoming vs overdue', () => {
    assert.equal(getMaintenanceDueState(null, now).kind, 'none');
    assert.equal(getMaintenanceDueState('bad', now).kind, 'none');
    assert.equal(getMaintenanceDueState(localIsoDaysFrom(now, -3), now).kind, 'overdue');
    assert.equal(getMaintenanceDueState(localIsoDaysFrom(now, 0), now).kind, 'today');
    assert.equal(getMaintenanceDueState(localIsoDaysFrom(now, 5), now).kind, 'upcoming');
    assert.match(getMaintenanceDueState(localIsoDaysFrom(now, -1), now).label, /1 gün gecikti/);
  });

  it('validates parseNextDueDate formats, leap year and future requirement', () => {
    assert.equal(parseNextDueDate('').ok, true);
    assert.equal(parseNextDueDate('').date, null);
    assert.equal(parseNextDueDate('2026-06-20').ok, false);
    assert.equal(parseNextDueDate('31.02.2026').ok, false);
    assert.equal(parseNextDueDate('29.02.2025').ok, false);

    const leap = parseNextDueDate('29.02.2028');
    assert.equal(leap.ok, true);

    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);
    const future = parseNextDueDate(formatDdMmYyyy(tomorrow));
    assert.equal(future.ok, true);

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    assert.equal(parseNextDueDate(formatDdMmYyyy(yesterday)).ok, false);
  });
});

describe('dashboardRepository KPIs with deterministic fixtures', () => {
  let handle;
  const now = new Date();

  beforeEach(async () => {
    handle = await createInitializedTestDatabase('dash');
  });

  afterEach(() => {
    disposeTestDatabase(handle);
    handle = null;
  });

  it('returns empty-database baselines', async () => {
    const stats = await getDashboardStats(handle.db);
    assert.equal(stats.deviceCount, demoDevices.length);
    assert.equal(stats.faultTotal, 0);
    assert.equal(stats.upcomingMaintenance, 0);
    assert.equal(stats.operationsLast7Days, 0);
    assert.deepEqual(await getRecentOperations(handle.db), []);
    assert.deepEqual(await getMaintenanceOverview(handle.db), []);
  });

  it('counts faults, recent operations ordering and upcoming excluding today', async () => {
    await insertCompleteFault(handle.db, {
      prefix: 'd-old',
      fault: {
        deviceId: 'sw-lab-01',
        completedAt: localIsoDaysFrom(now, -10),
        faultTypeTitle: 'Eski arıza',
      },
      photo: null,
    });
    await insertCompleteFault(handle.db, {
      prefix: 'd-new',
      fault: {
        deviceId: 'ap-lab-01',
        completedAt: localIsoDaysFrom(now, -1),
        faultTypeTitle: 'Yeni arıza',
      },
      photo: null,
    });

    await insertMaintenance(handle.db, {
      deviceId: 'sw-lab-01',
      completedAt: localIsoDaysFrom(now, -2),
      nextDueAt: localIsoDaysFrom(now, 4),
      notes: 'upcoming',
    });
    await insertMaintenance(handle.db, {
      deviceId: 'ap-lab-01',
      completedAt: localIsoDaysFrom(now, -3),
      nextDueAt: localIsoDaysFrom(now, 0),
      notes: 'today-due',
    });
    await insertMaintenance(handle.db, {
      deviceId: 'rtr-lab-01',
      completedAt: localIsoDaysFrom(now, -20),
      nextDueAt: localIsoDaysFrom(now, -5),
      notes: 'overdue',
    });

    const stats = await getDashboardStats(handle.db);
    assert.equal(stats.deviceCount, demoDevices.length);
    assert.equal(stats.faultTotal, 2);
    // Today is tracked as dueState.kind === 'today', not upcoming.
    assert.equal(stats.upcomingMaintenance, 1);
    // Fault(-1) + maintenance(-2) + maintenance(-3) within last 7 local days; old fault/maintenance outside.
    assert.equal(stats.operationsLast7Days, 3);

    const recent = await getRecentOperations(handle.db, 5);
    assert.ok(recent.length >= 2);
    assert.equal(recent[0].date >= recent[1].date, true);

    const overview = await getMaintenanceOverview(handle.db, 5);
    assert.equal(overview[0].dueState.kind, 'overdue');
    const kinds = overview.map((item) => item.dueState.kind);
    assert.ok(kinds.includes('today'));
    assert.ok(kinds.includes('upcoming'));
  });

  it('uses latest maintenance per device for due calculations', async () => {
    await insertMaintenance(handle.db, {
      deviceId: 'sw-lab-01',
      completedAt: localIsoDaysFrom(now, -30),
      nextDueAt: localIsoDaysFrom(now, -10),
      notes: 'old',
    });
    await insertMaintenance(handle.db, {
      deviceId: 'sw-lab-01',
      completedAt: localIsoDaysFrom(now, -1),
      nextDueAt: localIsoDaysFrom(now, 2),
      notes: 'latest',
    });

    const stats = await getDashboardStats(handle.db);
    assert.equal(stats.upcomingMaintenance, 1);

    const overview = await getMaintenanceOverview(handle.db, 3);
    assert.equal(overview.length, 1);
    assert.equal(overview[0].dueState.kind, 'upcoming');
  });
});

after(() => {
  console.log(`[assert-count] dashboard.date.test.mjs=${getAssertionCount()}`);
});
