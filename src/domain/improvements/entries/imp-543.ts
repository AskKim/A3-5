/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The rest of the genetics answers are now tested: which parent each half-filled
 * allele came from, what the Breeder Lab promises a pairing throws (odds, sex splits, lethal and
 * sensory alerts), and the sandbox's health warnings.
 * PART 2 — FOR AI / DEVELOPERS: IMP-543, the provenance-remainder and pairing-simulation suites.
 */

import type { ImprovementEntry } from '../types';

export const IMP_543: ImprovementEntry = {
  id: 'IMP-543',
  claimToken: '211367a2-fdbc-4da9-bf28-f8ef2a336568',
  title: 'Every Half-Filled Allele And Every Predicted Litter Is Proven',
  category: 'species-ux',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/domain/geneticsEngine.ts',
    'src/domain/__tests__/geneticsEngineProvenanceAutosomal.test.ts',
    'src/domain/__tests__/geneticsEnginePairingSimulation.test.ts',
    'docs/plans/handoff-coverage-connectivity-pwa.yaml',
    'src/domain/improvements/claims/IMP-543.json',
    'src/domain/improvements/entries/imp-543.ts',
    'src/domain/improvements/prose/imp-543.ts',
    'IMPROVEMENTS.md',
    'PROMPT_CHANGES.md',
    'EXTRACTION_INVENTORY.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/geneticsEngine.ts',
      requiredSubstrings: [
        'export function analyzeAlleleProvenance',
        'export function simulatePairingGenetics',
        'export function evaluateSingleGenotypeSandbox',
      ],
    },
    {
      filePath: 'src/domain/__tests__/geneticsEngineProvenanceAutosomal.test.ts',
      requiredSubstrings: [
        'credits a lone allele to a homozygous sire',
        'proves the other slot from a son when the dam cannot explain it',
        'flags a son-proven X allele the recorded genotype did not have',
      ],
    },
    {
      filePath: 'src/domain/__tests__/geneticsEnginePairingSimulation.test.ts',
      requiredSubstrings: [
        'splits the red locus by sex and doubles the shared genotype',
        'names the parent that has not had the locus entered instead of simulating it',
        'flags a Charlie × Charlie pairing as a megacolon risk',
      ],
    },
  ],
};
