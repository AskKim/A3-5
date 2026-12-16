/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Every animal change goes through one queue, gets a new revision and writes a
 * matching sync record. This file covers the hard parts: two tabs editing the same animal, a parent
 * link that does not fit, and the archive and delete paths that must not lose a pedigree. A mistake
 * here either overwrites another device's work or deletes an animal without a way back.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Residual arms of `useAnimalsCrud` (src/hooks/workspaceStore/useAnimalsCrud.ts) that
 * `animalsCrud.test.ts` leaves dark: the concurrent-edit merge and conflict, the forced overwrite,
 * the parent-link sex and species guards, the fallback snapshot, the primary-photo choice, the
 * genotype round trip, every archive status transition, the auto-offload miss, and the empty-snapshot
 * and missing-photo delete guards.
 *
 * The three-way merge and the genotype helpers run as shipped; only the storage adapter and the
 * diagnostic logger are stubbed.
 */

import { describe, expect, it, vi } from 'vitest';
import {
  ConcurrentEditConflictError,
  type AnimalSaveDraft,
} from '../../domain/animalConflicts';
import {
  formatGenotypeArray,
  parseGenotypeString,
} from '../../domain/geneticsEngine';
import type { Animal, WorkspaceSnapshot } from '../../domain/models';
import {
  archiveAnimalsAction,
  deleteAnimalsBatchAction,
  saveAnimalAction,
  type AnimalsCrudDeps,
} from '../workspaceStore/useAnimalsCrud';

const diagnostics = vi.hoisted(() => ({ log: vi.fn() }));

vi.mock('../../storage/crashLogger', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/crashLogger')>();
  return {
    ...actual,
    logDiagnosticEvent: (...args: unknown[]) => diagnostics.log(...args),
  };
});

const TS = '2026-06-01T00:00:00.000Z';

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
    notes: '',
    _rev: 1,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...over,
  }) as Animal;

const snapshotOf = (animals: Animal[], settings: Record<string, unknown> = {}) =>
  ({
    animals,
    animalPhotos: [{ id: 'p1', animalId: 'a1', isPrimary: true, sortOrder: 0 }],
    settings: { autoOffloadRetiredToOpfs: false, ...settings },
  }) as unknown as WorkspaceSnapshot;

function makeDeps(over: Partial<AnimalsCrudDeps> = {}) {
  const calls: string[] = [];
  const deps: AnimalsCrudDeps = {
    enqueueStoreMutation: (async (task: () => Promise<unknown>) => {
      calls.push('enqueue');
      return task();
    }) as unknown as AnimalsCrudDeps['enqueueStoreMutation'],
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
    },
    deviceId: 'dev-1',
    nextEntityRev: vi.fn((_id: string, rev?: number) => (rev ?? 0) + 1),
    allocateNextLogicalCounter: vi.fn(() => 9),
    nowIsoUtc: vi.fn(() => TS),
    recordOutboxOps: vi.fn(async () => undefined),
    reloadFromAdapter: vi.fn(async () => undefined),
    reloadFromAdapterSilently: vi.fn(async () => undefined),
    notify: vi.fn((message: string) => calls.push(`notify:${message}`)),
    reportPersistenceFailure: vi.fn((action: string) => calls.push(`fail:${action}`)),
    rememberPhoto: vi.fn(),
    forgetPhoto: vi.fn(),
    saveSafetyRollingBackup: vi.fn(async () => undefined),
    selectedAnimalId: null,
    pedigreeAnimalId: null,
    clearSelectedAnimal: vi.fn(),
    clearPedigreeAnimal: vi.fn(),
    isOpfsSupported: vi.fn(() => false),
    getOffloadAnimals: vi.fn(() => null),
    ...over,
  };
  return { deps, calls };
}

function savedAnimal(deps: AnimalsCrudDeps, index = 0): Animal {
  return (deps.adapter.saveAnimal as unknown as ReturnType<typeof vi.fn>).mock.calls[index][0] as Animal;
}

const baseDraft = {
  name: 'Doe',
  tattoo: 'T1',
  species: 'Rabbit',
  sex: 'Female',
} as unknown as AnimalSaveDraft;

describe('saveAnimalAction concurrent edits', () => {
  it('refuses a same-field collision and names the field', async () => {
    const remote = animal({ name: 'Remote', updatedAt: '2026-02-01T00:00:00.000Z', _rev: 2 });
    const base = animal({ name: 'Doe' });
    const { deps } = makeDeps({ snapshotRef: { current: snapshotOf([remote]) } });

    const attempt = saveAnimalAction(deps, {
      ...baseDraft,
      id: 'a1',
      name: 'Local',
      _concurrentBase: base,
    } as AnimalSaveDraft);

    await expect(attempt).rejects.toBeInstanceOf(ConcurrentEditConflictError);
    await expect(attempt).rejects.toMatchObject({ conflictingFields: [{ field: 'name', label: 'Name' }] });
    expect(deps.adapter.saveAnimal).not.toHaveBeenCalled();
    expect(deps.notify).not.toHaveBeenCalled();
  });

  it('merges disjoint edits and names the remote fields in the toast', async () => {
    const remote = animal({ notes: 'from other tab', updatedAt: '2026-02-01T00:00:00.000Z', _rev: 2 });
    const base = animal({ notes: '' });
    const { deps } = makeDeps({ snapshotRef: { current: snapshotOf([remote]) } });

    await saveAnimalAction(deps, {
      ...baseDraft,
      id: 'a1',
      name: 'Local',
      notes: '',
      _concurrentBase: base,
    } as AnimalSaveDraft);

    const saved = savedAnimal(deps);
    expect(saved.name).toBe('Local');
    expect(saved.notes).toBe('from other tab');
    expect(deps.notify).toHaveBeenCalledWith(
      'Local (T1) saved. Merged concurrent updates (Notes).'
    );
  });

  it('saves the local copy without merging when the overwrite is forced', async () => {
    const remote = animal({ name: 'Remote', updatedAt: '2026-02-01T00:00:00.000Z', _rev: 2 });
    const { deps } = makeDeps({ snapshotRef: { current: snapshotOf([remote]) } });

    await saveAnimalAction(deps, {
      ...baseDraft,
      id: 'a1',
      name: 'Local',
      _concurrentBase: animal({ name: 'Doe' }),
      _forceConcurrentOverwrite: true,
    } as AnimalSaveDraft);

    expect(savedAnimal(deps).name).toBe('Local');
    expect(deps.notify).toHaveBeenCalledWith('Local (T1) saved.');
  });

  it('ignores a stale base when the remote copy did not change', async () => {
    const base = animal({ name: 'Doe' });
    const { deps } = makeDeps({ snapshotRef: { current: snapshotOf([base]) } });

    await saveAnimalAction(deps, {
      ...baseDraft,
      id: 'a1',
      name: 'Local',
      _concurrentBase: base,
    } as AnimalSaveDraft);

    expect(savedAnimal(deps).name).toBe('Local');
    expect(deps.notify).toHaveBeenCalledWith('Local (T1) saved.');
  });
});

describe('saveAnimalAction parent links', () => {
  it('warns and leaves the child alone when the new parent has the wrong sex', async () => {
    const child = animal({ id: 'kid-1', name: 'Kid', sireId: '' });
    const { deps } = makeDeps({ snapshotRef: { current: snapshotOf([child]) } });

    await saveAnimalAction(deps, { ...baseDraft, sex: 'Female' } as AnimalSaveDraft, {
      childId: 'kid-1',
      asSire: true,
    });

    expect(deps.adapter.saveAnimal).toHaveBeenCalledTimes(1);
    expect(diagnostics.log).toHaveBeenCalledWith(
      expect.objectContaining({
        level: 'warn',
        message: expect.stringContaining('Prevented parent sex mismatch'),
      })
    );
  });

  it('skips a child from another species', async () => {
    const child = animal({ id: 'kid-1', species: 'Sheep' });
    const { deps } = makeDeps({ snapshotRef: { current: snapshotOf([child]) } });

    await saveAnimalAction(deps, { ...baseDraft, sex: 'Male' } as AnimalSaveDraft, {
      childId: 'kid-1',
      asSire: true,
    });

    expect(deps.adapter.saveAnimal).toHaveBeenCalledTimes(1);
    expect(diagnostics.log).not.toHaveBeenCalled();
  });

  it('skips a child id that is no longer in the snapshot', async () => {
    const { deps } = makeDeps({ snapshotRef: { current: snapshotOf([]) } });

    await saveAnimalAction(deps, { ...baseDraft, sex: 'Male' } as AnimalSaveDraft, {
      childId: 'gone',
      asSire: true,
    });

    expect(deps.adapter.saveAnimal).toHaveBeenCalledTimes(1);
  });
});

describe('saveAnimalAction inputs', () => {
  it('falls back to the React snapshot when the ref is still empty', async () => {
    const previous = animal({ _rev: 3, createdAt: '2026-01-05T00:00:00.000Z' });
    const { deps } = makeDeps({
      snapshotRef: { current: null },
      fallbackSnapshot: snapshotOf([previous]),
    });

    await saveAnimalAction(deps, { ...baseDraft, id: 'a1' } as AnimalSaveDraft);

    const saved = savedAnimal(deps);
    expect(saved._rev).toBe(4);
    expect(saved.createdAt).toBe('2026-01-05T00:00:00.000Z');
  });

  it('does not make a second photo primary when one already exists', async () => {
    const { deps } = makeDeps();
    const photo = {
      dataUrl: 'data:image/webp;base64,AA',
      thumbnailDataUrl: 'data:image/webp;base64,BB',
      originalFileName: 'doe.webp',
      mimeType: 'image/webp',
      width: 100,
      height: 80,
      originalBytes: 1000,
      storedBytes: 400,
    };

    await saveAnimalAction(deps, { ...baseDraft, id: 'a1' } as AnimalSaveDraft, undefined, [
      photo as never,
      { ...photo, caption: ' side ' } as never,
    ]);

    const records = (deps.adapter.saveAnimalPhotosBatch as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0][0] as Array<Record<string, unknown>>;
    expect(records.map((r) => r.isPrimary)).toEqual([false, false]);
    expect(records.map((r) => r.sortOrder)).toEqual([1, 2]);
    expect(records[1].caption).toBe('side');
  });

  it('keeps the parsed genotype when the raw text matches it', async () => {
    const genotype = parseGenotypeString('Aa Bb', 'Rabbit');
    const raw = formatGenotypeArray(genotype);
    const { deps } = makeDeps();

    await saveAnimalAction(deps, {
      ...baseDraft,
      genotype,
      genotypeRaw: `  ${raw}  `,
    } as AnimalSaveDraft);

    const saved = savedAnimal(deps);
    expect(saved.genotype).toEqual(genotype);
    expect(saved.genotypeRaw).toBe(raw);
  });

  it('reports a photo batch failure and skips the toast', async () => {
    const { deps } = makeDeps();
    (deps.adapter.saveAnimalPhotosBatch as unknown as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
      new Error('photo store full')
    );

    const id = await saveAnimalAction(deps, baseDraft, undefined, [
      { dataUrl: 'data:image/webp;base64,AA' } as never,
    ]);

    expect(id).toBeNull();
    expect(deps.reportPersistenceFailure).toHaveBeenCalledWith('save Doe', expect.any(Error));
    expect(deps.notify).not.toHaveBeenCalled();
  });
});

describe('archiveAnimalsAction status transitions', () => {
  it('archives a Junior animal', async () => {
    const { deps } = makeDeps({
      snapshotRef: { current: snapshotOf([animal({ status: 'Junior' })]) },
    });

    await archiveAnimalsAction(deps, ['a1'], true);

    const batch = (deps.adapter.saveAnimalsBatch as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0][0] as Animal[];
    expect(batch[0].status).toBe('Archived');
  });

  it('restores a Deceased animal to Active', async () => {
    const { deps } = makeDeps({
      snapshotRef: { current: snapshotOf([animal({ status: 'Deceased', archived: true })]) },
    });

    await archiveAnimalsAction(deps, ['a1'], false);

    const batch = (deps.adapter.saveAnimalsBatch as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0][0] as Animal[];
    expect(batch[0].status).toBe('Active');
  });

  it('keeps an Active animal Active when it is restored', async () => {
    const { deps } = makeDeps();

    await archiveAnimalsAction(deps, ['a1'], false);

    const batch = (deps.adapter.saveAnimalsBatch as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0][0] as Animal[];
    expect(batch[0].status).toBe('Active');
    expect(batch[0].archived).toBe(false);
    expect(deps.notify).toHaveBeenCalledWith(
      'Moved 1 animal back to Active herd. Details cleared by a delete stay cleared.'
    );
  });

  it('does nothing when the snapshot ref is empty', async () => {
    const { deps } = makeDeps({ snapshotRef: { current: null } });

    await archiveAnimalsAction(deps, ['a1'], true);

    expect(deps.adapter.saveAnimalsBatch).not.toHaveBeenCalled();
    expect(deps.notify).not.toHaveBeenCalled();
  });

  it('reloads and toasts when the offloader finds nothing to do', async () => {
    const { deps } = makeDeps({
      snapshotRef: {
        current: snapshotOf([animal({ status: 'Sold' })], { autoOffloadRetiredToOpfs: true }),
      },
      isOpfsSupported: vi.fn(() => true),
      getOffloadAnimals: vi.fn(() => (async () => null) as never),
    });

    await archiveAnimalsAction(deps, ['a1'], true);

    expect(deps.reloadFromAdapter).toHaveBeenCalledTimes(1);
    expect(deps.notify).toHaveBeenCalledWith(
      'Moved 1 animal to Archived (retained for pedigrees).'
    );
  });

  it('skips the offloader when OPFS is not supported', async () => {
    const offload = vi.fn(async () => ({ archivedCount: 1 }));
    const { deps } = makeDeps({
      snapshotRef: {
        current: snapshotOf([animal({ status: 'Sold' })], { autoOffloadRetiredToOpfs: true }),
      },
      isOpfsSupported: vi.fn(() => false),
      getOffloadAnimals: vi.fn(() => offload as never),
    });

    await archiveAnimalsAction(deps, ['a1'], true);

    expect(offload).not.toHaveBeenCalled();
    expect(deps.notify).toHaveBeenCalled();
  });
});

describe('deleteAnimalsBatchAction guards', () => {
  it('does nothing when the snapshot ref is empty', async () => {
    const { deps } = makeDeps({ snapshotRef: { current: null } });

    await deleteAnimalsBatchAction(deps, ['a1']);

    expect(deps.saveSafetyRollingBackup).not.toHaveBeenCalled();
    expect(deps.adapter.deleteAnimalsBatch).not.toHaveBeenCalled();
  });

  it('clears the pedigree selection when the deleted animal was open there', async () => {
    const { deps } = makeDeps({ pedigreeAnimalId: 'a1', selectedAnimalId: 'other' });

    await deleteAnimalsBatchAction(deps, ['a1']);

    expect(deps.clearPedigreeAnimal).toHaveBeenCalledTimes(1);
    expect(deps.clearSelectedAnimal).not.toHaveBeenCalled();
  });

  it('deletes an animal whose snapshot has no photo list', async () => {
    const { deps } = makeDeps({
      snapshotRef: { current: { animals: [animal()], settings: {} } as unknown as WorkspaceSnapshot },
    });

    await deleteAnimalsBatchAction(deps, ['a1']);

    expect(deps.forgetPhoto).not.toHaveBeenCalled();
    expect(deps.adapter.deleteAnimalsBatch).toHaveBeenCalledWith(['a1']);
  });

  it('names two deleted animals and says what changed with them', async () => {
    const { deps } = makeDeps({
      snapshotRef: { current: snapshotOf([animal(), animal({ id: 'a2', name: 'Buck' })]) },
    });

    await deleteAnimalsBatchAction(deps, ['a1', 'a2']);

    expect(deps.adapter.deleteAnimalsBatch).toHaveBeenCalledWith(['a1', 'a2']);
    expect(deps.notify).toHaveBeenCalledWith(
      'Doe and Buck moved to Archived. Restore to Active Herd brings them back without their cleared details. Cleared with them: 1 photo. Linked to them: none. Kits keep a marker. Backups: Hub → System Backup.'
    );
  });
});
