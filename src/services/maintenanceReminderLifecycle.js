import { updateMaintenanceNotificationId } from '../database/maintenanceRepository';
import {
  cancelScheduledNotification,
  reconcileDeviceMaintenanceReminders,
  requestNotificationPermission,
  scheduleMaintenanceReminder,
} from './notificationService';

/**
 * Post-commit maintenance reminder lifecycle.
 *
 * Policy: at most one current scheduled maintenance reminder per device under
 * normal successful notification operations.
 *
 * SQLite persistence and OS notification scheduling are intentionally not atomic.
 * A committed maintenance row must never be reported as a failed database save
 * because a later notification side effect failed.
 *
 * Residual windows:
 * - Process termination between DB commit and reconcile/schedule.
 * - Schedule succeeds then process dies before notification_id UPDATE
 *   (future same-device reconcile discovers orphan via OS pending list).
 * - Compensating cancel after failed ID persistence may itself fail
 *   (warning returned; orphan remains discoverable by device-scoped reconcile).
 */
export async function applyMaintenanceReminderAfterCommit({
  db,
  deviceId,
  deviceLabel,
  maintenanceId,
  nextDueDate,
}) {
  const reconciled = await reconcileDeviceMaintenanceReminders(db, deviceId);

  if (!reconciled.ok) {
    return {
      dbCommitted: true,
      scheduled: false,
      notificationId: null,
      reconciled,
      warning:
        reconciled.warning ||
        'Bakım kaydedildi ancak eski hatırlatmalar doğrulanamadı; yeni hatırlatma oluşturulmadı.',
    };
  }

  if (!nextDueDate) {
    return {
      dbCommitted: true,
      scheduled: false,
      notificationId: null,
      reconciled,
      warning: null,
    };
  }

  let permission;
  try {
    permission = await requestNotificationPermission();
  } catch (error) {
    return {
      dbCommitted: true,
      scheduled: false,
      notificationId: null,
      reconciled,
      warning:
        'Bakım kaydedildi ancak bildirim izni kontrol edilemediği için hatırlatma oluşturulamadı.',
    };
  }

  if (!permission?.granted) {
    return {
      dbCommitted: true,
      scheduled: false,
      notificationId: null,
      reconciled,
      warning:
        'Bakım kaydedildi ancak bildirim izni verilmediği için hatırlatma oluşturulamadı.',
    };
  }

  let notificationId = null;

  try {
    notificationId = await scheduleMaintenanceReminder(
      deviceLabel,
      deviceId,
      nextDueDate
    );
  } catch (error) {
    return {
      dbCommitted: true,
      scheduled: false,
      notificationId: null,
      reconciled,
      warning:
        'Bakım kaydedildi ancak hatırlatma oluşturulurken bir sorun oluştu.',
    };
  }

  if (!notificationId) {
    return {
      dbCommitted: true,
      scheduled: false,
      notificationId: null,
      reconciled,
      warning:
        'Bakım kaydedildi ancak hatırlatma zamanı uygun olmadığı için bildirim planlanamadı.',
    };
  }

  try {
    const updateResult = await updateMaintenanceNotificationId(
      db,
      maintenanceId,
      notificationId
    );

    if (!updateResult?.changes) {
      return compensateOrphanReminder({
        notificationId,
        reconciled,
        warning:
          'Bakım kaydedildi ancak bildirim kimliği kaydedilemedi; yeni hatırlatma geri alınmaya çalışıldı.',
      });
    }
  } catch (error) {
    return compensateOrphanReminder({
      notificationId,
      reconciled,
      warning:
        'Bakım kaydedildi ancak bildirim kimliği kaydedilemedi; yeni hatırlatma geri alınmaya çalışıldı.',
    });
  }

  return {
    dbCommitted: true,
    scheduled: true,
    notificationId,
    reconciled,
    warning: null,
  };
}

async function compensateOrphanReminder({ notificationId, reconciled, warning }) {
  try {
    await cancelScheduledNotification(notificationId);
    return {
      dbCommitted: true,
      scheduled: false,
      notificationId: null,
      reconciled,
      warning,
      orphanCompensated: true,
    };
  } catch (error) {
    return {
      dbCommitted: true,
      scheduled: false,
      notificationId,
      reconciled,
      warning: `${warning} Orphan hatırlatma iptali de başarısız oldu; sonraki aynı cihaz kaydında OS listesinden yakalanabilir.`,
      orphanCompensated: false,
    };
  }
}
