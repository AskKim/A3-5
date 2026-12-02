/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Photo Cache Cluster Moved Into a Sub-Hook.
 * PART 2 — FOR AI / DEVELOPERS: IMP-093, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-093.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_093: ImprovementEntry = {
  id: 'IMP-093',
  title: 'Photo Cache Cluster Moved Into a Sub-Hook',
  category: 'stability-pwa',
  release: 'alpha-3',
  source: 'session',
  files: [
    'src/hooks/workspaceStore/usePhotoCache.ts',
    'src/hooks/__tests__/photoCache.test.ts',
    'src/hooks/useWorkspaceStore.ts',
    'MODULES.md',
  ],
  invariants: [
    {
      filePath: 'src/hooks/workspaceStore/usePhotoCache.ts',
      requiredSubstrings: [
        'export function usePhotoCache',
        'createBudgetedPhotoCache',
        'loadAnimalPhotoDataUrlWith',
        'loadFeedBatchTagPhotoDataUrlWith',
        'loadLedgerEntryReceiptPhotoDataUrlWith',
        'rememberPhoto',
        'forgetPhoto',
        'clearPhotoCache',
      ],
      rationale:
        'The loaders and the budgeted cache construction must stay in this slice; the plain `*With` bodies are the only testable record of the lookup order.',
    },
    {
      filePath: 'src/hooks/useWorkspaceStore.ts',
      requiredSubstrings: ["from './workspaceStore/usePhotoCache'"],
      forbiddenSubstrings: ['const loadAnimalPhotoDataUrl = useCallback('],
      rationale:
        'Re-inlining a loader would fork the cache lookup order and reopen the drift this extraction closed.',
    },
    {
      filePath: 'src/hooks/__tests__/photoCache.test.ts',
      requiredSubstrings: ['survives a failing adapter batch', 'namespaced cache key'],
      rationale:
        'The two behaviours most likely to regress: adapter failures must not break print preview, and feed/ledger keys must not collide with animal photo ids.',
    },
  ],
};
