/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Task & Memo Alert Dismissals Moved Into a Sub-Hook.
 * PART 2 — FOR AI / DEVELOPERS: IMP-094, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-094.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_094: ImprovementEntry = {
  id: 'IMP-094',
  title: 'Task & Memo Alert Dismissals Moved Into a Sub-Hook',
  category: 'alerts-home',
  release: 'alpha-3',
  source: 'session',
  files: [
    'src/hooks/workspaceStore/useAlertDismissals.ts',
    'src/hooks/__tests__/alertDismissals.test.ts',
    'src/hooks/useWorkspaceStore.ts',
    'docs/plans/handoff-modularity-reusability.yaml',
    'MODULES.md',
  ],
  invariants: [
    {
      filePath: 'src/hooks/workspaceStore/useAlertDismissals.ts',
      requiredSubstrings: [
        'export function useAlertDismissals',
        'mergeIgnoredTaskIds',
        'buildDismissedTaskGroupKeys',
        'buildDismissedMemoAlertSignatures',
        'normalizeAlertSpeciesKey',
      ],
      rationale:
        'The three merges and the species-key normaliser are the only record of which dismissal survives and under which key; inlining them again would hide the rule inside a callback.',
    },
    {
      filePath: 'src/hooks/useWorkspaceStore.ts',
      requiredSubstrings: ["from './workspaceStore/useAlertDismissals'"],
      forbiddenSubstrings: ['const clearTaskAlertGroup = useCallback('],
      rationale:
        'Re-inlining a dismissal callback forks the map merge and silently changes when the alert returns.',
    },
    {
      filePath: 'src/hooks/__tests__/alertDismissals.test.ts',
      requiredSubstrings: ['Dismissed 2 task alert(s) permanently.', 'ignores a blank signature'],
      rationale:
        'The count-toasted message and the blank-signature no-op are the two behaviours most likely to drift; both are user-visible.',
    },
  ],
};
