/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The twenty-line empty-animal literal is gone from the breeding screen, the HerdBoss importer and the breeding hook: each asks one factory for the defaults and passes only what it knows.
 * PART 2 — FOR AI / DEVELOPERS: IMP-460, allocated from `claims/IMP-460.json` (claimToken below).
 *
 * `createEmptyAnimal(overrides)` in `src/domain/models.ts` fills every defaulted `Animal` field (blank strings, `weightGrams: 0`, empty `genotype`, `status: 'Active'`, blank timestamps) and spreads the caller's overrides last, so status, `archived`, `needsAttention`, notes and timestamps still win. The two quick-sire/quick-dam placeholders in `BreedingScreen`, the synthesized HerdBoss ancestor and the breeding hook's quick-added parent all use it. Optional fields (`archived`, `needsAttention`, `_rev`) are only present when a caller sets them, exactly as the hand-written literals did.
 */
import type { ImprovementEntry } from '../types';

export const IMP_460: ImprovementEntry = {
  id: 'IMP-460',
  claimToken: '8f24d06e-89e4-4e86-897b-99a44de40210',
  title: "One Factory Fills An Empty Animal",
  category: 'species-ux',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/domain/models.ts',
    'src/components/BreedingScreen.tsx',
    'src/domain/importers/herdBossImporter.ts',
    'src/hooks/workspaceStore/useBreeding.ts',
    'src/domain/__tests__/createEmptyAnimal.test.ts',
    'src/domain/improvements/entries/imp-460.ts',
    'src/domain/improvements/prose/imp-460.ts',
    'src/domain/improvements/claims/IMP-460.json',
  ],
  invariants: [
    {
      filePath: 'src/domain/models.ts',
      requiredSubstrings: ["export function createEmptyAnimal", "...overrides"],
      rationale:
        "The overrides must stay spread last; a default placed after them would silently override the caller and change what the importer and hook write.",
    },
  ],
};
