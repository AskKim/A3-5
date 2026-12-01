/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-373, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk. Moved here by S2 of `handoff-registry-prose-split`.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_373: ImprovementProse = {
  summary: 'Adds `opfsStorageSalvage.test.ts` (13 cases) over the in-memory OPFS tree and `fake-indexeddb`: a saved vault backup comes back as raw JSON (its envelope still holds the full snapshot), as a Blob of the recorded byte size, and deletes exactly once (a second delete answers false, both readers answer null, a never-written key answers null); the monthly cadence answers true only with no monthly backup, an unreadable `createdAtIso`, or 30 days past the newest; herd archives read back as raw bytes and as a Blob, and deleting twice refuses the second. The archive index is the interesting one: with `archives-index.json` deleted the list rebuilds itself from the `.archive.zip` files and rewrites the index, and with a corrupt index plus a broken bundle it rebuilds both good entries while skipping the unreadable file rather than dropping the archive list. Wiped-storage detection names `opfs_archives` when a returning user has archives but no vault backup, the sentinel stays absent for a sample-only workspace and round-trips a real one (corrupt JSON reads as null), and the canary schedule honours a hidden document, the 12-hour interval, the 1-hour failure cooldown and an unreadable timestamp. The salvage dump is covered both ways: a database holding a snapshot row yields a restorable `recovery_dump` with the snapshot workspace and animal count, and a 250-row store — two cursor batches — streams into one valid `pedigree-raw-recovery-dump` JSON with every row and no duplicates, while a browser with no IndexedDB answers null instead of dumping. `isVersionError` is pinned by name and by message, and `inspectOpfsNamespaces` reports per-namespace file counts, byte totals and a directory entry without counting it as a file, and reports `supported: false` with three absent namespaces when OPFS is missing. `src/storage/opfsStorage.ts` goes 75.03% to 86.58/74.59/89.28/90.13 statements, branches, functions and lines. Storage rises to 73.27/64.01/73.58/75.07 and its floors move to 72/63/72/74; the merged main tree had also earned components functions and engine branches/lines, so those move to 54 and 66/78, and the global functions floor moves to 68. Totals are 76.85/65.82/69.06/78.73 over 2,267 tests in 254 files. Probing found that the `backups` index write is the last step of a delete, so a deleted vault reports `false` on a retry rather than throwing, and that `fake-indexeddb` orders a keyPath store by string id, which is why the batch assertion checks set membership rather than row 250.',
  userIntent: 'Every breeder-facing promise in `src/storage/opfsStorage.ts` leans on a read-back path that no suite exercised: restore your own backup, open an archived herd after the folder index was lost, and salvage what is left of a database whose schema upgrade failed. The file sat at 75.03% statements with 188 dark ones, all of them on the recovery side rather than the write side, so the code that runs on a bad day was the least tested code in storage.',
  restorePlaybook: [
    'Restore the read-back cases before the write cases: a delete that reports success and a reader that returns null afterwards is the pair that proves the index and the file both moved.',
    'For the index rebuild, delete `archives-index.json` through the in-memory tree rather than writing a fake: the rebuild path only runs when the index is genuinely absent or unparsable.',
    'Keep the salvage-dump assertions on the parsed JSON, not the metadata alone — a streamed dump that loses a batch still returns a plausible byte size and checksum.',
  ],
};
