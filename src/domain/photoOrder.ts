/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Small pure helpers that reorder an animal's gallery photos and pick the CSS position class for a cover photo's focal point.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure gallery display helpers (WO-77). `movePhotoItem` is immutable and boundary-safe; the focal
 * point maps to an `object-position` Tailwind class, never to a crop of the stored photo bytes.
 * Browser storage for these display preferences lives in `src/utils/photoDisplayPrefs.ts`.
 */

export type PhotoMoveDirection = 'up' | 'down';

export type PhotoFocalPoint = 'top' | 'center' | 'left' | 'right';

export const FOCAL_POSITION_CLASSES: Record<PhotoFocalPoint, string> = {
  top: 'object-top',
  center: 'object-center',
  left: 'object-left',
  right: 'object-right',
};

export const DEFAULT_PHOTO_FOCAL_POINT: PhotoFocalPoint = 'center';

/** Returns a new list with the item at `fromIndex` swapped one step. Bad indexes or ends leave the order unchanged. */
export function movePhotoItem<T>(
  list: readonly T[],
  fromIndex: number,
  direction: PhotoMoveDirection
): T[] {
  const next = [...list];
  if (!Number.isInteger(fromIndex) || fromIndex < 0 || fromIndex >= next.length) return next;
  const toIndex = direction === 'up' ? fromIndex - 1 : fromIndex + 1;
  if (toIndex < 0 || toIndex >= next.length) return next;
  const moved = next[fromIndex];
  next[fromIndex] = next[toIndex];
  next[toIndex] = moved;
  return next;
}

/** Applies a saved ID order to a photo list; unknown IDs are ignored and new photos keep their place at the end. */
export function applyPhotoOrder<T extends { id: string }>(
  photos: readonly T[],
  orderedIds: readonly string[]
): T[] {
  if (orderedIds.length === 0) return [...photos];
  const rank = new Map(orderedIds.map((id, index) => [id, index]));
  return photos
    .map((photo, index) => ({ photo, rank: rank.get(photo.id) ?? orderedIds.length + index }))
    .sort((a, b) => a.rank - b.rank)
    .map((entry) => entry.photo);
}

export function isPhotoFocalPoint(value: unknown): value is PhotoFocalPoint {
  return value === 'top' || value === 'center' || value === 'left' || value === 'right';
}

export function focalClassFor(point: PhotoFocalPoint): string {
  return FOCAL_POSITION_CLASSES[point] ?? FOCAL_POSITION_CLASSES[DEFAULT_PHOTO_FOCAL_POINT];
}
