import { describe, expect, it, vi } from 'vitest';
import type { WorkspaceSnapshot } from '../../domain/models';
import {
  offloadAnimalsToColdStoreAction,
  offloadAnimalsToColdStoreUnqueued,
  type OpfsColdOffloadDeps,
  type OpfsColdStorePort,
} from '../workspaceStore/useOpfsColdOffload';

const snapshot = { animals: [{ id: 'a1' }] } as unknown as WorkspaceSnapshot;

const bundle = (over: Record<string, unknown> = {}) =>
  ({
    indexEntry: { animalCount: 2, coldKey: 'arc-1' },
    zipBytes: new Uint8Array([1, 2]),
    nextActiveSnapshot: { animals: [] } as unknown as WorkspaceSnapshot,
    removedAnimalIds: ['a1'],
    stubAnimalIds: ['a2'],
    fileName: 'archive-1.zip',
    ...over,
  }) as never;

function makePort(over: Partial<OpfsColdStorePort> = {}) {
  const port: OpfsColdStorePort = {
    isOpfsSupported: vi.fn(() => true),
    saveOpfsColdBundle: vi.fn(async () => ({ coldKey: 'arc-1' })),
    ...over,
  } as OpfsColdStorePort;
  return port;
}

function makeDeps(over: Partial<OpfsColdOffloadDeps> = {}) {
  const calls: string[] = [];
  const port = makePort();
  const deps: OpfsColdOffloadDeps = {
    notify: vi.fn((m: string) => calls.push(`notify:${m}`)),
    reportPersistenceFailure: vi.fn(),
    snapshotRef: { current: snapshot },
    loadFreshSnapshot: vi.fn(async () => snapshot),
    hydrateSnapshotForExport: vi.fn(async (s: WorkspaceSnapshot) => s),
    replaceSnapshot: vi.fn(async () => {
      calls.push('replace');
    }),
    clearPhotoCache: vi.fn(() => calls.push('cache')),
    selectedAnimalId: 'a1',
    pedigreeAnimalId: 'a2',
    clearSelectedAnimal: vi.fn(() => calls.push('clearSelected')),
    clearPedigreeAnimal: vi.fn(() => calls.push('clearPedigree')),
    reloadFromAdapter: vi.fn(async () => {
      calls.push('reload');
    }),
    enqueueStoreMutation: (async (task: () => Promise<unknown>) => {
      calls.push('enqueue');
      return task();
    }) as unknown as <T>(task: () => Promise<T>) => Promise<T>,
    buildColdBundle: vi.fn(() => bundle()),
    storage: port,
    ...over,
  };
  return { deps, port, calls };
}

describe('offloadAnimalsToColdStoreUnqueued', () => {
  it('archives, replaces the snapshot, drops stale selections and returns counts', async () => {
    const { deps, port, calls } = makeDeps();

    const result = await offloadAnimalsToColdStoreUnqueued(deps, ['a1', 'a2']);

    expect(deps.loadFreshSnapshot).toHaveBeenCalledTimes(1);
    expect(port.saveOpfsColdBundle).toHaveBeenCalledWith(
      expect.objectContaining({ coldKey: 'arc-1' }),
      expect.anything()
    );
    expect(deps.replaceSnapshot).toHaveBeenCalledWith(
      expect.objectContaining({ animals: [] })
    );
    expect(deps.clearSelectedAnimal).toHaveBeenCalledTimes(1);
    // The pedigree selection pointed at a stub animal, so it is kept.
    expect(deps.clearPedigreeAnimal).not.toHaveBeenCalled();
    expect(calls).toEqual([
      'notify:Offloading 2 animals…',
      'replace',
      'cache',
      'clearSelected',
      'reload',
      'notify:Offloaded 2 animals from your herd. To get it back, open Import/Export → Offloaded animals, then press Restore to Active.',
    ]);
    expect(result).toEqual({
      archivedCount: 2,
      stubCount: 1,
      removedCount: 1,
      fileName: 'archive-1.zip',
    });
  });

  it('uses singular wording for a one-animal offload', async () => {
    const { deps } = makeDeps({
      buildColdBundle: vi.fn(() =>
        bundle({ indexEntry: { animalCount: 1 }, removedAnimalIds: [], stubAnimalIds: [] })
      ),
    });

    await offloadAnimalsToColdStoreUnqueued(deps, ['a1']);

    expect(deps.notify).toHaveBeenCalledWith(
      'Offloaded 1 animal from your herd. To get it back, open Import/Export → Offloaded animals, then press Restore to Active.'
    );
  });

  it('does nothing for an empty selection', async () => {
    const { deps, port } = makeDeps();
    await expect(offloadAnimalsToColdStoreUnqueued(deps, [])).resolves.toBeNull();
    expect(port.isOpfsSupported).not.toHaveBeenCalled();
  });

  it('stays disabled with a toast when cold store entries are unavailable', async () => {
    const port = makePort({ isOpfsSupported: vi.fn(() => false) });
    const { deps } = makeDeps({ storage: port });

    const result = await offloadAnimalsToColdStoreUnqueued(deps, ['a1']);

    expect(result).toBeNull();
    expect(port.saveOpfsColdBundle).not.toHaveBeenCalled();
    expect(deps.notify).toHaveBeenCalledWith(
      'This browser cannot store offloaded animals, so Sold and Deceased stay in Herd → Archived. Use a newer browser.'
    );
  });

  it('warns instead of writing when nothing is eligible', async () => {
    const { deps, port } = makeDeps({
      buildColdBundle: vi.fn(() => bundle({ indexEntry: { animalCount: 0 } })),
    });

    const result = await offloadAnimalsToColdStoreUnqueued(deps, ['a1']);

    expect(result).toBeNull();
    expect(port.saveOpfsColdBundle).not.toHaveBeenCalled();
    expect(deps.notify).toHaveBeenCalledWith(
      'No Active or Archived animals are selected to offload. Select at least one.'
    );
  });

  it('stops when the authoritative snapshot cannot be read', async () => {
    const { deps, port } = makeDeps({ loadFreshSnapshot: vi.fn(async () => null) });
    await offloadAnimalsToColdStoreUnqueued(deps, ['a1']);
    expect(port.saveOpfsColdBundle).not.toHaveBeenCalled();
  });

  it('reports a quota failure from the archive write and leaves the premises intact', async () => {
    const quotaErr = Object.assign(new Error('QuotaExceededError'), { name: 'QuotaExceededError' });
    const port = makePort({ saveOpfsColdBundle: vi.fn(async () => Promise.reject(quotaErr)) });
    const { deps } = makeDeps({ storage: port });

    await expect(offloadAnimalsToColdStoreUnqueued(deps, ['a1'])).resolves.toBeNull();

    expect(deps.replaceSnapshot).not.toHaveBeenCalled();
    // Only the busy note paints; a refused write never claims success.
    expect(deps.notify).toHaveBeenCalledTimes(1);
    expect(deps.notify).toHaveBeenCalledWith('Offloading 1 animal…');
    expect(deps.reportPersistenceFailure).toHaveBeenCalledWith(
      'offload animals',
      quotaErr
    );
  });

  it('keeps the animals when the bundle save returns null (audit #1 finding #4)', async () => {
    const port = makePort({ saveOpfsColdBundle: vi.fn(async () => null) });
    const { deps } = makeDeps({ storage: port });

    await expect(offloadAnimalsToColdStoreUnqueued(deps, ['a1'])).resolves.toBeNull();

    // The snapshot is untouched: no removal, no selection drop, no success toast.
    expect(deps.replaceSnapshot).not.toHaveBeenCalled();
    expect(deps.clearSelectedAnimal).not.toHaveBeenCalled();
    expect(deps.reloadFromAdapter).not.toHaveBeenCalled();
    expect(deps.notify).toHaveBeenCalledTimes(1);
    expect(deps.notify).toHaveBeenCalledWith('Offloading 1 animal…');
    expect(deps.reportPersistenceFailure).toHaveBeenCalledWith(
      'offload animals',
      expect.any(Error)
    );
  });

  it('reports a failure and returns null instead of throwing', async () => {
    const err = new Error('zip failed');
    const { deps } = makeDeps({
      buildColdBundle: vi.fn(() => {
        throw err;
      }) as never,
    });

    await expect(offloadAnimalsToColdStoreUnqueued(deps, ['a1'])).resolves.toBeNull();
    expect(deps.reportPersistenceFailure).toHaveBeenCalledWith(
      'offload animals',
      err
    );
  });
});

describe('offloadAnimalsToColdStoreAction', () => {
  it('runs inside the mutation queue', async () => {
    const { deps, calls } = makeDeps();
    await offloadAnimalsToColdStoreAction(deps, ['a1']);
    expect(calls[0]).toBe('enqueue');
  });
});
