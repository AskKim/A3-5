/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-427, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_427: ImprovementProse = {
  summary:
    '`scripts/chunk-cycle-allowlist.json` froze 18 circular chunk imports, with 119 chunks and 657 static edges at the last measurement. It now freezes none, at 117 chunks and 636 edges. The handoff\'s rule was to remove each cycle at the module import that created it rather than at the bundler, and every one of the 18 traced back to four imports. `offThreadWorkerClient` and `capturedIdeasStore` reached into the `storage/opfsTempStream` facade for helpers that live in `@engine/storage/opfsStream`; the facade is also where the domain UUID generator is wired, so that import dragged the engine stream module and `domain/models` into a chunk neither caller needed, and `storage-sqlite -> offThreadWorkerClient -> storage-sqlite` was the ring most keys sat on. Both now import the engine module directly. `domain/importers/conflictResolver` imported `isSampleTestingId` from the 3,000-line demo-data generator when the predicate has been in `models.ts` all along, which is the one-line fix that keeps the demo seed out of the production import path. The rest was ownership: the `sqlite*` helpers (`sqliteIdbPersistence`, `sqliteMutationHelpers`, `sqliteRowMappers`, `sqliteRowWriters`, `sqliteSchema`, `sqliteSnapshotReaders`) and `storage/storageAdapter.interface` joined `storage-sqlite`, while `domain/taskMaster`, `journal`, `judgeNotebook`, `mileageTaxLog`, `backupStatus` and `cloudAppFolderSync` joined `domain-foundations`. Every member is code those chunks already loaded, so the groupings moved zero bytes between boot and lazy: the normalizers `dataHealthCheck` calls are the same definitions, the task seeder is the same function, and the cloud-sync engine is still pure domain code. Measured on the same build, boot fell from 32 chunks / 1,265 KiB to 30 / 1,262, precache from 149 entries / 5,841 KiB to 147 / 5,832, and the largest code chunk held at 526 KiB; `--write-budget` recorded all of it so the ceilings came down with the graph. The storage, engine-storage and health-repair suites cover the touched modules. One test was already red on the branch and is fixed here: IMP-425 moved the IndexedDB advisory out of `index.html` into `public/boot/guard.js`, and `postImportHardening` still read the page for it. Re-measured on 2026-12-02 after the species-dashboard, dialog and animal-editor slices merged beside this entry: 120 chunks and 676 edges, which the invariant tokens now pin.',
  userIntent:
    'The owner queued the structural-debt handoff for after the v3 tag; this run picked it up and worked its first block.',
  restorePlaybook: [
    'To undo, restore the six module placements in `vite.config.ts` (the `storage-sqlite` and `domain-foundations` `test` patterns) and point `offThreadWorkerClient`, `capturedIdeasStore` and `conflictResolver` back at their previous imports; then run `npm run build` and `npm run verify:chunks -- --write-allowlist` to re-record whatever cycles that reintroduces.',
    'Keep the `storage/opfsTempStream` facade in place: it wires the domain UUID generator for the worker entry (`archiveAndImport.worker.ts`), which is why it still exists after the two callers moved.',
    'Re-record budgets only from a build: `npx tsx scripts/verify-chunk-graph.ts --write-budget`, never a hand edit, and never add an allowlist row to make a cycle pass.',
  ],
};
