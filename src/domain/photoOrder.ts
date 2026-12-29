/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Pure helpers that reorder an animal's gallery photos and pick the CSS position class for a cover photo's focal point.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure gallery display helpers (WO-77). `movePhotoItem` is immutable and boundary-safe; the focal
 * point maps to an `object-position` Tailwind class, never to a crop of the stored photo bytes.
 */

export type PhotoMoveDirection = 'up' | 'down';

export type PhotoFocalPoint = 'top' | 'center' | 'left' | 'right';

export const FOCAL_POSITION_CLASSES: Record<PhotoFocalPoint, string> = {
  top: 'object-top',
  center: 'object-center',
  left: 'object-left',
  right: 'object-right',
};

/** Returns a new list with the item at `fromIndex` swapped one step. Bad indexes or ends leave the order unchanged. */
export function movePhotoItem<T>(
  list: readonly T[],
  fromIndex: number,
  direction: PhotoMoveDirection
): T[] {
  const next = [...list];
  const toIndex = fromIndex + (direction === 'up' ? -1 : 1);
  if (
    fromIndex % 1 !== 0 ||
    fromIndex < 0 ||
    fromIndex >= next.length ||
    toIndex < 0 ||
    toIndex >= next.length
  ) {
    return next;
  }
  [next[fromIndex], next[toIndex]] = [next[toIndex], next[fromIndex]];
  return next;
}
