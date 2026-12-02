/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Every store that opens a tracked IndexedDB connection now closes it through one helper, so a connection can no longer be closed without being untracked.
 * PART 2 — FOR AI / DEVELOPERS: IMP-459, allocated from `claims/IMP-459.json` (claimToken below).
 *
 * Six `finally` blocks repeated the same epilogue: call the untrack closure, then `db.close()` inside a swallow-all try/catch. `closeTrackedDb(db)` in `@engine/storage/browserProbes` (re-exported from `src/storage/storageProbes.ts`) does both steps in that order with the same error swallowing, and `capturedIdeasStore` plus `sqliteIdbPersistence` call it. The tracking registration itself is unchanged, so the force-release path still sees every open connection.
 */
import type { ImprovementEntry } from '../types';

export const IMP_459: ImprovementEntry = {
  id: 'IMP-459',
  claimToken: '3a7b444e-5fdc-409f-8ced-a20e075e0b87',
  title: "IndexedDB Connections Close Through One Helper",
  category: 'storage-safety',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/engine/storage/browserProbes.ts',
    'src/storage/storageProbes.ts',
    'src/storage/capturedIdeasStore.ts',
    'src/storage/sqliteIdbPersistence.ts',
    'src/engine/storage/__tests__/closeTrackedDb.test.ts',
    'src/domain/improvements/entries/imp-459.ts',
    'src/domain/improvements/prose/imp-459.ts',
    'src/domain/improvements/claims/IMP-459.json',
  ],
  invariants: [
    {
      filePath: 'src/engine/storage/browserProbes.ts',
      requiredSubstrings: ["export function closeTrackedDb", "activeIdbConnections.delete(db)"],
      rationale:
        "The helper is the one place that pairs untracking with closing; if it stops deleting from the active set first, a threw close leaves the connection tracked forever.",
    },
  ],
};
