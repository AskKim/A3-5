SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — new-keeper copy and layout fixes (NEW-KEEPER-WALK-12-17-1), 2026-12-21

**Last-Edited Timestamp:** 2026-12-21
**Job:** `NEW-KEEPER-WALK-12-17-1`, new-keeper copy and layout fixes from `AskKim/buffy` `agent/archive/findings/NEW_KEEPER_FIRST_TEN_MINUTES_2026-12-17.md`, opened under the pre-tag waiver.
**Work-order lines:** `AskKim/staging` `plans/pretag-waiver-2026-12-21.md` line 24 (row 6 open, copy only); `AskKim/staging` `plans/workorder-after-tag-tidy.yaml` line 59 (the `NEW-KEEPER-WALK-12-17-1` row and constraints).
**Base:** fresh `origin/main` `e529b9dd9`.
**Chat / branch:** Freebuff chat `freebuff/e94068b7902311c0b27aa7cc`.

## PART 1 — FOR HUMANS

All changes are copy and small layout fixes only. No route, data path, stored status value, gate, ceiling, bundle budget, prompt or live repo changed.

### What changed

- **Starter file notice** (`src/components/external-importer/useExternalImporterBindings.tsx`): now says the browser saved the file in the Downloads folder, with all 15 columns and the real-example-animals warning. The preview warning and all-15-columns wording from `FIRST-IMPORT-COPY-1` are unchanged.
- **Importer names** (`ExternalImporterHeader.tsx`, `ArchiveStagingSection.tsx`, `src/domain/importers/csvPedigreeImporter.ts`, `src/domain/importers/herdBossSecondaryAndPhotos.ts`, `src/components/ExternalImporterPanel.tsx`): `External Platform Importer` is now `Import from a file`; `Spreadsheet & JSON Pedigree Importer` is now `Spreadsheet or backup file`; the upload button says `Choose files to import`; receipt uses the plain reader name and `Close receipt`.
- **Preview and receipt words** (`ImportPreviewSection.tsx`, `ImportCommitSection.tsx`): `Weights & Care Logs` is `Weights and care`; `Matched Photos` is `Photos matched`; `None in ZIP` is `No photos in this file`; `Isolated Species Detected` is `Species in this file`; `Inspect ... & detected columns` is `View file details and column names`; `Copy QA Schema Report` is `Copy file details`.
- **Add, record, weigh and print** (`AnimalEditorModal.tsx`, `herd/AnimalEditorSections.tsx`, `animalEditor/AnimalEditorPhotoSection.tsx`, `WeightUnitSelect.tsx`, `herd/AnimalProfileView.tsx`, `herd/HerdCareJournal.tsx`, `print-preview/PreviewToolbar.tsx`, `print-preview/PedigreeStylePanel.tsx`): plain optional-details and parent text; `Needs review`; plain weight unit labels (`lb + oz (10.5)` and `lb + oz (7#6)`); `+ Choose photos`; `Print or save PDF`; `Birth Certificate`; `Parents and Offspring`; `Kits recorded`; no second `0 legs` line when zero; `Log weight or care`; plain short-note and details labels; `Include primary photo`; `Pounds & ounces (10.04)`.
- **Breeding and kindling** (`breeding/PairingLoggerSection.tsx`, `breeding/BreedingLedgerSection.tsx`, `breeding/LitterOutcomeModal.tsx`, `breeding/KindlingCsvImportCard.tsx`): plain pairing helper, `Or type a new name`, plain status labels, `Schedule N tasks`, `Record births / counts`, `Breeding certificate`; kindling date warning shows only after a change or save try; plain fostered-kits, pregnancy-scan, add-kits and `Save kindling outcome` words.
- **Home, Hub, backup and hints** (`HomeSpeciesScreen.tsx`, `hub/HubBackupPanel.tsx`, `UnifiedBackupVaultPanel.tsx`, `domain/backupArchive.ts`, `domain/encryptedExport.ts`, `app/pedigreeAppWiring.ts`): `Species (N)`, `Export calendar (.ICS) (N)`, `Save a backup`, `Remind me in 24 hours`, `Open Import / Export`; plain passphrase and local-backup sentences; `Sync folder for extra backups`; every ZIP README and restore hint now says `Backup, Sync, Install & Shortcuts`.
- **More below pill** (`DialogShell.tsx`): the current component already places the cue outside the scrolling body, so it adds its own row and does not overlap the form. No change was needed.
- **Already fixed on main and left alone:** starter button placement, `Herd Review` header, Task/Herd/Buck/Doe words, lifecycle heading, mapping labels, and the plain Merge/Restore sentences from `FIRST-IMPORT-COPY-1`.

### Checks

- Focused suites: import 8 files / 118 tests; add/record/weigh/print 12 files / 278 tests; breeding 4 files / 66 tests; Home/Hub/backup 12 files / 229 tests; extra help and dialog checks 2 files / 20 tests. All passed.
- `npx tsc --noEmit`: PASS.
- `npm run knowledge:write`: PASS.
- `npm run verify:gates`: PASS.

### Not run

- No coverage run.
- No browser walk at 390 x 844 or 1280 x 900.
- No live deploy.
- No separate bundle-budget command was run by this row; no ceiling or budget was changed.

## PART 2 — FOR AI / DEVELOPERS

- Copy-only changes live in the component and domain files named above. Test expectations were updated in the matching render and domain test files.
- `src/App.tsx` was not touched because it is under the boot-entry lock; its backup banner still has `Save to Vault` and `Snooze 24h`. `src/domain/humanAttentionRegister.ts` still quotes those old labels in a note.
- Kindling date validation now starts hidden and appears after the keeper changes a field or tries to save.
- No new dependency, route, gate, test baseline entry or prompt change.
