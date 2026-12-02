/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-492, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without these
 * strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_492: ImprovementProse = {
  summary:
    '`src/domain/backupArchive.ts` writes and reads the one file a keeper trusts with the whole herd, and it had never had a test file of its own: every existing case reached it sideways, almost always with an empty snapshot, so the species-scoped export, the streamed export and the photo-merge rules measured 66.83 % statements and 57.14 % functions. Seventeen cases now drive those flows directly. A species-scoped archive is built and then parsed back, proving the animals, profile, cages, breedings, tasks, care logs, shows and feed rows are that species only and that exactly one binder — its own — is written. The streamed builder is run with a herd whose binder crosses the 64 KiB slice boundary, so the chunking and surrogate-safe split are exercised and every note survives the round trip. Photos are packed into a browsable `photos/<Species>/<Tattoo_Name>/01-cover.png` tree, including a stray photo with no animal and no species that still lands under a stable folder, and the photos-only restore skips manifest rows with no path, no animal, a missing image or SVG bytes while keeping the valid one even when the stored casing disagrees. The merge side is pinned by behaviour: exact animal id first, then tattoo, then name, a stranger counted as skipped, a missing blob filled from the archive, a newer caption kept, and exactly one primary photo per animal. The file now measures 85.20/70.60/70.73/86.75 and the totals moved from 79.5/67.98/71.56/81.54 to 79.68/68.22/71.79/81.72. No floor moved and no include narrowed: the numbers are what the new tests earned.',
  userIntent:
    'The coverage plan that preceded this run was closed by its owner, and the successor handoff was live in another chat, so this slice took the largest unclaimed pool that protects breeder data. Backup and restore is the highest-stakes surface in the app — a silent bug there costs a keeper their records — and it was the one large module with no dedicated suite at all. The cases were chosen to fail if a guard is removed, not to paint lines: the corrupt-manifest error, the skip rules, the fallbacks and the primary-photo rules each assert the outcoming archive or herd, never merely that a call returns.',
  restorePlaybook: [
    'Measure the file, not the impression: `npx vitest run src/domain/__tests__/backupArchive.test.ts --coverage --coverage.include=src/domain/backupArchive.ts --coverage.thresholds.*=0` gives a two-second read of the module. Only the whole suite judges a floor.',
    'The sample snapshot (`buildFullPredefinedSampleSnapshot`) fills animals, species, cages, breedings, tasks, care logs, shows, feed batches and feed allocations. It leaves the twelve optional registers empty, which is why their species filters are still dark; a fixture that fills them needs twelve typed records, not a cast.',
    'Photo manifest fixtures must carry a real base64 raster data URL — the restore sanitises every reconstructed photo, so a placeholder string is silently dropped and the test passes for the wrong reason. The 1x1 PNG constant in the suite is the smallest payload that survives.',
    'Archive paths are built from the photo count per animal, so the second photo of one animal is `02-…` regardless of how many animals came before; a test that expects global numbering is testing the wrong thing.',
    'Do not widen `coverage.include` or add a snapshot test to reach a percentage: the species filters, the size guards and the stream `terminate()` path are the honest remainder, and they are recorded here rather than faked.',
  ],
};
