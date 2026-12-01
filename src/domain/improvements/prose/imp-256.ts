/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-256, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_256: ImprovementProse = {
  summary: 'Adds `speciesAdminWrites.test.tsx` (7 cases) against the mounted store on the memory adapter. Removal refuses a species that still owns records and names the count (`Only empty species can be fully removed (Goat still has 1 record).`), refuses to take the last profile, removes an empty species while switching the active species and route back home with `Rabbit removed from configured species.`, and reports a refused delete without dropping the profile. Migration moves only the chosen animals — the third animal stays — reports `Moved 2 animals to Sheep.`, returns null and writes nothing when asked to move no animals outside a whole-species migration, and on a refused snapshot write returns null, reports `Could not migrate stock to Sheep: …` and leaves every animal where it was. `useWorkspaceStore.ts` goes 46.69% to 48.83% statements (1,255 covered, 1,315 dark), 35.76% branches, 41.16% functions, 50.42% lines, and hooks rise to 60.81/46.73/54.19/62.17, so the hooks floors move to 59/45/53/61. Totals are 72.62/62.12/63.69/74.43 over 1,754 tests in 200 files. The store half of this slice is the guard order and the follow-up: the record count is checked before the last-profile rule, a permitted removal takes a safety snapshot and clears a pinned landing species, and migration takes the same snapshot before delegating the rewrite to `domain/speciesMigration`.',
  userIntent: 'Removing a species profile or moving animals between species rewrites which profile every animal belongs to. The dangerous cases — a species that still holds records, the last species left — have to be refused before anything is written, and the breeder has to be moved off a screen whose species just disappeared.',
  restorePlaybook: [
    'The record-count refusal runs before the last-profile rule, so a single-species barn with animals is told about the records, not the count of profiles; assert the order if either message is ever reworded.',
    'Removal only moves the active species and route when the removed profile was the one open; a test that removes a different species should assert those stay untouched.',
    'Migration returns null rather than throwing on a refused write, so the caller keeps its dialog; assert both the null and the untouched animals.',
  ],
};
