/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The adapter's sixty-odd save and delete methods now live in one base class, and every write they perform is byte-for-byte the same as before.
 * PART 2 — FOR AI / DEVELOPERS: IMP-555, the `src/storage/webSqliteAdapter.ts` delegate slice of `handoff-component-decomposition`'s much-larger-than-1,000 cluster, allocated from `claims/IMP-555.json`.
 *
 * The 738-line block of `save*`/`delete*` methods, their `saveEntity`/`saveEntityBatch`/
 * `deleteEntity` helpers, `upsertFallbackList` and the `mergeFallback*` mergers moved verbatim into
 * `src/storage/webSqliteEntityWrites.ts` as an abstract base class. `WebSqliteAdapter` extends it and
 * keeps the state (`db`, `fallbackSnapshot`) and `withLockedWrite`, so the instance, the lock, the
 * persistence path and every call site are unchanged; the adapter went 2,070 → 1,332 lines.
 */
import type { ImprovementEntry } from '../types';

export const IMP_555: ImprovementEntry = {
  id: 'IMP-555',
  claimToken: 'b841cadb-27ed-4ef3-bab1-bf96f79eca16',
  title: 'The Adapter Writes Entities Through One Base Class',
  category: 'stability-pwa',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/storage/webSqliteAdapter.ts',
    'src/storage/webSqliteEntityWrites.ts',
    'src/storage/__tests__/webSqliteEntityWrites.test.ts',
    'src/domain/improvements/entries/imp-555.ts',
    'src/domain/improvements/prose/imp-555.ts',
    'src/domain/improvements/claims/IMP-555.json',
  ],
  invariants: [
    {
      filePath: 'src/storage/webSqliteAdapter.ts',
      requiredSubstrings: ['extends WebSqliteEntityWrites', 'protected async withLockedWrite('],
      forbiddenSubstrings: ['async saveAnimal('],
    },
    {
      filePath: 'src/storage/webSqliteEntityWrites.ts',
      requiredSubstrings: [
        'export abstract class WebSqliteEntityWrites',
        'protected abstract withLockedWrite(',
        'async saveAnimalsBatch(',
        'private async deleteEntity(',
      ],
      forbiddenSubstrings: ["from './webSqliteAdapter'"],
    },
  ],
};
