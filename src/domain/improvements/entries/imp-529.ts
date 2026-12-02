/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The herd list's search, filter, sort and bulk selection move into one hook.
 * PART 2 — FOR AI / DEVELOPERS: IMP-529, the filter/sort/bulk slice of the HerdScreen row.
 */

import type { ImprovementEntry } from '../types';

export const IMP_529: ImprovementEntry = {
  id: 'IMP-529',
  claimToken: '21be5674-93b5-42b7-9db1-5991d4d6e6e7',
  title: 'The Herd List State Is One Hook',
  category: 'workflow-polish',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/components/HerdScreen.tsx',
    'src/components/herd/useHerdFilterState.ts',
    'src/components/__tests__/herdFilterState.test.tsx',
    'src/components/README.md',
    'docs/plans/handoff-component-decomposition.yaml',
    'src/domain/improvements/claims/IMP-529.json',
    'src/domain/improvements/entries/imp-529.ts',
    'src/domain/improvements/prose/imp-529.ts',
    'MODULES.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/components/herd/useHerdFilterState.ts',
      requiredSubstrings: [
        'export function useHerdFilterState',
        "case 'carrierFilterMode':",
        "export type HerdFilterTab =",
      ],
    },
    {
      filePath: 'src/components/HerdScreen.tsx',
      requiredSubstrings: [
        'useHerdFilterState(sampleOnlyWorkspace ? \'Active\' : \'all\')',
        "from './herd/useHerdFilterState'",
      ],
    },
  ],
};
