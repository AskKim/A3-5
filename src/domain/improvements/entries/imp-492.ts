/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A keeper's whole herd lives in one backup file, and the code that writes and
 * reads that file had no test of its own. Building a per-species backup, streaming a large archive,
 * packing photos into folders, refusing a corrupt photo index and merging photos back onto the right
 * animals were all only ever reached sideways through other suites. Seventeen cases now drive those
 * flows directly, so a broken restore fails a test instead of failing a breeder.
 * PART 2 — FOR AI / DEVELOPERS: IMP-492, allocated from `claims/IMP-492.json` (claimToken below).
 *
 * `src/domain/backupArchive.ts` measured 66.83/68.73/57.14/73.42 on the 299-file run: every existing
 * test called the whole-workspace builder on an empty snapshot, so the species-scoped snapshot
 * literal, the binder path loop, the streamed builders and the restore-merge rules were dark.
 * Seventeen cases land in a new `src/domain/__tests__/backupArchive.test.ts` (the file had no
 * dedicated suite), reaching 85.20/70.60/70.73/86.75 on the file and moving the totals from
 * 79.5/67.98/71.56/81.54 to 79.68/68.22/71.79/81.72 (299 -> 300 files, 2,731 -> 2,750 tests).
 *
 * What the cases pin:
 *
 * - A species-scoped archive carries that species' animals, profile, cages, breedings, tasks, care
 *   logs, shows, feed batches and feed allocations — and exactly one binder, its own — with no other
 *   species' binder in the zip.
 * - An explicit backup reason and target species are stamped into the archive instead of the default
 *   `manual` reason the species path would otherwise invent.
 * - The streamed builder writes the same scoped backup chunk by chunk, and a herd whose binder text
 *   crosses the 64 KiB slice boundary round-trips through the parser with every note intact.
 * - A streamed photos-only archive reassembles from its chunks, including a stray photo with no animal
 *   record and no species, which lands under a stable `Livestock/animal-<id>` folder, and an unknown
 *   image MIME keeps its own extension.
 * - A photo archive's folder path is browsable (`photos/<Species>/<Tattoo_Name>/01-cover.png`) and its
 *   manifest entries come back with the same paths and MIME types.
 * - A plain JSON backup and a ZIP that stores its backup JSON under a different name both parse; the
 *   fallback scan ignores `binder/*.json`, `__MACOSX` entries and non-JSON files.
 * - A ZIP with neither a backup nor a manifest, and a ZIP with a corrupt `photos/manifest.json`, throw
 *   their own sentences instead of a generic failure.
 * - Manifest rows with no archive path, no animal id, a missing image or SVG bytes are skipped while
 *   the valid row survives, including when the stored path casing disagrees with the manifest.
 * - A photos-only merge matches by exact animal id, then tattoo, then name, counts a stranger as
 *   skipped, fills a missing blob from the archive, keeps a newer caption, and leaves exactly one
 *   primary photo per animal (promoting one when none is marked).
 *
 * The remaining dark statements are the species filters for the twelve optional registers
 * (ledger entries, processing logs, project books, client registers, wool, mileage, journal, judge
 * club/assignment/expenses), which the predefined sample snapshot leaves empty, the 150 MB backup and
 * manifest size guards, and the streaming driver's `terminate()` cleanup path: a real fixture for
 * twelve record shapes or a 150 MB file would cost more than the guard is worth to fake.
 *
 * Registered through the generated `./index.ts`; do not move it into a `registry-part-0N.ts` file.
 */
import type { ImprovementEntry } from '../types';

export const IMP_492: ImprovementEntry = {
  id: 'IMP-492',
  claimToken: 'ab1fedd8-8286-4f4a-88e7-43e84127fbc8',
  title: 'The Backup Archive Proves Its Species Scope, Streaming And Photo Merge',
  category: 'backup-safety',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/domain/__tests__/backupArchive.test.ts',
    'src/domain/backupArchive.ts',
    'src/domain/improvements/claims/IMP-492.json',
    'src/domain/improvements/entries/imp-492.ts',
    'src/domain/improvements/prose/imp-492.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/__tests__/backupArchive.test.ts',
      requiredSubstrings: [
        'buildCompleteBackupZipArchive',
        'streamCompleteBackupZipArchive',
        'photos/Livestock/animal-ghost-ph/01-photo.png',
        'does not contain a backup from The Free Pedigree Project',
      ],
    },
    {
      filePath: 'src/domain/backupArchive.ts',
      requiredSubstrings: ['mergePhotosOnlyIntoSnapshot', 'sliceUtf16Safe'],
    },
  ],
};
