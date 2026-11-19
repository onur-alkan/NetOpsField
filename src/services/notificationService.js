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
