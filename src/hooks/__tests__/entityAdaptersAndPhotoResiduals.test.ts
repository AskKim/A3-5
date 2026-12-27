// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The store's photo cache, its four photo and cage writers, the entity adapters
 * and the backup-vault and archive actions. These are the parts a breeder reaches through the
 * photos panel, the cage list and the backup vault, so the checks here are the quiet paths: an empty
 * selection, a missing row, a storage that is not ready, and the fallback the screen shows instead.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Residual suites for the adapters and photo slices of the workspace store, plus the thin wrappers
 * the React hooks return. The pure `*Action` functions are driven directly with plain deps, because
 * each one already takes its queue, adapter and notifier as arguments; the hooks themselves are
 * mounted only to reach the callback wrappers and the stable adapter façades, which no direct call
 * can run.
 *
 * Targets: `workspaceStore/useEntityAdapters.ts`, `usePhotoCache.ts`, `usePhotoMutations.ts`,
 * `useOpfsVaultActions.ts` and `useOpfsColdOffload.ts`. No hook source changes.
 */

import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { VaultBackupMetadata } from '../../domain/backupVault';
import type { Animal, AnimalPhoto, WorkspaceSnapshot } from '../../domain/models';
import { BoundedPhotoDataCache } from '../../storage/photoHydration';
import type { StorageAdapter } from '../../storage/storageAdapter';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import {
  assignAnimalToCageAction,
  ignoreAnimalConflictsAction,
  restoreAnimalConflictAlertAction,
  useEntityAdapters,
  type EntityAdaptersDeps,
  type EntityAdaptersStoragePort,
} from '../workspaceStore/useEntityAdapters';
import {
  clearPhotoCache,
  createBudgetedPhotoCache,
  forgetPhoto,
  loadAnimalPhotoDataUrlsBatchWith,
  loadFeedBatchTagPhotoDataUrlWith,
  loadLedgerEntryReceiptPhotoDataUrlWith,
  rememberPhoto,
  usePhotoCache,
} from '../workspaceStore/usePhotoCache';
import {
  addOptimizedAnimalPhotosAction,
  deleteAnimalPhotoAction,
  setPrimaryAnimalPhotoAction,
  updateAnimalPhotoCaptionAction,
  usePhotoMutations,
  type PhotoMutationDeps,
} from '../workspaceStore/usePhotoMutations';
import {
  deleteOpfsVaultBackupAction,
  describeOpfsVaultBackup,
  downloadOpfsVaultBackupAction,
  formatRestoreMigrationNote,
  saveManualOpfsVaultBackupAction,
  useOpfsVaultActions,
  type OpfsVaultDeps,
  type OpfsVaultStoragePort,
} from '../workspaceStore/useOpfsVaultActions';
import {
  offloadAnimalsToColdStoreAction,
  useOpfsColdOffload,
  type OpfsColdOffloadDeps,
  type OpfsColdStorePort,
} from '../workspaceStore/useOpfsColdOffload';

const TS = '2026-01-15T12:00:00.000Z';

const photo = (over: Partial<AnimalPhoto> = {}): AnimalPhoto =>
  ({
    id: 'p1',
    species: 'Rabbit',
    animalId: 'a1',
    isPrimary: true,
    sortOrder: 0,
    caption: '',
    originalFileName: 'front.jpg',
    mimeType: 'image/jpeg',
    width: 640,
    height: 480,
    originalBytes: 4000,
    storedBytes: 2000,
    thumbnailDataUrl: 'data:thumb-1',
    dataUrl: 'data:full-1',
    _rev: 1,
    createdAt: TS,
    updatedAt: TS,
    ...over,
  }) as AnimalPhoto;

const snapshotWith = (over: Partial<WorkspaceSnapshot> = {}): WorkspaceSnapshot =>
  makeEmptySnapshot(over);

const cache = () => new BoundedPhotoDataCache(16, 1 << 20);

describe('photo cache plumbing', () => {
  it('builds a budgeted cache and mutates it through the ref helpers', () => {
    const built = createBudgetedPhotoCache();
    expect(built).toBeInstanceOf(BoundedPhotoDataCache);

    const ref = { current: cache() };
    rememberPhoto(ref, 'p1', 'data:remembered');
    expect(ref.current.get('p1')).toBe('data:remembered');
    forgetPhoto(ref, 'p1');
    expect(ref.current.get('p1')).toBeFalsy();
    rememberPhoto(ref, 'p2', 'data:again');
    clearPhotoCache(ref);
    expect(ref.current.get('p2')).toBeFalsy();
  });

  it('returns no batch for ids that are empty or duplicated into nothing', async () => {
    await expect(loadAnimalPhotoDataUrlsBatchWith(cache(), { current: null }, { current: null }, ['', ''])).resolves.toEqual({});
  });

  it('fills a batch from the cache, the snapshot and the adapter, then falls back to thumbnails', async () => {
    const c = cache();
    c.set('p1', 'data:cached');
    const snapshot = snapshotWith({
      animalPhotos: [photo({ id: 'p1' }), photo({ id: 'p2', dataUrl: '' }), photo({ id: 'p3', dataUrl: '', thumbnailDataUrl: 'data:thumb-3' })],
    });
    const loadAnimalPhotoDataUrlsBatch = vi.fn(async (ids: string[]) => ({
      [ids[0]]: 'data:fetched',
    }));
    const adapterRef = { current: { loadAnimalPhotoDataUrlsBatch } as unknown as StorageAdapter };

    const result = await loadAnimalPhotoDataUrlsBatchWith(c, adapterRef, { current: snapshot }, ['p1', 'p2', 'p3', 'p3']);

    expect(result).toEqual({ p1: 'data:cached', p2: 'data:fetched', p3: 'data:thumb-3' });
    expect(c.get('p2')).toBe('data:fetched');
    expect(loadAnimalPhotoDataUrlsBatch).toHaveBeenCalledWith(['p2', 'p3']);
  });

  it('caps a batch at sixty ids and survives an adapter read that rejects', async () => {
    const ids = Array.from({ length: 70 }, (_, i) => `x${i}`);
    const failing = vi.fn(async () => Promise.reject(new Error('offline')));
    const adapterRef = { current: { loadAnimalPhotoDataUrlsBatch: failing } as unknown as StorageAdapter };
    const snapshot = snapshotWith({ animalPhotos: [photo({ id: 'x0', dataUrl: '', thumbnailDataUrl: 'data:thumb-x0' })] });

    const result = await loadAnimalPhotoDataUrlsBatchWith(cache(), adapterRef, { current: snapshot }, ids);

    expect(failing).toHaveBeenCalledTimes(1);
    expect((failing.mock.calls[0] as unknown as [string[]])[0]).toHaveLength(60);
    expect(result.x0).toBe('data:thumb-x0');
    expect(Object.keys(result)).toHaveLength(1);
  });

  it('reads a feed tag photo from the cache, the snapshot, the adapter and the thumbnail', async () => {
    const c = cache();
    const snapshot = snapshotWith({
      feedBatches: [
        { id: 'b1', tagPhotoDataUrl: 'data:tag-1' },
        { id: 'b2', tagPhotoThumbnailDataUrl: 'data:tag-thumb-2' },
        { id: 'b3' },
      ] as WorkspaceSnapshot['feedBatches'],
    });
    const ref = { current: snapshot };
    const loadFeedBatchTagPhotoDataUrl = vi.fn(async (id: string) => (id === 'b3' ? 'data:tag-3' : null));
    const adapterRef = { current: { loadFeedBatchTagPhotoDataUrl } as unknown as StorageAdapter };

    expect(await loadFeedBatchTagPhotoDataUrlWith(c, adapterRef, ref, '')).toBeNull();
    c.set('feed-tag:b9', 'data:tag-cached');
    expect(await loadFeedBatchTagPhotoDataUrlWith(c, adapterRef, ref, 'b9')).toBe('data:tag-cached');
    expect(await loadFeedBatchTagPhotoDataUrlWith(c, adapterRef, ref, 'b1')).toBe('data:tag-1');
    expect(await loadFeedBatchTagPhotoDataUrlWith(c, adapterRef, ref, 'b2')).toBe('data:tag-thumb-2');
    expect(await loadFeedBatchTagPhotoDataUrlWith(c, adapterRef, ref, 'b3')).toBe('data:tag-3');
    expect(c.get('feed-tag:b3')).toBe('data:tag-3');
  });

  it('reads a ledger receipt photo down the same lookup order', async () => {
    const c = cache();
    const snapshot = snapshotWith({
      ledgerEntries: [
        { id: 'l1', receiptPhotoDataUrl: 'data:receipt-1' },
        { id: 'l2', receiptPhotoThumbnailDataUrl: 'data:receipt-thumb-2' },
        { id: 'l3' },
      ] as WorkspaceSnapshot['ledgerEntries'],
    });
    const ref = { current: snapshot };
    const loadLedgerEntryReceiptPhotoDataUrl = vi.fn(async (id: string) => (id === 'l3' ? 'data:receipt-3' : null));
    const adapterRef = { current: { loadLedgerEntryReceiptPhotoDataUrl } as unknown as StorageAdapter };

    expect(await loadLedgerEntryReceiptPhotoDataUrlWith(c, adapterRef, ref, '')).toBeNull();
    c.set('ledger-receipt:l9', 'data:receipt-cached');
    expect(await loadLedgerEntryReceiptPhotoDataUrlWith(c, adapterRef, ref, 'l9')).toBe('data:receipt-cached');
    expect(await loadLedgerEntryReceiptPhotoDataUrlWith(c, adapterRef, ref, 'l1')).toBe('data:receipt-1');
    expect(await loadLedgerEntryReceiptPhotoDataUrlWith(c, adapterRef, ref, 'l2')).toBe('data:receipt-thumb-2');
    expect(await loadLedgerEntryReceiptPhotoDataUrlWith(c, adapterRef, ref, 'l3')).toBe('data:receipt-3');
    expect(c.get('ledger-receipt:l3')).toBe('data:receipt-3');
  });

  it('serves every loader through the mounted hook', async () => {
    const snapshot = snapshotWith({
      animalPhotos: [photo({ id: 'p1' })],
      feedBatches: [{ id: 'b1', tagPhotoDataUrl: 'data:tag-1' }] as WorkspaceSnapshot['feedBatches'],
      ledgerEntries: [{ id: 'l1', receiptPhotoDataUrl: 'data:receipt-1' }] as WorkspaceSnapshot['ledgerEntries'],
    });
    const adapterRef = { current: null };
    const snapshotRef = { current: snapshot };
    const { result } = renderHook(() => usePhotoCache({ adapterRef, snapshotRef, snapshot }));

    expect(result.current.photoCacheRef.current).toBeInstanceOf(BoundedPhotoDataCache);
    await expect(result.current.loadAnimalPhotoDataUrl('p1')).resolves.toBe('data:full-1');
    await expect(result.current.loadAnimalPhotoDataUrlsBatch(['p1'])).resolves.toEqual({ p1: 'data:full-1' });
    await expect(result.current.loadFeedBatchTagPhotoDataUrl('b1')).resolves.toBe('data:tag-1');
    await expect(result.current.loadLedgerEntryReceiptPhotoDataUrl('l1')).resolves.toBe('data:receipt-1');
  });
});

function photoDeps(over: Partial<PhotoMutationDeps> = {}) {
  const adapter = {
    saveAnimalPhotosBatch: vi.fn<(photos: AnimalPhoto[]) => Promise<void>>().mockResolvedValue(undefined),
    saveAnimalPhoto: vi.fn<(photo: AnimalPhoto) => Promise<void>>().mockResolvedValue(undefined),
    deleteAnimalPhoto: vi.fn<(photoId: string) => Promise<void>>().mockResolvedValue(undefined),
  };
  const deps: PhotoMutationDeps = {
    enqueueStoreMutation: (async <T,>(task: () => Promise<T>) => task()) as PhotoMutationDeps['enqueueStoreMutation'],
    snapshotRef: { current: snapshotWith({ animalPhotos: [photo()] }) },
    adapter,
    deviceId: 'device-1',
    nextEntityRev: () => 2,
    allocateNextLogicalCounter: () => 7,
    nowIsoUtc: () => TS,
    recordOutboxOps: vi.fn(async () => undefined),
    reloadFromAdapter: vi.fn(async () => undefined),
    notify: vi.fn(),
    reportPersistenceFailure: vi.fn(),
    rememberPhoto: vi.fn(),
    forgetPhoto: vi.fn(),
    ...over,
  };
  return { deps, adapter };
}

const payload = {
  originalFileName: 'front.jpg',
  mimeType: 'image/jpeg',
  width: 640,
  height: 480,
  originalBytes: 4000,
  storedBytes: 1000,
  savingsPercent: 75,
  thumbnailDataUrl: 'data:thumb',
  dataUrl: 'data:full',
  caption: '  Front view  ',
};

describe('photo mutations', () => {
  it('saves nothing for an empty payload list', async () => {
    const { deps, adapter } = photoDeps();
    await expect(addOptimizedAnimalPhotosAction(deps, makeAnimal('a1'), [])).resolves.toBe(0);
    expect(adapter.saveAnimalPhotosBatch).not.toHaveBeenCalled();
  });

  it('adds a first photo as primary and reports the bytes it saved', async () => {
    const { deps, adapter } = photoDeps({
      snapshotRef: { current: snapshotWith({ animals: [makeAnimal('a1')] }) },
    });
    const count = await addOptimizedAnimalPhotosAction(deps, makeAnimal('a1'), [payload]);

    expect(count).toBe(1);
    expect(adapter.saveAnimalPhotosBatch).toHaveBeenCalledTimes(1);
    expect(adapter.saveAnimalPhotosBatch.mock.calls[0][0][0]).toMatchObject({
      animalId: 'a1',
      isPrimary: true,
      caption: 'Front view',
      sortOrder: 0,
    });
    expect(deps.rememberPhoto).toHaveBeenCalledTimes(1);
    expect(deps.recordOutboxOps).toHaveBeenCalledTimes(1);
    expect(deps.reloadFromAdapter).toHaveBeenCalledTimes(1);
    expect(String((deps.notify as ReturnType<typeof vi.fn>).mock.calls[0][0])).toContain('saved 75%');
  });

  it('appends after an existing primary without promoting the new photo', async () => {
    const { deps, adapter } = photoDeps({
      snapshotRef: {
        current: snapshotWith({
          animals: [makeAnimal('a1')],
          animalPhotos: [photo({ id: 'p0', isPrimary: true, sortOrder: 0 })],
        }),
      },
    });
    await addOptimizedAnimalPhotosAction(deps, makeAnimal('a1'), [{ ...payload, originalBytes: 0, storedBytes: 0 }]);

    const saved = adapter.saveAnimalPhotosBatch.mock.calls[0][0];
    expect(saved[0].isPrimary).toBe(false);
    expect(saved[0].sortOrder).toBe(1);
    expect(String((deps.notify as ReturnType<typeof vi.fn>).mock.calls[0][0])).toBe('Added 1 photo to Animal a1.');
  });

  it('reports and rethrows when the photo batch cannot be written', async () => {
    const err = new Error('quota');
    const { deps } = photoDeps({
      snapshotRef: { current: snapshotWith({ animals: [makeAnimal('a1')] }) },
      adapter: {
        saveAnimalPhotosBatch: vi.fn(async () => Promise.reject(err)),
        saveAnimalPhoto: vi.fn(async () => undefined),
        deleteAnimalPhoto: vi.fn(async () => undefined),
      },
    });
    await expect(addOptimizedAnimalPhotosAction(deps, makeAnimal('a1'), [payload])).rejects.toBe(err);
    expect(deps.reportPersistenceFailure).toHaveBeenCalledWith('save photo(s) for Animal a1', err);
  });

  it('does nothing when the primary switch has no snapshot or no photos', async () => {
    const noSnapshot = photoDeps({ snapshotRef: { current: null } });
    await setPrimaryAnimalPhotoAction(noSnapshot.deps, 'a1', 'p1');
    expect(noSnapshot.adapter.saveAnimalPhotosBatch).not.toHaveBeenCalled();

    const noPhotos = photoDeps({ snapshotRef: { current: snapshotWith() } });
    await setPrimaryAnimalPhotoAction(noPhotos.deps, 'a1', 'p1');
    expect(noPhotos.adapter.saveAnimalPhotosBatch).not.toHaveBeenCalled();
  });

  it('promotes the chosen photo and demotes its siblings', async () => {
    const { deps, adapter } = photoDeps({
      snapshotRef: {
        current: snapshotWith({
          animalPhotos: [photo({ id: 'p1' }), photo({ id: 'p2', isPrimary: false, sortOrder: 1 })],
        }),
      },
    });
    await setPrimaryAnimalPhotoAction(deps, 'a1', 'p2');

    const saved = adapter.saveAnimalPhotosBatch.mock.calls[0][0];
    expect(saved.map((p) => [p.id, p.isPrimary])).toEqual([
      ['p1', false],
      ['p2', true],
    ]);
    expect(deps.notify).toHaveBeenCalledWith('Primary cover photo updated (available for pedigrees).');
  });

  it('survives a failed primary switch by reporting it', async () => {
    const err = new Error('locked');
    const { deps } = photoDeps({
      adapter: {
        saveAnimalPhotosBatch: vi.fn(async () => Promise.reject(err)),
        saveAnimalPhoto: vi.fn(async () => undefined),
        deleteAnimalPhoto: vi.fn(async () => undefined),
      },
    });
    await setPrimaryAnimalPhotoAction(deps, 'a1', 'p1');
    expect(deps.reportPersistenceFailure).toHaveBeenCalledWith('update primary cover photo', err);
  });

  it('retitles a photo and stays silent, or does nothing when it is gone', async () => {
    const { deps, adapter } = photoDeps();
    await updateAnimalPhotoCaptionAction(deps, 'p1', '  New caption  ');
    expect(adapter.saveAnimalPhoto.mock.calls[0][0].caption).toBe('New caption');
    expect(deps.notify).not.toHaveBeenCalled();

    await updateAnimalPhotoCaptionAction(deps, 'missing', 'Ignored');
    expect(adapter.saveAnimalPhoto).toHaveBeenCalledTimes(1);

    await updateAnimalPhotoCaptionAction(photoDeps({ snapshotRef: { current: null } }).deps, 'p1', 'x');
  });

  it('reports a caption write that fails', async () => {
    const err = new Error('readonly');
    const { deps } = photoDeps({
      adapter: {
        saveAnimalPhotosBatch: vi.fn(async () => undefined),
        saveAnimalPhoto: vi.fn(async () => Promise.reject(err)),
        deleteAnimalPhoto: vi.fn(async () => undefined),
      },
    });
    await updateAnimalPhotoCaptionAction(deps, 'p1', 'x');
    expect(deps.reportPersistenceFailure).toHaveBeenCalledWith('update photo caption', err);
  });

  it('deletes a non-primary photo without promoting anything', async () => {
    const { deps, adapter } = photoDeps({
      snapshotRef: {
        current: snapshotWith({ animalPhotos: [photo({ id: 'p1' }), photo({ id: 'p2', isPrimary: false, sortOrder: 1 })] }),
      },
    });
    await deleteAnimalPhotoAction(deps, 'p2');

    expect(adapter.deleteAnimalPhoto).toHaveBeenCalledWith('p2');
    expect(deps.forgetPhoto).toHaveBeenCalledWith('p2');
    expect(adapter.saveAnimalPhoto).not.toHaveBeenCalled();
    expect(deps.notify).toHaveBeenCalledWith('Photo removed.');
  });

  it('promotes the next sibling when the primary is deleted, and skips when it was alone', async () => {
    const { deps, adapter } = photoDeps({
      snapshotRef: {
        current: snapshotWith({ animalPhotos: [photo({ id: 'p1' }), photo({ id: 'p2', isPrimary: false, sortOrder: 1 })] }),
      },
    });
    await deleteAnimalPhotoAction(deps, 'p1');
    expect(adapter.saveAnimalPhoto.mock.calls[0][0].id).toBe('p2');
    expect(adapter.saveAnimalPhoto.mock.calls[0][0].isPrimary).toBe(true);

    const alone = photoDeps();
    await deleteAnimalPhotoAction(alone.deps, 'p1');
    expect(alone.adapter.saveAnimalPhoto).not.toHaveBeenCalled();
  });

  it('reports a failed delete and does nothing without a snapshot', async () => {
    const err = new Error('offline');
    const { deps } = photoDeps({
      adapter: {
        saveAnimalPhotosBatch: vi.fn(async () => undefined),
        saveAnimalPhoto: vi.fn(async () => undefined),
        deleteAnimalPhoto: vi.fn(async () => Promise.reject(err)),
      },
    });
    await deleteAnimalPhotoAction(deps, 'p1');
    expect(deps.reportPersistenceFailure).toHaveBeenCalledWith('delete photo', err);

    const empty = photoDeps({ snapshotRef: { current: null } });
    await deleteAnimalPhotoAction(empty.deps, 'p1');
    expect(empty.adapter.deleteAnimalPhoto).not.toHaveBeenCalled();
  });

  it('runs every mutation wrapper returned by the mounted hook', async () => {
    const { deps } = photoDeps();
    const { result } = renderHook(() => usePhotoMutations(deps));

    await act(async () => {
      await expect(result.current.addOptimizedAnimalPhotos(makeAnimal('a1'), [])).resolves.toBe(0);
      await result.current.setPrimaryAnimalPhoto('a1', 'p1');
      await result.current.updateAnimalPhotoCaption('p1', 'Caption');
      await result.current.deleteAnimalPhoto('p1');
    });
    // Only the primary switch writes a batch; the empty add returns before any write.
    expect(deps.adapter.saveAnimalPhotosBatch).toHaveBeenCalledTimes(1);
    expect(deps.adapter.saveAnimalPhoto).toHaveBeenCalledTimes(1);
    expect(deps.adapter.deleteAnimalPhoto).toHaveBeenCalledTimes(1);
  });
});

function entityStorage() {
  return {
    saveAnimal: vi.fn<(animal: Animal) => Promise<void>>().mockResolvedValue(undefined),
    saveAnimalPhotosBatch: vi.fn<(photos: AnimalPhoto[]) => Promise<void>>().mockResolvedValue(undefined),
    saveAnimalsBatch: vi.fn<(animals: Animal[]) => Promise<void>>().mockResolvedValue(undefined),
    saveBreeding: vi.fn().mockResolvedValue(undefined),
    deleteAnimalsBatch: vi.fn<(ids: string[]) => Promise<void>>().mockResolvedValue(undefined),
    replaceAnimalsWithStubsBatch: vi.fn(async () => {}),
    saveAnimalPhoto: vi.fn<(photo: AnimalPhoto) => Promise<void>>().mockResolvedValue(undefined),
    deleteAnimalPhoto: vi.fn<(photoId: string) => Promise<void>>().mockResolvedValue(undefined),
    saveCage: vi.fn<(cage: unknown) => Promise<void>>().mockResolvedValue(undefined),
    deleteCage: vi.fn<(id: string) => Promise<void>>().mockResolvedValue(undefined),
  };
}

function entityDeps(over: Partial<EntityAdaptersDeps> = {}) {
  const adapter = entityStorage();
  const snapshot = snapshotWith({
    animals: [
      makeAnimal('a1', { tattoo: 'DUP-1', cageLocation: 'R-1' }),
      makeAnimal('a2', { tattoo: 'DUP-1' }),
    ],
    cages: [],
  });
  const deps: EntityAdaptersDeps = {
    enqueueStoreMutation: (async <T,>(task: () => Promise<T>) => task()) as EntityAdaptersDeps['enqueueStoreMutation'],
    snapshotRef: { current: snapshot },
    deviceId: 'device-1',
    nextEntityRev: () => 3,
    allocateNextLogicalCounter: () => 9,
    nowIsoUtc: () => TS,
    recordOutboxOps: vi.fn(async () => undefined),
    reloadFromAdapter: vi.fn(async () => undefined),
    notify: vi.fn(),
    reportPersistenceFailure: vi.fn(),
    adapterRef: { current: adapter as unknown as EntityAdaptersStoragePort },
    snapshot,
    reloadFromAdapterSilently: vi.fn(async () => undefined),
    rememberPhoto: vi.fn(),
    forgetPhoto: vi.fn(),
    saveSafetyRollingBackup: vi.fn(async () => undefined),
    selectedAnimalId: 'a1',
    pedigreeAnimalId: 'a1',
    setSelectedAnimalId: vi.fn(),
    setPedigreeAnimalId: vi.fn(),
    isOpfsSupported: () => true,
    getOffloadAnimals: () => null,
    ...over,
  };
  return { deps, adapter, snapshot };
}

describe('entity adapters', () => {
  it('ignores an empty conflict list without queueing a write', async () => {
    const { deps, adapter } = entityDeps();
    await ignoreAnimalConflictsAction(deps, 'a1', []);
    expect(adapter.saveAnimal).not.toHaveBeenCalled();
  });

  it('acknowledges conflict kinds by revision and reloads the row', async () => {
    const { deps, adapter } = entityDeps();
    await ignoreAnimalConflictsAction(deps, 'a1', ['duplicate_tattoo']);

    expect(adapter.saveAnimal).toHaveBeenCalledTimes(1);
    const saved = adapter.saveAnimal.mock.calls[0][0] as Animal;
    expect(saved._rev).toBe(3);
    expect(saved.ignoredConflicts).toEqual(['duplicate_tattoo']);
    expect(deps.reloadFromAdapter).toHaveBeenCalledTimes(1);
    expect(String((deps.notify as ReturnType<typeof vi.fn>).mock.calls[0][0])).toContain('Conflict alert ignored for');
  });

  it('skips the conflict write without a snapshot, a row or an adapter', async () => {
    const noSnapshot = entityDeps({ snapshotRef: { current: null } });
    await ignoreAnimalConflictsAction(noSnapshot.deps, 'a1', ['duplicate_tattoo']);
    expect(noSnapshot.adapter.saveAnimal).not.toHaveBeenCalled();

    const noRow = entityDeps();
    await ignoreAnimalConflictsAction(noRow.deps, 'ghost', ['duplicate_tattoo']);
    expect(noRow.adapter.saveAnimal).not.toHaveBeenCalled();

    const noAdapter = entityDeps({ adapterRef: { current: null } });
    await ignoreAnimalConflictsAction(noAdapter.deps, 'a1', ['duplicate_tattoo']);
    expect(noAdapter.deps.reportPersistenceFailure).toHaveBeenCalledWith(
      'ignore conflict for Animal a1',
      expect.any(Error)
    );
  });

  it('reports a save that fails while ignoring a conflict', async () => {
    const err = new Error('disk full');
    const { deps } = entityDeps({
      adapterRef: {
        current: { ...entityStorage(), saveAnimal: vi.fn(async () => Promise.reject(err)) } as EntityAdaptersStoragePort,
      },
    });
    await ignoreAnimalConflictsAction(deps, 'a1', ['duplicate_tattoo']);
    expect(deps.reportPersistenceFailure).toHaveBeenCalledWith('ignore conflict for Animal a1', err);
  });

  it('restores an alert for selected kinds, for all kinds, and raises attention when a conflict remains', async () => {
    const { deps: selected, adapter: selectedAdapter } = entityDeps({
      snapshotRef: {
        current: snapshotWith({
          animals: [makeAnimal('a1', { tattoo: 'DUP-1', ignoredConflicts: ['duplicate_tattoo', 'parent_sex_mismatch'] })],
        }),
      },
    });
    await restoreAnimalConflictAlertAction(selected, 'a1', ['parent_sex_mismatch']);
    expect((selectedAdapter.saveAnimal.mock.calls[0][0] as Animal).ignoredConflicts).toEqual(['duplicate_tattoo']);

    const { deps: all, adapter: allAdapter } = entityDeps({
      snapshotRef: {
        current: snapshotWith({
          animals: [
            makeAnimal('a1', { tattoo: 'DUP-1', ignoredConflicts: ['duplicate_tattoo'] }),
            makeAnimal('a2', { tattoo: 'DUP-1' }),
          ],
        }),
      },
    });
    await restoreAnimalConflictAlertAction(all, 'a1');
    const raised = allAdapter.saveAnimal.mock.calls[0][0] as Animal;
    expect(raised.ignoredConflicts).toEqual([]);
    expect(raised.needsAttention).toBe(true);
    expect(all.notify).toHaveBeenCalledWith('Conflict alert re-enabled for Animal a1.');
  });

  it('skips a restore without a snapshot or without the row', async () => {
    const noSnapshot = entityDeps({ snapshotRef: { current: null } });
    await restoreAnimalConflictAlertAction(noSnapshot.deps, 'a1');
    expect(noSnapshot.adapter.saveAnimal).not.toHaveBeenCalled();

    const noRow = entityDeps();
    await restoreAnimalConflictAlertAction(noRow.deps, 'ghost');
    expect(noRow.adapter.saveAnimal).not.toHaveBeenCalled();
  });

  it('reports a failed restore', async () => {
    const err = new Error('locked');
    const locked = entityDeps({
      adapterRef: {
        current: { ...entityStorage(), saveAnimal: vi.fn(async () => Promise.reject(err)) } as EntityAdaptersStoragePort,
      },
    });
    await restoreAnimalConflictAlertAction(locked.deps, 'a1');
    expect(locked.deps.reportPersistenceFailure).toHaveBeenCalledWith('restore conflict alert for Animal a1', err);

    const noAdapter = entityDeps({ adapterRef: { current: null } });
    await restoreAnimalConflictAlertAction(noAdapter.deps, 'a1');
    expect(noAdapter.deps.reportPersistenceFailure).toHaveBeenCalledWith(
      'restore conflict alert for Animal a1',
      expect.any(Error)
    );
  });

  it('assigns, trims, clears and skips a cage move', async () => {
    const { deps, adapter } = entityDeps();
    await expect(assignAnimalToCageAction(deps, 'a1', '  Barn B  ')).resolves.toBe(true);
    expect((adapter.saveAnimal.mock.calls[0][0] as Animal).cageLocation).toBe('Barn B');
    expect(String((deps.notify as ReturnType<typeof vi.fn>).mock.calls[0][0])).toBe('Assigned Animal a1 to Barn B.');

    const same = entityDeps();
    await expect(assignAnimalToCageAction(same.deps, 'a1', 'R-1')).resolves.toBe(true);
    expect(same.adapter.saveAnimal).not.toHaveBeenCalled();

    const cleared = entityDeps();
    await expect(assignAnimalToCageAction(cleared.deps, 'a1', '')).resolves.toBe(true);
    expect(String((cleared.deps.notify as ReturnType<typeof vi.fn>).mock.calls[0][0])).toBe(
      'Removed Animal a1 from cage assignment.'
    );
  });

  it('refuses a cage move for a missing, offloaded or unloaded row', async () => {
    const missing = entityDeps();
    await expect(assignAnimalToCageAction(missing.deps, 'ghost', 'Barn C')).resolves.toBe(false);

    const offloaded = entityDeps({
      snapshotRef: {
        current: snapshotWith({ animals: [makeAnimal('a1', { cageLocation: 'R-1', offloadedColdKey: 'arc-1' })] }),
      },
    });
    await expect(assignAnimalToCageAction(offloaded.deps, 'a1', 'Barn C')).resolves.toBe(false);

    const noSnapshot = entityDeps({ snapshotRef: { current: null }, snapshot: null });
    await expect(assignAnimalToCageAction(noSnapshot.deps, 'a1', 'Barn C')).resolves.toBe(false);
  });

  it('returns false and reports when the cage move cannot be saved', async () => {
    const err = new Error('readonly');
    const { deps } = entityDeps({
      adapterRef: {
        current: { ...entityStorage(), saveAnimal: vi.fn(async () => Promise.reject(err)) } as EntityAdaptersStoragePort,
      },
    });
    await expect(assignAnimalToCageAction(deps, 'a1', 'Barn D')).resolves.toBe(false);
    expect(deps.reportPersistenceFailure).toHaveBeenCalledWith('assign Animal a1 to cage', err);
  });

  it('exposes stable façades and the cage actions through the mounted hook', async () => {
    const { deps, adapter } = entityDeps();
    const { result } = renderHook(() => useEntityAdapters(deps));
    const first = result.current.animalsCrudAdapter;

    await act(async () => {
      await first.saveAnimal(makeAnimal('a1'));
      await first.saveAnimalPhotosBatch([]);
      await first.saveAnimalsBatch([]);
      await first.deleteAnimalsBatch(['a1']);
      await first.replaceAnimalsWithStubsBatch([]);
      await first.deleteAnimalPhotosBatch?.(['p1']);
      await expect(first.syncFromPersistedStorageIfStale?.()).resolves.toBe(false);

      await result.current.photoMutationAdapter.saveAnimalPhotosBatch([]);
      await result.current.photoMutationAdapter.saveAnimalPhoto(photo());
      await result.current.photoMutationAdapter.deleteAnimalPhoto('p1');

      await result.current.assignAnimalToCage('a1', 'Barn E');
      await result.current.ignoreAnimalConflicts('a1', ['duplicate_tattoo']);
      await result.current.restoreAnimalConflictAlert('a1', ['duplicate_tattoo']);
    });

    expect(adapter.saveAnimal).toHaveBeenCalled();
    expect(adapter.saveCage).not.toHaveBeenCalled();
    expect(result.current.entityCrudPorts).toBeTruthy();

    const { result: second } = renderHook(() => useEntityAdapters(entityDeps().deps));
    const stale = second.current.animalsCrudAdapter;
    const { result: third } = renderHook(() =>
      useEntityAdapters(entityDeps({ adapterRef: { current: { ...entityStorage(), syncFromPersistedStorageIfStale: undefined } } }).deps)
    );
    await act(async () => {
      await expect(third.current.animalsCrudAdapter.syncFromPersistedStorageIfStale?.()).resolves.toBe(false);
    });
    expect(stale).toBeTruthy();
  });

  it('saves and deletes a cage through the hook', async () => {
    const { deps, adapter } = entityDeps();
    const { result } = renderHook(() => useEntityAdapters(deps));

    await act(async () => {
      await expect(
        result.current.saveCage({ species: 'Rabbit', label: ' Barn A ', section: 'Main', capacity: 4, notes: '' })
      ).resolves.toBe(true);
    });
    expect(adapter.saveCage).toHaveBeenCalledTimes(1);
    expect((adapter.saveCage.mock.calls[0][0] as { label: string }).label).toBe('Barn A');

    const failing = entityDeps({
      adapterRef: {
        current: { ...entityStorage(), saveCage: vi.fn(async () => Promise.reject(new Error('readonly'))) } as EntityAdaptersStoragePort,
      },
    });
    const failingHook = renderHook(() => useEntityAdapters(failing.deps));
    await act(async () => {
      await expect(
        failingHook.result.current.saveCage({ species: 'Rabbit', label: 'Barn B', section: 'Main', capacity: 1, notes: '' })
      ).resolves.toBe(false);
    });
    expect(failing.deps.reportPersistenceFailure).toHaveBeenCalledWith('save location Barn B', expect.any(Error));

    await act(async () => {
      await result.current.deleteCage('cage-9');
    });
    expect(adapter.deleteCage).toHaveBeenCalledWith('cage-9');
    expect(deps.notify).toHaveBeenCalledWith('Cage/location removed.');
  });
});

const vaultMeta = (over: Partial<VaultBackupMetadata> = {}): VaultBackupMetadata =>
  ({
    key: 'vault-1',
    fileName: 'pedigree-vault.json',
    kind: 'manual',
    schemaVersion: 3,
    createdAtIso: TS,
    createdByAppVersion: '1.0.0',
    workspaceName: 'Test',
    animalCount: 3,
    photoCount: 2,
    speciesCount: 1,
    byteSize: 2048,
    checksumSha256: 'abc',
    source: 'opfs',
    ...over,
  }) as VaultBackupMetadata;

function vaultPort(over: Partial<OpfsVaultStoragePort> = {}): OpfsVaultStoragePort {
  return {
    isOpfsSupported: vi.fn(() => true),
    saveRollingSnapshotBackup: vi.fn(async () => true),
    saveOpfsVaultBackup: vi.fn(async () => vaultMeta()),
    loadOpfsVaultBackup: vi.fn(async () => null),
    readOpfsVaultBackupBlob: vi.fn(async () => null),
    deleteOpfsVaultBackup: vi.fn(async () => true),
    downloadBlobDirect: vi.fn(async () => undefined),
    ...over,
  } as OpfsVaultStoragePort;
}

function vaultDeps(over: Partial<OpfsVaultDeps> = {}) {
  const storage = vaultPort();
  const deps: OpfsVaultDeps = {
    notify: vi.fn(),
    reportPersistenceFailure: vi.fn(),
    snapshot: snapshotWith({ animals: [makeAnimal('a1')] }),
    snapshotRef: { current: snapshotWith({ animals: [makeAnimal('a1')] }) },
    wipedRecoveryDetected: false,
    opfsVaultBackups: [],
    hydrateSnapshotForExport: vi.fn(async (s: WorkspaceSnapshot) => s),
    saveSafetyRollingBackup: vi.fn(async () => undefined),
    mirrorToNativeVault: vi.fn(async () => false),
    replaceSnapshot: vi.fn(async () => undefined),
    clearPhotoCache: vi.fn(),
    clearLocalSyncAndBackupReminderState: vi.fn(async () => undefined),
    clearWipedRecoveryContext: vi.fn(),
    getActiveSpeciesName: vi.fn(() => 'Rabbits'),
    setActiveSpeciesName: vi.fn(),
    reloadFromAdapter: vi.fn(async () => undefined),
    refreshVaultAndColdStore: vi.fn(async () => undefined),
    refreshStorageStatus: vi.fn(),
    recordBackupExport: vi.fn(async () => undefined),
    enqueueStoreMutation: (async <T,>(task: () => Promise<T>) => task()) as OpfsVaultDeps['enqueueStoreMutation'],
    storage,
    ...over,
  };
  return { deps, storage };
}

describe('opfs vault actions', () => {
  it('describes a backup by key or by file name, and nothing else', () => {
    const backups = [vaultMeta()];
    expect(describeOpfsVaultBackup(backups, 'vault-1')?.key).toBe('vault-1');
    expect(describeOpfsVaultBackup(backups, 'pedigree-vault.json')?.key).toBe('vault-1');
    expect(describeOpfsVaultBackup(backups, 'other')).toBeNull();
    expect(formatRestoreMigrationNote(2, 3)).toBe(' (migrated v2 → v3)');
    expect(formatRestoreMigrationNote(3, 3)).toBe('');
  });

  it('writes a manual snapshot to OPFS without recording a JSON export', async () => {
    const { deps } = vaultDeps();
    const meta = await saveManualOpfsVaultBackupAction(deps, '  Note  ');

    expect(meta?.key).toBe('vault-1');
    expect(deps.recordBackupExport).not.toHaveBeenCalled();
    expect(String((deps.notify as ReturnType<typeof vi.fn>).mock.calls[0][0])).toContain('Saved Backup Copy');
  });

  it('falls back to the rolling vault when OPFS is unavailable, with and without the native mirror', async () => {
    const { deps } = vaultDeps({ storage: vaultPort({ isOpfsSupported: vi.fn(() => false) }) });
    await expect(saveManualOpfsVaultBackupAction(deps)).resolves.toBeNull();
    expect(deps.recordBackupExport).not.toHaveBeenCalled();
    expect(String((deps.notify as ReturnType<typeof vi.fn>).mock.calls[0][0])).toContain('local file storage unavailable');

    const mirrored = vaultDeps({
      storage: vaultPort({ isOpfsSupported: vi.fn(() => false) }),
      mirrorToNativeVault: vi.fn(async () => true),
    });
    await saveManualOpfsVaultBackupAction(mirrored.deps);
    expect(String((mirrored.deps.notify as ReturnType<typeof vi.fn>).mock.calls[0][0])).toBe(
      'Saved Backup Copy.'
    );
    expect(mirrored.deps.refreshStorageStatus).toHaveBeenCalledTimes(1);
  });

  it('does nothing without a snapshot and reports a failed vault write', async () => {
    const { deps } = vaultDeps({ snapshot: null });
    await expect(saveManualOpfsVaultBackupAction(deps)).resolves.toBeNull();

    // The destination writes settle independently; a hydrate failure still aborts and reports.
    const err = new Error('quota');
    const failing = vaultDeps({ hydrateSnapshotForExport: vi.fn(async () => Promise.reject(err)) });
    await expect(saveManualOpfsVaultBackupAction(failing.deps)).rejects.toBe(err);
    expect(failing.deps.reportPersistenceFailure).toHaveBeenCalledWith('save backup snapshot', err);
  });

  it('downloads a vault backup by its listed file name, or reports an unreadable one', async () => {
    const listed = vaultDeps();
    await downloadOpfsVaultBackupAction(listed.deps, 'vault-1');
    expect(String((listed.deps.notify as ReturnType<typeof vi.fn>).mock.calls[0][0])).toBe(
      'Could not read that backup file. Reload and try again.'
    );

    const blob = { size: 4 } as unknown as Blob;
    const downloadBlobDirect = vi.fn(async () => undefined);
    const readBackup = vaultDeps({
      storage: vaultPort({
        readOpfsVaultBackupBlob: vi.fn(async () => ({ fileName: 'blob-name.json', blob })),
        downloadBlobDirect,
      }),
      opfsVaultBackups: [vaultMeta({ key: 'vault-2', fileName: 'listed-name.json' })],
    });
    await downloadOpfsVaultBackupAction(readBackup.deps, 'vault-2');
    expect(downloadBlobDirect).toHaveBeenCalledWith('listed-name.json', blob);

    const blobName = vaultDeps({
      storage: vaultPort({
        readOpfsVaultBackupBlob: vi.fn(async () => ({ fileName: 'blob-only.json', blob })),
      }),
    });
    await downloadOpfsVaultBackupAction(blobName.deps, 'unknown-key');
    expect(String((blobName.deps.notify as ReturnType<typeof vi.fn>).mock.calls[0][0])).toBe('Downloaded blob-only.json.');
  });

  it('deletes a vault backup and refreshes the listing', async () => {
    const { deps, storage } = vaultDeps();
    await deleteOpfsVaultBackupAction(deps, 'vault-1');
    expect(storage.deleteOpfsVaultBackup).toHaveBeenCalledWith('vault-1');
    expect(deps.refreshVaultAndColdStore).toHaveBeenCalledTimes(1);
    expect(deps.notify).toHaveBeenCalledWith('Removed backup from this browser.');
  });

  it('runs the describe, save, download, delete and restore wrappers from the mounted hook', async () => {
    const { deps } = vaultDeps({ opfsVaultBackups: [vaultMeta()] });
    const { result } = renderHook(() => useOpfsVaultActions(deps));

    expect(result.current.describeOpfsVaultBackup('vault-1')?.fileName).toBe('pedigree-vault.json');

    await act(async () => {
      await expect(result.current.saveManualOpfsVaultBackup('Note')).resolves.toBeTruthy();
      await result.current.downloadOpfsVaultBackupByKey('vault-1');
      await result.current.deleteOpfsVaultBackupByKey('vault-1');
      await result.current.restoreOpfsVaultBackup('vault-1');
      await result.current.restoreOpfsVaultBackupUnqueued('vault-1');
    });
    expect(deps.notify).toHaveBeenCalledWith('Could not verify that backup file. Pick another backup.');
  });
});

function archivePort(over: Partial<OpfsColdStorePort> = {}): OpfsColdStorePort {
  return {
    isOpfsSupported: vi.fn(() => true),
    saveOpfsColdBundle: vi.fn(async () => ({ coldKey: 'arc-1' })),
    ...over,
  } as OpfsColdStorePort;
}

function archiveDeps(over: Partial<OpfsColdOffloadDeps> = {}) {
  const snapshot = snapshotWith({ animals: [makeAnimal('a1'), makeAnimal('a2')] });
  const deps: OpfsColdOffloadDeps = {
    notify: vi.fn(),
    reportPersistenceFailure: vi.fn(),
    snapshotRef: { current: snapshot },
    loadFreshSnapshot: vi.fn(async () => snapshot),
    hydrateSnapshotForExport: vi.fn(async (s: WorkspaceSnapshot) => s),
    replaceSnapshot: vi.fn(async () => undefined),
    clearPhotoCache: vi.fn(),
    selectedAnimalId: 'a1',
    pedigreeAnimalId: null,
    clearSelectedAnimal: vi.fn(),
    clearPedigreeAnimal: vi.fn(),
    reloadFromAdapter: vi.fn(async () => undefined),
    enqueueStoreMutation: (async <T,>(task: () => Promise<T>) => task()) as OpfsColdOffloadDeps['enqueueStoreMutation'],
    buildColdBundle: vi.fn(() => ({
      indexEntry: { animalCount: 1, coldKey: 'arc-1' },
      zipBytes: new Uint8Array([1]),
      nextActiveSnapshot: snapshotWith({ animals: [makeAnimal('a2')] }),
      removedAnimalIds: ['a1'],
      stubAnimalIds: [],
      fileName: 'archive-1.zip',
    })) as unknown as OpfsColdOffloadDeps['buildColdBundle'],
    storage: archivePort(),
    ...over,
  };
  return { deps, snapshot };
}

describe('opfs cold-store offload wrappers', () => {
  it('offloads through the queued and internal wrappers of the mounted hook', async () => {
    const { deps } = archiveDeps();
    const { result } = renderHook(() => useOpfsColdOffload(deps));

    await act(async () => {
      const internal = await result.current.offloadAnimalsToColdStoreInternal(['a1']);
      expect(internal?.archivedCount).toBe(1);
      expect(deps.clearSelectedAnimal).toHaveBeenCalledTimes(1);
      await result.current.offloadAnimalsToColdStore(['a1']);
    });
    expect(deps.replaceSnapshot).toHaveBeenCalledTimes(2);
  });

  it('returns null through the hook when the browser has no archive storage', async () => {
    const { deps } = archiveDeps({ storage: archivePort({ isOpfsSupported: vi.fn(() => false) }) });
    const { result } = renderHook(() => useOpfsColdOffload(deps));

    await act(async () => {
      await expect(result.current.offloadAnimalsToColdStore(['a1'])).resolves.toBeNull();
    });
    expect(deps.notify).toHaveBeenCalledWith(
      'This browser cannot store offloaded animals, so Sold and Deceased stay in Herd → Archived. Use a newer browser.'
    );
  });

  it('keeps the queue wrapper usable when the internal call finds nothing to read', async () => {
    const { deps } = archiveDeps({ loadFreshSnapshot: vi.fn(async () => null) });
    await expect(offloadAnimalsToColdStoreAction(deps, ['a1'])).resolves.toBeNull();
    expect(deps.replaceSnapshot).not.toHaveBeenCalled();
  });
});
