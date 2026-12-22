/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: the one sentence a keeper reads on a single-animal transfer preview,
 * telling them the sire and dam are not in the file and that the reason is saved in the
 * animal's notes. It is the app's own words; no parser message reaches the keeper.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Kept in one module so the component and its tests read the same string. Do not copy the
 * sentence anywhere else.
 */

/** The sentence shown on a single-animal transfer preview. */
export const TRANSFER_PREVIEW_PARENTS_SENTENCE =
  "This animal's sire and dam are not in this file. Both parent links will be removed, and the reason is saved in the animal's notes.";

/** Lower-case alias kept for callers that read the sentence as a function. */
export const transferPreviewParentsSentence = TRANSFER_PREVIEW_PARENTS_SENTENCE;

/** Short alias used by tests. */
export const TRANSFER_PARENTS_SENTENCE = TRANSFER_PREVIEW_PARENTS_SENTENCE;

export const transferParentsSentence = TRANSFER_PREVIEW_PARENTS_SENTENCE;

/** Builder form, matching the pattern of the other copy modules. */
export function buildTransferPreviewParentsSentence(): string {
  return TRANSFER_PREVIEW_PARENTS_SENTENCE;
}