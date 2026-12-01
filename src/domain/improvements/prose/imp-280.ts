/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-280, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_280: ImprovementProse = {
  summary: 'Q7 slice 7: `src/hooks/workspaceStore/useBreedingAndTasks.ts` takes the shared ports, the render snapshot, the active species, the adapter ref and the entity CRUD ports, builds the `BreedingAdapter` facade, calls `useBreeding` and returns its five cascade actions plus `saveTask` and `downloadOfflineIcsForTasks`. `saveTaskAction` keeps the new-chore calendar hand-off inside `entityCrudController`\'s `afterSave` (Google Calendar when online and configured, otherwise the `.ICS` download with its offline fallback copy), and `downloadOfflineIcsForTasksAction` keeps the export path shared by the calendar screen and the task lists; both are plain functions over a six-method `BreedingStoragePort`, covered 7/7 by `breedingAndTasks.test.ts` (queued Google hand-off, `.ICS` download, existing chore untouched, disabled auto-add, missing snapshot, undated chores refused, event count and fallback prefix). `useWorkspaceStore.ts` 5,721 → 5,575 lines and the function 5,290 → 5,150; key set unchanged (`verify:contract` PASS). Measured: 112 chunks / 640 static edges / 25 cycles, largest 355 KiB, precache 142 / 6,428 KiB, registry data 808 KiB against the 830 KiB allowance, boot 31 chunks / 1,196 KiB — `largestChunkKiB` 354 → 355, `precacheKiB` 6,427 → 6,428 and `boot.maxKiB` 1,195 → 1,196 are the measured cost of the slice module, which the store imports eagerly, not prose.',
  userIntent: 'The breeding section of the store hook still wired the six-method breeding adapter by hand, called `useBreeding`, and carried the task save with its calendar hand-off, so the one place a new chore is offered to Google Calendar was only reachable through a mounted store.',
  restorePlaybook: [
    'A new chore with a due date is offered to the calendar only when `autoAddNewTasks` and `includeManualTasks` are both on: Google Calendar queues a confirmation when online, everything else downloads the `.ICS` with the offline fallback copy.',
    'Breeding cascades stay in `useBreeding`; this slice only supplies the adapter facade, the species and the pending-calendar setter, so a cascade change belongs there, not here.',
    '`downloadOfflineIcsForTasks` is shared with the calendar screen: keep it one function and keep its `cancelled` branch silent apart from the cancel notice.',
  ],
};
