/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A fix entry, in its own file: the corruption-recovery dump no longer holds
 * every object store in memory before it can write its rescue file.
 * PART 2 — FOR AI / DEVELOPERS: IMP-312. Registered through `./index.ts`; do not move it into a
 * `registry-part-0N.ts` file.
 */
import type { ImprovementEntry } from '../types';

export const IMP_312: ImprovementEntry = {
  id: 'IMP-312',
  title: 'The Rescue Dump Streams Rows Instead of Holding Every Store',
  category: 'backup-safety',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  files: [
    'src/storage/opfsStorage.ts',
    'src/engine/storage/opfsStream.ts',
    'src/engine/primitives/crypto.ts',
    'src/storage/__tests__/opfsStorage.test.ts',
    'src/engine/__tests__/storageAndCrypto.test.ts',
    'scripts/chunk-budget.json',
    'src/domain/improvements/entries/imp-312.ts',
    'src/domain/improvements/entries/index.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/storage/opfsStorage.ts',
      requiredSubstrings: ['storeBatches: readObjectStoresInBatches(', 'RAW_DUMP_CURSOR_BATCH = 200'],
      rationale:
        'The rescue must stay batched: reading every store with getAll() again restores the critical allocation the memory audit reported.',
    },
    {
      filePath: 'src/engine/primitives/crypto.ts',
      requiredSubstrings: ['export function createSha256Stream', 'return stream.digestHex();'],
      rationale:
        'One SHA-256 implementation: the digest recorded in the dump metadata must be produced by the same function the vault verifier uses.',
    },
  ],
};
