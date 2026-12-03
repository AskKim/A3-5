/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-575.
 * PART 2 — FOR AI / DEVELOPERS: Lazily resolved prose, see `loadImprovementsProse()`.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_575: ImprovementProse = {
  summary:
    '`upsertFeedBatchRow` and `upsertLedgerEntryRow` both handle a lightweight-hydrated row — the shape `photoHydration.capSnapshotThumbnails` produces when a preview is over the per-photo cap or the shared budget, which sets the preview to an empty string and deliberately keeps the full-resolution column. Both writers resolved the full-resolution column from the stored row but computed the thumbnail column *before* that fallback, so a notes/vendor edit wrote `\'\'` over the stored preview: the image survived, its preview vanished, and nothing in the suite noticed because the existing writer tests always saved a fresh photo. Both writers now treat a blanked preview (a blank string, which is what hydration writes) as keep-the-stored-one while an absent field still means the caller removed the image, so the deliberate-removal path and the purge path keep clearing exactly as before; the full-resolution column keeps its original presence check.',
  userIntent:
    'A thumbnail is what the list renders; losing it turns every feed bag and receipt into a blank placeholder after an unrelated text edit, and the loss is invisible until the user scrolls that screen.',
  restorePlaybook: [
    'Save twice: first with both image columns, then with the same record and an empty `dataUrl`/`thumbnailDataUrl` plus a changed text field, and assert the text changed while both image columns survived. That is the real edit path, not a fresh insert.',
    'Keep the purge case: `tagPhotoPurgedAtIso` must still clear both columns, or a deliberate purge would silently restore the stored image.',
    'Same rule as `upsertAnimalPhotoRow` in the same file, which already resolved both columns; the animal-photo writer and its thumbnail fallback are the model to copy if a third media column appears.',
  ],
};
