/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Workspace Store Split: Shows, Collections and Sync Surface.
 * PART 2 — FOR AI / DEVELOPERS: IMP-282, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-282.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_282: ImprovementEntry = {
  id: 'IMP-282',
  title: 'Workspace Store Split: Shows, Collections and Sync Surface',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  files: [
    'src/hooks/workspaceStore/useShowAndFeedActions.ts',
    'src/hooks/workspaceStore/useCollectionActions.ts',
    'src/hooks/workspaceStore/useSyncActions.ts',
    'src/hooks/useWorkspaceStore.ts',
    'src/hooks/workspaceStore/README.md',
    'MODULES.md',
    'IMPROVEMENTS.md',
    'PROMPT_CHANGES.md',
    'EXTRACTION_INVENTORY.md',
    'docs/README.md',
  ],
  invariants: [
    {
      filePath: 'src/hooks/workspaceStore/useShowAndFeedActions.ts',
      requiredSubstrings: ['saveShowAction', 'applyShowLegDeltasAction'],
      rationale:
        'A show placement and its leg deltas must stay one action, so a save can never publish legs that disagree with the placement.',
    },
    {
      filePath: 'src/hooks/workspaceStore/useCollectionActions.ts',
      requiredSubstrings: ['saveLedgerEntry', 'importBackupArchiveBytes'],
      rationale:
        'Every collection save still goes through the same revision → outbox → reload order; backup import must stay in this slice so it keeps using the same queue.',
    },
    {
      filePath: 'src/hooks/workspaceStore/useSyncActions.ts',
      requiredSubstrings: ['importDeltaOperations', 'createAndVerifyPreUpgradeBackup'],
      rationale:
        'The delta import is the only writer of remote operations and the pre-upgrade backup is the only path that verifies before it promises safety.',
    },
  ],
};
