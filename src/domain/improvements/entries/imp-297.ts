/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Herd Registry Props Builder, and Tests for the Facade Seam.
 * PART 2 — FOR AI / DEVELOPERS: IMP-297, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-297.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_297: ImprovementEntry = {
  id: 'IMP-297',
  title: 'Herd Registry Props Builder, and Tests for the Facade Seam',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  files: [
    'src/components/herdScreenStoreProps.ts',
    'src/components/__tests__/speciesDashboardStoreProps.test.tsx',
    'src/App.tsx',
    'src/components/README.md',
    'src/domain/improvementRegistry.ts',
    'src/domain/improvements/registry-part-05.ts',
    'scripts/chunk-budget.json',
    'MODULES.md',
    'IMPROVEMENTS.md',
    'docs/plans/handoff-store-facade-adoption.yaml',
  ],
  invariants: [
    {
      filePath: 'src/components/herdScreenStoreProps.ts',
      requiredSubstrings: [
        'export function buildHerdScreenProps',
        "from '../hooks/workspaceStore/storeFacades'",
      ],
      rationale:
        'The mapping must stay typed against the facade Picks; accepting the whole store would put every key back in reach of the herd registry.',
    },
    {
      filePath: 'src/components/routes/index.tsx',
      requiredSubstrings: ['ROUTE_VIEWS'],
      forbiddenSubstrings: ['requestedConflictFocusNonce={store.requestedHerdConflictNonce}'],
      rationale:
        'The shell passes the builder its sources, not the herd registry attributes; the hand-wired block coming back is the state this entry replaces.',
    },
    {
      filePath: 'src/components/__tests__/speciesDashboardStoreProps.test.tsx',
      requiredSubstrings: [
        'toHaveBeenCalledWith(SPECIES',
        'showHomeSummaryGrid: false }, { silent: true }',
      ],
      rationale:
        'The species forwarding and the silent settings patch are the two wrappers a type cannot protect; the test is what stops them drifting.',
    },
  ],
};
