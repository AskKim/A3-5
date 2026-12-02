/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { describe, expect, it } from 'vitest';
import { buildEmptyShellSnapshot, type WorkspaceSnapshot } from '../../domain/models';
import {
  DEFAULT_SNAPSHOT_THUMBNAIL_BUDGET_CHARS,
  capSnapshotThumbnails,
  measureSnapshotThumbnailChars,
  stripPhotoDataUrlsFromSnapshot,
} from '../photoHydration';

const PREVIEW_CHARS = 8 * 1024;
const PREVIEW = 'data:image/webp;base64,' + 'A'.repeat(PREVIEW_CHARS);

function herdSnapshot(count: number, withFullRes = false): WorkspaceSnapshot {
  const base = buildEmptyShellSnapshot();
  const species = base.speciesProfiles[0]?.name ?? 'Rabbit';
  return {
    ...base,
    animalPhotos: Array.from({ length: count }, (_, index) => ({
      id: `photo-${index}`,
      species,
      animalId: `animal-${index}`,
      isPrimary: index === 0,
      sortOrder: index,
      caption: '',
      originalFileName: `photo-${index}.webp`,
      mimeType: 'image/webp',
      width: 256,
      height: 256,
      originalBytes: 12_000,
      storedBytes: 9_000,
      thumbnailDataUrl: PREVIEW,
      dataUrl: withFullRes ? 'data:image/webp;base64,' + 'Z'.repeat(2 * 1024 * 1024) : '',
      _rev: 1,
      createdAt: '2026-12-02T00:00:00.000Z',
      updatedAt: '2026-12-02T00:00:00.000Z',
    })),
  };
}

describe('snapshot thumbnail total budget', () => {
  it('leaves a small herd untouched, keeping the same snapshot identity', () => {
    const snapshot = herdSnapshot(4);
    expect(measureSnapshotThumbnailChars(snapshot)).toBe(4 * PREVIEW.length);
    expect(capSnapshotThumbnails(snapshot, 1_024 * 1024)).toBe(snapshot);
  });

  it('drops the previews a tier cannot afford instead of holding one per photo', () => {
    const snapshot = herdSnapshot(400);
    const budget = 40 * PREVIEW.length + 7;
    const capped = capSnapshotThumbnails(snapshot, budget);

    expect(measureSnapshotThumbnailChars(capped)).toBeLessThanOrEqual(budget);
    expect(measureSnapshotThumbnailChars(capped)).toBe(40 * PREVIEW.length);
    expect(capped.animalPhotos).toHaveLength(400);
    expect(capped.animalPhotos?.filter((photo) => photo.thumbnailDataUrl === PREVIEW)).toHaveLength(40);
    // Primary photo sorts first, so the herd's lead avatar survives every trim.
    expect(capped.animalPhotos?.[0].thumbnailDataUrl).toBe(PREVIEW);
    expect(capped.animalPhotos?.[399].thumbnailDataUrl).toBe('');
    // The caller's snapshot is never mutated in place.
    expect(snapshot.animalPhotos?.[399].thumbnailDataUrl).toBe(PREVIEW);
  });

  it('caps the default budget when strip dehydrates full-resolution payloads', () => {
    const snapshot = herdSnapshot(300, true);
    const stripped = stripPhotoDataUrlsFromSnapshot(snapshot);

    expect(stripped.animalPhotos?.every((photo) => photo.dataUrl === '')).toBe(true);
    expect(measureSnapshotThumbnailChars(stripped)).toBeLessThanOrEqual(
      DEFAULT_SNAPSHOT_THUMBNAIL_BUDGET_CHARS
    );
    expect(measureSnapshotThumbnailChars(stripped)).toBeGreaterThan(0);
  });

  it('treats an explicit zero budget as zero, not as a request for the default', () => {
    const snapshot = herdSnapshot(6);
    const capped = capSnapshotThumbnails(snapshot, 0);

    expect(measureSnapshotThumbnailChars(capped)).toBe(0);
    expect(capped.animalPhotos?.every((photo) => photo.thumbnailDataUrl === '')).toBe(true);
  });

  it('honours an explicit tier budget passed to strip', () => {
    const snapshot = herdSnapshot(200, true);
    const budget = 16 * PREVIEW.length;
    const stripped = stripPhotoDataUrlsFromSnapshot(snapshot, budget);

    expect(measureSnapshotThumbnailChars(stripped)).toBe(budget);
    expect(stripped.animalPhotos?.filter((photo) => photo.thumbnailDataUrl).length).toBe(16);
  });
});
