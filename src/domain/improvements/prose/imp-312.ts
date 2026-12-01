/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-312, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk. Moved here by S2 of `handoff-registry-prose-split`.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_312: ImprovementProse = {
  summary: '`dumpIndexedDbDatabaseToOpfs` no longer reads every store with `getAll()` into one `dumpedStores` object. It streams one store at a time through a cursor in `RAW_DUMP_CURSOR_BATCH` (200) row batches into the new `storeBatches` path of `dumpRawRecordsToOpfsRecoveryBackup`, which writes the single JSON document incrementally to OPFS through `openOpfsFileChunkWriter` and hashes the same chunks with `createSha256Stream`, so the recorded byte size and SHA-256 describe exactly the bytes that reached disk. Peak heap is one batch plus the browser write buffer instead of every photo row at once. `sha256HexPure` is now that stream in one call, leaving a single SHA-256 implementation for both the dump metadata and the vault verifier. A surviving workspace snapshot is still preferred as the restorable artifact; a partial write is aborted and removed; and a shim without `openCursor` falls back to the one-shot read. A late merge had already claimed IMP-310 and moved new entries into `entries/`, so the entry lives at the next free id in its own file; measured on the merged tree, `precacheKiB` 5,249 -> 5,251 and `dataChunkKiB` 898 -> 901 (+2 KiB each) with the boot closure unchanged at 30 chunks.',
  userIntent: 'The memory audit found the corruption-recovery dump taking the single largest allocation in the app at the worst possible moment: a low-RAM phone already failing a migration, where an out-of-memory here strands the very data the dump exists to rescue.',
  restorePlaybook: [
    'Keep the IndexedDB rescue on `storeBatches`. The exported `stores` argument remains for callers that already hold rows in memory, but a new caller must stream.',
    'Change the header and the trailer together if the dump format moves: the writer emits `{"…","stores":{` first and `}}` last, with commas only between stores and between batches of the same store.',
    'A dump that fails mid-write must abort the writer and remove the partial file, never leave a truncated `.json` that looks like a backup.',
  ],
};
