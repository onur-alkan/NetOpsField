/**
 * Synchronous confirmation-dialog guard for a single screen instance.
 * Prevents overlapping Alert dialogs without using React state as a lock.
 */
export function createConfirmDialogGuard() {
  let dialogOpen = false;
  let confirmed = false;

  return {
    tryBegin() {
      if (dialogOpen || confirmed) {
        return false;
      }

      dialogOpen = true;
      return true;
    },

    releaseIfPending() {
      if (!confirmed) {
        dialogOpen = false;
      }
    },

    confirmOnce(onConfirm) {
      if (confirmed) {
        return false;
      }

      confirmed = true;
      onConfirm();
      return true;
    },

    /**
     * Clears dialog state after a failed persistence attempt so the user can retry.
     * Must not be called after a successful deletion.
     */
    resetForRetry() {
      dialogOpen = false;
      confirmed = false;
    },

    getSnapshot() {
      return {
        dialogOpen,
        confirmed,
      };
    },
  };
}
