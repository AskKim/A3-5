SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Findings — exportable test-data shelf, row D1 (2026-12-21)

**Last-Edited Timestamp:** 2026-12-21
**Row:** `AskKim/staging` `plans/workorder-test-signals-and-fixtures.yaml` row D1 — "the exportable
test-data shelf. An idle agent may generate test data only when each set exports and re-imports
cleanly, and no generated set is ever left in the tree. Acceptance: a set is proven by exporting it,
re-importing it into an empty workspace, and a clean `git status` after the run."
**Base:** `AskKim/A3-5` `origin/main` `942a49d16`. No app code, gate, rule, prompt, workflow or
deploy file changed. No new dependency.

## PART 1 — FOR HUMANS

I made one small test data set, loaded it into an empty workspace through the app's own save
actions, exported it with the app's own full JSON backup exporter, then loaded that export into a
second, empty workspace with the app's own replace-import action. The export re-imported cleanly:
4 animals and 1 task arrived with every field I checked. Nothing was hand-edited in the export.

### The set's shape

Four invented rabbits and one care task. Fake names and fake tags only.

| Name | Species | Sex | Breed | Date of birth | Tag |
| --- | --- | --- | --- | --- | --- |
| Pip | Rabbit | Female | Mini Rex | 2025-03-14 | SP-101 |
| Bramble | Rabbit | Male | Mini Rex | 2024-11-02 | SP-102 |
| Clover | Rabbit | Female | Holland Lop | 2025-06-21 | SP-103 |
| Fern | Rabbit | Female | New Zealand Red | 2025-01-09 | SP-104 |

One task, linked to Clover: title `Nail trim check: Clover`, category `Care`, priority `Normal`,
due `2026-12-28`, species `Rabbit`, incomplete.

### Exact steps I ran

1. Installed dependencies from the lockfile (`npm ci --ignore-scripts`).
2. Wrote one throwaway Vitest probe (outside the landed change, deleted after the run). It built
   an empty workspace with the app's `buildEmptyShellSnapshot()` and booted the real
   `useWorkspaceStore` on the in-memory `StorageAdapter` the hooks tests already use.
3. In that workspace it called the real store actions `saveAnimal` (4 times, one per row above) and
   `saveTask` (once, linked to Clover), the same actions the Add Animal form and the task form call.
   The store gave all four animals UUIDs and a first revision.
4. Exported with `generateWorkspaceBackupJsonChunks` (the same exporter the Backup screen's
   "Download full JSON backup" button streams to disk), joined the chunks and wrote the file to
   `out/shelf-proof/pedigree-full-backup-test-data.json`.
5. Opened a second, brand-new empty workspace (`buildEmptyShellSnapshot()`, zero animals, zero
   tasks) and called the real store action `importJsonBackup(exportJson, 'replace')` — the same
   action the Import / Export screen's "Restore / Replace (.JSON)" path calls, including the app's
   `parseWorkspaceBackupJsonWithStamp` reader and `installImportedSnapshot` replace installer.
6. Checked the restored snapshot and the stored rows, then re-exported the restored workspace and
   compared the keeper fields with the first export.
7. Deleted the probe and the whole `out/shelf-proof/` folder, then checked `git status` (only this
   page is new).

### The export produced

- File: `out/shelf-proof/pedigree-full-backup-test-data.json` (deleted before this report)
- Size: 21,672 bytes
- SHA-256: `afae6b71206f77654f73962e2777928c9d7ee269d72731bca5a1683e391f3d7e`
- Header: `format: pedigree-backup`, `package: Pedigree`, `version: 5`, `_schemaVersion: 6`,
  `workspaceSummary` counts `animals: 4`, `tasks: 1`, `speciesProfiles: 11`
- Top-level keys: `format`, `package`, `version`, `_schemaVersion`, `exportedAtIsoUtc`,
  `exportedAtLocal`, `workspaceSummary`, `settings`, `speciesProfiles`, `animals`, `animalPhotos`,
  `cages`, `breedings`, `tasks`, `careLogs`, `shows`, `feedBatches`, `feedAllocations`,
  `ledgerEntries`, `processingLogs`, `youthProjectBooks`, `clientContacts`, `waitlistEntries`,
  `animalReservations`, `woolHarvests`, `mileageLogs`, `journalEntries`, `judgeClubs`,
  `judgeAssignments`, `judgeExpenses`

The export carries real export timestamps, so a second run gives the same fields and counts but a
different SHA-256.

### How the re-import was checked

- The replace import returned no error and left 4 animals and 1 task in the store snapshot.
- Each animal's `name`, `sex`, `breed`, `birthDateIso` and `species` matched the set exactly after
  restore; the task's `title`, `category`, `priority`, `dueDateIso`, `species`,
  `linkedAnimalName` and `linkedAnimalId` matched, and the linked animal id still pointed at
  Clover.
- The adapter's stored rows also held 4 animals and 1 task, not only the React snapshot.
- A second export of the restored workspace matched the original on all four animals' keeper
  fields and held the same one task.
- Re-import needed no hand edit.

## PART 2 — FOR AI / DEVELOPERS

- **Paths proven.** Seed and restore used the real store actions in
  `src/hooks/workspaceStore/useAnimalsCrud.ts` (`saveAnimal`) and
  `src/hooks/workspaceStore/useBreedingAndTasks.ts` (`saveTask`); export used
  `generateWorkspaceBackupJsonChunks` in `src/domain/syncAndExports.ts` (the streamed full JSON
  backup the Backup screen calls in `src/components/hub/useHubBackupActions.ts`); import used
  `importJsonBackup(jsonText, 'replace')` in
  `src/hooks/workspaceStore/collectionBackupImportActions.ts`, which runs
  `parseWorkspaceBackupJsonWithStamp` and `installImportedSnapshot` in
  `src/hooks/workspaceStore/backupImportController.ts`.
- **Empty workspace.** `buildEmptyShellSnapshot()` in `src/domain/models/helpers.ts` (fallback
  settings, preset species, no records), wrapped in the hooks test in-memory `StorageAdapter`
  (`src/hooks/__tests__/support/memoryStorageAdapter.ts`).
- **Running the probe.** A temporary file `src/hooks/__tests__/zzShelfProofProbe.test.tsx` ran with
  `npx vitest run src/hooks/__tests__/zzShelfProofProbe.test.tsx --reporter=verbose` — 1 test
  passed in 126 ms. The file and `out/shelf-proof/` were then deleted; no helper script, fixture
  or sample data was added under `src/`, `public/` or the repo tree.
- **Not exercised.** The browser UI path (IndexedDB adapter, actual download and file-picker click)
  and the `.zip` archive export/import path were not run for this row; the same exporter and the
  same JSON replace importer were exercised at the store level instead.
- **No change to:** keeper screens, `src/main.tsx`, `src/App.tsx`, `index.html`,
  `prompts/master_system_prompt.md`, `release`, deploy or release workflows, gates, floors,
  allowlists, boot locks, bundle budgets or `package.json`.

## Proposal — a permanent home for test-data sets (owner decision, not built)

No permanent home was built. Three options for the owner:

1. **Dev-only generator tool (no shipped code).** A script under `scripts/` next to
   `generate-tier-sample-sets.ts` that writes small sets to a folder outside the tree (or to
   `AskKim/staging` `staging/`), each one produced by the app's exporter and proven by a
   `replace` import into an empty workspace before it is written. Costs nothing in boot or the
   bundle; needs no screen.
2. **Downloadable shelf in `AskKim/staging` or `AskKim/buffy`.** Small JSON exports hosted beside
   the plans, like the existing tier sample sets, with a short README. The app already imports
   them through Restore / Replace; no app change is needed.
3. **Admin dock card.** A small Admin "Test data" card that lists and loads a set. This is the most
   visible to the owner but adds shipped UI and a keeper-facing surface, so it needs its own gate
   and budget review.

Recommendation: option 1 first (cheapest, stays out of the shipped app), with option 2 if the
owner wants sets available on a phone without a local repo.
