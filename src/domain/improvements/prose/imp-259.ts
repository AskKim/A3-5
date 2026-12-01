/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-259, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_259: ImprovementProse = {
  summary: 'Adds `diagnosticsAndCleanupWrites.test.tsx` (18 cases) against the mounted store on the memory adapter. Health repair answers a clean scan without writing, then repairs a damaged snapshot seeded after boot — a negative weight and a missing sire ID — through a safety snapshot, reporting two fixes and reloading the repaired animals; a refused write reports `Could not repair database health: …` and rethrows so the caller sees it. Connection reset is covered through the `initialize` fallback and the adapter reset hook, plus a failed reset that reports without throwing. The cache purge runs with no backup and keeps the herd, with a mocked recovery ZIP that downloads `pedigree-recovery-backup-….zip` and rebuilds a clean database, and with a failed ZIP build that still purges and reports no retained backup. Species writes cover a predefined seed, a failed seed, an empty testing delete, deleting a seeded herd while clearing a selection it removed, a failed delete, clearing every record while keeping the species, restoring factory defaults across every preset with the route back home, and a failed factory reset with the barn intact. `useWorkspaceStore.ts` now measures 53.85% statements (1,384 covered, 1,186 dark), 38.56% branches, 44.17% functions and 55.84% lines, up from 48.83/35.76/41.16/50.42 on the pre-rebase base, and hooks rise to 64.05/48.46/55.93/65.69, so the hooks floors move to 63/47/55/64. Totals are 72.87/62.21/63.82/74.70 over 1,773 tests in 201 files. The upstream storage refactor landed mid-slice and moved the surrounding lines, so these are the post-rebase measurements. Two behaviours worth knowing: the health check is destructive only through `repairWorkspaceDataHealth`, so the fixture has to be damaged *after* boot or the deferred startup auto-repair consumes it, and `buildSampleDataForSpecies` synthesises a herd for any species name, so the store\'s “No predefined testing dataset” guard never runs.',
  userIntent: 'The repair, reconnect and cache-purge buttons are what a breeder presses when the database looks wrong, and the sample-herd and wipe buttons are what they press when the data is wrong. Each one runs unattended against their only copy of the records, so every receipt has to say what was fixed, rebuilt or deleted instead of leaving them to guess.',
  restorePlaybook: [
    'The memory adapter\'s `seed`/`read`/`writes` helpers are declared on its interface but never implemented by the proxy it returns; seed through `replaceSnapshot` and read the rendered snapshot after `act`, or the test dies on `is not a function`.',
    'Damage the health fixture after boot: the deferred startup auto-repair already fixes repairable issues, so the test seeds a damaged snapshot into the adapter and pulls it in with `resetDatabaseConnection` before calling the repair.',
    'The pre-recovery ZIP builder needs OPFS and a Worker, so it is mocked; the download is mocked too, and the failed-build test asserts the purge still ran without a retained backup.',
  ],
};
