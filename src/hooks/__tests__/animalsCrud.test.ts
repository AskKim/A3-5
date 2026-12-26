import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AnimalSaveDraft } from '../../domain/animalConflicts';
import type { Animal, WorkspaceSnapshot } from '../../domain/models';
import {
  archiveAnimalsAction,
  deleteAnimalAction,
  deleteAnimalsBatchAction,
  saveAnimalAction,
  type AnimalsCrudDeps,
} from '../workspaceStore/useAnimalsCrud';
import { PENDING_KEEPER_ACTION_STORAGE_KEY } from '../workspaceStore/pendingKeeperAction';

const animal = (over: Partial<Animal> = {}): Animal =>
  ({
    id: 'a1',
    species: 'Rabbit',
    name: 'Doe',
    tattoo: 'T1',
    sex: 'Female',
    status: 'Active',
    archived: false,
    sireId: '',
    damId: '',
    _rev: 1,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...over,
  }) as Animal;

const snapshotOf = (animals: Animal[], settings: Record<string, unknown> = {}) =>
  ({
    animals,
    animalPhotos: [{ id: 'p1', animalId: 'a1' }],
    settings: { autoOffloadRetiredToOpfs: false, ...settings },
  } as unknown as WorkspaceSnapshot);

function makeDeps(over: Partial<AnimalsCrudDeps> = {}) {
  const calls: string[] = [];
  const deps: AnimalsCrudDeps = {
    enqueueStoreMutation: vi.fn(async (task: () => Promise<unknown>) => {
      calls.push('enqueue');
      return task();
    }) as unknown as <T>(task: () => Promise<T>) => Promise<T>,
    snapshotRef: { current: snapshotOf([animal()]) },
    fallbackSnapshot: null,
    adapter: {
      saveAnimal: vi.fn(async () => {
        calls.push('saveAnimal');
      }),
      saveAnimalPhotosBatch: vi.fn(async () => {
        calls.push('savePhotos');
      }),
      saveAnimalsBatch: vi.fn(async () => {
        calls.push('saveBatch');
      }),
      saveBreeding: vi.fn(async () => {
        calls.push('saveBreeding');
      }),
      deleteAnimalsBatch: vi.fn(async () => {
        calls.push('deleteBatch');
      }),
      replaceAnimalsWithStubsBatch: vi.fn(async () => {
        calls.push('replaceStubs');
      }),
    },
    deviceId: 'dev-1',
    nextEntityRev: vi.fn((_id: string, rev?: number) => (rev ?? 0) + 1),
    allocateNextLogicalCounter: vi.fn(() => 9),
    nowIsoUtc: vi.fn(() => '2026-02-01T00:00:00.000Z'),
    recordOutboxOps: vi.fn(async (ops) => {
      calls.push(`outbox:${ops.length}`);
    }),
    reloadFromAdapter: vi.fn(async () => {
      calls.push('reload');
    }),
    reloadFromAdapterSilently: vi.fn(async () => undefined),
    notify: vi.fn((m: string) => calls.push(`notify:${m}`)),
    reportPersistenceFailure: vi.fn((a: string) => calls.push(`fail:${a}`)),
    rememberPhoto: vi.fn(),
    forgetPhoto: vi.fn((id: string) => calls.push(`forget:${id}`)),
    saveSafetyRollingBackup: vi.fn(async () => {
      calls.push('safety');
    }),
    selectedAnimalId: 'a1',
    pedigreeAnimalId: null,
    clearSelectedAnimal: vi.fn(() => calls.push('clearSelected')),
    clearPedigreeAnimal: vi.fn(),
    isOpfsSupported: vi.fn(() => false),
    getOffloadAnimals: vi.fn(() => null),
    ...over,
  };
  return { deps, calls };
}

describe('saveAnimalAction', () => {
  const draft = {
    name: '  New Doe  ',
    tattoo: ' T9 ',
    species: 'Rabbit',
    sex: 'Female',
  } as unknown as AnimalSaveDraft;

  it('creates a revisioned animal, records outbox ops and toasts', async () => {
    const { deps, calls } = makeDeps();

    const id = await saveAnimalAction(deps, draft);

    expect(id).toBeTruthy();
    expect(calls[0]).toBe('enqueue');
    expect(deps.adapter.saveAnimal).toHaveBeenCalledTimes(1);
    const saved = (deps.adapter.saveAnimal as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0] as Animal;
    expect(saved.name).toBe('New Doe');
    expect(saved.tattoo).toBe('T9');
    expect(saved._rev).toBe(1);
    expect(saved.updatedAt).toBe('2026-02-01T00:00:00.000Z');
    expect(deps.recordOutboxOps).toHaveBeenCalled();
    expect(deps.notify).toHaveBeenCalledWith('New Doe (T9) saved.');
  });

  it('PRE-BIRTH-DATE-PARENT-1: refuses a child born before the chosen dam and writes nothing', async () => {
    const dam = animal({ id: 'd1', name: 'Daisy', tattoo: 'D-1', birthDateIso: '2026-06-01' });
    const { deps } = makeDeps({ snapshotRef: { current: snapshotOf([dam]) } });

    const id = await saveAnimalAction(deps, {
      ...draft,
      name: 'Early Kit',
      birthDateIso: '2026-05-01',
      damId: 'd1',
    } as AnimalSaveDraft);

    expect(id).toBeNull();
    expect(deps.adapter.saveAnimal).not.toHaveBeenCalled();
    expect(deps.notify).toHaveBeenCalledWith(
      'Birth date 2026-05-01 is before its Dam Daisy (born 2026-06-01). Fix the birth date or choose another parent.'
    );
  });

  it('PRE-BIRTH-DATE-PARENT-1: refuses a child born before the chosen sire and writes nothing', async () => {
    const sire = animal({ id: 's1', name: 'Bramble', tattoo: 'S-1', sex: 'Male', birthDateIso: '2026-06-01' });
    const { deps } = makeDeps({ snapshotRef: { current: snapshotOf([sire]) } });

    const id = await saveAnimalAction(deps, {
      ...draft,
      name: 'Early Kit',
      birthDateIso: '2026-05-01',
      sireId: 's1',
    } as AnimalSaveDraft);

    expect(id).toBeNull();
    expect(deps.adapter.saveAnimal).not.toHaveBeenCalled();
    expect(deps.notify).toHaveBeenCalledWith(
      'Birth date 2026-05-01 is before its Sire Bramble (born 2026-06-01). Fix the birth date or choose another parent.'
    );
  });

  it('attaches initial photos, remembering each payload', async () => {
    const { deps } = makeDeps();

    await saveAnimalAction(deps, draft, undefined, [
      { dataUrl: 'data:image/webp;base64,AA', caption: ' side ', isPrimary: true } as never,
    ]);

    expect(deps.adapter.saveAnimalPhotosBatch).toHaveBeenCalledTimes(1);
    expect(deps.rememberPhoto).toHaveBeenCalledTimes(1);
    expect(deps.notify).toHaveBeenCalledWith(expect.stringContaining('saved with 1 optimized photo(s).'));
  });

  it('bumps the timestamp forward when the previous row is not older', async () => {
    const previous = animal({ id: 'a1', updatedAt: '2026-03-01T00:00:00.000Z' });
    const { deps } = makeDeps({ snapshotRef: { current: snapshotOf([previous]) } });

    await saveAnimalAction(deps, { ...draft, id: 'a1' } as AnimalSaveDraft);

    const saved = (deps.adapter.saveAnimal as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0] as Animal;
    expect(saved.updatedAt > previous.updatedAt).toBe(true);
    expect(saved._rev).toBe(2);
  });

  it('links the new animal as the sire of an existing child', async () => {
    const child = animal({ id: 'kid-1', name: 'Kid', sireId: '', damId: '' });
    const { deps } = makeDeps({ snapshotRef: { current: snapshotOf([child]) } });

    const id = await saveAnimalAction(deps, { ...draft, sex: 'Male' } as AnimalSaveDraft, {
      childId: 'kid-1',
      asSire: true,
    });

    expect(id).toBeTruthy();
    const saved = (deps.adapter.saveAnimal as unknown as ReturnType<typeof vi.fn>).mock.calls.map(
      (call) => call[0] as Animal
    );
    expect(saved[1].id).toBe('kid-1');
    expect(saved[1].sireId).toBe(id);
    expect(saved[1]._rev).toBe(2);
  });

  it('parses a raw genotype string into the stored allele array', async () => {
    const { deps } = makeDeps();

    await saveAnimalAction(deps, { ...draft, genotypeRaw: 'Aa Bb' } as AnimalSaveDraft);

    const saved = (deps.adapter.saveAnimal as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0][0] as Animal;
    expect(saved.genotypeRaw).toBe('Aa Bb');
    expect(saved.genotype.length).toBeGreaterThan(0);
  });

  it('reloads quietly when the adapter reports a newer stored copy', async () => {
    const { deps } = makeDeps();
    (deps.adapter as unknown as { syncFromPersistedStorageIfStale: () => Promise<boolean> })[
      'syncFromPersistedStorageIfStale'
    ] = vi.fn(async () => true);

    await saveAnimalAction(deps, draft);

    expect(deps.reloadFromAdapterSilently).toHaveBeenCalledTimes(1);
  });

  it('9.1: one-click save merges against the pre-sync base, not the refreshed remote', async () => {
    const base = animal({ notes: 'base note', cageLocation: 'A-1' });
    const remote = animal({ notes: 'other tab note', cageLocation: 'A-1', _rev: 2,
      updatedAt: '2026-01-15T00:00:00.000Z' });
    const { deps } = makeDeps({ snapshotRef: { current: snapshotOf([base]) } });
    // Real enqueue syncs stale storage (refreshing snapshotRef to remote) before task().
    deps.enqueueStoreMutation = (async (task: () => Promise<unknown>) => {
      deps.snapshotRef.current = snapshotOf([remote]);
      return task();
    }) as AnimalsCrudDeps['enqueueStoreMutation'];
    const id = await saveAnimalAction(deps,
      { ...base, cageLocation: 'B-2' } as unknown as AnimalSaveDraft);
    expect(id).toBe('a1');
    const saved = (deps.adapter.saveAnimal as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0] as Animal;
    expect(saved.notes).toBe('other tab note');
    expect(saved.cageLocation).toBe('B-2');
  });

  it('9.1: one-click same-field collision writes nothing and says so', async () => {
    const base = animal({ notes: 'base note' });
    const remote = animal({ notes: 'other tab note', _rev: 2,
      updatedAt: '2026-01-15T00:00:00.000Z' });
    const { deps } = makeDeps({ snapshotRef: { current: snapshotOf([base]) } });
    deps.enqueueStoreMutation = (async (task: () => Promise<unknown>) => {
      deps.snapshotRef.current = snapshotOf([remote]);
      return task();
    }) as AnimalsCrudDeps['enqueueStoreMutation'];
    const id = await saveAnimalAction(deps,
      { ...base, notes: 'my note' } as unknown as AnimalSaveDraft);
    expect(id).toBeNull();
    expect(deps.adapter.saveAnimal).not.toHaveBeenCalled();
    expect(deps.notify).toHaveBeenCalledWith(
      'Not saved: another tab changed this record. Reload the page to retry.');
  });

  it('reports and returns null when the adapter write fails', async () => {
    const { deps } = makeDeps();
    (deps.adapter.saveAnimal as unknown as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
      new Error('disk full')
    );

    await expect(saveAnimalAction(deps, draft)).resolves.toBeNull();
    expect(deps.reportPersistenceFailure).toHaveBeenCalledWith('save New Doe', expect.any(Error));
  });

  it('surfaces a quota failure instead of claiming the animal was saved', async () => {
    const quotaErr = Object.assign(new Error('QuotaExceededError'), { name: 'QuotaExceededError' });
    const { deps } = makeDeps();
    (deps.adapter.saveAnimal as unknown as ReturnType<typeof vi.fn>).mockRejectedValueOnce(quotaErr);

    await expect(saveAnimalAction(deps, draft)).resolves.toBeNull();

    expect(deps.reportPersistenceFailure).toHaveBeenCalledWith('save New Doe', quotaErr);
    expect(deps.notify).not.toHaveBeenCalled();
    expect(deps.reloadFromAdapter).not.toHaveBeenCalled();
  });
});

describe('archiveAnimalsAction', () => {
  it('archives and toasts the retained-for-pedigree wording', async () => {
    const { deps } = makeDeps();

    await archiveAnimalsAction(deps, ['a1'], true);

    const batch = (deps.adapter.saveAnimalsBatch as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0] as Animal[];
    expect(batch[0].archived).toBe(true);
    expect(batch[0].status).toBe('Archived');
    expect(deps.notify).toHaveBeenCalledWith(
      'Moved 1 animal to Archived (retained for pedigrees).'
    );
  });

  it('restores a sold animal to Active', async () => {
    const sold = animal({ id: 'a1', archived: true, status: 'Sold' });
    const { deps } = makeDeps({ snapshotRef: { current: snapshotOf([sold]) } });

    await archiveAnimalsAction(deps, ['a1'], false);

    const batch = (deps.adapter.saveAnimalsBatch as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0] as Animal[];
    expect(batch[0].status).toBe('Active');
    expect(batch[0].archived).toBe(false);
  });

  it('restores a retired animal to Retired and drops archived', async () => {
    const retired = animal({ id: 'a1', archived: true, status: 'Retired' });
    const { deps } = makeDeps({ snapshotRef: { current: snapshotOf([retired]) } });

    await archiveAnimalsAction(deps, ['a1'], false);

    const batch = (deps.adapter.saveAnimalsBatch as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0] as Animal[];
    expect(batch[0].status).toBe('Retired');
    expect(batch[0].archived).toBe(false);
  });

  it('archives a retired animal without rewriting its Retired status', async () => {
    const retired = animal({ id: 'a1', archived: false, status: 'Retired' });
    const { deps } = makeDeps({ snapshotRef: { current: snapshotOf([retired]) } });

    await archiveAnimalsAction(deps, ['a1'], true);

    const batch = (deps.adapter.saveAnimalsBatch as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0] as Animal[];
    expect(batch[0].status).toBe('Retired');
    expect(batch[0].archived).toBe(true);
  });

  it('hands retired stock to the offloader and stops when it succeeds', async () => {
    const sold = animal({ id: 'a1', status: 'Sold' });
    const offload = vi.fn(async () => ({ archivedCount: 1 }));
    const { deps } = makeDeps({
      snapshotRef: {
        current: snapshotOf([sold], { autoOffloadRetiredToOpfs: true }),
      },
      isOpfsSupported: vi.fn(() => true),
      getOffloadAnimals: vi.fn(() => offload as never),
    });

    await archiveAnimalsAction(deps, ['a1'], true);

    expect(offload).toHaveBeenCalledWith(['a1']);
    expect(deps.reloadFromAdapter).not.toHaveBeenCalled();
    expect(deps.notify).not.toHaveBeenCalled();
  });

  it('ignores an empty selection', async () => {
    const { deps } = makeDeps();
    await archiveAnimalsAction(deps, [], true);
    expect(deps.enqueueStoreMutation).not.toHaveBeenCalled();
  });

  it('reports the archive failure and skips both toast and reload when the batch write fails', async () => {
    const { deps } = makeDeps();
    (deps.adapter.saveAnimalsBatch as unknown as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
      new Error('disk full')
    );

    await archiveAnimalsAction(deps, ['a1'], true);

    expect(deps.reportPersistenceFailure).toHaveBeenCalledWith(
      'archive animal(s)',
      expect.any(Error)
    );
    expect(deps.reloadFromAdapter).not.toHaveBeenCalled();
    expect(deps.notify).not.toHaveBeenCalled();
  });

  it('labels a failed restore as its own action', async () => {
    const retired = animal({ id: 'a1', archived: true, status: 'Sold' });
    const { deps } = makeDeps({ snapshotRef: { current: snapshotOf([retired]) } });
    (deps.adapter.saveAnimalsBatch as unknown as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
      new Error('locked')
    );

    await archiveAnimalsAction(deps, ['a1'], false);

    expect(deps.reportPersistenceFailure).toHaveBeenCalledWith(
      'restore animal(s)',
      expect.any(Error)
    );
    expect(deps.notify).not.toHaveBeenCalled();
  });

  it('reports when the outbox write fails after the batch was already saved', async () => {
    const { deps } = makeDeps();
    (deps.recordOutboxOps as unknown as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
      new Error('outbox full')
    );

    await archiveAnimalsAction(deps, ['a1'], true);

    expect(deps.adapter.saveAnimalsBatch).toHaveBeenCalledTimes(1);
    // Batch landed, outbox failed: reported as a partial save, never "nothing was saved".
    expect(deps.reportPersistenceFailure).toHaveBeenCalledWith(
      'archive animal(s)',
      expect.any(Error),
      { partial: true }
    );
    expect(deps.notify).not.toHaveBeenCalled();
  });
});

describe('deleteAnimalsBatchAction', () => {
  it('9.3: delete+stub is one atomic replace, one toast including freed photos', async () => {
    const { deps, calls } = makeDeps();
    await deleteAnimalsBatchAction(deps, ['a1']);
    expect(deps.adapter.replaceAnimalsWithStubsBatch).toHaveBeenCalledTimes(1);
    const stubs = (deps.adapter.replaceAnimalsWithStubsBatch as unknown as ReturnType<typeof vi.fn>)
      .mock.calls[0][0] as Animal[];
    expect(stubs).toHaveLength(1);
    expect(stubs[0]).toMatchObject({ id: 'a1', archived: true, status: 'Archived' });
    expect(stubs[0].deletedAtIso).toBeTruthy();
    expect(deps.adapter.deleteAnimalsBatch).not.toHaveBeenCalled();
    expect(calls).not.toContain('saveAnimal');
    expect(deps.notify).toHaveBeenCalledTimes(1);
    expect(deps.notify).toHaveBeenCalledWith(expect.stringContaining('moved to Deleted'));
    expect(deps.notify).toHaveBeenCalledWith(expect.stringContaining('Removed 1 unused photo.'));
  });

  it('names the cleared weights and the still-linked breeding record in the delete toast', async () => {
    const { deps } = makeDeps({
      snapshotRef: {
        current: {
          animals: [
            animal({ id: 'a1', name: 'Clover', weightGrams: 2325 }),
            animal({ id: 'a2', name: 'Hazel', weightGrams: 2240 }),
          ],
          breedings: [{ id: 'b1', sireId: 'a1', damId: 'other' }],
          animalPhotos: [],
          careLogs: [],
          tasks: [],
          settings: {},
        } as unknown as WorkspaceSnapshot,
      },
    });

    await deleteAnimalsBatchAction(deps, ['a1', 'a2']);

    expect(deps.notify).toHaveBeenCalledWith(
      'Clover and Hazel moved to Deleted. Restore to Active brings them back without their cleared details. Cleared with them: 2 weights. Linked to them: 1 breeding record. Kits keep a marker. Backups: Hub → System Backup.'
    );
  });

  it('takes a safety snapshot, keeps the offspring link on the stub and forgets photos', async () => {
    const child = animal({ id: 'a2', sireId: 'a1', damId: '' });
    const { deps, calls } = makeDeps({
      snapshotRef: { current: snapshotOf([animal(), child]) },
    });

    await deleteAnimalsBatchAction(deps, ['a1']);

    expect(calls[0]).toBe('enqueue');
    expect(calls[1]).toBe('safety');
    const stub = (deps.adapter.replaceAnimalsWithStubsBatch as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0][0][0] as Animal;
    expect(stub.id).toBe('a1');
    expect(stub.archived).toBe(true);
    expect(stub.legsCount).toBe(0);
    expect(deps.adapter.replaceAnimalsWithStubsBatch).toHaveBeenCalledTimes(1);
    expect(deps.forgetPhoto).toHaveBeenCalledWith('p1');
    expect(deps.clearSelectedAnimal).toHaveBeenCalledTimes(1);
    expect(deps.notify).toHaveBeenCalledWith(
      'Doe moved to Deleted. Restore to Active brings it back without its cleared details. Cleared with it: 1 photo. Linked to it: none. Kits keep a marker. Backups: Hub → System Backup. Removed 1 unused photo.'
    );
  });

  it('summarises the names when many animals go at once', async () => {
    const many = ['Willow', 'Clover', 'Ash', 'Bramble', 'Fern'].map((name, i) =>
      animal({ id: `a${i + 1}`, name })
    );
    const { deps } = makeDeps({ snapshotRef: { current: snapshotOf(many) } });

    await deleteAnimalsBatchAction(
      deps,
      many.map((a) => a.id)
    );

    expect(deps.notify).toHaveBeenCalledWith(
      'Willow, Clover, Ash and 2 more moved to Deleted. Restore to Active brings them back without their cleared details. Cleared with them: 1 photo. Linked to them: none. Kits keep a marker. Backups: Hub → System Backup. Removed 1 unused photo.'
    );
  });

  it('counts the care logs a delete takes with the animal', async () => {
    const { deps } = makeDeps({
      snapshotRef: {
        current: {
          animals: [animal()],
          animalPhotos: [],
          careLogs: [
            { id: 'c1', animalId: 'a1' },
            { id: 'c2', animalId: 'a1' },
          ],
          settings: {},
        } as unknown as WorkspaceSnapshot,
      },
    });

    await deleteAnimalsBatchAction(deps, ['a1']);

    expect(deps.notify).toHaveBeenCalledWith(
      'Doe moved to Deleted. Restore to Active brings it back without its cleared details. Cleared with it: 2 care logs. Linked to it: none. Kits keep a marker. Backups: Hub → System Backup.'
    );
  });

  it('says a failed delete may have left animals in the herd', async () => {
    const { deps } = makeDeps();
    (deps.adapter.replaceAnimalsWithStubsBatch as unknown as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
      new Error('write refused')
    );

    const done = await deleteAnimalsBatchAction(deps, ['a1']);

    expect(done).toBe(false);
    expect(deps.notify).toHaveBeenCalledWith(
      'Delete failed; some records may remain. Check the herd list.'
    );
  });

  it('writes the stub as field operations so another device keeps the pedigree readable', async () => {
    const { deps } = makeDeps();
    await deleteAnimalsBatchAction(deps, ['a1']);
    const ops = (deps.recordOutboxOps as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0] as Array<
      Record<string, unknown>
    >;
    expect(ops.some((op) => Object.values(op).includes('archived'))).toBe(true);
    const animalOps = ops.filter((op) => op.entity_type === 'animal');
    expect(animalOps.some((op) => Object.values(op).includes('__delete__'))).toBe(false);
  });

  it('reports a quota failure and says the delete did not finish', async () => {
    const quotaErr = Object.assign(new Error('QuotaExceededError'), { name: 'QuotaExceededError' });
    const { deps } = makeDeps();
    (deps.adapter.replaceAnimalsWithStubsBatch as unknown as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
      quotaErr
    );

    await deleteAnimalsBatchAction(deps, ['a1']);

    expect(deps.reportPersistenceFailure).toHaveBeenCalledWith('delete selected animal(s)', quotaErr);
    // B1: the keeper hears that something may still be there, and never hears a success line.
    expect(deps.notify).toHaveBeenCalledTimes(1);
    expect(deps.notify).toHaveBeenCalledWith(
      'Delete failed; some records may remain. Check the herd list.'
    );
    expect(deps.notify).not.toHaveBeenCalledWith(expect.stringContaining('moved to Deleted'));
  });

  it('reports a failure without pretending the delete succeeded', async () => {
    const { deps } = makeDeps();
    (deps.adapter.replaceAnimalsWithStubsBatch as unknown as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
      new Error('locked')
    );

    await deleteAnimalsBatchAction(deps, ['a1']);

    expect(deps.reportPersistenceFailure).toHaveBeenCalledWith(
      'delete selected animal(s)',
      expect.any(Error)
    );
    expect(deps.notify).toHaveBeenCalledWith(
      'Delete failed; some records may remain. Check the herd list.'
    );
    expect(deps.notify).not.toHaveBeenCalledWith(expect.stringContaining('moved to Deleted'));
  });
});

describe('deleteAnimalsBatchAction orphan photos', () => {
  const baseAdapter = {
    saveAnimal: vi.fn(async () => {}),
    saveAnimalPhotosBatch: vi.fn(async () => {}),
    saveAnimalsBatch: vi.fn(async () => {}),
    saveBreeding: vi.fn(async () => {}),
    deleteAnimalsBatch: vi.fn(async () => {}),
    replaceAnimalsWithStubsBatch: vi.fn(async () => {}),
    deleteAnimalPhotosBatch: vi.fn(async () => {}),
  };

  const runDelete = async (photos: Array<{ id: string; animalId: string }>) => {
    const snap = {
      animals: [animal({ id: 'a1' })],
      animalPhotos: photos,
      settings: { autoOffloadRetiredToOpfs: false },
    } as unknown as WorkspaceSnapshot;
    const { deps } = makeDeps({
      snapshotRef: { current: snap },
      adapter: baseAdapter as unknown as AnimalsCrudDeps['adapter'],
    });
    deps.snapshotRef = { current: snap } as unknown as AnimalsCrudDeps['snapshotRef'];

    await deleteAnimalsBatchAction(deps, ['a1']);
    return deps;
  };

  it('appends "Removed 3 unused photos." to the one delete toast', async () => {
    const deps = await runDelete([
      { id: 'p1', animalId: 'a1' },
      { id: 'p2', animalId: 'orphan' },
      { id: 'p3', animalId: 'orphan' },
    ]);

    expect(deps.forgetPhoto).toHaveBeenCalledWith('p1');
    expect(deps.notify).toHaveBeenCalledTimes(1);
    expect(deps.notify).toHaveBeenCalledWith(expect.stringContaining('Removed 3 unused photos.'));
  });

  it('appends "Removed 1 unused photo." in the singular when one photo is freed', async () => {
    const deps = await runDelete([{ id: 'p1', animalId: 'a1' }]);

    expect(deps.forgetPhoto).toHaveBeenCalledWith('p1');
    expect(deps.notify).toHaveBeenCalledTimes(1);
    expect(deps.notify).toHaveBeenCalledWith(expect.stringContaining('Removed 1 unused photo.'));
  });

  it('shows no photo toast when no photos are freed', async () => {
    const deps = await runDelete([]);

    expect(deps.notify).not.toHaveBeenCalledWith(expect.stringMatching(/unused photo/i));
  });

  it('records a photo __delete__ outbox op for each freed photo', async () => {
    const deps = await runDelete([{ id: 'p1', animalId: 'a1' }]);
    const recorded = (deps.recordOutboxOps as unknown as ReturnType<typeof vi.fn>).mock.calls.flatMap(
      (call) => call[0] as Array<Record<string, unknown>>
    );

    expect(recorded).toContainEqual(
      expect.objectContaining({ entity_type: 'photo', entity_uuid: 'p1', field_name: '__delete__' })
    );
  });
});

describe('persist on first save', () => {
  it('calls navigator.storage.persist once when it exists', async () => {
    const persistMock = vi.fn(async () => true);
    const original = navigator.storage;
    Object.defineProperty(navigator, 'storage', {
      value: { persist: persistMock },
      configurable: true,
    });
    try {
      const draft = {
        name: '  New Doe  ',
        tattoo: ' T9 ',
        species: 'Rabbit',
        sex: 'Female',
      } as unknown as AnimalSaveDraft;
      const failed = makeDeps({});
      (failed.deps.adapter.saveAnimal as unknown as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
        new Error('disk full')
      );
      await expect(saveAnimalAction(failed.deps, draft)).resolves.toBeNull();
      expect(persistMock).not.toHaveBeenCalled();

      const first = makeDeps({});
      const second = makeDeps({});
      await saveAnimalAction(first.deps, draft);
      await saveAnimalAction(second.deps, draft);
      expect(persistMock).toHaveBeenCalledTimes(1);
    } finally {
      Object.defineProperty(navigator, 'storage', { value: original, configurable: true });
    }
  });
});

describe('deleteAnimalAction', () => {
  it('delegates to the batch delete using the animal id', async () => {
    const { deps } = makeDeps();
    await deleteAnimalAction(deps, animal({ id: 'a1' }));
    expect(deps.adapter.replaceAnimalsWithStubsBatch).toHaveBeenCalledTimes(1);
  });
});

describe('HALF-WRITE-NOTICE-1 pending save mark', () => {
  const draft = { name: 'Marked Doe', tattoo: 'M1', species: 'Rabbit', sex: 'Female' } as unknown as AnimalSaveDraft;

  function installStorage() {
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, String(value)),
      removeItem: (key: string) => store.delete(key),
    });
    return store;
  }

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('writes the mark before the save resolves and clears it on success', async () => {
    const store = installStorage();
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const { deps } = makeDeps();
    (deps.adapter.saveAnimal as unknown as ReturnType<typeof vi.fn>).mockReturnValueOnce(gate);

    const pending = saveAnimalAction(deps, draft);
    await vi.waitFor(() => expect(deps.adapter.saveAnimal).toHaveBeenCalledTimes(1));
    const raw = store.get(PENDING_KEEPER_ACTION_STORAGE_KEY) ?? '';
    expect(JSON.parse(raw)).toMatchObject({ v: 1, action: 'save' });
    expect(typeof JSON.parse(raw).beforeFingerprint).toBe('string');

    release();
    await expect(pending).resolves.toBeTruthy();
    expect(store.get(PENDING_KEEPER_ACTION_STORAGE_KEY)).toBeUndefined();
  });

  it('clears the mark on rejection and still reports the failure', async () => {
    const store = installStorage();
    const { deps } = makeDeps();
    (deps.adapter.saveAnimal as unknown as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
      new Error('disk full')
    );

    await expect(saveAnimalAction(deps, draft)).resolves.toBeNull();
    expect(deps.reportPersistenceFailure).toHaveBeenCalledWith('save Marked Doe', expect.any(Error));
    expect(store.get(PENDING_KEEPER_ACTION_STORAGE_KEY)).toBeUndefined();
  });

  it('leaves no mark when validation refuses the save', async () => {
    const store = installStorage();
    const dam = animal({ id: 'd1', name: 'Daisy', birthDateIso: '2026-06-01' });
    const { deps } = makeDeps({ snapshotRef: { current: snapshotOf([dam]) } });

    await expect(
      saveAnimalAction(deps, {
        ...draft,
        birthDateIso: '2026-05-01',
        damId: 'd1',
      } as AnimalSaveDraft)
    ).resolves.toBeNull();
    expect(deps.adapter.saveAnimal).not.toHaveBeenCalled();
    expect(store.get(PENDING_KEEPER_ACTION_STORAGE_KEY)).toBeUndefined();
  });
});
