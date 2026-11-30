/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The dead-export sweep is finished — every name nothing outside its module used
 * has stopped claiming to be public API.
 * PART 2 — FOR AI / DEVELOPERS: IMP-328. Registered through the generated `./index.ts`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_328: ImprovementEntry = {
  id: 'IMP-328',
  claimToken: 'e0ba5a52-cbbe-4c57-9361-fb3eeb202ccf',
  title: 'Dead-Export Sweep Finished: Every Unreachable Name Is Module-Private',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  userIntent:
    'The earlier slice only took the thirteen modules holding eight or more unreachable exports, which left 344 names in 141 modules still advertising themselves as shared API. Finish the measurement rather than leaving a curated third of it done.',
  summary:
    'Re-measured on the merged trunk and then finished the sweep. Of 2,732 exports in 298 modules, 587 names appear in no other file; 114 of those sit behind one of the 70 `export *` modules and stay exported because a barrel makes them reachable. The remaining 344 in 141 modules lost the `export` keyword only — 335 keyword removals landed (nine names shared a declaration line with another and went with it), and a follow-up scan confirms no name on the list is exported any more. `tsc --noEmit` is clean, so every removal was a declaration nothing imported; no value was deleted and no behaviour changed. The 57 modules that no test names at all remain untouched and still measured.',
  files: [
    'src/domain/backupVault.ts',
    'src/domain/carrierGenetics.ts',
    'src/domain/pairingMatrix.ts',
    'src/domain/improvements/entries/imp-328.ts',
    'src/domain/improvements/entries/README.md',
    'IMPROVEMENTS.md',
    'MODULES.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/pairingMatrix.ts',
      requiredSubstrings: ['const TOP_BOTTLENECK_LIMIT'],
      forbiddenSubstrings: ['export const TOP_BOTTLENECK_LIMIT'],
      rationale:
        'The limits are read inside the matrix builder only; exporting them invites a second source of truth for the same number.',
    },
    {
      filePath: 'src/domain/carrierGenetics.ts',
      requiredSubstrings: ['const SPECIES_CARRIER_TRAIT_PRESETS'],
      forbiddenSubstrings: ['export const SPECIES_CARRIER_TRAIT_PRESETS'],
      rationale:
        'A preset table is data this module owns; a public name would let callers mutate the shape of the disclosure feature from outside.',
    },
  ],
  restorePlaybook: [
    'Re-run the measurement before adding an `export`: a name is public API only when another module names it or a barrel re-exports it.',
    'Keep the declaration when removing the keyword; deleting the value needs separate evidence that nothing reads it.',
    'When a name really is needed outside again, export it in that change and add the consumer in the same commit so the measurement stays honest.',
  ],
};
