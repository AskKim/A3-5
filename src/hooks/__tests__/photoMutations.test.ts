import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Animal, AnimalPhoto, WorkspaceSnapshot } from '../../domain/models';
import {
  addOptimizedAnimalPhotosAction,
  deleteAnimalPhotoAction,
  setPrimaryAnimalPhotoAction,
  updateAnimalPhotoCaptionAction,
  type PhotoMutationDeps,
} from '../workspaceStore/usePhotoMutations';
import { selectSpeciesPhotoIndex } from '../workspaceStore/speciesSelectors';
import { scopeStorageKey } from '../../storage/storageNamespace';

const PENDING_KEY = scopeStorageKey('pedigree.pendingKeeperAction.v1');

function stubPendingActionBrowser() {
  const makeStorage = () => {
    const store = new Map<string, string>();
    return {
      store,
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, String(value));
      },
      removeItem: (key: string) => {
        store.delete(key);
      },
      clear: () => store.clear(),
    };
  };
  const local = makeStorage();
  const session = makeStorage();
  vi.stubGlobal('localStorage', local);
  vi.stubGlobal('sessionStorage', session);
  vi.stubGlobal('navigator', {
    locks: {
      request: async (
        name: string,
        _options: unknown,
        callback: (lock: { name: string }) => Promise<unknown>
      ): Promise<unknown> => callback({ name }),
    },
  });
  return { local };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

const animal = { id: 'a1', name: 'Doe', species: 'Rabbit' } as Animal;

const photo = (over: Partial<AnimalPhoto> = {}): AnimalPhoto =>
  ({
    id: 'p1',
    animalId: 'a1',
    species: 'Rabbit',
    isPrimary: false,
    sortOrder: 0,
    caption: '',
    dataUrl: 'data:image/webp;base64,AA',
    thumbnailDataUrl: 'data:image/webp;base64,TT',
    _rev: 1,
    ...over,
  }) as AnimalPhoto;

const payload = (over: Record<string, unknown> = {}) =>
  ({
    originalFileName: 'one.webp',
    mimeType: 'image/webp',
    width: 100,
    height: 100,
    originalBytes: 1000,
    storedBytes: 400,
    thumbnailDataUrl: 'data:image/webp;base64,TT',
    dataUrl: 'data:image/webp;base64,AA',
    ...over,
  }) as never;

const snapshotOf = (photos: AnimalPhoto[]) =>
  ({ animals: [animal], animalPhotos: photos, settings: {} } as unknown as WorkspaceSnapshot);

function makeDeps(photos: AnimalPhoto[] = []) {
  const calls: string[] = [];
  const deps: PhotoMutationDeps = {
    enqueueStoreMutation: vi.fn(async (task: () => Promise<unknown>) => {
      calls.push('enqueue');
      return task();
    }) as unknown as <T>(task: () => Promise<T>) => Promise<T>,
    snapshotRef: { current: snapshotOf(photos) },
    adapter: {
      saveAnimalPhotosBatch: vi.fn(async () => {
        calls.push('saveBatch');
      }),
      saveAnimalPhoto: vi.fn(async () => {
        calls.push('saveOne');
      }),
      deleteAnimalPhoto: vi.fn(async () => {
        calls.push('delete');
      }),
    },
    deviceId: 'dev-1',
    nextEntityRev: vi.fn((_id: string, rev?: number) => (rev ?? 0) + 1),
    allocateNextLogicalCounter: vi.fn(() => 3),
    nowIsoUtc: vi.fn(() => '2026-02-01T00:00:00.000Z'),
    recordOutboxOps: vi.fn(async (ops) => {
      calls.push(`outbox:${ops.length}`);
    }),
    reloadFromAdapter: vi.fn(async () => {
      calls.push('reload');
    }),
    notify: vi.fn((m: string) => calls.push(`notify:${m}`)),
    reportPersistenceFailure: vi.fn((a: string) => calls.push(`fail:${a}`)),
    rememberPhoto: vi.fn(() => calls.push('remember')),
    forgetPhoto: vi.fn(() => calls.push('forget')),
  };
  return { deps, calls };
}

describe('addOptimizedAnimalPhotosAction', () => {
  it('adds records, caches them, syncs metadata-only ops and reports the count', async () => {
    const { deps, calls } = makeDeps();

    const total = await addOptimizedAnimalPhotosAction(deps, animal, [payload(), payload()]);

    expect(total).toBe(2);
    expect(deps.adapter.saveAnimalPhotosBatch).toHaveBeenCalledTimes(1);
    const records = (deps.adapter.saveAnimalPhotosBatch as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0][0] as AnimalPhoto[];
    expect(records[0].isPrimary).toBe(true);
    expect(records[1].isPrimary).toBe(false);
    expect(records.map((r) => r.sortOrder)).toEqual([0, 1]);
    expect(deps.rememberPhoto).toHaveBeenCalledTimes(2);
    const ops = (deps.recordOutboxOps as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0] as Array<
      Record<string, unknown>
    >;
    const serializedOps = JSON.stringify(ops);
    expect(serializedOps).not.toContain('data:image/webp');
    expect(serializedOps).toContain('"dataUrl":""');
    expect(deps.notify).toHaveBeenCalledWith(expect.stringContaining('saved 60%'));
    expect(calls).toEqual(['enqueue', 'saveBatch', 'remember', 'remember', 'outbox:2', 'reload', expect.stringContaining('notify:Added 2 photos to Doe')]);
  });

  it('never creates a second primary', async () => {
    const { deps } = makeDeps([photo({ id: 'p0', isPrimary: true })]);
    await addOptimizedAnimalPhotosAction(deps, animal, [payload()]);
    const records = (deps.adapter.saveAnimalPhotosBatch as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0][0] as AnimalPhoto[];
    expect(records[0].isPrimary).toBe(false);
    expect(records[0].sortOrder).toBe(1);
  });

  it('is a no-op for an empty payload list', async () => {
    const { deps } = makeDeps();
    await expect(addOptimizedAnimalPhotosAction(deps, animal, [])).resolves.toBe(0);
    expect(deps.enqueueStoreMutation).not.toHaveBeenCalled();
  });

  it('refuses a photo add when its animal is gone from the fresh snapshot', async () => {
    const { deps } = makeDeps();
    deps.snapshotRef.current = {
      animals: [],
      animalPhotos: [],
      settings: {},
    } as unknown as WorkspaceSnapshot;

    await expect(addOptimizedAnimalPhotosAction(deps, animal, [payload()])).resolves.toBe(0);

    expect(deps.adapter.saveAnimalPhotosBatch).not.toHaveBeenCalled();
    expect(deps.rememberPhoto).not.toHaveBeenCalled();
    expect(deps.recordOutboxOps).not.toHaveBeenCalled();
    expect(deps.reloadFromAdapter).not.toHaveBeenCalled();
    expect(deps.notify).not.toHaveBeenCalled();
    expect(deps.reportPersistenceFailure).not.toHaveBeenCalled();
  });

  it('adds and shows a photo for an animal with no breed and a snapshot with no photo list', async () => {
    const { deps } = makeDeps();
    const sparseAnimal = { id: 'a1', name: 'Doe', species: 'Rabbit' } as Animal;
    deps.snapshotRef.current = {
      animals: [sparseAnimal],
      settings: {},
    } as unknown as WorkspaceSnapshot;
    (deps.reloadFromAdapter as unknown as ReturnType<typeof vi.fn>).mockImplementation(async () => {
      const saved = (deps.adapter.saveAnimalPhotosBatch as unknown as ReturnType<typeof vi.fn>).mock
        .calls[0][0] as AnimalPhoto[];
      deps.snapshotRef.current = {
        animals: [sparseAnimal],
        animalPhotos: saved,
        settings: {},
      } as unknown as WorkspaceSnapshot;
    });

    const total = await addOptimizedAnimalPhotosAction(deps, sparseAnimal, [payload()]);

    expect(total).toBe(1);
    const index = selectSpeciesPhotoIndex(deps.snapshotRef.current?.animalPhotos ?? [], 'Rabbit');
    expect(index.photosByAnimalId.get('a1')).toHaveLength(1);
  });

  it('adds a photo without reading a missing species or breed field', async () => {
    const { deps } = makeDeps();
    const sparseAnimal = { id: 'a1', name: 'Doe' } as Animal;
    deps.snapshotRef.current = {
      animals: [sparseAnimal],
      settings: {},
    } as unknown as WorkspaceSnapshot;

    await expect(addOptimizedAnimalPhotosAction(deps, sparseAnimal, [payload()])).resolves.toBe(1);
    expect(deps.notify).toHaveBeenCalledWith(expect.stringContaining('Doe'));
  });

  it('reports and rethrows a failed photo write', async () => {
    const { deps } = makeDeps();
    (deps.adapter.saveAnimalPhotosBatch as unknown as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
      new Error('quota')
    );
    await expect(addOptimizedAnimalPhotosAction(deps, animal, [payload()])).rejects.toThrow('quota');
    expect(deps.reportPersistenceFailure).toHaveBeenCalledWith('save photo(s) for Doe', expect.any(Error));
  });

  it('writes a save pending mark during the photo write and clears it after success', async () => {
    const { local } = stubPendingActionBrowser();
    const { deps } = makeDeps();
    let releaseWrite!: () => void;
    (deps.adapter.saveAnimalPhotosBatch as unknown as ReturnType<typeof vi.fn>).mockImplementationOnce(
      () => new Promise<void>((resolve) => { releaseWrite = resolve; })
    );
    const pending = addOptimizedAnimalPhotosAction(deps, animal, [payload()]);
    await vi.waitFor(() => expect(releaseWrite).toBeTypeOf('function'));
    const raw = local.store.get(PENDING_KEY);
    expect(raw).toBeTruthy();
    expect(JSON.parse(raw ?? '{}')).toMatchObject({ v: 1, action: 'save' });
    expect(typeof JSON.parse(raw ?? '{}').tabId).toBe('string');

    releaseWrite();
    await expect(pending).resolves.toBe(1);
    expect([...local.store.keys()].filter((key) => key.includes('pendingKeeperAction'))).toEqual([]);
  });

  it('clears the save pending mark when the photo write fails', async () => {
    const { local } = stubPendingActionBrowser();
    const { deps } = makeDeps();
    (deps.adapter.saveAnimalPhotosBatch as unknown as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
      new Error('quota')
    );
    await expect(addOptimizedAnimalPhotosAction(deps, animal, [payload()])).rejects.toThrow('quota');
    expect([...local.store.keys()].filter((key) => key.includes('pendingKeeperAction'))).toEqual([]);
  });
});

describe('setPrimaryAnimalPhotoAction', () => {
  it('makes exactly one photo primary and bumps every sibling revision', async () => {
    const { local } = stubPendingActionBrowser();
    const { deps } = makeDeps([photo({ id: 'p1', isPrimary: true }), photo({ id: 'p2', sortOrder: 1 })]);
    let releaseWrite!: () => void;
    (deps.adapter.saveAnimalPhotosBatch as unknown as ReturnType<typeof vi.fn>).mockImplementationOnce(
      () => new Promise<void>((resolve) => { releaseWrite = resolve; })
    );

    const pending = setPrimaryAnimalPhotoAction(deps, 'a1', 'p2');
    await vi.waitFor(() => expect(releaseWrite).toBeTypeOf('function'));
    const raw = local.store.get(PENDING_KEY);
    expect(raw).toBeTruthy();
    expect(JSON.parse(raw ?? '{}')).toMatchObject({ v: 1, action: 'save' });
    releaseWrite();
    await pending;
    expect([...local.store.keys()].filter((key) => key.includes('pendingKeeperAction'))).toEqual([]);

    const updated = (deps.adapter.saveAnimalPhotosBatch as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0][0] as AnimalPhoto[];
    expect(updated.filter((p) => p.isPrimary).map((p) => p.id)).toEqual(['p2']);
    expect(updated.every((p) => p._rev === 2)).toBe(true);
    expect(deps.notify).toHaveBeenCalledWith('Primary cover photo updated (available for pedigrees).');
  });

  it('does nothing when the animal has no photos', async () => {
    const { deps } = makeDeps([]);
    await setPrimaryAnimalPhotoAction(deps, 'a1', 'p2');
    expect(deps.adapter.saveAnimalPhotosBatch).not.toHaveBeenCalled();
  });

  it('reports a failed primary swap without syncing it or claiming success', async () => {
    const { deps } = makeDeps([photo({ id: 'p1', isPrimary: true }), photo({ id: 'p2', sortOrder: 1 })]);
    (deps.adapter.saveAnimalPhotosBatch as unknown as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
      new Error('disk full')
    );

    await setPrimaryAnimalPhotoAction(deps, 'a1', 'p2');

    expect(deps.reportPersistenceFailure).toHaveBeenCalledWith(
      'update primary cover photo',
      expect.any(Error)
    );
    expect(deps.recordOutboxOps).not.toHaveBeenCalled();
    expect(deps.reloadFromAdapter).not.toHaveBeenCalled();
    expect(deps.notify).not.toHaveBeenCalled();
  });
});

describe('updateAnimalPhotoCaptionAction', () => {
  it('trims the caption and writes a metadata-only op', async () => {
    const { local } = stubPendingActionBrowser();
    const { deps } = makeDeps([photo()]);
    let releaseWrite!: () => void;
    (deps.adapter.saveAnimalPhoto as unknown as ReturnType<typeof vi.fn>).mockImplementationOnce(
      () => new Promise<void>((resolve) => { releaseWrite = resolve; })
    );

    const pending = updateAnimalPhotoCaptionAction(deps, 'p1', '  Best doe  ');
    await vi.waitFor(() => expect(releaseWrite).toBeTypeOf('function'));
    const raw = local.store.get(PENDING_KEY);
    expect(raw).toBeTruthy();
    expect(JSON.parse(raw ?? '{}')).toMatchObject({ v: 1, action: 'save' });
    releaseWrite();
    await pending;
    expect([...local.store.keys()].filter((key) => key.includes('pendingKeeperAction'))).toEqual([]);

    const saved = (deps.adapter.saveAnimalPhoto as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0][0] as AnimalPhoto;
    expect(saved.caption).toBe('Best doe');
    expect(saved._rev).toBe(2);
    expect(deps.notify).not.toHaveBeenCalled();
  });

  it('ignores an unknown photo id', async () => {
    const { deps } = makeDeps([photo()]);
    await updateAnimalPhotoCaptionAction(deps, 'missing', 'x');
    expect(deps.adapter.saveAnimalPhoto).not.toHaveBeenCalled();
  });

  it('reports a failed caption write without syncing the caption it could not store', async () => {
    const { deps } = makeDeps([photo()]);
    (deps.adapter.saveAnimalPhoto as unknown as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
      new Error('read-only store')
    );

    await expect(updateAnimalPhotoCaptionAction(deps, 'p1', 'Best doe')).rejects.toThrow(
      'read-only store'
    );

    expect(deps.reportPersistenceFailure).toHaveBeenCalledWith(
      'update photo caption',
      expect.any(Error),
      { partial: false }
    );
    expect(deps.recordOutboxOps).not.toHaveBeenCalled();
    expect(deps.reloadFromAdapter).not.toHaveBeenCalled();
  });
});

describe('deleteAnimalPhotoAction', () => {
  it('promotes the next sibling when the primary is deleted', async () => {
    const { local } = stubPendingActionBrowser();
    const { deps } = makeDeps([
      photo({ id: 'p1', isPrimary: true, sortOrder: 0 }),
      photo({ id: 'p2', sortOrder: 1 }),
      photo({ id: 'p3', sortOrder: 2 }),
    ]);
    let releaseWrite!: () => void;
    (deps.adapter.deleteAnimalPhoto as unknown as ReturnType<typeof vi.fn>).mockImplementationOnce(
      () => new Promise<void>((resolve) => { releaseWrite = resolve; })
    );

    const pending = deleteAnimalPhotoAction(deps, 'p1');
    await vi.waitFor(() => expect(releaseWrite).toBeTypeOf('function'));
    const raw = local.store.get(PENDING_KEY);
    expect(raw).toBeTruthy();
    expect(JSON.parse(raw ?? '{}')).toMatchObject({ v: 1, action: 'save' });
    releaseWrite();
    await pending;
    expect([...local.store.keys()].filter((key) => key.includes('pendingKeeperAction'))).toEqual([]);

    expect(deps.adapter.deleteAnimalPhoto).toHaveBeenCalledWith('p1');
    expect(deps.forgetPhoto).toHaveBeenCalledWith('p1');
    const promoted = (deps.adapter.saveAnimalPhoto as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0][0] as AnimalPhoto;
    expect(promoted.id).toBe('p2');
    expect(promoted.isPrimary).toBe(true);
    expect(deps.notify).toHaveBeenCalledWith('Photo removed.');
  });

  it('leaves other photos alone when a non-primary is deleted', async () => {
    const { deps } = makeDeps([photo({ id: 'p1' }), photo({ id: 'p2' })]);
    await deleteAnimalPhotoAction(deps, 'p2');
    expect(deps.adapter.saveAnimalPhoto).not.toHaveBeenCalled();
    expect(deps.forgetPhoto).toHaveBeenCalledWith('p2');
  });

  it('reports a failure without claiming the photo was removed', async () => {
    const { deps } = makeDeps([photo()]);
    (deps.adapter.deleteAnimalPhoto as unknown as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
      new Error('locked')
    );
    await deleteAnimalPhotoAction(deps, 'p1');
    expect(deps.reportPersistenceFailure).toHaveBeenCalledWith('delete photo', expect.any(Error));
    expect(deps.notify).not.toHaveBeenCalled();
  });
});
