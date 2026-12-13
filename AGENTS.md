# NetOps Field - Project Rules

## Project

Name:
NetOps Field: QR Tabanlı Ağ Arıza ve Bakım Takip Uygulaması

Purpose:
NetOps Field is a mobile application for field technicians to identify network devices with QR codes and manage fault and maintenance workflows step by step.

The project is NOT primarily an inventory or device manual application.

The core of the project is:
QR/device identification -> fault or maintenance workflow -> checks/intervention -> result -> history/dashboard.

---

## Course Context

This is a university Mobile Application Development course project.

The project must remain:
- understandable by the student,
- demonstrable on a real mobile device,
- appropriate for a course project,
- incrementally developed,
- simple enough to explain during presentation.

Do not introduce unnecessary enterprise architecture.

---

## Technology Stack

Use:

- React Native
- Expo SDK 58
- JavaScript
- React Navigation
- Expo SQLite
- Expo Camera
- Expo Image Picker
- Expo Notifications

Additional Expo-compatible packages may only be added when they are necessary for an approved feature.

Use `npx expo install` for Expo-related packages whenever possible.

---

## Do Not Introduce

Do NOT add any of the following unless explicitly requested:

- TypeScript
- Expo Router
- Firebase
- Supabase
- .NET backend
- REST backend
- cloud database
- authentication system (see Educational Demo Login exception below)
- multi-user/RBAC system
- AI/LLM features
- SSH
- SNMP
- NetFlow
- network discovery
- live device monitoring
- remote configuration
- NMS functionality
- Flutter
- Dart

Do not convert the project into a network monitoring or network management system.

The required technology stack remains React Native + Expo + JavaScript only.

---

## Educational Demo Login Exception

The instructor evaluation rubric explicitly allocates points to a Login screen
("Login giriş kısmının olması").

For that rubric criterion ONLY, a narrowly scoped educational local demo login
is permitted:

- Hardcoded demo credentials validated in JavaScript
- In-memory session state (no persistent login)
- Login and logout with mutually exclusive navigation trees
- Clear UI labeling that this is local demo authentication, not production security

The React Native + Expo + JavaScript technology stack remains mandatory.

Still forbidden unless separately and explicitly approved:

- Firebase / Supabase / any cloud authentication
- Custom backend authentication
- Registration, password reset, email verification
- Biometric login
- Multi-user accounts or RBAC
- Persistent sessions / remember-me storage
- Treating demo credentials as production secrets or security claims

Logout must never clear, reset, or reseed SQLite operational data, photos, or
scheduled maintenance notifications.

---

## Core Features

The planned MVP consists of:

1. Dashboard
2. Device list
3. Device details
4. QR-based device identification
5. Port/VLAN information
6. Fault records
7. Rule-based branching troubleshooting
8. Intervention/result recording
9. Device fault and maintenance timeline
10. Maintenance checklist
11. Maintenance history
12. Upcoming/overdue maintenance notifications
13. Photo attachment for fault/maintenance records
14. Offline-first SQLite storage

---

## Main Workflow

The primary demonstration workflow must be:

QR Scan
-> Device Detail
-> Create Fault
-> Select Fault Type
-> Branching Troubleshooting Steps
-> Record Intervention
-> Add Result / Note / Optional Photo
-> Mark Fault Open or Resolved
-> Save to Device Timeline
-> Update Dashboard

Inventory data supports this workflow; inventory is not the main product.

---

## Troubleshooting Rules

Troubleshooting must be rule-based and branching.

Initial fault scenarios:

1. Portta bağlantı yok
2. Ağ erişimi yok
3. Cihaz açılmıyor
4. Uplink problemi

Different answers must be able to lead to different next steps or results.

Do not present troubleshooting as automatic diagnosis.

Use wording such as:
- "kontrol edilmesi önerilir"
- "olası neden"
- "doğrulama önerilir"

Avoid definitive claims when the application has no real network telemetry.

---

## Demo Data

Initial demo devices:

- SW-LAB-01 - Switch
- AP-LAB-01 - Access Point
- RTR-LAB-01 - Router

QR codes may identify demo devices created for the project.

Do not pretend demo devices are connected to a real production network.

---

## Data Storage

The main planned entities are:

- devices
- ports
- faults
- fault_answers
- maintenance_logs
- photos

Store photo file URI/path in SQLite.
Do not store image binary data directly in the database.

Troubleshooting definitions should initially remain in JavaScript data/config files rather than SQLite.

---

## Development Order

Development must proceed incrementally.

Phase 0:
Environment and project health

Phase 1:
Navigation and screen skeleton

Phase 2:
Demo devices and device/port/VLAN views

Phase 3:
Fault records and branching troubleshooting

Phase 4:
SQLite persistence and timeline

Phase 5:
QR scanning and photos

Phase 6:
Maintenance and notifications

Phase 7:
Dashboard, testing and final demo

Do not implement later phases before the current phase is working.

---

## Coding Rules

- Keep code simple and readable.
- Prefer small reusable components.
- Use meaningful English file and variable names.
- UI text may be Turkish.
- Do not over-engineer.
- Do not create abstractions without a clear need.
- Do not add dependencies without explaining why they are needed.
- Do not modify unrelated files when implementing one feature.
- Do not replace working architecture without explicit permission.
- Preserve compatibility with Expo SDK 58.
- Keep the application runnable after every development step.

---

## Verification

After meaningful dependency or configuration changes, verify with:

`npx expo-doctor@latest`

The Android emulator and physical phone should be used regularly during development.

A feature is not considered complete only because the code compiles.
Its user flow must also be tested.

---

## Current Status

- Phase 0 completed: environment and project health verified.
- Phase 1 completed: navigation and initial screen skeleton.
- Phase 2 completed: demo devices, device detail and Port/VLAN information.
- Phase 3 completed: fault creation and rule-based branching troubleshooting.
- Phase 4 completed: SQLite persistence, fault history, fault detail and device timeline.
- Phase 5 completed: real QR-based device identification and persistent fault photo attachments.
- QR identification was verified on a physical iPhone.
- Fault photo persistence was verified after application restart.
- Phase 6 completed: maintenance workflow, maintenance history and local maintenance reminders.
  - Maintenance workflow completed.
  - 6-item maintenance checklist.
  - SQLite `maintenance_logs` + `maintenance_checks`.
  - Maintenance detail/history.
  - Fault + maintenance device timeline merge.
  - Date validation.
  - Local Android maintenance reminders.
  - 10-second local notification test verified on Pixel 8.
  - Expo Doctor: 20/20 checks passed.
- Environment notes:
  - Android local native build uses Java 17.
  - Windows native build requires long paths and CMake 3.31.6.
  - `android/` and `local.properties` remain generated/local and are not source of truth.
  - `expo-splash-screen` remains a dependency but its config plugin is intentionally not enabled.
  - `expo-dev-client` is not part of the final intended project dependencies.
  - Unresolved Expo Doctor compatibility note (not a Login regression): after Expo SDK 58
    recommendation matrix advanced (for example expo ~58.1.x), `npx expo-doctor@latest`
    may report 19/20 while package.json, package-lock.json and node_modules remain
    internally consistent on the previously verified SDK 58.0.x pin set. Dependency
    alignment is deferred to a separate controlled phase after CRUD implementation.
    Do not treat 19/20 as 20/20 and do not suppress the failing check.
- Phase 7 completed: Dashboard, list polish, PDF reports, haptics and demo readiness.
- Phase 8A implemented: educational local demo login and logout
  (in-memory session; no cloud auth; no backend auth; no persistent session;
  no SQLite remount on session change). Corrective Phase 8A.2 hardening in progress
  (logout dialog guard, stale validation error clearing, demo-account discoverability).
  Final manual device verification is not marked completed.

Next milestone:
Phase 8B - Fault-record CRUD (update/delete) for rubric completion, after Login commit approval.