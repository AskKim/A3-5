/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-254, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_254: ImprovementProse = {
  summary: 'Adds `taskAndCareLogWrites.test.tsx` (10 cases) against the mounted store on the memory adapter, with the outbox on fake IndexedDB. Completion ticks a chore off and bumps its revision, unticks a completed one, and on a refused write returns false, reports `Could not update task completion: …` and leaves the chore untouched. Rescheduling trims the dates it is given, clears a blank start date while keeping the previous due date, bumps the revision and refuses to lose the old due date when the caller sends an empty one; deleting a chore removes only that row. Care-log writes cover a weight check that carries a leg: the log is stored and the animal picks up the new weight and an extra leg in the same mutation, the message is `Weight Check logged.`; an entry for an animal that is no longer in the barn still stores the log and touches no animal; a refused write returns false, keeps the log out of the snapshot and reports it; and deleting a care log leaves the animal weight alone. `useWorkspaceStore.ts` goes 44.74% to 45.60% statements (1,172 covered, 1,398 dark), 33.45% branches, 38.72% functions, 47.10% lines, and hooks rise to 58.72/45.30/52.77/60.01, so the hooks floors move to 57/44/51/59. Totals are 72.45/62.04/63.56/74.26 over 1,740 tests in 198 files. Two findings worth keeping: the memory adapter routes `save*` through a Proxy, so `vi.spyOn(adapter, \'saveTask\')` throws because the property is not on the object — assign a throwing function and restore it instead; and a thrown error whose message contains "quota" is classified as a full device, so the failure fixture must use an unrelated message to reach the generic branch.',
  userIntent: 'The daily loop is ticking chores off, moving them to another day and writing care history. A care entry that carries a weight or a leg updates the animal in the same write, so a half-finished save would leave the chore list, the log and the animal disagreeing.',
  restorePlaybook: [
    'The memory adapter proxies unknown methods, so methods it does not define (including `saveTask` and `saveCareLog`) are not own properties and `vi.spyOn` refuses them; assign a throwing function and put the original back afterwards.',
    'Failure messages run through quota and memory classification: an error whose text mentions quota becomes the full-device message, so use an unrelated message when the test is about the generic branch.',
    'A care log with a weight or a leg writes the animal in the same mutation; assert both records, because a check that only reads the log would pass on a half-completed save.',
  ],
};
