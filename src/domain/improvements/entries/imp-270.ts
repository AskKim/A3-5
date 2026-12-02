/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Split the Care-Log Mutations Out of the Workspace Store.
 * PART 2 — FOR AI / DEVELOPERS: IMP-270, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-270.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_270: ImprovementEntry = {
  id: 'IMP-270',
  title: 'Split the Care-Log Mutations Out of the Workspace Store',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-29',
  status: 'active',
  files: [
    'src/hooks/workspaceStore/useCareLogActions.ts',
    'src/hooks/useWorkspaceStore.ts',
    'src/hooks/__tests__/careLogActions.test.ts',
    'src/hooks/workspaceStore/README.md',
    'EXTRACTION_INVENTORY.md',
    'MODULES.md',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
    'docs/code-spaghetti-audit.md',
  ],
  invariants: [
    {
      filePath: 'src/hooks/workspaceStore/useCareLogActions.ts',
      requiredSubstrings: [
        'export function useCareLogActions',
        'addCareLogAction',
        'commitBenchEntryAction',
        'deleteCareLogAction',
      ],
      rationale:
        'The weight/leg cascade lives beside the care-log write only because these three actions are the only writers of both.',
    },
    {
      filePath: 'src/hooks/useWorkspaceStore.ts',
      requiredSubstrings: ['useCareLogActions({'],
      forbiddenSubstrings: ['const addCareLog = useCallback('],
      rationale:
        'A reintroduced inline `addCareLog` copy would silently diverge from the cascade the slice tests pin.',
    },
  ],
};
