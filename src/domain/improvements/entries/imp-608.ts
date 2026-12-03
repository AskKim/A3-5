/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The breeding screen is a composition shell. Its pairing logger, genetics
 * column, sandbox panels, history ledger and litter outcome dialog now live in
 * `src/components/breeding/`, its state, handlers, locks and gates live in one bindings hook, and
 * the 2,391-line screen is 359 lines that mount them.
 * PART 2 — FOR AI / DEVELOPERS: IMP-608, the `BreedingScreen` slice of
 * `handoff-component-decomposition`. Every moved block is byte-verbatim; the equivalence harness
 * dumps 9 states from a worktree pinned at the pre-split tip and from the landed tree and compares them.
 * Allocated from `claims/IMP-608.json` (claimToken below). Registered through the generated
 * `./index.ts`; do not move this entry into a `registry-0N.ts` part file.
 */

import type { ImprovementEntry } from '../types';

export const IMP_608: ImprovementEntry = {
  id: 'IMP-608',
  claimToken: 'ae70efdc-1588-401b-b4be-c70c2932c864',
  title: 'The Breeding Screen Is A Composition Shell Over Named Panels',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-03',
  status: 'active',
  files: [
    'src/components/breeding/PairingLoggerSection.tsx',
    'src/components/breeding/GeneticsBreakdownSection.tsx',
    'src/components/breeding/BreedingLabsPanels.tsx',
    'src/components/breeding/BreedingLedgerSection.tsx',
    'src/components/breeding/LitterOutcomeModal.tsx',
    'src/components/breeding/useBreedingBindings.tsx',

    'docs/plans/handoff-component-decomposition.yaml',
    'src/domain/improvements/claims/IMP-608.json',
    'src/domain/improvements/entries/imp-602.ts',
    'src/domain/improvements/prose/imp-602.ts',
  ],
  invariants: [
    {
      filePath: 'src/components/breeding/PairingLoggerSection.tsx',
      requiredSubstrings: ['export function PairingLoggerSection', 'Cage-Side Logger', 'usingQuickSire'],
    },
    {
      filePath: 'src/components/breeding/GeneticsBreakdownSection.tsx',
      requiredSubstrings: ['export function GeneticsBreakdownSection', 'ColoredGenotypeDisplay'],
    },
    {
      filePath: 'src/components/breeding/BreedingLabsPanels.tsx',
      requiredSubstrings: ['export function BreedingLabsPanels', 'PairingComparisonMatrix', 'CoatExplorerSandbox'],
    },
    {
      filePath: 'src/components/breeding/BreedingLedgerSection.tsx',
      requiredSubstrings: ['export function BreedingLedgerSection', 'Filter breeding ledger', 'breedingVirtual'],
    },
    {
      filePath: 'src/components/breeding/LitterOutcomeModal.tsx',
      requiredSubstrings: ['export function LitterOutcomeModal', 'Update Litter Outcome', 'outOffspringDrafts'],
    },
    {
      filePath: 'src/components/breeding/useBreedingBindings.tsx',
      requiredSubstrings: [
        'export function useBreedingBindings',
        'export type BreedingBindings = ReturnType<typeof useBreedingBindings>',
        'isOverrideConfirmationValid',
        'analyzeAlleleProvenance',
      ],
    },
    {
      filePath: 'src/components/BreedingScreen.tsx',
      requiredSubstrings: ["from './breeding/PairingLoggerSection'", 'useBreedingBindings(props)'],
    },
  ],
};
