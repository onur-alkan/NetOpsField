# NetOps Field — Permanent Automated Test Suite

## Purpose

These tests provide reproducible academic and engineering evidence for:

- Educational demo login validation
- Logout / delete confirmation dialog guards
- Fault record CREATE / READ / UPDATE / DELETE
- SQLite foreign-key OFF exclusive-connection regressions
- Photo URI containment, strict owned-file identity and shared-reference cleanup
- Dashboard KPI and local-date utilities
- Maintenance reminder lifecycle (reconcile / schedule / compensate) under mocked notifications
- PDF report HTML layout pagination safeguards (footer orphan prevention)
- QR camera mount/scan lifecycle (focus, AppState, lock)

They strengthen final verification. They do **not** replace native device acceptance.

## Required Node.js capabilities

- Verified environment: **Node.js 24.19.0**
- Built-in modules only:
  - `node:test`
  - `node:assert/strict`
  - `node:sqlite` (`DatabaseSync`)
- Required experimental flag for suites that mock Expo modules:
  - `--experimental-test-module-mocks`

No Jest / Vitest / extra npm dependencies.

## Exact execution command (Windows / PowerShell)

From the project root:

```powershell
node --import ./tests/helpers/registerResolve.mjs --experimental-test-module-mocks --test tests/auth.guards.test.mjs tests/fault.repository.test.mjs tests/photo.uri.test.mjs tests/dashboard.date.test.mjs tests/maintenance.notifications.test.mjs tests/report.layout.test.mjs tests/qr.camera.lifecycle.test.mjs
```

`--import ./tests/helpers/registerResolve.mjs` is a **test-only** loader that resolves Metro-style extensionless relative imports (`./uriPath`) to `.js` under Node ESM. It does not modify application source.

Do not rely on shell glob expansion.

Optional temp root (defaults to `D:\NetOpsField-test-temp` when `D:` exists):

```powershell
$env:NETOPS_TEST_TEMP = 'D:\NetOpsField-test-temp'
```

## Verified baseline

On Node.js 24.19.0 with the command above:

- **82** tests passed
- **348** assertions
- **0** failures
- Exit code `0`

Assertion file totals: auth.guards 61 + fault.repository 89 + photo.uri 50 + dashboard.date 43 + maintenance.notifications 52 + report.layout 35 + qr.camera.lifecycle 18 = 348.

## Architecture

| File | Role |
|---|---|
| `tests/helpers/sqliteAdapter.mjs` | Expo-like SQLite adapter on `node:sqlite` |
| `tests/helpers/tempFiles.mjs` | Test-owned temp dirs + safe cleanup |
| `tests/helpers/fixtures.mjs` | Deterministic fault/maintenance fixtures |
| `tests/helpers/assertCount.mjs` | Assertion counter for reporting |
| `tests/helpers/registerResolve.mjs` / `resolveHook.mjs` | Test-only extensionless import adapter |
| `tests/auth.guards.test.mjs` | Demo auth + confirm/logout dialog guards |
| `tests/fault.repository.test.mjs` | Fault CRUD + FK OFF exclusive-connection regressions |
| `tests/photo.uri.test.mjs` | URI ownership / alias safety + cleanup decisions |
| `tests/dashboard.date.test.mjs` | Local dates + dashboard KPIs |
| `tests/maintenance.notifications.test.mjs` | Maintenance reminder lifecycle under mocked Expo Notifications |
| `tests/report.layout.test.mjs` | PDF HTML footer/section pagination CSS + escaping/content checks |
| `tests/qr.camera.lifecycle.test.mjs` | QR camera unmount on blur/background and stale scan rejection |

Production business logic is **not** copied into tests.

## Maintenance reminder lifecycle coverage

`maintenance.notifications.test.mjs` exercises production lifecycle helpers with a narrowly mocked `expo-notifications` / `react-native` surface:

- First reminder schedule and `notification_id` persistence
- Replacement when a newer due date is saved (obsolete cancel + single current reminder)
- New maintenance with no next due date (reconcile only)
- Preservation of another device’s reminder and unrelated notification types
- Orphan OS reminder without a stored DB `notification_id`
- Permission denial, schedule failure, cancellation failure
- `notification_id` update failure with compensating cancel
- Compensating cancel failure reporting
- Committed maintenance row / checklist preservation and no duplicate DB writes from the lifecycle itself

## Temporary database strategy

- Unique directory per fixture group under a test-owned root
- File-backed SQLite databases (required for exclusive second connections)
- WAL / SHM sidecars removed with the owning temp directory
- Cleanup in `afterEach` / `finally`, including assertion failures
- Never touches operational / emulator databases or app photo directories
- Cleanup refuses paths outside the test root or without the ownership marker

## Production files under test

- `src/config/demoAuth.js`
- `src/utils/confirmDialogGuard.js`
- `src/utils/logoutDialogGuard.js`
- `src/database/faultRepository.js`
- `src/database/initializeDatabase.js` (schema)
- `src/database/maintenanceRepository.js`
- `src/utils/uriPath.js`
- `src/utils/photoStorage.js` (with narrow FS mock)
- `src/utils/dateUtils.js`
- `src/database/dashboardRepository.js`
- `src/data/demoDevices.js` (deviceCount)
- `src/services/notificationService.js` (with narrow notification mock)
- `src/services/maintenanceReminderLifecycle.js` (with narrow notification mock)

## SQLite adapter fidelity

Mirrors Expo SDK 58 semantics that matter for Delete correctness:

1. Main connection: `PRAGMA foreign_keys=ON` (like `onInit`)
2. `withExclusiveTransactionAsync`: **separate** connection, **FK OFF**
3. Explicit child deletes remain necessary; CASCADE is not assumed
4. Commit / rollback / `changes` / `lastInsertRowId` exposed like Expo

Documented differences:

- Uses Node `DatabaseSync`, not native Expo async bindings
- Does not implement the full Expo SQLite API surface
- Busy behavior depends on SQLite locking + `busy_timeout`, not Hermes/JSI

## FK OFF regression rationale

Expo `withExclusiveTransactionAsync` opens a dedicated connection that does **not** inherit `onInit` foreign_keys. Enabling `PRAGMA foreign_keys` after `BEGIN` does not change enforcement for that transaction. Relying only on `ON DELETE CASCADE` can leave orphan `fault_answers` / `photos`. The production `deleteFault` path deletes dependents explicitly and verifies integrity before commit.

## Filesystem and notification mock limitations

`photo.uri.test.mjs` uses `mock.module('expo-file-system', …)` so `photoStorage` can load under Node.

This validates:

- Strict URI ownership / identity against a mocked document directory
- Shared / alias reference protection via real SQL `photos` rows
- Recorded mock `File.delete` calls for unreferenced cleanup
- `reference_check_failed` when the DB query throws

This does **not** prove native `expo-file-system` copy/delete behavior on device storage.

`maintenance.notifications.test.mjs` uses `mock.module('expo-notifications', …)` and a minimal `react-native` `Platform` stub.

This validates lifecycle policy and failure boundaries in isolation. It does **not** prove real OS notification delivery, permission dialogs, or exact-time wakeups on Android/iOS.

## Native / manual verification boundaries

These tests do **not** establish:

- Android / iOS runtime correctness
- Real Alert UI / Android Back / iOS swipe-dismiss
- React Navigation login/logout tree switching and CREATE `popTo` stack cleanup
- Camera / gallery / QR hardware flows
- Local notification delivery and permission UX on device
- PDF rendering on device
- Gradle / APK release compilation
- Concurrent native multi-connection stress beyond adapter locking probes

Native acceptance remains required for picker/save exclusion, FaultDetail PDF/Edit/Delete concurrency, photo cleanup on device storage, and maintenance reminder reconcile behavior on a physical device or emulator.

## Cleanup behavior

Each DB test creates a marked temp directory and removes it after the case. Failed assertions still run `afterEach` / `finally` disposal. Only test-owned directories are deleted.

## Interpreting output

- Exit code `0` = all tests passed
- `[assert-count] …` lines report cumulative assertion counters per file (shared global across the process)
- Do not treat JS export success or these unit tests as native acceptance
