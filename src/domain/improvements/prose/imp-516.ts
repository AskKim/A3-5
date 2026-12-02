/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-516, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS: Lazily resolved prose for one entry.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_516: ImprovementProse = {
  summary:
    'The four rolling-snapshot exports in `src/storage/storageProtection.ts` are now driven against a real `fake-indexeddb` database in `src/storage/__tests__/storageProtectionRollingBackups.test.ts`: a save stores a `rolling-<ms>` record whose animal, species and photo counts and byte estimate come from the snapshot it was handed, and the same workspace loads back; `maxRollingBackups` keeps the newest by `savedAtIso` and prunes the rest; `dehydratePhotos` blanks every photo `dataUrl` while keeping the thumbnail, and the stored estimate follows the dehydrated payload; an animal-less snapshot is skipped unless `allowEmpty` is passed; a legacy record without the stored metadata still lists (with `0` counts and a photo-count fallback to `snapshot.animalPhotos.length`) and still restores, while a record whose snapshot is not a workspace is refused as `null` rather than restored broken; a delete removes exactly one key, resolves `true` for an absent one and leaves the others; with no IndexedDB at all the four calls resolve to "no backup" instead of throwing; and a write rejected with `QuotaExceededError` is logged and swallowed so the primary save is never taken down by its safety net. Measured on the merged tree, the file went from 67.07% statements / 52.75% branches / 66.66% functions / 67.66% lines to 71.54 / 58.57 / 70.83 / 71.73 with the suite added and nothing else changed, moving the whole-tree totals from 80.66 / 69.10 / 73.41 / 82.70 to 80.71 / 69.14 / 73.44 / 82.74. No floor, threshold, include-list or exclusion was touched.',
  userIntent:
    'These snapshots are what a breeder falls back on when the main save goes wrong, and until now only their absence was tested: the retention pass, the dehydration tier and the corrupt-record refusal had never executed. A backup that silently keeps the wrong three files, or restores a half-written one over a good workspace, is worse than no backup at all, so the behaviour is now pinned by tests that read back through the same public API a caller uses.',
  restorePlaybook: [
    'Keep the suite on `fake-indexeddb` (`import \'fake-indexeddb/auto\'`) and delete the `pedigree_rolling_backups` database between tests, or a leftover record makes the retention assertions lie.',
    'Assert through the four exported functions only; a test that reaches into the object store cannot notice a change in what the caller receives.',
    'Keep the no-IndexedDB case: it is the private-mode and locked-down-WebView path where the backup must degrade instead of breaking the save.',
    'If `MAX_ROLLING_BACKUPS`, the estimate weights or the stored record shape change, update the numbers the tests assert rather than deleting the assertions.',
    'Still dark after this slice: `requestPersistentStorage`, the clock-skew/connectivity probe wiring and the PWA install hook — separate slices, not gaps this entry claims.',
  ],
};
