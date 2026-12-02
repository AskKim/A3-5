/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Developer Console Props Builder.
 * PART 2 — FOR AI / DEVELOPERS: IMP-304, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-304.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_304: ImprovementEntry = {
  id: 'IMP-304',
  title: 'Developer Console Props Builder',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  files: [
    'src/components/developmentScreenStoreProps.ts',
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
      filePath: 'src/components/developmentScreenStoreProps.ts',
      requiredSubstrings: [
        'export function buildDevelopmentScreenProps',
        "from '../hooks/workspaceStore/storeFacades'",
      ],
      rationale:
        'The mapping must stay typed against the facade Picks; accepting the whole store would put every key back in reach of the developer console.',
    },
    {
      filePath: 'src/components/routes/development.tsx',
      requiredSubstrings: ['buildDevelopmentScreenProps({'],
      forbiddenSubstrings: ['onRepairDatabaseHealth={store.runHealthCheckAndRepair}'],
      rationale:
        'The shell passes the builder its sources; the repair, purge and reset buttons must keep their one mapping, not a second hand-wired block.',
    },
  ],
};
