/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-278, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_278: ImprovementProse = {
  summary: 'Q7 slice 5: `exportTimestampedSpeciesBackup` and `migrateAnimalsSpecies` move to `src/hooks/workspaceStore/useSpeciesBackupAndMigration.ts` behind one narrow `replaceSnapshot` port. The export still reads the rendered snapshot (not the ref) so the archive matches the screen, and the ZIP builder plus the migration engine keep their dynamic imports, so the boot chunk graph does not move. `useWorkspaceStore.ts` 6,030 → 5,943 lines and the function 5,592 → 5,511; key set unchanged (`verify:contract` PASS); `speciesBackupAndMigration.test.ts` 6/6 (unloaded workspace no-op, filename/hydrate/zip/download/record/toast order, empty-selection guard, full migration with safety snapshot and outbox delta, selection cleared only for moved animals, rejected write reported without a success toast). Ratchet R7: −590 function lines across slices 1–5. Measured after the merge with the per-part registry chunks: 112 chunks / 640 static edges / 25 cycles, largest 351 KiB, precache 142 / 6,425 KiB, registry data 797 KiB against the 830 KiB allowance, boot 31 chunks / 1,192 KiB — `largestChunkKiB` 350 → 351, `precacheKiB` 6,424 → 6,425 and `boot.maxKiB` 1,191 → 1,192 are the measured cost of one more eagerly loaded slice module, not prose.',
  userIntent: 'Downloading one species as a dated ZIP and moving animals to another species were the last two species-wide actions still inline in the 5,900-line store hook, so the only way to test either without a mounted React store was an end-to-end screen test.',
  restorePlaybook: [
    'Species export hydrates the rendered snapshot with its photos, builds the ZIP off-thread and downloads it; it must never write to the workspace.',
    'Migration is one queued task: safety snapshot, `migrateAnimalsToSpecies`, `replaceSnapshot`, snapshot-level outbox delta, then clear any selection that changed species, reload and toast.',
    'The ZIP builder and `speciesMigration` stay on dynamic imports; making either static changes the boot chunk graph.',
  ],
};
