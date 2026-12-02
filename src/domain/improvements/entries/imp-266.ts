/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Collapse Ten Species-Switch Reset Effects Into One Hook.
 * PART 2 — FOR AI / DEVELOPERS: IMP-266, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-266.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_266: ImprovementEntry = {
  id: 'IMP-266',
  title: 'Collapse Ten Species-Switch Reset Effects Into One Hook',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-29',
  status: 'active',
  files: [
    'src/utils/useSpeciesReset.ts',
    'src/components/BenchScreen.tsx',
    'src/components/FacilityPenBoard.tsx',
    'src/components/CoatExplorerSandbox.tsx',
    'src/components/GrowthAndSurvivalLab.tsx',
    'src/components/FeedLedgerScreen.tsx',
    'src/components/BreedingScreen.tsx',
    'src/components/PairingComparisonMatrix.tsx',
    'src/components/HerdScreen.tsx',
    'src/components/SpeciesDashboardScreen.tsx',
    'scripts/chunk-budget.json',
    'EXTRACTION_INVENTORY.md',
    'MODULES.md',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
    'docs/code-spaghetti-audit.md',
  ],
  invariants: [
    {
      filePath: 'src/utils/useSpeciesReset.ts',
      requiredSubstrings: ['export function useSpeciesReset', 'resetRef.current = reset', '[speciesName]'],
      forbiddenSubstrings: ['[speciesName, reset]'],
      rationale:
        'The ref is why no caller needs a suppression: listing `reset` instead would re-run the reset on every render.',
    },
    {
      filePath: 'src/components/GrowthAndSurvivalLab.tsx',
      requiredSubstrings: ['useSpeciesReset('],
      forbiddenSubstrings: ['eslint-disable-line react-hooks/exhaustive-deps'],
      rationale: 'The suppressed-dependency reset is the bug this hook removed; a re-added disable is a regression.',
    },
  ],
};
