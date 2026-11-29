// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Photos are the biggest thing a barn stores, and the Recovery panel offers to
 * measure them, drop the ones no animal owns, recompress the oversized ones and swap full-resolution
 * payloads for their thumbnails. Each of those either reclaims space or quietly does nothing, and the
 * breeder has to be told which happened.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Photo footprint and cleanup actions in `useWorkspaceStore` (this file).
 *
 * `analyzePhotoStorageFootprint` hydrates any photo whose payload is not in memory before measuring,
 * because a missing payload would otherwise read as zero bytes. The three cleanup actions each start
 * from a pre-check on the in-memory snapshot and answer "nothing to do" without writing when it finds
 * nothing, then hydrate, write through the adapter, and report the reclaimed bytes. The pure logic in
 * `domain/photoMaintenance` stays real here; only the store's orchestration is under test, and the
 * no-op branches are what a breeder sees most often.
 */

import 'fake-indexeddb/auto';
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { AnimalPhoto } from '../../domain/models';
import type { PhotoStorageFootprintReport } from '../../domain/photoMaintenance';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { useWorkspaceStore } from '../useWorkspaceStore';
import { createMemoryStorageAdapter } from './support/memoryStorageAdapter';

const TS = '2026-01-15T12:00:00.000Z';

function base64OfBytes(approxBytes: number, fill: string): string {
  // Base64 carries 3 bytes per 4 characters; the store estimates from the payload length.
  const chars = Math.ceil((approxBytes * 4) / 3);
  return `data:image/jpeg;base64,${fill.repeat(chars)}`;
}

function makePhoto(overrides: Partial<AnimalPhoto> = {}): AnimalPhoto {
  return {
    id: 'photo-1',
    species: 'Rabbit',
    animalId: 'animal-1',
    isPrimary: true,
    sortOrder: 0,
    caption: '',
    originalFileName: 'front.jpg',
    mimeType: 'image/jpeg',
    width: 640,
    height: 480,
    originalBytes: 40_000,
    storedBytes: 30_000,
    thumbnailDataUrl: base64OfBytes(2_000, 'T'),
    dataUrl: base64OfBytes(30_000, 'F'),
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

const mountedViews: Array<{ unmount: () => void }> = [];

afterEach(async () => {
  await act(async () => {
    for (const view of mountedViews.splice(0)) view.unmount();
  });
});

async function bootStore(snapshotOverrides = {}) {
  const adapter = createMemoryStorageAdapter(makeEmptySnapshot(snapshotOverrides));
  const view = renderHook(() => useWorkspaceStore({ storageAdapter: adapter }));
  mountedViews.push(view);
  await waitFor(() => expect(view.result.current.isLoading).toBe(false), { timeout: 10_000 });
  await waitFor(() => expect(view.result.current.snapshot).not.toBeNull(), { timeout: 10_000 });
  return { view, adapter };
}

describe('Photo storage footprint and cleanup', () => {
  it('measures the barn and lists the orphan and oversized photos it found', async () => {
    const { view } = await bootStore({
      animals: [makeAnimal('animal-1')],
      animalPhotos: [
        makePhoto({ id: 'kept', storedBytes: 30_000 }),
        makePhoto({ id: 'orphan', animalId: 'ghost-animal', storedBytes: 40_000 }),
      ],
    });

    const reports: PhotoStorageFootprintReport[] = [];
    await act(async () => {
      const report = await view.result.current.analyzePhotoStorageFootprint();
      if (report) reports.push(report);
    });

    expect(reports).toHaveLength(1);
    const footprint = reports[0];
    expect(footprint.orphanPhotoIds).toEqual(['orphan']);
    expect(footprint.oversizedPhotoIds).toEqual([]);
    expect(footprint.totalStoredBytes).toBeGreaterThan(0);
  });

  it('answers with the counted footprint when the barn has no photos at all', async () => {
    const { view } = await bootStore({ animals: [makeAnimal('animal-1')] });

    const reports: PhotoStorageFootprintReport[] = [];
    await act(async () => {
      const report = await view.result.current.analyzePhotoStorageFootprint();
      if (report) reports.push(report);
    });

    expect(reports).toHaveLength(1);
    const footprint = reports[0];
    expect(footprint.orphanPhotoIds).toEqual([]);
    expect(footprint.oversizedPhotoIds).toEqual([]);
    expect(footprint.fullResPrunableIds).toEqual([]);
  });

  it('does not write when the orphan check finds nothing to remove', async () => {
    const { view, adapter } = await bootStore({
      animals: [makeAnimal('animal-1')],
      animalPhotos: [makePhoto({ id: 'kept' })],
    });
    const before = await adapter.loadSnapshot();

    let result = { removedCount: -1, reclaimedBytes: -1 };
    await act(async () => {
      result = await view.result.current.pruneOrphanAnimalPhotos();
    });

    expect(result).toEqual({ removedCount: 0, reclaimedBytes: 0 });
    expect(await adapter.loadSnapshot()).toEqual(before);
    expect(view.result.current.statusMessage).toBe(
      'Photo check finished — zero orphan attachments found.'
    );
  });

  it('removes an orphan photo and says how much space came back', async () => {
    const { view } = await bootStore({
      animals: [makeAnimal('animal-1')],
      animalPhotos: [
        makePhoto({ id: 'kept' }),
        makePhoto({ id: 'orphan', animalId: 'ghost-animal' }),
      ],
    });

    let result = { removedCount: -1, reclaimedBytes: -1 };
    await act(async () => {
      result = await view.result.current.pruneOrphanAnimalPhotos();
    });

    expect(result.removedCount).toBe(1);
    expect(result.reclaimedBytes).toBeGreaterThan(0);
    expect(view.result.current.snapshot?.animalPhotos.map((p) => p.id)).toEqual(['kept']);
    expect(view.result.current.statusMessage).toMatch(
      /^Removed 1 orphan photo\(s\), reclaiming .+\.$/
    );
  });

  it('leaves photos alone when every one already fits the preset', async () => {
    const { view, adapter } = await bootStore({
      animals: [makeAnimal('animal-1')],
      animalPhotos: [makePhoto({ id: 'small', storedBytes: 30_000, width: 640, height: 480 })],
    });
    const before = await adapter.loadSnapshot();

    let result = { updatedCount: -1, oversizedFound: -1, reclaimedBytes: -1 };
    await act(async () => {
      result = await view.result.current.reoptimizeOversizedAnimalPhotos();
    });

    expect(result).toEqual({ updatedCount: 0, oversizedFound: 0, reclaimedBytes: 0 });
    expect(await adapter.loadSnapshot()).toEqual(before);
    expect(view.result.current.statusMessage).toBe(
      'All animal photos already fit cleanly inside the active optimization preset.'
    );
  });

  it('does not compact payloads when none are larger than their thumbnail', async () => {
    const { view, adapter } = await bootStore({
      animals: [makeAnimal('animal-1')],
      animalPhotos: [
        makePhoto({
          id: 'thumbnail-only',
          dataUrl: base64OfBytes(500, 'S'),
          thumbnailDataUrl: base64OfBytes(500, 'S'),
          storedBytes: 500,
        }),
      ],
    });
    const before = await adapter.loadSnapshot();

    let result = { prunedCount: -1, reclaimedBytes: -1 };
    await act(async () => {
      result = await view.result.current.pruneFullResPhotoPayloadsKeepingThumbnails();
    });

    expect(result).toEqual({ prunedCount: 0, reclaimedBytes: 0 });
    expect(await adapter.loadSnapshot()).toEqual(before);
    expect(view.result.current.statusMessage).toBe(
      'No full-resolution photo payloads needed compacting.'
    );
  });

  it('swaps a full-resolution payload for its thumbnail and reports the reclaim', async () => {
    const fullRes = makePhoto({
      id: 'full-res',
      dataUrl: base64OfBytes(60_000, 'F'),
      thumbnailDataUrl: base64OfBytes(2_000, 'T'),
      storedBytes: 60_000,
      originalBytes: 60_000,
    });
    const { view } = await bootStore({
      animals: [makeAnimal('animal-1')],
      animalPhotos: [fullRes],
    });

    let result = { prunedCount: -1, reclaimedBytes: -1 };
    await act(async () => {
      result = await view.result.current.pruneFullResPhotoPayloadsKeepingThumbnails();
    });

    expect(result.prunedCount).toBe(1);
    expect(result.reclaimedBytes).toBeGreaterThan(0);
    const stored = view.result.current.snapshot?.animalPhotos[0];
    expect(stored?.dataUrl).toBe(fullRes.thumbnailDataUrl);
    expect(stored?.thumbnailDataUrl).toBe(fullRes.thumbnailDataUrl);
    expect(view.result.current.statusMessage).toMatch(
      /^Compacted 1 photo\(s\) to lightweight thumbnails, reclaiming .+\.$/
    );
  });
});
