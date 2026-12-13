# NetOps Field — Permanent Automated Test Suite

## Purpose

These tests provide reproducible academic and engineering evidence for:

- Educational demo login validation
- Logout / delete confirmation dialog guards
- Fault record CREATE / READ / UPDATE / DELETE
- SQLite foreign-key OFF exclusive-connection regressions
- Photo URI containment / shared-reference cleanup decisions
- Dashboard KPI and local-date utilities

They strengthen final verification. They do **not** replace native device acceptance.

## Required Node.js capabilities

- Node.js **20+** recommended; verified on **Node.js 24**
- Built-in modules only:
  - `node:test`
  - `node:assert/strict`
  - `node:sqlite` (`DatabaseSync`)
- Optional flag for photoStorage tests that mock `expo-file-system`:
  - `--experimental-test-module-mocks`

No Jest / Vitest / extra npm dependencies.

## Exact execution command (Windows / PowerShell)

From the project root:

```powershell
node --import ./tests/helpers/registerResolve.mjs --experimental-test-module-mocks --test tests/auth.guards.test.mjs tests/fault.repository.test.mjs tests/photo.uri.test.mjs tests/dashboard.date.test.mjs
```

`--import ./tests/helpers/registerResolve.mjs` is a **test-only** loader that resolves Metro-style extensionless relative imports (`./uriPath`) to `.js` under Node ESM. It does not modify application source.

Do not rely on shell glob expansion.

Optional temp root (defaults to `D:\NetOpsField-test-temp` when `D:` exists):

```powershell
$env:NETOPS_TEST_TEMP = 'D:\NetOpsField-test-temp'
```

## Architecture

| File | Role |
|---|---|
| `tests/helpers/sqliteAdapter.mjs` | Expo-like SQLite adapter on `node:sqlite` |
| `tests/helpers/tempFiles.mjs` | Test-owned temp dirs + safe cleanup |
| `tests/helpers/fixtures.mjs` | Deterministic fault/maintenance fixtures |
| `tests/helpers/assertCount.mjs` | Assertion counter for reporting |
| `tests/helpers/registerResolve.mjs` / `resolveHook.mjs` | Test-only extensionless import adapter |
| `tests/*.test.mjs` | Suites using production modules via ESM import |

Production business logic is **not** copied into tests.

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
- `src/utils/uriPath.js`
- `src/utils/photoStorage.js` (with narrow FS mock)
- `src/utils/dateUtils.js`
- `src/database/dashboardRepository.js`
- `src/data/demoDevices.js` (deviceCount)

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

## Filesystem mock limitations

`photo.uri.test.mjs` uses `mock.module('expo-file-system', …)` so `photoStorage` can load under Node.

This validates:

- URI ownership checks against a mocked document directory
- Shared URI reference protection via real SQL `photos` rows
- `reference_check_failed` when the DB query throws

This does **not** prove native `expo-file-system` copy/delete behavior on device storage.

## Native / manual verification boundaries

These tests do **not** establish:

- Android / iOS runtime correctness
- Real Alert UI / Android Back / iOS swipe-dismiss
- React Navigation login/logout tree switching
- Camera / gallery / QR hardware flows
- Local notification delivery
- PDF rendering on device
- Gradle / APK release compilation
- Concurrent native multi-connection stress beyond adapter locking probes

## Cleanup behavior

Each DB test creates a marked temp directory and removes it after the case. Failed assertions still run `afterEach` / `finally` disposal. Only test-owned directories are deleted.

## Interpreting output

- Exit code `0` = all tests passed
- `[assert-count] …` lines report cumulative assertion counters per file (shared global across the process)
- Do not treat JS export success or these unit tests as native acceptance
