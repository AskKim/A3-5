// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Two tabs open on one animal's photos. One tab changes a caption, the
 * primary photo or deletes a photo. The other tab still holds its older copy and saves. The
 * earlier tab's change must survive, or the second tab must be told why its save did not land.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Regression checks for the photo half of the two-tab fix. Each test boots one store with an
 * in-memory adapter, writes the other tab's newer photo row straight to that adapter, then marks
 * the adapter stale so the next queued mutation must sync before it reads the snapshot. Before the
 * photo conflict checks the stale tab overwrites the caption or primary flag, or drops a caption
 * save on a deleted photo with no word.
 */
import 'fake-indexeddb/auto';
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { AnimalPhoto } from '../../domain/models';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { useWorkspaceStore } from '../useWorkspaceStore';
import { createMemoryStorageAdapter } from './support/memoryStorageAdapter';

const TS = '2026-12-15T10:00:00.000Z';
const TS2 = '2026-12-15T10:00:01.000Z';

const mountedViews: Array<{ unmount: () => void }> = [];

afterEach(async () => {
  await act(async () => {
    for (const view of mountedViews.splice(0)) view.unmount();
  });
});

function makePhoto(id: string, overrides: Partial<AnimalPhoto> = {}): AnimalPhoto {
  return {
    id,
    animalId: 'animal-1',
    species: 'Rabbit',
    isPrimary: false,
    sortOrder: 0,
    caption: '',
    originalFileName: `${id}.png`,
    mimeType: 'image/png',
    width: 64,
    height: 64,
    originalBytes: 100,
    storedBytes: 100,
    thumbnailDataUrl: 'data:image/png;base64,AA==',
    dataUrl: 'data:image/png;base64,AA==',
    _rev: 1,
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

async function bootStore(photos: AnimalPhoto[]) {
  const adapter = createMemoryStorageAdapter(
    makeEmptySnapshot({
      animals: [
        makeAnimal('animal-1', { name: 'Shared Doe', _rev: 1, createdAt: TS, updatedAt: TS }),
      ],
      animalPhotos: photos,
    })
  );
  const view = renderHook(() => useWorkspaceStore({ storageAdapter: adapter }));
  mountedViews.push(view);
  await waitFor(() => expect(view.result.current.isLoading).toBe(false), { timeout: 10_000 });
  await waitFor(() => expect(view.result.current.snapshot).not.toBeNull(), { timeout: 10_000 });
  return { view, adapter };
}

describe('two-tab photo writes keep the other tab change', () => {
  it('keeps the other tab caption when a stale caption save would overwrite it', async () => {
    const { view, adapter } = await bootStore([makePhoto('photo-1')]);
    await adapter.saveAnimalPhoto(
      makePhoto('photo-1', { caption: 'Caption A', _rev: 2, updatedAt: TS2 })
    );
    adapter.syncFromPersistedStorageIfStale = async () => true;

    await act(async () => {
      await view.result.current.updateAnimalPhotoCaption('photo-1', 'Caption B');
    });

    const stored = adapter.read().animalPhotos.find((p) => p.id === 'photo-1');
    expect(stored?.caption).toBe('Caption A');
    expect(view.result.current.statusMessage).toBe('Another tab changed the data.');
  });

  it('keeps the other tab primary photo when a stale set-primary would overwrite it', async () => {
    const { view, adapter } = await bootStore([
      makePhoto('photo-1', { isPrimary: true, sortOrder: 0 }),
      makePhoto('photo-2', { sortOrder: 1 }),
      makePhoto('photo-3', { sortOrder: 2 }),
    ]);
    await adapter.saveAnimalPhotosBatch([
      makePhoto('photo-1', { isPrimary: false, sortOrder: 0, _rev: 2, updatedAt: TS2 }),
      makePhoto('photo-2', { isPrimary: true, sortOrder: 1, _rev: 2, updatedAt: TS2 }),
      makePhoto('photo-3', { sortOrder: 2 }),
    ]);
    adapter.syncFromPersistedStorageIfStale = async () => true;

    await act(async () => {
      await view.result.current.setPrimaryAnimalPhoto('animal-1', 'photo-3');
    });

    const stored = adapter.read().animalPhotos;
    expect(stored.filter((p) => p.isPrimary).map((p) => p.id)).toEqual(['photo-2']);
    expect(view.result.current.statusMessage).toBe('Another tab changed the data.');
  });

  it('says another tab changed the data when a caption save targets a photo deleted in another tab', async () => {
    const { view, adapter } = await bootStore([makePhoto('photo-1')]);
    await adapter.deleteAnimalPhoto('photo-1');
    adapter.syncFromPersistedStorageIfStale = async () => true;

    await act(async () => {
      await view.result.current.updateAnimalPhotoCaption('photo-1', 'Caption B');
    });

    expect(adapter.read().animalPhotos).toHaveLength(0);
    expect(view.result.current.statusMessage).toBe('Another tab changed the data.');
  });
});
