import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

const CHANNEL_ID = 'maintenance-reminders';

const DEFAULT_CHANNEL_IMPORTANCE = AndroidImportance?.DEFAULT ?? 5;

function isPermissionGranted(permission) {
  return permission?.granted === true || permission?.status === 'granted';
}

function isMaintenanceReminderForDevice(request, deviceId) {
  const data = request?.content?.data;
  if (!data || typeof data !== 'object') {
    return false;
  }

  return (
    data.type === 'maintenance' &&
    String(data.deviceId) === String(deviceId)
  );
}

export async function ensureNotificationChannel() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Bakım Hatırlatmaları',
      importance: DEFAULT_CHANNEL_IMPORTANCE,
    });
  }
}

export async function requestNotificationPermission() {
  await ensureNotificationChannel();

  const existing = await Notifications.getPermissionsAsync();

  if (isPermissionGranted(existing)) {
    return { granted: true };
  }

  const requested = await Notifications.requestPermissionsAsync();
  return { granted: isPermissionGranted(requested) };
}

function getReminderDate(nextDueDate) {
  const dueAtNine = new Date(nextDueDate);
  dueAtNine.setHours(9, 0, 0, 0);

  const oneDayBefore = new Date(dueAtNine);
  oneDayBefore.setDate(oneDayBefore.getDate() - 1);

  const now = Date.now();

  if (oneDayBefore.getTime() > now) {
    return oneDayBefore;
  }

  if (dueAtNine.getTime() > now) {
    return dueAtNine;
  }

  return null;
}

export async function scheduleMaintenanceReminder(deviceLabel, deviceId, nextDueDate) {
  const reminderDate = getReminderDate(nextDueDate);

  if (!reminderDate) {
    return null;
  }

  const notificationId = await Notifications.scheduleNotificationAsync({
    content: {
      title: 'NetOps Field - Bakım Hatırlatması',
      body: `${deviceLabel} cihazının planlanan bakım tarihi yaklaşıyor.`,
      data: {
        type: 'maintenance',
        deviceId,
      },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: reminderDate,
      channelId: CHANNEL_ID,
    },
  });

  return notificationId;
}

export async function cancelScheduledNotification(notificationId) {
  await Notifications.cancelScheduledNotificationAsync(notificationId);
}

/**
 * Lists OS-scheduled maintenance reminders for one device using content.data.
 * Does not cancel unrelated types or other devices.
 */
export async function listScheduledMaintenanceRemindersForDevice(deviceId) {
  const pending = await Notifications.getAllScheduledNotificationsAsync();
  return (pending || []).filter((request) =>
    isMaintenanceReminderForDevice(request, deviceId)
  );
}

/**
 * Cancels obsolete maintenance reminders for one device after DB commit.
 * Uses the OS pending list so orphan reminders without a stored notification_id
 * are still discovered. Never calls global cancel-all.
 */
export async function reconcileDeviceMaintenanceReminders(db, deviceId) {
  let pending = [];

  try {
    pending = await Notifications.getAllScheduledNotificationsAsync();
  } catch (error) {
    return {
      ok: false,
      cancelledIds: [],
      failedIds: [],
      clearedRowIds: [],
      warning:
        'Bekleyen bakım hatırlatmaları okunamadı; eski hatırlatmalar doğrulanamadı.',
    };
  }

  const matching = (pending || []).filter((request) =>
    isMaintenanceReminderForDevice(request, deviceId)
  );

  const cancelledIds = [];
  const failedIds = [];

  for (const request of matching) {
    const identifier = request?.identifier;
    if (!identifier) {
      failedIds.push(String(identifier || ''));
      continue;
    }

    try {
      await Notifications.cancelScheduledNotificationAsync(identifier);
      cancelledIds.push(identifier);
    } catch (error) {
      failedIds.push(identifier);
    }
  }

  if (failedIds.length > 0) {
    return {
      ok: false,
      cancelledIds,
      failedIds,
      clearedRowIds: [],
      warning:
        'Eski bakım hatırlatmalarının bir kısmı iptal edilemedi; yeni hatırlatma oluşturulmadı.',
    };
  }

  const clearedRowIds = [];

  try {
    const rows = await db.getAllAsync(
      `SELECT id, notification_id
       FROM maintenance_logs
       WHERE device_id = ?
         AND notification_id IS NOT NULL`,
      [deviceId]
    );

    const pendingIds = new Set(
      (pending || [])
        .map((request) => request?.identifier)
        .filter((id) => typeof id === 'string' && id)
    );
    const cancelledSet = new Set(cancelledIds);

    for (const row of rows || []) {
      const storedId = row.notification_id;
      const absent = !pendingIds.has(storedId);
      const cancelled = cancelledSet.has(storedId);

      if (absent || cancelled) {
        await db.runAsync(
          `UPDATE maintenance_logs
           SET notification_id = NULL
           WHERE id = ?`,
          [row.id]
        );
        clearedRowIds.push(row.id);
      }
    }
  } catch (error) {
    return {
      ok: false,
      cancelledIds,
      failedIds,
      clearedRowIds,
      warning:
        'Eski hatırlatmalar iptal edildi ancak kayıtlı bildirim kimlikleri temizlenemedi.',
    };
  }

  return {
    ok: true,
    cancelledIds,
    failedIds: [],
    clearedRowIds,
    warning: null,
  };
}
