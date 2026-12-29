/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, expect, it } from 'vitest';
import type { AnimalPhoto } from '../models';
import {
  photoCompareDateLabel,
  photoCompareDayGap,
  photoCompareUtcDay,
  sortPhotosForCompare,
} from '../photoCompare';

function makePhoto(id: string, over: Partial<AnimalPhoto> = {}): AnimalPhoto {
  return {
    id,
    species: 'rabbit',
    animalId: 'a1',
    isPrimary: false,
    sortOrder: 0,
    caption: '',
    originalFileName: `${id}.jpg`,
    mimeType: 'image/webp',
    width: 100,
    height: 100,
    originalBytes: 1000,
    storedBytes: 500,
    thumbnailDataUrl: '',
    dataUrl: '',
    createdAt: '2026-01-01T12:00:00.000Z',
    updatedAt: '2026-01-01T12:00:00.000Z',
    ...over,
  };
}

describe('photoCompare helper', () => {
  it('sorts dated photos oldest to newest without changing the input list', () => {
    const photos = [
      makePhoto('newest', { createdAt: '2026-03-10T08:00:00.000Z', sortOrder: 0 }),
      makePhoto('oldest', { createdAt: '2026-01-02T23:30:00.000Z', sortOrder: 1 }),
      makePhoto('middle', { createdAt: '2026-02-15T06:00:00.000Z', sortOrder: 2 }),
    ];
    const sorted = sortPhotosForCompare(photos);
    expect(sorted.map((p) => p.id)).toEqual(['oldest', 'middle', 'newest']);
    expect(photos.map((p) => p.id)).toEqual(['newest', 'oldest', 'middle']);
  });

  it('falls back to upload order when photos carry no date', () => {
    const photos = [
      makePhoto('third', { createdAt: '', sortOrder: 2 }),
      makePhoto('first', { createdAt: 'not-a-date', sortOrder: 0 }),
      makePhoto('second', { createdAt: undefined as unknown as string, sortOrder: 1 }),
    ];
    expect(sortPhotosForCompare(photos).map((p) => p.id)).toEqual(['first', 'second', 'third']);
  });

  it('keeps undated photos after dated ones in upload order', () => {
    const photos = [
      makePhoto('undated-b', { createdAt: '', sortOrder: 1 }),
      makePhoto('dated', { createdAt: '2026-05-01T00:00:00.000Z', sortOrder: 2 }),
      makePhoto('undated-a', { createdAt: '', sortOrder: 0 }),
    ];
    expect(sortPhotosForCompare(photos).map((p) => p.id)).toEqual(['dated', 'undated-a', 'undated-b']);
  });

  it('computes whole-day deltas in UTC, across time zones and month ends', () => {
    const before = makePhoto('before', { createdAt: '2026-01-31T23:30:00.000-05:00' });
    const after = makePhoto('after', { createdAt: '2026-02-02T01:00:00.000Z' });
    const gap = photoCompareDayGap(before, after);
    expect(gap.days).toBe(1);
    expect(gap.label).toBe('1 day apart');
    expect(photoCompareDayGap(after, before).days).toBe(-1);
    expect(photoCompareDayGap(makePhoto('a', { createdAt: '2026-03-01T00:00:00.000Z' }), makePhoto('b', { createdAt: '2026-03-14T23:59:59.000Z' })).label).toBe('13 days apart');
    expect(photoCompareDayGap(before, before)).toEqual({ days: 0, label: 'Same day' });
  });

  it('reads the same UTC day for two timestamps on that day and parses date-only strings', () => {
    expect(photoCompareUtcDay('2026-12-28')).toBe(photoCompareUtcDay('2026-12-28T23:59:59.000Z'));
    expect(photoCompareUtcDay('2026-12-28T23:59:59.000-02:00')).toBe(photoCompareUtcDay('2026-12-29'));
    expect(photoCompareUtcDay('')).toBeNull();
    expect(photoCompareUtcDay('bad')).toBeNull();
  });

  it('says Date unknown for the gap and Date not recorded for the stamp when a date is missing', () => {
    const dated = makePhoto('dated', { createdAt: '2026-06-01T10:00:00.000Z' });
    const undated = makePhoto('undated', { createdAt: '' });
    expect(photoCompareDayGap(undated, dated)).toEqual({ days: null, label: 'Date unknown' });
    expect(photoCompareDayGap(dated, undated)).toEqual({ days: null, label: 'Date unknown' });
    expect(photoCompareDateLabel(undated)).toBe('Date not recorded');
    expect(photoCompareDateLabel(dated)).toBe('2026-06-01');
  });
});
