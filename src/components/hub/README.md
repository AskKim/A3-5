# `src/components/hub/` — Import / Export Hub Parts

The section, card and action units split out of `src/components/ImportExportHubScreen.tsx`
(IMP-572). The screen keeps its public props and export name; callers do not change. Behaviour,
wording, ids and test selectors stay the same.

## What this module owns

The `importExport` module owns every screen, button and line of text in this folder: the hub's
page header with its quick route controls, telemetry strip and section jump bar; the System Backup
section and its backup card, optional encryption, full-system ZIP backups and OPFS vault card; the
Tidy step beside the Backup buttons; the Imports section with the native Merge/Restore/Replace
doors, the check dry-run panel, the external format importers, the paper OCR scanner and the
calendar (`.ICS`) review entry; the Sync and multi-device section with pairing, passphrase and
folder sync controls; and the restore result card and plain backup sentences the keeper reads.

## Data owner

The host owns the data, not a plugin. No file here opens storage or imports `sql.js`. The hub's
route hands the screen a `ImportExportHubStore` `Pick` of `useWorkspaceStore()` built by the seam
`src/components/importExportHubStoreProps.ts`, and the action hooks here (`useHubBackupActions.ts`,
`useHubImportActions.ts`, `useHubDirectorySync.ts`, `useHubImportUnits.ts`) receive those bindings
and return the screen's handlers. The mounted panels keep the module that owns them: `reports`
owns `PrintableReportsButton.tsx`; `csv-importer` with `herdboss` and `evans` owns the shared
external importer panel; `ocr-parser` owns the paper OCR scanner; `ics-calendar` owns the calendar
file card; `p2p-sync` and `cloud-sync` own `HubSyncPanel.tsx`; `csv-exporter` owns the exporters
section; and `youth-4h-books`, `youth-ffa-books` and `binder-export` gate their own lines.

## Module flag

The `importExport` module flag (`MODULE_STATUS.importExport` in `src/app/moduleHiderIds.ts`) hides
the Import / Export Hub route and every screen in this folder. It is `active` in the keeper build.
Each mounted panel above also follows its own module flag, and the build stubs that panel out while
its flag is off.

## Hub screens and cards

| File | Owns |
| --- | --- |
| `HubHeader.tsx` | The page header, quick route controls, live telemetry strip and the workspace section jump bar, including the `reports` module's door. |
| `HubBackupPanel.tsx` | The System Backup section: the backup card, optional encryption, the redundant full-system ZIP backups and the OPFS vault card. |
| `HubBackupSafeDrill.tsx` | The "Test This Backup Safely" read-only drill: opens a picked backup file in memory, checks it and counts its records without writing to the workspace. |
| `HubImportsPanel.tsx` | The Imports section: the banner, native system imports with the encrypted-archive prompt and dry-run inspector, the external format importers, the paper OCR scanner and the calendar entry. |
| `HubImportsHeader.tsx` | The Imports banner with its title, refusal alert, feedback line and backup notice. |
| `HubNativeRestoreSection.tsx` | The 2A native restore card: Merge/Restore/Replace doors, CSV import, draft and passphrase prompt. |
| `HubRestoreInspectionPanel.tsx` | The backup check dry-run panel: counts, warnings, replace/merge effects and the confirm buttons. |
| `HubExternalImportsSection.tsx` | The 2B external-platform importers and the paper/PDF OCR scanner, with the own-export notice. |
| `HubCalendarImportSection.tsx` | The 2C calendar file import card with its review button. |
| `HubSyncPanel.tsx` | The sync and multi-device unit: pairing and provider controls, passphrase options, folder sync and the cloud circuit-breaker warning; owned by `p2p-sync` and `cloud-sync`. |
| `TidyPanel.tsx` | The Tidy step beside the Backup buttons: what it removes and keeps, the Confirm tidy agree group, status and error feedback, and the four-month Tidy app data chore. |
| `RestoreResultCard.tsx` | The restore result card: the summary lines a restore returned, kept on their own so the words do not depend on the import panel staying drawn. |
| `PrintableReportsButton.tsx` | The `Printable Reports` door, re-exported from `@askkim/pwa-import-export`; owned by the `reports` module. |

## Action units and shared helpers

| File | Owns |
| --- | --- |
| `useHubBackupActions.ts` | The backup and restore action group: timestamped full backup, database-only, complete and photos-only zips, the SQLite dump, archive upload, decrypt-and-inspect dry run, pending-restore commit and SQLite upload. |
| `hubBackupActionTypes.ts` | The parameter contract shared by the hub backup and restore action units. |
| `hubBackupArchiveActions.ts` | Complete and photos-only ZIP export handlers for the hub. |
| `hubBackupExportSnapshot.ts` | Cold-store and sample-data preparation shared by the hub backup export handlers. |
| `hubBackupImportActions.ts` | Archive, SQLite and encrypted-backup restore handlers for the hub. |
| `hubBackupJsonActions.ts` | JSON, SQLite and CSV export handlers for the hub. |
| `hubBackupMessages.ts` | Plain sentences and byte sniffing shared by the hub backup and restore action units. |
| `useHubImportActions.ts` | The import, sync and exporter action group: delta file uploads, the resumable directory sync, the directory sync entry point and the exporter runner. |
| `useHubDirectorySync.ts` | The folder sync handlers: the resumable directory sync, the picked-folder sync, and their pause and resume cards. |
| `useHubImportUnits.ts` | The two small import-hub handlers kept together: the delta sync file upload and the optional exporter runner. |
| `hubImportActionsTypes.ts` | The parameter type for the hub import, sync and exporter action group. |
| `hubDirectorySyncTypes.ts` | The parameter type for the folder sync handlers. |
| `hubClasses.ts` | The Tailwind class strings shared by the Import / Export Hub screen files. |
| `hubImportsClasses.ts` | The shared class strings the imports cards use so every title and stat card matches. |
| `hubImportsTypes.ts` | The shared types for the Imports panel and the backup restore locks it reads. |
| `backupSentences.ts` | The two sentences a keeper reads when a backup cannot be read, or a backup that read fine could not be restored. |
| `backupSavedSentence.ts` | The one sentence the hub says after a complete archive is saved: animals, photo files and size, with binder files named only when the build can make them. |
| `transferPreviewSentence.ts` | The one sentence a keeper reads on a single-animal transfer preview. |
