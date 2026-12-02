/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The OPFS Leaf Helpers Skip the App Facade.
 * PART 2 — FOR AI / DEVELOPERS: IMP-298, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-298.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_298: ImprovementEntry = {
  id: 'IMP-298',
  title: 'The OPFS Leaf Helpers Skip the App Facade',
  category: 'stability-pwa',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  files: [
    'src/storage/localSyncChannels.ts',
    'src/storage/storageProtection.ts',
    'src/storage/capturedIdeasStore.ts',
    'src/storage/offThreadWorkerClient.ts',
    'src/storage/archiveAndImport.worker.ts',
    'scripts/chunk-cycle-allowlist.json',
    'scripts/chunk-budget.json',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/storage/localSyncChannels.ts',
      requiredSubstrings: ["safeAwaitOpfsClose, safeAwaitOpfsFlush } from '@engine/storage/opfsStream'"],
    },
    {
      filePath: 'src/storage/storageProtection.ts',
      requiredSubstrings: ["import { isOpfsSupported } from '@engine/storage/opfsStream'"],
    },
    // The allowlist row this entry pinned ("offThreadWorkerClient <-> storage-sqlite <->
    // storage-sync") was removed with the cycle it froze; IMP-426 now holds the whole file at
    // zero rows, which is the stronger guard, so there is nothing left to pin here.

  ],
};
