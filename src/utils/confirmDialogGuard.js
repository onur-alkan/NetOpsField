/**
 * Synchronous confirmation-dialog guard for a single screen instance.
 * Prevents overlapping Alert dialogs without using React state as a lock.
 *
 * tryBegin() returns a session bound to one dialog generation. Old Alert
 * callbacks from a previous generation cannot confirm or cancel a newer dialog.
 */
export function createConfirmDialogGuard() {
  let generation = 0;
  let activeGeneration = 0;
  let dialogOpen = false;
  let confirmed = false;

  return {
    /**
     * @returns {null | { release: Function, confirm: Function, generation: number }}
     */
    tryBegin() {
      if (dialogOpen || confirmed) {
        return null;
      }

      generation += 1;
      activeGeneration = generation;
      dialogOpen = true;
      const sessionGeneration = activeGeneration;

      return {
        generation: sessionGeneration,
        release() {
          if (confirmed) {
            return;
          }

          if (activeGeneration !== sessionGeneration) {
            return;
          }

          dialogOpen = false;
        },
        confirm(onConfirm) {
          if (confirmed) {
            return false;
          }

          if (activeGeneration !== sessionGeneration || !dialogOpen) {
            return false;
          }

          confirmed = true;
          onConfirm();
          return true;
        },
      };
    },

    /**
     * Clears dialog state after a failed persistence attempt so the user can retry.
     * Must not be called after a successful deletion.
     */
    resetForRetry() {
      dialogOpen = false;
      confirmed = false;
      activeGeneration = 0;
    },

    getSnapshot() {
      return {
        dialogOpen,
        confirmed,
        activeGeneration,
      };
    },
  };
}
