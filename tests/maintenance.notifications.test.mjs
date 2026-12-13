import { after, describe, it, mock } from 'node:test';

import { assert, getAssertionCount } from './helpers/assertCount.mjs';
import {
  createInitializedTestDatabase,
  disposeTestDatabase,
} from './helpers/sqliteAdapter.mjs';
import { saveMaintenance } from '../src/database/maintenanceRepository.js';

const scheduled = [];
const cancelled = [];
let permissionGranted = true;
let scheduleShouldFail = false;
let cancelShouldFailIds = new Set();
let listShouldFail = false;
let nextScheduleId = 1;

function resetNotificationMock() {
  scheduled.length = 0;
  cancelled.length = 0;
  permissionGranted = true;
  scheduleShouldFail = false;
  cancelShouldFailIds = new Set();
  listShouldFail = false;
  nextScheduleId = 1;
}

mock.module('react-native', {
  exports: {
    Platform: { OS: 'android' },
  },
});

mock.module('expo-notifications', {
  exports: {
    AndroidImportance: { DEFAULT: 5 },
    SchedulableTriggerInputTypes: { DATE: 'date' },
    setNotificationHandler() {},
    async setNotificationChannelAsync() {},
    async getPermissionsAsync() {
      return { granted: permissionGranted, status: permissionGranted ? 'granted' : 'denied' };
    },
    async requestPermissionsAsync() {
      return { granted: permissionGranted, status: permissionGranted ? 'granted' : 'denied' };
    },
    async scheduleNotificationAsync(request) {
      if (scheduleShouldFail) {
        throw new Error('schedule failed');
      }
      const identifier = `notif-${nextScheduleId++}`;
      scheduled.push({
        identifier,
        content: request.content,
        trigger: request.trigger,
      });
      return identifier;
    },
    async getAllScheduledNotificationsAsync() {
      if (listShouldFail) {
        throw new Error('list failed');
      }
      return scheduled.map((item) => ({ ...item }));
    },
    async cancelScheduledNotificationAsync(identifier) {
      if (cancelShouldFailIds.has(identifier)) {
        throw new Error(`cancel failed: ${identifier}`);
      }
      const index = scheduled.findIndex((item) => item.identifier === identifier);
      if (index >= 0) {
        scheduled.splice(index, 1);
      }
      cancelled.push(identifier);
    },
  },
});

const { applyMaintenanceReminderAfterCommit } = await import(
  '../src/services/maintenanceReminderLifecycle.js'
);

function checklist() {
  return [
    {
      itemKey: 'k1',
      itemLabel: 'Item 1',
      isCompleted: true,
      sequenceNo: 1,
    },
  ];
}

function futureDueDate(daysAhead = 10) {
  const date = new Date();
  date.setDate(date.getDate() + daysAhead);
  date.setHours(12, 0, 0, 0);
  return date;
}

function maintenanceCount(rows, deviceId) {
  return rows.filter((row) => row.device_id === deviceId).length;
}

describe('maintenance reminder lifecycle (mocked expo-notifications)', () => {
  it('schedules the first maintenance reminder and stores notification_id', async () => {
    resetNotificationMock();
    const handle = await createInitializedTestDatabase('maint-first');
    try {
      const maintenanceId = await saveMaintenance(
        handle.db,
        {
          deviceId: 'sw-lab-01',
          completedAt: new Date().toISOString(),
          nextDueAt: futureDueDate().toISOString(),
          notes: 'first',
          notificationId: null,
        },
        checklist()
      );

      const result = await applyMaintenanceReminderAfterCommit({
        db: handle.db,
        deviceId: 'sw-lab-01',
        deviceLabel: 'SW-LAB-01',
        maintenanceId,
        nextDueDate: futureDueDate(),
      });

      assert.equal(result.dbCommitted, true);
      assert.equal(result.scheduled, true);
      assert.ok(result.notificationId);
      assert.equal(scheduled.length, 1);
      assert.equal(scheduled[0].content.data.type, 'maintenance');
      assert.equal(scheduled[0].content.data.deviceId, 'sw-lab-01');

      const row = await handle.db.getFirstAsync(
        `SELECT notification_id FROM maintenance_logs WHERE id = ?`,
        [maintenanceId]
      );
      assert.equal(row.notification_id, result.notificationId);

      const checks = await handle.db.getAllAsync(
        `SELECT * FROM maintenance_checks WHERE maintenance_id = ?`,
        [maintenanceId]
      );
      assert.equal(checks.length, 1);
    } finally {
      disposeTestDatabase(handle);
      resetNotificationMock();
    }
  });

  it('replaces an older reminder when a newer due date is saved', async () => {
    resetNotificationMock();
    const handle = await createInitializedTestDatabase('maint-replace');
    try {
      const firstId = await saveMaintenance(
        handle.db,
        {
          deviceId: 'sw-lab-01',
          completedAt: '2026-12-01T10:00:00.000Z',
          nextDueAt: futureDueDate(20).toISOString(),
          notes: 'old',
          notificationId: null,
        },
        checklist()
      );

      const first = await applyMaintenanceReminderAfterCommit({
        db: handle.db,
        deviceId: 'sw-lab-01',
        deviceLabel: 'SW-LAB-01',
        maintenanceId: firstId,
        nextDueDate: futureDueDate(20),
      });
      const oldNotif = first.notificationId;
      assert.equal(scheduled.length, 1);

      const secondId = await saveMaintenance(
        handle.db,
        {
          deviceId: 'sw-lab-01',
          completedAt: '2026-12-02T10:00:00.000Z',
          nextDueAt: futureDueDate(30).toISOString(),
          notes: 'new',
          notificationId: null,
        },
        checklist()
      );

      const second = await applyMaintenanceReminderAfterCommit({
        db: handle.db,
        deviceId: 'sw-lab-01',
        deviceLabel: 'SW-LAB-01',
        maintenanceId: secondId,
        nextDueDate: futureDueDate(30),
      });

      assert.equal(second.scheduled, true);
      assert.equal(cancelled.includes(oldNotif), true);
      assert.equal(scheduled.length, 1);
      assert.equal(scheduled[0].identifier, second.notificationId);

      const oldRow = await handle.db.getFirstAsync(
        `SELECT notification_id FROM maintenance_logs WHERE id = ?`,
        [firstId]
      );
      assert.equal(oldRow.notification_id, null);

      const rows = await handle.db.getAllAsync(`SELECT * FROM maintenance_logs`);
      assert.equal(maintenanceCount(rows, 'sw-lab-01'), 2);
    } finally {
      disposeTestDatabase(handle);
      resetNotificationMock();
    }
  });

  it('reconciles old reminders when the new record has no due date', async () => {
    resetNotificationMock();
    const handle = await createInitializedTestDatabase('maint-clear');
    try {
      const firstId = await saveMaintenance(
        handle.db,
        {
          deviceId: 'sw-lab-01',
          completedAt: '2026-12-01T10:00:00.000Z',
          nextDueAt: futureDueDate(15).toISOString(),
          notes: 'old',
          notificationId: null,
        },
        checklist()
      );
      const first = await applyMaintenanceReminderAfterCommit({
        db: handle.db,
        deviceId: 'sw-lab-01',
        deviceLabel: 'SW-LAB-01',
        maintenanceId: firstId,
        nextDueDate: futureDueDate(15),
      });
      assert.equal(scheduled.length, 1);

      const secondId = await saveMaintenance(
        handle.db,
        {
          deviceId: 'sw-lab-01',
          completedAt: '2026-12-03T10:00:00.000Z',
          nextDueAt: null,
          notes: 'no due',
          notificationId: null,
        },
        checklist()
      );

      const second = await applyMaintenanceReminderAfterCommit({
        db: handle.db,
        deviceId: 'sw-lab-01',
        deviceLabel: 'SW-LAB-01',
        maintenanceId: secondId,
        nextDueDate: null,
      });

      assert.equal(second.scheduled, false);
      assert.equal(second.warning, null);
      assert.equal(cancelled.includes(first.notificationId), true);
      assert.equal(scheduled.length, 0);
    } finally {
      disposeTestDatabase(handle);
      resetNotificationMock();
    }
  });

  it('preserves another device reminder and unrelated notification types', async () => {
    resetNotificationMock();
    const handle = await createInitializedTestDatabase('maint-scope');
    try {
      scheduled.push({
        identifier: 'other-device',
        content: {
          data: { type: 'maintenance', deviceId: 'ap-lab-01' },
        },
        trigger: {},
      });
      scheduled.push({
        identifier: 'unrelated-type',
        content: {
          data: { type: 'demo', deviceId: 'sw-lab-01' },
        },
        trigger: {},
      });

      const maintenanceId = await saveMaintenance(
        handle.db,
        {
          deviceId: 'sw-lab-01',
          completedAt: new Date().toISOString(),
          nextDueAt: futureDueDate().toISOString(),
          notes: 'scoped',
          notificationId: null,
        },
        checklist()
      );

      await applyMaintenanceReminderAfterCommit({
        db: handle.db,
        deviceId: 'sw-lab-01',
        deviceLabel: 'SW-LAB-01',
        maintenanceId,
        nextDueDate: futureDueDate(),
      });

      assert.equal(
        scheduled.some((item) => item.identifier === 'other-device'),
        true
      );
      assert.equal(
        scheduled.some((item) => item.identifier === 'unrelated-type'),
        true
      );
      assert.equal(cancelled.includes('other-device'), false);
      assert.equal(cancelled.includes('unrelated-type'), false);
    } finally {
      disposeTestDatabase(handle);
      resetNotificationMock();
    }
  });

  it('cancels an orphan OS reminder that has no stored notification_id', async () => {
    resetNotificationMock();
    const handle = await createInitializedTestDatabase('maint-orphan');
    try {
      scheduled.push({
        identifier: 'orphan-os',
        content: {
          data: { type: 'maintenance', deviceId: 'sw-lab-01' },
        },
        trigger: {},
      });

      const maintenanceId = await saveMaintenance(
        handle.db,
        {
          deviceId: 'sw-lab-01',
          completedAt: new Date().toISOString(),
          nextDueAt: null,
          notes: 'clear orphan',
          notificationId: null,
        },
        checklist()
      );

      const result = await applyMaintenanceReminderAfterCommit({
        db: handle.db,
        deviceId: 'sw-lab-01',
        deviceLabel: 'SW-LAB-01',
        maintenanceId,
        nextDueDate: null,
      });

      assert.equal(result.scheduled, false);
      assert.equal(cancelled.includes('orphan-os'), true);
      assert.equal(scheduled.length, 0);
    } finally {
      disposeTestDatabase(handle);
      resetNotificationMock();
    }
  });

  it('permission denial keeps the committed row and schedules nothing new after reconcile', async () => {
    resetNotificationMock();
    permissionGranted = false;
    const handle = await createInitializedTestDatabase('maint-perm');
    try {
      const maintenanceId = await saveMaintenance(
        handle.db,
        {
          deviceId: 'sw-lab-01',
          completedAt: new Date().toISOString(),
          nextDueAt: futureDueDate().toISOString(),
          notes: 'perm',
          notificationId: null,
        },
        checklist()
      );

      const result = await applyMaintenanceReminderAfterCommit({
        db: handle.db,
        deviceId: 'sw-lab-01',
        deviceLabel: 'SW-LAB-01',
        maintenanceId,
        nextDueDate: futureDueDate(),
      });

      assert.equal(result.dbCommitted, true);
      assert.equal(result.scheduled, false);
      assert.match(result.warning, /izni/i);

      const row = await handle.db.getFirstAsync(
        `SELECT id, notes FROM maintenance_logs WHERE id = ?`,
        [maintenanceId]
      );
      assert.equal(row.notes, 'perm');
      assert.equal(scheduled.length, 0);
    } finally {
      disposeTestDatabase(handle);
      resetNotificationMock();
    }
  });

  it('schedule failure does not undo the committed maintenance row', async () => {
    resetNotificationMock();
    scheduleShouldFail = true;
    const handle = await createInitializedTestDatabase('maint-sched-fail');
    try {
      const maintenanceId = await saveMaintenance(
        handle.db,
        {
          deviceId: 'sw-lab-01',
          completedAt: new Date().toISOString(),
          nextDueAt: futureDueDate().toISOString(),
          notes: 'sched-fail',
          notificationId: null,
        },
        checklist()
      );

      const result = await applyMaintenanceReminderAfterCommit({
        db: handle.db,
        deviceId: 'sw-lab-01',
        deviceLabel: 'SW-LAB-01',
        maintenanceId,
        nextDueDate: futureDueDate(),
      });

      assert.equal(result.dbCommitted, true);
      assert.equal(result.scheduled, false);
      assert.ok(result.warning);

      const rows = await handle.db.getAllAsync(`SELECT * FROM maintenance_logs`);
      assert.equal(rows.length, 1);
    } finally {
      disposeTestDatabase(handle);
      resetNotificationMock();
    }
  });

  it('cancellation failure blocks replacement scheduling and keeps tracking info', async () => {
    resetNotificationMock();
    const handle = await createInitializedTestDatabase('maint-cancel-fail');
    try {
      scheduled.push({
        identifier: 'stuck-old',
        content: {
          data: { type: 'maintenance', deviceId: 'sw-lab-01' },
        },
        trigger: {},
      });
      cancelShouldFailIds.add('stuck-old');

      await handle.db.runAsync(
        `INSERT INTO maintenance_logs (
          device_id, completed_at, next_due_at, notes, notification_id
        ) VALUES (?, ?, ?, ?, ?)`,
        [
          'sw-lab-01',
          '2026-12-01T10:00:00.000Z',
          futureDueDate(12).toISOString(),
          'old-tracked',
          'stuck-old',
        ]
      );

      const maintenanceId = await saveMaintenance(
        handle.db,
        {
          deviceId: 'sw-lab-01',
          completedAt: new Date().toISOString(),
          nextDueAt: futureDueDate(25).toISOString(),
          notes: 'new',
          notificationId: null,
        },
        checklist()
      );

      const result = await applyMaintenanceReminderAfterCommit({
        db: handle.db,
        deviceId: 'sw-lab-01',
        deviceLabel: 'SW-LAB-01',
        maintenanceId,
        nextDueDate: futureDueDate(25),
      });

      assert.equal(result.scheduled, false);
      assert.match(result.warning, /iptal/i);
      assert.equal(
        scheduled.some((item) => item.identifier === 'stuck-old'),
        true
      );

      const tracked = await handle.db.getFirstAsync(
        `SELECT notification_id FROM maintenance_logs WHERE notification_id = ?`,
        ['stuck-old']
      );
      assert.equal(tracked.notification_id, 'stuck-old');
    } finally {
      disposeTestDatabase(handle);
      resetNotificationMock();
    }
  });

  it('notification-id update failure attempts compensating cancel', async () => {
    resetNotificationMock();
    const handle = await createInitializedTestDatabase('maint-id-fail');
    try {
      // Force update against a non-existent id after a real schedule.
      const result = await applyMaintenanceReminderAfterCommit({
        db: handle.db,
        deviceId: 'sw-lab-01',
        deviceLabel: 'SW-LAB-01',
        maintenanceId: 999999,
        nextDueDate: futureDueDate(),
      });

      assert.equal(result.dbCommitted, true);
      assert.equal(result.scheduled, false);
      assert.equal(result.orphanCompensated, true);
      assert.equal(scheduled.length, 0);
      assert.ok(result.warning);
    } finally {
      disposeTestDatabase(handle);
      resetNotificationMock();
    }
  });

  it('compensating cancellation failure reports orphan accurately', async () => {
    resetNotificationMock();
    cancelShouldFailIds.add('notif-1');
    const handle = await createInitializedTestDatabase('maint-comp-fail');
    try {
      const result = await applyMaintenanceReminderAfterCommit({
        db: handle.db,
        deviceId: 'sw-lab-01',
        deviceLabel: 'SW-LAB-01',
        maintenanceId: 424242,
        nextDueDate: futureDueDate(),
      });

      assert.equal(result.scheduled, false);
      assert.equal(result.orphanCompensated, false);
      assert.match(result.warning, /Orphan/i);
      assert.equal(scheduled.length, 1);
      assert.equal(scheduled[0].identifier, 'notif-1');
    } finally {
      disposeTestDatabase(handle);
      resetNotificationMock();
    }
  });

  it('does not create duplicate maintenance rows from the lifecycle itself', async () => {
    resetNotificationMock();
    const handle = await createInitializedTestDatabase('maint-no-dup');
    try {
      const maintenanceId = await saveMaintenance(
        handle.db,
        {
          deviceId: 'sw-lab-01',
          completedAt: new Date().toISOString(),
          nextDueAt: futureDueDate().toISOString(),
          notes: 'once',
          notificationId: null,
        },
        checklist()
      );

      await applyMaintenanceReminderAfterCommit({
        db: handle.db,
        deviceId: 'sw-lab-01',
        deviceLabel: 'SW-LAB-01',
        maintenanceId,
        nextDueDate: futureDueDate(),
      });
      await applyMaintenanceReminderAfterCommit({
        db: handle.db,
        deviceId: 'sw-lab-01',
        deviceLabel: 'SW-LAB-01',
        maintenanceId,
        nextDueDate: futureDueDate(),
      });

      const rows = await handle.db.getAllAsync(`SELECT * FROM maintenance_logs`);
      assert.equal(rows.length, 1);
      assert.equal(scheduled.length, 1);
    } finally {
      disposeTestDatabase(handle);
      resetNotificationMock();
    }
  });
});

after(() => {
  console.log(
    `[assert-count] maintenance.notifications.test.mjs=${getAssertionCount()}`
  );
});
