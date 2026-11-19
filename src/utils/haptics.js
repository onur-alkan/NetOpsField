import * as Haptics from 'expo-haptics';

async function runHaptic(action) {
  try {
    await action();
  } catch (error) {
    // Haptic feedback must never block the user flow.
  }
}

export function successHaptic() {
  return runHaptic(() =>
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
  );
}

export function warningHaptic() {
  return runHaptic(() =>
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)
  );
}

export function selectionHaptic() {
  return runHaptic(() => Haptics.selectionAsync());
}
