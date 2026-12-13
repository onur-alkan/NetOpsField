/**
 * Synchronous logout confirmation dialog guard for a single navigation instance.
 * Prevents overlapping Alert dialogs without using React state as a lock.
 */
export function createLogoutDialogGuard() {
  let dialogOpen = false;
  let logoutDone = false;

  return {
    tryBegin() {
      if (dialogOpen || logoutDone) {
        return false;
      }

      dialogOpen = true;
      return true;
    },

    releaseIfPending() {
      if (!logoutDone) {
        dialogOpen = false;
      }
    },

    confirmOnce(onConfirm) {
      if (logoutDone) {
        return false;
      }

      logoutDone = true;
      onConfirm();
      return true;
    },

    getSnapshot() {
      return {
        dialogOpen,
        logoutDone,
      };
    },
  };
}
