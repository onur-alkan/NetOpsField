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
    if (__DEV__) {
      console.log('Creating Android notification channel: maintenance-reminders');
      console.log(
        'Notification channel importance:',
        DEFAULT_CHANNEL_IMPORTANCE,
        typeof DEFAULT_CHANNEL_IMPORTANCE
      );
    }

    await Notifications.setNotificationChannelAsync(
      'maintenance-reminders',
      {
        name: 'Bakım Hatırlatmaları',
        importance: DEFAULT_CHANNEL_IMPORTANCE,
      }
    );

    const channel = await Notifications.getNotificationChannelAsync(
      'maintenance-reminders'
    );

    if (__DEV__) {
      console.log('Android notification channel:', channel);
    }
  }
}

export async function requestNotificationPermission() {
  await ensureNotificationChannel();

  const existing = await Notifications.getPermissionsAsync();

  if (__DEV__) {
    console.log('Notification permissions existing:', existing);
  }

  if (isPermissionGranted(existing)) {
    return { granted: true };
  }

  const requested = await Notifications.requestPermissionsAsync();

  if (__DEV__) {
    console.log('Notification permissions requested:', requested);
  }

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

  try {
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
  } catch (error) {
    if (__DEV__) {
      console.error('Maintenance reminder scheduling failed:', error);
    }
    throw error;
  }
}

export async function scheduleTestNotification() {
  try {
    await ensureNotificationChannel();

    const permission = await requestNotificationPermission();
    const granted = permission.granted === true;

    if (__DEV__) {
      console.log('Notification permission granted:', granted);
    }

    if (!granted) {
      return { success: false, reason: 'permission-denied' };
    }

    const trigger = {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 10,
      repeats: false,
      channelId: CHANNEL_ID,
    };

    const nextTrigger = await Notifications.getNextTriggerDateAsync(trigger);

    if (__DEV__) {
      console.log('Next notification trigger:', nextTrigger);
    }

    const identifier = await Notifications.scheduleNotificationAsync({
      content: {
        title: 'NetOps Field - Test',
        body: 'Yerel bildirim sistemi çalışıyor.',
      },
      trigger,
    });

    if (__DEV__) {
      console.log('Scheduled test notification id:', identifier);
    }

    const scheduled = await Notifications.getAllScheduledNotificationsAsync();

    if (__DEV__) {
      console.log('Scheduled notifications:', scheduled);
    }

    return { success: true, identifier };
  } catch (error) {
    console.error('Test notification scheduling error:', error);
    return {
      success: false,
      reason: 'schedule-error',
      error: String(error),
    };
  }
}
