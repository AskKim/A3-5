/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Selector Cache Flushed on Dataset Replacement.
 * PART 2 — FOR AI / DEVELOPERS: IMP-126, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-126.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_126: ImprovementEntry = {
  id: 'IMP-126',
  title: 'Selector Cache Flushed on Dataset Replacement',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'src/hooks/workspaceStore/speciesSelectors.ts',
    'src/hooks/workspaceStore/restoreOrchestrator.ts',
    'src/hooks/useWorkspaceStore.ts',
    'src/hooks/__tests__/speciesSelectors.test.ts',
    'src/hooks/__tests__/restoreOrchestrator.test.ts',
  ],
  invariants: [
    {
      filePath: 'src/hooks/workspaceStore/speciesSelectors.ts',
      requiredSubstrings: ['invalidateSpeciesSelectorCache', 'datasetEpoch'],
      rationale:
        'The generation is the only guard between a restore and a stale list; losing it silently reintroduces the hazard.',
    },
    {
      filePath: 'src/hooks/workspaceStore/restoreOrchestrator.ts',
      requiredSubstrings: ['invalidateSpeciesSelectorCache'],
      rationale:
        'All restores share this path, so the flush belongs here rather than in each caller.',
    },
    {
      // The wholesale-entry imports live in the backup file slice now (IMP-293); the flush has to
      // travel with them or an import can render against the previous dataset's cache.
      filePath: 'src/hooks/workspaceStore/useBackupFileTransfers.ts',
      requiredSubstrings: ['invalidateSpeciesSelectorCache'],
      rationale:
        'Imports bypass the restore orchestrator and need their own flush.',
    },
  ],
};
