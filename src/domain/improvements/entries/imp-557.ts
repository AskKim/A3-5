/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The herd list's counting, filtering, sorting and window maths now live in their own module, and the screen's markup is byte-identical.
 * PART 2 — FOR AI / DEVELOPERS: IMP-557, the `src/components/HerdScreen.tsx` derivation slice of `handoff-component-decomposition`'s much-larger-than-1,000 cluster, allocated from `claims/IMP-557.json`.
 *
 * Six `useMemo` bodies moved verbatim into `src/components/herd/herdSelectors.ts`: the filter-tab
 * counts, the full carrier-lineage map, the filter+sort pass, the virtual-window slice, the
 * per-render carrier map and the COI map builder. Each function takes exactly the inputs its
 * dependency array named, and the screen keeps the same `useMemo` wrappers, dependency arrays and
 * call order, so no hook order, sort stability or threshold changes. The screen went 3,130 → 3,036
 * lines and the new module is 230.
 */
import type { ImprovementEntry } from '../types';

export const IMP_557: ImprovementEntry = {
  id: 'IMP-557',
  claimToken: '1ba1941e-5e21-429b-b60b-f1fc802399dc',
  title: 'The Herd List Derives In Its Own Module',
  category: 'species-ux',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/components/HerdScreen.tsx',
    'src/components/herd/herdSelectors.ts',
    'src/components/__tests__/herdSelectors.test.ts',
    'src/domain/improvements/entries/imp-557.ts',
    'src/domain/improvements/prose/imp-557.ts',
    'src/domain/improvements/claims/IMP-557.json',
  ],
  invariants: [
    {
      filePath: 'src/components/herd/herdSelectors.ts',
      requiredSubstrings: [
        'export function countHerdFilterTabCounts(',
        'export function filterAndSortHerdAnimals(',
        'export function sliceVisibleHerdAnimals(',
        'export function buildVisibleCoiByAnimalId(',
      ],
      forbiddenSubstrings: ["from '../HerdScreen'"],
    },
    {
      filePath: 'src/components/HerdScreen.tsx',
      requiredSubstrings: [
        "from './herd/herdSelectors'",
        'countHerdFilterTabCounts(animals, withdrawalByAnimalId)',
      ],
      forbiddenSubstrings: ['const filtered = animals.filter((a) => {'],
    },
  ],
};
