SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Unused imports lean-out — 2026-12-26

**Base:** `AskKim/A3-5` `main` `2cc7a80dd` (remote `refs/heads/main` matched it).
**Scope:** every `src/**/*.ts` and `src/**/*.tsx` import binding with no use in its file. Side-effect imports are unchanged. No file outside `src/` changed code. No `src/engine` file and no `packages/engine` file was edited.
**Method:** `npx tsc --noEmit --noUnusedLocals --pretty false` listed every unused local, and only diagnostics inside an import declaration were kept (`TS6133`, `TS6196`, `TS6192`). Each touched line is an import line. Nothing was renamed, moved or reformatted outside those lines.

## Result

**29 files touched, 131 unused import bindings removed** (118 individually flagged value/type bindings, 13 in five fully unused declarations).

| File | Imports removed |
| --- | ---: |
| `src/app/ModuleHider.ts` | 1 |
| `src/app/__tests__/adminWorkflowsCatalog.test.ts` | 1 |
| `src/app/__tests__/pedigreeAppWiringRefusals.test.ts` | 2 |
| `src/app/pedigreeCalendarClient.ts` | 2 |
| `src/app/ports/__tests__/incomingFilePort.test.ts` | 1 |
| `src/app/ports/__tests__/remindersPort.test.ts` | 3 |
| `src/app/ports/reminders.tsx` | 1 |
| `src/components/AnimalEditorModal.tsx` | 71 |
| `src/components/HerdScreen.tsx` | 7 |
| `src/components/__tests__/bootLogPanel.render.test.tsx` | 1 |
| `src/components/__tests__/evansXmlEntry.render.test.tsx` | 1 |
| `src/components/__tests__/externalImporterPanel.deep.render.test.tsx` | 2 |
| `src/components/__tests__/importExportHubBackupRestore.render.test.tsx` | 6 |
| `src/components/__tests__/offlineBanner.render.test.tsx` | 1 |
| `src/components/__tests__/pairingEditFlow.render.test.tsx` | 1 |
| `src/components/__tests__/simulateErrorsPage.render.test.tsx` | 1 |
| `src/components/__tests__/storageFullFirstRunWire.render.test.tsx` | 1 |
| `src/components/__tests__/storageStressPage.refusals.test.tsx` | 1 |
| `src/components/__tests__/welcomeBack.render.test.tsx` | 1 |
| `src/components/breeding/useBreedingBindings.tsx` | 1 |
| `src/components/settings-sync/useSettingsSyncBindings.tsx` | 3 |
| `src/domain/__tests__/ddRestore1.test.ts` | 1 |
| `src/domain/__tests__/gateScriptsFailClosed.test.ts` | 1 |
| `src/domain/deviceCapability.ts` | 13 |
| `src/hooks/__tests__/calendarImportTaskDedupe.test.ts` | 1 |
| `src/hooks/workspaceStore/useBreeding.ts` | 1 |
| `src/storage/__tests__/opfsStorage.test.ts` | 3 |
| `src/storage/__tests__/pwaUpdateRemainder.test.ts` | 1 |
| `src/storage/webSqliteAdapter.ts` | 1 |

## Proof

- `npx tsc --noEmit` exit 0.
- `npx tsc --noEmit --noUnusedLocals --pretty false` leaves 0 unused-import diagnostics in `src/` (the remaining 325 `src/` diagnostics are unused locals, parameters and exports outside imports).
- `npx vitest run` on the 19 touched test files plus the 2 architecture tests: 21 files, 256 tests passed. The two architecture tests first failed only because the `packages/engine` submodule was not checked out; after `git submodule update --init packages/engine` they pass. No file in `packages/engine` was edited.
- `npx tsx scripts/run-gates.ts` (`verify:gates`): PASS, every gate green.
- `bun run build`: exit 0, precache 121 entries / 4682.75 KiB.
- `verify:chunks`: PASS — 107 chunks, 575 static edges, 0 cycles, largest code chunk 367 KiB (ceiling 373 KiB), precache 121 entries / 4685 KiB (ceiling 133 entries / 4686 KiB), boot 18 chunks / 1216 KiB (ceiling 29 chunks / 1216 KiB).
