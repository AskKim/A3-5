/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Pure helpers behind the Before & After photo compare view: oldest-to-newest
 * photo order, the UTC day gap between two photos, and honest labels when a date is missing.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Stored `AnimalPhoto` records carry no camera capture date; the date a photo can show is the date
 * it was added (`createdAt`, an ISO string). When no photo has a readable date, the order falls back
 * to upload order (`sortOrder`, then array order) and the date label reads `Date not recorded`.
 * The day gap stays `Date unknown` whenever either chosen photo has no readable date. All day maths
 * uses UTC calendar days only, so time zones and daylight saving never shift a gap by one day.
 */
import type { AnimalPhoto } from './models';

const DAY_MS = 86_400_000;

export interface PhotoCompareGap {
  /** Whole UTC days from Before to After (negative when After is the older photo); null if a date is missing. */
  days: number | null;
  label: string;
}

/** UTC calendar day number for an ISO date or timestamp, or null when it is missing or unreadable. */
export function photoCompareUtcDay(iso: string | null | undefined): number | null {
  if (typeof iso !== 'string') return null;
  const trimmed = iso.trim();
  if (!trimmed) return null;
  const ms = Date.parse(trimmed);
  if (!Number.isFinite(ms)) return null;
  const date = new Date(ms);
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) / DAY_MS;
}

/** The UTC day a photo is dated with, or null when the record carries no readable date. */
export function photoCompareDay(photo: Pick<AnimalPhoto, 'createdAt'>): number | null {
  return photoCompareUtcDay(photo.createdAt);
}

/**
 * Selectable photos in oldest-to-newest order. Photos with a date sort by UTC day; photos without
 * one follow in upload order. When no photo carries a date, the full list stays in upload order.
 */
export function sortPhotosForCompare(photos: readonly AnimalPhoto[]): AnimalPhoto[] {
  const uploadOrder = photos
    .map((photo, index) => ({ photo, index }))
    .sort((a, b) => {
      const orderA = Number.isFinite(a.photo.sortOrder) ? a.photo.sortOrder : Number.MAX_SAFE_INTEGER;
      const orderB = Number.isFinite(b.photo.sortOrder) ? b.photo.sortOrder : Number.MAX_SAFE_INTEGER;
      return orderA - orderB || a.index - b.index;
    });
  const hasAnyDate = uploadOrder.some(({ photo }) => photoCompareDay(photo) !== null);
  if (!hasAnyDate) return uploadOrder.map(({ photo }) => photo);
  return uploadOrder
    .map((entry, uploadIndex) => ({ ...entry, uploadIndex }))
    .sort((a, b) => {
      const dayA = photoCompareDay(a.photo);
      const dayB = photoCompareDay(b.photo);
      if (dayA === null && dayB === null) return a.uploadIndex - b.uploadIndex;
      if (dayA === null) return 1;
      if (dayB === null) return -1;
      return dayA - dayB || a.uploadIndex - b.uploadIndex;
    })
    .map(({ photo }) => photo);
}

/** The date shown on the optional date stamp: `YYYY-MM-DD` (UTC) or `Date not recorded`. */
export function photoCompareDateLabel(photo: Pick<AnimalPhoto, 'createdAt'>): string {
  const day = photoCompareDay(photo);
  if (day === null) return 'Date not recorded';
  return new Date(day * DAY_MS).toISOString().slice(0, 10);
}

/** Whole-day gap between the two chosen photos using UTC maths; `Date unknown` when a date is missing. */
export function photoCompareDayGap(
  before: Pick<AnimalPhoto, 'createdAt'>,
  after: Pick<AnimalPhoto, 'createdAt'>
): PhotoCompareGap {
  const beforeDay = photoCompareDay(before);
  const afterDay = photoCompareDay(after);
  if (beforeDay === null || afterDay === null) {
    return { days: null, label: 'Date unknown' };
  }
  const days = afterDay - beforeDay;
  if (days === 0) return { days, label: 'Same day' };
  const count = Math.abs(days);
  return { days, label: `${count} day${count === 1 ? '' : 's'} apart` };
}
