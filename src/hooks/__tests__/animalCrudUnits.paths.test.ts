import { describe, expect, it, vi } from 'vitest';
import type { AnimalSaveDraft } from '../../domain/animalConflicts';
import type { Animal, AnimalPhoto, WorkspaceSnapshot } from '../../domain/models';
import {
  archiveAnimalsAction,
  buildAnimalPhotoRecords,
  deleteAnimalsBatchAction,
  linkSavedParentToChild,
  saveAnimalAction,
  type AnimalSavePhotoInput,
} from '../workspaceStore/animalCrudUnits';
import type { AnimalsCrudDeps } from '../workspaceStore/animalsCrudDeps';
import { logDiagnosticEvent } from '../../storage/crashLogger';

vi.mock('../../storage/crashLogger', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/crashLogger')>();
  return { ...actual, logDiagnosticEvent: vi.fn() };
});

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

const snapshotOf = (animals: Animal[], extra: Record<string, unknown> = {}) =>
  ({
    animals,
    animalPhotos: [{ id: 'p1', animalId: 'a1' }],
    careLogs: [],
    breedings: [],
    ledgerEntries: [],
    tasks: [],
    settings: { autoOffloadRetiredToOpfs: false, ...(extra.settings as object) },
    ...extra,
  }) as unknown as WorkspaceSnapshot;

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
    notify: vi.fn((message: string) => calls.push(`notify:${message}`)),
    reportPersistenceFailure: vi.fn((action: string) => calls.push(`fail:${action}`)),
    rememberPhoto: vi.fn(),
    forgetPhoto: vi.fn((id: string) => calls.push(`forget:${id}`)),
    saveSafetyRollingBackup: vi.fn(async () => {
      calls.push('safety');
    }),
    selectedAnimalId: 'a1',
    pedigreeAnimalId: null,
    clearSelectedAnimal: vi.fn(() => calls.push('clearSelected')),
    clearPedigreeAnimal: vi.fn(() => calls.push('clearPedigree')),
    isOpfsSupported: vi.fn(() => false),
    getOffloadAnimals: vi.fn(() => null),
    ...over,
  };
  return { deps, calls };
}

const draft = {
  name: '  New Doe  ',
  tattoo: ' T9 ',
  species: 'Rabbit',
  sex: 'Female',
} as unknown as AnimalSaveDraft;

describe('archive restore and partial failure paths', () => {
  it('does nothing when the snapshot is unavailable', async () => {
    const { deps } = makeDeps({ snapshotRef: { current: null } });
    await archiveAnimalsAction(deps, ['a1'], true);
    expect(deps.adapter.saveAnimalsBatch).not.toHaveBeenCalled();
    expect(deps.notify).not.toHaveBeenCalled();
  });

  it('refuses a finished hard cull and skips an active row already in the herd', async () => {
    const hardCull = animal({ id: 'a1', archived: true, culled: true, cullKind: 'Hard', status: 'Archived' });
    const hardDeps = makeDeps({ snapshotRef: { current: snapshotOf([hardCull]) } });
    await archiveAnimalsAction(hardDeps.deps, ['a1'], false);
    expect(hardDeps.deps.adapter.saveAnimalsBatch).not.toHaveBeenCalled();
    expect(hardDeps.deps.notify).toHaveBeenCalledWith('Already in Active Herd.');

    const active = animal({ id: 'a1', archived: false, status: 'Active' });
    const activeDeps = makeDeps({ snapshotRef: { current: snapshotOf([active]) } });
    await archiveAnimalsAction(activeDeps.deps, ['a1'], false);
    expect(activeDeps.deps.adapter.saveAnimalsBatch).not.toHaveBeenCalled();
    expect(activeDeps.deps.notify).toHaveBeenCalledWith('Already in Active Herd.');
  });

  it('adds the open task note for one and for several archived animals', async () => {
    const first = animal({ id: 'a1', name: 'Clover' });
    const second = animal({ id: 'a2', name: 'Hazel' });
    const tasks = [
      { id: 't1', completed: false, linkedAnimalId: 'a1' },
      { id: 't2', completed: false, linkedAnimalId: 'a1' },
      { id: 't3', completed: true, linkedAnimalId: 'a1' },
    ];
    const { deps } = makeDeps({
      snapshotRef: { current: snapshotOf([first, second], { tasks }) },
    });
    await archiveAnimalsAction(deps, ['a1'], true);
    expect(deps.notify).toHaveBeenCalledWith(
      expect.stringContaining('2 open tasks stay in Tasks, marked Sold or Archived.')
    );

    const one = makeDeps({
      snapshotRef: { current: snapshotOf([first], { tasks: tasks.slice(0, 1) }) },
    });
    await archiveAnimalsAction(one.deps, ['a1'], true);
    expect(one.deps.notify).toHaveBeenCalledWith(
      expect.stringContaining('Moved 1 animal to Archived (retained for pedigrees). 1 open task stays in Tasks, marked Sold or Archived.')
    );
  });

  it('reloads after a partial archive failure and reports it as partial', async () => {
    const { deps } = makeDeps();
    (deps.reloadFromAdapter as ReturnType<typeof vi.fn>).mockRejectedValue(
      new Error('reload failed')
    );
    await archiveAnimalsAction(deps, ['a1'], true);
    expect(deps.reloadFromAdapter).toHaveBeenCalledTimes(2);
    expect(deps.reportPersistenceFailure).toHaveBeenCalledWith(
      'archive animal(s)',
      expect.any(Error),
      { partial: true }
    );
    expect(deps.notify).not.toHaveBeenCalled();
  });

  it('offloads a deceased retired animal when auto-offload is enabled', async () => {
    const deceased = animal({ id: 'a1', status: 'Deceased' });
    const offload = vi.fn(async () => ({ archivedCount: 1 }));
    const { deps } = makeDeps({
      snapshotRef: {
        current: snapshotOf([deceased], { settings: { autoOffloadRetiredToOpfs: true } }),
      },
      isOpfsSupported: vi.fn(() => true),
      getOffloadAnimals: vi.fn(() => offload as never),
    });
    await archiveAnimalsAction(deps, ['a1'], true);
    expect(offload).toHaveBeenCalledWith(['a1']);
    expect(deps.reloadFromAdapter).not.toHaveBeenCalled();
  });
});

describe('delete edge paths', () => {
  it('returns false for no ids, for no snapshot and when the safety copy fails', async () => {
    const { deps } = makeDeps();
    await expect(deleteAnimalsBatchAction(deps, [])).resolves.toBe(false);
    const nullSnap = makeDeps({ snapshotRef: { current: null } });
    await expect(deleteAnimalsBatchAction(nullSnap.deps, ['a1'])).resolves.toBe(false);

    const backupFailed = makeDeps();
    (backupFailed.deps.saveSafetyRollingBackup as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
      new Error('backup failed')
    );
    await expect(deleteAnimalsBatchAction(backupFailed.deps, ['a1'])).resolves.toBe(false);
    expect(backupFailed.deps.reportPersistenceFailure).toHaveBeenCalledWith(
      'safety copy',
      expect.any(Error)
    );
    expect(backupFailed.deps.notify).toHaveBeenCalledWith(
      'The Backup Copy failed, so nothing was deleted. Export a backup first.'
    );
    expect(deps.adapter.replaceAnimalsWithStubsBatch).not.toHaveBeenCalled();
    expect(backupFailed.deps.adapter.replaceAnimalsWithStubsBatch).not.toHaveBeenCalled();
  });

  it('reports no animals moved when every requested id is absent', async () => {
    const { deps } = makeDeps({
      snapshotRef: { current: snapshotOf([animal({ id: 'a1', name: 'Doe' })]) },
    });
    await expect(deleteAnimalsBatchAction(deps, ['missing'])).resolves.toBe(true);
    expect(deps.adapter.replaceAnimalsWithStubsBatch).toHaveBeenCalledWith([]);
    expect(deps.notify).toHaveBeenCalledWith(
      expect.stringContaining('No animals were moved to Deleted.')
    );
  });

  it('names unnamed animals, counts linked expenses and reports open task notes', async () => {
    const unnamed = { ...animal({ id: 'a1' }), name: undefined } as unknown as Animal;
    const second = animal({ id: 'a2', name: 'Hazel' });
    const snap = snapshotOf([unnamed, second], {
      animalPhotos: [],
      ledgerEntries: [{ id: 'e1', linkedAnimalId: 'a1' }, { id: 'e2', linkedAnimalId: 'a1' }],
      tasks: [
        { id: 't1', completed: false, linkedAnimalId: 'a1' },
        { id: 't2', completed: false, linkedAnimalId: 'a2' },
      ],
    });
    const { deps } = makeDeps({ snapshotRef: { current: snap } });
    await deleteAnimalsBatchAction(deps, ['a1', 'a2']);
    expect(deps.notify).toHaveBeenCalledWith(
      expect.stringContaining('unnamed and Hazel moved to Deleted.')
    );
    expect(deps.notify).toHaveBeenCalledWith(
      expect.stringContaining('Linked to them: 2 expense records.')
    );
    expect(deps.notify).toHaveBeenCalledWith(
      expect.stringContaining('2 open tasks stay in Tasks, marked Archived.')
    );

    const oneSnap = snapshotOf([animal({ id: 'a1', name: '' })], {
      animalPhotos: [],
      tasks: [{ id: 't1', completed: false, linkedAnimalId: 'a1' }],
    });
    const one = makeDeps({ snapshotRef: { current: oneSnap } });
    await deleteAnimalsBatchAction(one.deps, ['a1']);
    expect(one.deps.notify).toHaveBeenCalledWith(
      expect.stringContaining('unnamed moved to Deleted.')
    );
    expect(one.deps.notify).toHaveBeenCalledWith(
      expect.stringContaining('1 open task stays in Tasks, marked Archived.')
    );
  });

  it('falls back to single-photo deletion and works when the adapter has no photo deleter', async () => {
    const deleteAnimalPhoto = vi.fn(async () => {});
    const snap = snapshotOf([animal()], {
      animalPhotos: [
        { id: 'p1', animalId: 'a1' },
        { id: 'p2', animalId: 'a1' },
      ],
    });
    const fallbackAdapter = {
      replaceAnimalsWithStubsBatch: vi.fn(async () => {}),
      deleteAnimalPhoto,
    } as unknown as AnimalsCrudDeps['adapter'];
    const fallback = makeDeps({
      snapshotRef: { current: snap },
      adapter: fallbackAdapter,
    });
    await deleteAnimalsBatchAction(fallback.deps, ['a1']);
    expect(deleteAnimalPhoto).toHaveBeenCalledTimes(2);
    expect(deleteAnimalPhoto).toHaveBeenCalledWith('p1');
    expect(deleteAnimalPhoto).toHaveBeenCalledWith('p2');

    const noDeleterAdapter = {
      replaceAnimalsWithStubsBatch: vi.fn(async () => {}),
    } as unknown as AnimalsCrudDeps['adapter'];
    const noDeleter = makeDeps({
      snapshotRef: { current: snap },
      adapter: noDeleterAdapter,
    });
    await deleteAnimalsBatchAction(noDeleter.deps, ['a1']);
    expect(noDeleter.deps.forgetPhoto).toHaveBeenCalledTimes(2);
    expect(noDeleter.deps.notify).toHaveBeenCalledWith(
      expect.stringContaining('Removed 2 unused photos.')
    );
  });

  it('clears a removed pedigree selection and reports a partial delete failure', async () => {
    const { deps } = makeDeps({ pedigreeAnimalId: 'a1' });
    await deleteAnimalsBatchAction(deps, ['a1']);
    expect(deps.clearPedigreeAnimal).toHaveBeenCalledTimes(1);

    const failing = makeDeps();
    (failing.deps.recordOutboxOps as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
      new Error('outbox failed')
    );
    (failing.deps.reloadFromAdapter as ReturnType<typeof vi.fn>).mockRejectedValue(
      new Error('reload failed')
    );
    await expect(deleteAnimalsBatchAction(failing.deps, ['a1'])).resolves.toBe(false);
    expect(failing.deps.reportPersistenceFailure).toHaveBeenCalledWith(
      'delete selected animal(s)',
      expect.any(Error),
      { partial: true }
    );
    expect(failing.deps.notify).toHaveBeenCalledWith(
      'Delete failed; some records may remain. Check the herd list.'
    );
  });
});

describe('save failure, photo and parent-link paths', () => {
  it('reloads and reports partial when the save failed after the primary write', async () => {
    const { deps } = makeDeps();
    (deps.recordOutboxOps as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
      new Error('outbox failed')
    );
    (deps.reloadFromAdapter as ReturnType<typeof vi.fn>).mockRejectedValue(
      new Error('reload failed')
    );
    await expect(saveAnimalAction(deps, draft)).resolves.toBeNull();
    expect(deps.reportPersistenceFailure).toHaveBeenCalledWith(
      'save New Doe',
      expect.any(Error),
      { partial: true }
    );
    expect(deps.notify).not.toHaveBeenCalled();
  });

  it('builds photo records with existing primary, new primary and blank caption', () => {
    const parent = animal({ id: 'a1' });
    const photoInput = (caption?: string) =>
      ({ dataUrl: 'data:image/webp;base64,AA', caption }) as unknown as AnimalSavePhotoInput;
    const existingPrimary = [{ id: 'p1', isPrimary: true }] as unknown as AnimalPhoto[];
    const withExisting = buildAnimalPhotoRecords(
      parent,
      [photoInput(), photoInput(' side ')],
      existingPrimary,
      '2026-02-01T00:00:00.000Z'
    );
    expect(withExisting.map((photo) => photo.isPrimary)).toEqual([false, false]);
    expect(withExisting.map((photo) => photo.caption)).toEqual(['', 'side']);
    expect(withExisting.map((photo) => photo.sortOrder)).toEqual([1, 2]);

    const withoutExisting = buildAnimalPhotoRecords(
      parent,
      [photoInput(), photoInput(' second ')],
      [],
      '2026-02-01T00:00:00.000Z'
    );
    expect(withoutExisting.map((photo) => photo.isPrimary)).toEqual([true, false]);
    expect(withoutExisting.map((photo) => photo.sortOrder)).toEqual([0, 1]);
  });

  it('logs a sex mismatch and refuses to link the parent in either role', async () => {
    const { deps } = makeDeps();
    const saveAnimal = vi.mocked(deps.adapter.saveAnimal);
    const recordOutboxOps = vi.mocked(deps.recordOutboxOps);
    const child = animal({ id: 'kid', name: 'Kid', sex: 'Female', species: 'Rabbit' });
    const femaleParent = animal({ id: 'parent', name: 'Mom', sex: 'Female', species: 'Rabbit' });
    const maleParent = animal({ id: 'parent', name: 'Dad', sex: 'Male', species: 'Rabbit' });

    await linkSavedParentToChild(
      deps,
      { childId: 'kid', asSire: true },
      femaleParent,
      { animals: [child] },
      '2026-02-01T00:00:00.000Z'
    );
    await linkSavedParentToChild(
      deps,
      { childId: 'kid', asSire: false },
      maleParent,
      { animals: [child] },
      '2026-02-01T00:00:00.000Z'
    );

    expect(saveAnimal).not.toHaveBeenCalled();
    expect(recordOutboxOps).not.toHaveBeenCalled();
    const messages = vi.mocked(logDiagnosticEvent).mock.calls.map(([event]) => event.message);
    expect(messages.some((message) => message.includes('as Sire'))).toBe(true);
    expect(messages.some((message) => message.includes('as Dam'))).toBe(true);
  });

  it('links a female parent as dam and skips absent, mismatched or self children', async () => {
    const { deps } = makeDeps();
    const saveAnimal = vi.mocked(deps.adapter.saveAnimal);
    const recordOutboxOps = vi.mocked(deps.recordOutboxOps);
    const child = animal({ id: 'kid', name: 'Kid', sex: 'Male', species: 'Rabbit' });
    const mother = animal({ id: 'parent', name: 'Mom', sex: 'Female', species: 'Rabbit' });

    await linkSavedParentToChild(
      deps,
      { childId: 'kid', asSire: false },
      mother,
      { animals: [child] },
      '2026-02-01T00:00:00.000Z'
    );
    expect(saveAnimal).toHaveBeenCalledTimes(1);
    const updated = (saveAnimal.mock.calls[0] as unknown[])[0] as Animal;
    expect(updated.damId).toBe('parent');
    expect(updated.sireId).toBe('');
    expect(recordOutboxOps).toHaveBeenCalledTimes(1);

    saveAnimal.mockClear();
    await linkSavedParentToChild(
      deps,
      { childId: 'missing', asSire: true },
      mother,
      { animals: [child] },
      '2026-02-01T00:00:00.000Z'
    );
    await linkSavedParentToChild(
      deps,
      { childId: 'kid', asSire: true },
      animal({ ...mother, species: 'Goat' }),
      { animals: [child] },
      '2026-02-01T00:00:00.000Z'
    );
    await linkSavedParentToChild(
      deps,
      { childId: 'parent', asSire: true },
      animal({ ...mother, id: 'parent', sex: 'Male' }),
      { animals: [mother] },
      '2026-02-01T00:00:00.000Z'
    );
    expect(saveAnimal).not.toHaveBeenCalled();
  });
});
