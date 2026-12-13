/**
 * Synchronous logout confirmation dialog guard for a single navigation instance.
 * Prevents overlapping Alert dialogs without using React state as a lock.
 *
 * tryBegin() returns a session bound to one dialog generation so stale Alert
 * callbacks cannot confirm or cancel a newer logout dialog.
 */
export function createLogoutDialogGuard() {
  let generation = 0;
  let activeGeneration = 0;
  let dialogOpen = false;
  let logoutDone = false;

  return {
    /**
     * @returns {null | { release: Function, confirm: Function, generation: number }}
     */
    tryBegin() {
      if (dialogOpen || logoutDone) {
        return null;
      }

      generation += 1;
      activeGeneration = generation;
      dialogOpen = true;
      const sessionGeneration = activeGeneration;

      return {
        generation: sessionGeneration,
        release() {
          if (logoutDone) {
            return;
          }

          if (activeGeneration !== sessionGeneration) {
            return;
          }

          dialogOpen = false;
        },
        confirm(onConfirm) {
          if (logoutDone) {
            return false;
          }

          if (activeGeneration !== sessionGeneration || !dialogOpen) {
            return false;
          }

          logoutDone = true;
          onConfirm();
          return true;
        },
      };
    },

    getSnapshot() {
      return {
        dialogOpen,
        logoutDone,
        activeGeneration,
      };
    },
  };
}
