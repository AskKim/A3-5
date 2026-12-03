/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-605, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without these
 * strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_605: ImprovementProse = {
  summary:
    'The fresh 5976cc60 report put the project at 90.58 % lines across 457 suites. The archive/import worker measured 100 % again, so the slice takes the largest reachable gaps left under the records pipeline and the persistence layer it writes through: universalPedigreeImporter 475 to 517 covered lines (89.89 to 90.61 % before main grew the file from 528 to 581 lines with the lifecycle and exact-grams columns mid-slice, so on the landed denominator it reads 88.98 %), archiveAndCsvUtils 87.07 to 87.38 (branches 81.68 to 81.97), backupArchive 89.28 to 89.52 (branches 77.27 to 77.54), crashLogger 92.59 to 93.25 (branches 79.87 to 81.72, functions 91.2 to 93.4), localSyncChannels 90.76 to 91.11 (branches 79.09 to 80.1), sqliteWasmStorageAdapter 72.94 to 94.11 (branches 51.92 to 77.88), canvasUtils 41.42 to 100, and useVirtualWindow 72.28 to 92.39 (branches 61.81 to 85.45). The project moved 90.58 to 90.89 % lines (42,738/47,018) with branches 77.35 and functions 83.76 across 467 suites and 4,551 tests. The slice also paid the debt the previous pass left: the arms that were only dark because the fixture was inconvenient now have cheap deterministic fixtures. The zip entry ceiling is asserted at both boundaries with 5,000 one-byte entries accepted and 5,001 refused by the memory-protection message, and a nested archive that unpacks past the ceiling is refused by the reader itself; a nested zip inside a zip imports as one table with the photo beside it not counted; the 250 MB and 150 MB backup refusals are reached with a typed byte array that reports an oversized length and allocates four bytes; both streamed backup builders are shown to reject when the injected `onChunk` writer throws; the crash log is read back in its damaged shapes (non-JSON config, a bare scalar, a ring that is not an array, null entries, a damaged emergency trace, an unparseable heartbeat) and its thirty-second memory watchdog is driven through critical, high, spike and cleared bands with the ten-minute cooldown held; the sync outbox drop rule is asserted from both sides and the folder push declines with each of unsupported, not_configured, permission_required and write_failed before writing the archive and recording the file name; the delta reader refuses a document past the 100,000-operation ceiling; and the SQLite WASM adapter refuses a byte array that is not a database before its filters, transactions, image restore and reopen path are exercised.',
  userIntent:
    'A slice picked by dark line count on the fresh 5976cc60 report, after excluding the boot-locked App.tsx (147), AnimalEditorModal (140) which another chat is decomposing, and the screens `handoff-component-decomposition` still lists (ExternalImporterPanel 50, EconomicsLedgerScreen 45, FeedLedgerScreen 44) so the tests do not race a rewrite. What is left is coherent: records in (universal import, CSV/archive codecs), records out (backup archive, share-or-download, folder push), and the persistence and display plumbing between them (crash log, sync outbox, SQLite adapter, canvas helpers, virtual window). The mission named the archive/import worker, HerdScreen and webSqliteAdapter; the worker and HerdScreen are already closed and webSqliteAdapter sits at 94.25 %, so none was re-chased.',
  restorePlaybook: [
    '`universalPedigreeImporterResiduals.test.ts` builds a real nested zip with fflate; a nested table is counted once and a photo beside it is not a second table.',
    '`archiveAndCsvUtilsRefusals.test.ts` asserts the entry ceiling at exactly the limit and one past it; the limit is a memory guard, so it must not be stubbed, and the 5,000-entry fixture is one-byte files.',
    '`backupArchiveGuards.test.ts` uses a byte array that reports an oversized length without allocating it, and injects the throwing writer through the builder\'s own `onChunk` parameter.',
    '`crashLoggerCorruptState.test.ts` seeds the stored config, ring, heartbeat and emergency trace in their damaged shapes; `crashLoggerPressure.test.ts` fakes `performance.memory` and advances the poll with fake timers, so band changes log and repeats inside the cooldown do not.',
    '`localSyncChannelsResiduals.test.ts` drives the outbox cap from both sides; `localSyncChannelsFolderPush.test.ts` uses a fake directory handle and asserts every decline reason before the successful write.',
    '`sqliteWasmStorageAdapterBranches.test.ts` runs a real in-memory SQLite database behind the adapter; its header refusal is the first thing a restore hits.',
    '`canvasUtilsBranches.test.ts` hand-writes the 2D-context surface the module calls; jsdom has no real canvas, and the stub is typed rather than cast.',
    '`useVirtualWindowBranches.test.ts` drives the hook through `renderHook` with a stubbed `ResizeObserver`; the window indexes are the caller-visible contract.',
  ],
};
