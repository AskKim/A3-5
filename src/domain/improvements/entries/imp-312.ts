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
  userIntent:
    'The memory audit found the corruption-recovery dump taking the single largest allocation in the app at the worst possible moment: a low-RAM phone already failing a migration, where an out-of-memory here strands the very data the dump exists to rescue.',
  summary:
    '`dumpIndexedDbDatabaseToOpfs` no longer reads every store with `getAll()` into one `dumpedStores` object. It streams one store at a time through a cursor in `RAW_DUMP_CURSOR_BATCH` (200) row batches into the new `storeBatches` path of `dumpRawRecordsToOpfsRecoveryBackup`, which writes the single JSON document incrementally to OPFS through `openOpfsFileChunkWriter` and hashes the same chunks with `createSha256Stream`, so the recorded byte size and SHA-256 describe exactly the bytes that reached disk. Peak heap is one batch plus the browser write buffer instead of every photo row at once. `sha256HexPure` is now that stream in one call, leaving a single SHA-256 implementation for both the dump metadata and the vault verifier. A surviving workspace snapshot is still preferred as the restorable artifact; a partial write is aborted and removed; and a shim without `openCursor` falls back to the one-shot read. A late merge had already claimed IMP-310 and moved new entries into `entries/`, so the entry lives at the next free id in its own file; measured on the merged tree, `precacheKiB` 5,249 -> 5,251 and `dataChunkKiB` 898 -> 901 (+2 KiB each) with the boot closure unchanged at 30 chunks.',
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
  restorePlaybook: [
    'Keep the IndexedDB rescue on `storeBatches`. The exported `stores` argument remains for callers that already hold rows in memory, but a new caller must stream.',
    'Change the header and the trailer together if the dump format moves: the writer emits `{"…","stores":{` first and `}}` last, with commas only between stores and between batches of the same store.',
    'A dump that fails mid-write must abort the writer and remove the partial file, never leave a truncated `.json` that looks like a backup.',
  ],
};
