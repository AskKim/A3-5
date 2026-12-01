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
};
