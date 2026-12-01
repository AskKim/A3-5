/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Photo hydration only ever loads the pictures that were asked for, and a vault
 * backup is written to disk a piece at a time instead of first becoming one enormous string.
 * PART 2 — FOR AI / DEVELOPERS: IMP-343. The memory audit's remaining snapshot WARNs: the id-less
 * photo-table reads are gone, `createVaultBackupJsonStream` writes through `writeChunksToOpfsDir`,
 * and the pre-hash passes use `sha256HexTextStream` / `iterateJsonTextChunks` instead of a second
 * full UTF-8 copy. Registered through `./index.ts`; never move it into a `registry-part-0N.ts`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_343: ImprovementEntry = {
  id: 'IMP-343',
  claimToken: 'f462c1f7-3f33-488d-a223-97fe50a147a8',
  title: 'Photo Hydration Needs Ids, and the Vault Backup Streams Instead of Stringifying Twice',
  category: 'backup-safety',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  files: [
    'src/engine/primitives/jsonStream.ts',
    'src/engine/primitives/crypto.ts',
    'src/engine/storage/opfsStream.ts',
    'src/storage/opfsTempStream.ts',
    'src/storage/opfsStorage.ts',
    'src/storage/webSqliteAdapter.ts',
    'src/storage/storageAdapter.ts',
    'src/domain/backupVault.ts',
    'src/engine/__tests__/jsonStream.test.ts',
    'src/domain/__tests__/backupVault.test.ts',
    'src/storage/__tests__/pedigreeLazyFetch.test.ts',
  ],
  invariants: [
    {
      filePath: 'src/storage/webSqliteAdapter.ts',
      requiredSubstrings: [
        'if (!photoIds || photoIds.length === 0) return out;',
        'if (!batchIds || batchIds.length === 0) return out;',
        'if (!entryIds || entryIds.length === 0) return out;',
      ],
      rationale:
        'An id-less call that reaches the table again restores the whole-photo-table hydration peak the audit reported.',
    },
    {
      filePath: 'src/domain/backupVault.ts',
      requiredSubstrings: [
        'createVaultBackupJsonStream',
        'iterateJsonTextChunks',
        'sha256HexTextStream',
      ],
      rationale:
        'The streamed envelope is only bounded while it iterates the snapshot in chunks; stringifying it first brings back the copies.',
    },
    {
      filePath: 'src/engine/primitives/jsonStream.ts',
      requiredSubstrings: ['export function* iterateJsonTextChunks'],
      rationale:
        'The streamed document must concatenate to `JSON.stringify(value)` byte for byte, or stored checksums stop matching on load.',
    },
  ],
  rejected:
    'Capping the id-less photo reads to a page: a partially hydrated map silently looks complete to the caller, so the unbounded mode was removed instead of bounded.',
};
