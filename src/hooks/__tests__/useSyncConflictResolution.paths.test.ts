// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { WorkspaceSnapshot } from '../../domain/models';
import type { SyncConflictEntry, SyncOperation } from '../../domain/syncOutbox';
import {
  useSyncConflictResolution,
  type SyncConflictResolutionDeps,
} from '../workspaceStore/useSyncConflictResolution';

const conflict = (id: string): SyncConflictEntry =>
  ({
    conflict_id: id,
    entity_type: 'animal',
    entity_uuid: `animal-${id}`,
    entity_label: `Animal ${id}`,
    field_name: 'name',
    winning_value: 'winner',
    winning_device_id: 'dev-2',
    winning_timestamp: '2026-05-01T00:00:00.000Z',
    losing_value: 'loser',
    losing_device_id: 'dev-1',
    losing_timestamp: '2026-05-02T00:00:00.000Z',
    detected_at: '2026-05-03T00:00:00.000Z',
    resolved: false,
  }) as SyncConflictEntry;

function makeDeps() {
  const conflicts = [conflict('c1'), conflict('c2')];
  const appliedSnapshot = { animals: [], applied: true } as unknown as WorkspaceSnapshot;
  const mergedOperations = [{ op_id: 'merged' } as unknown as SyncOperation];
  const applied = { nextSnapshot: appliedSnapshot, mergedOperations };
  const engine = {
    createOperation: vi.fn((args: Record<string, unknown>) => ({
      op_id: `op-${String(args.entityUuid)}`,
    })),
    mergeOperations: vi.fn(() => applied),
  };
  const saveConflict = vi.fn(async () => undefined);
  const saveConflicts = vi.fn(async () => undefined);
  const deps: SyncConflictResolutionDeps = {
    enqueueStoreMutation: async <T,>(task: () => Promise<T>) => task(),
    snapshotRef: { current: appliedSnapshot },
    syncConflicts: conflicts,
    setSyncConflicts: vi.fn((update) => {
      if (typeof update === 'function') update(conflicts);
    }),
    syncOperationsRef: { current: [{ op_id: 'ref' } as unknown as SyncOperation] },
    syncOperationsHydratedRef: { current: true },
    setSyncOperations: vi.fn(),
    deviceId: 'dev-1',
    allocateNextLogicalCounter: vi.fn(() => 1),
    nextEntityRev: vi.fn(() => 2),
    nowIsoUtc: vi.fn(() => '2026-05-04T00:00:00.000Z'),
    loadSyncOperations: vi.fn(async () => []),
    replaceSnapshot: vi.fn(async () => undefined),
    replaceSyncOperations: vi.fn(async () => mergedOperations),
    rebuildMaxRevIndex: vi.fn(),
    saveConflict,
    saveConflicts,
    reloadFromAdapter: vi.fn(async () => undefined),
    notify: vi.fn(),
    reportPersistenceFailure: vi.fn(),
    engine: engine as unknown as SyncConflictResolutionDeps['engine'],
  };
  return { deps, conflicts, engine, saveConflict, saveConflicts, applied };
}

describe('useSyncConflictResolution hook paths', () => {
  it('resolves several conflicts in one merged pass and writes them with the batch saver', async () => {
    const { deps, saveConflict, saveConflicts, engine, applied } = makeDeps();
    const { result } = renderHook(() => useSyncConflictResolution(deps));

    await result.current.resolveSyncConflict(['c1', 'c2'], 'winning');

    expect(engine.createOperation).toHaveBeenCalledTimes(2);
    expect(engine.mergeOperations).toHaveBeenCalledTimes(1);
    expect(deps.replaceSnapshot).toHaveBeenCalledWith(applied.nextSnapshot);
    expect(saveConflicts).toHaveBeenCalledTimes(1);
    expect(saveConflicts).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({ conflict_id: 'c1', resolved: true }),
        expect.objectContaining({ conflict_id: 'c2', resolved: true }),
      ])
    );
    expect(saveConflict).not.toHaveBeenCalled();
    expect(deps.setSyncConflicts).toHaveBeenCalledTimes(1);
    expect(deps.setSyncOperations).toHaveBeenCalledWith(applied.mergedOperations);
    expect(deps.notify).toHaveBeenCalledWith('Applied winning values for 2 sync conflicts.');
  });

  it('falls back to saving each resolved conflict when no batch saver is supplied', async () => {
    const { deps, saveConflict } = makeDeps();
    deps.saveConflicts = undefined;
    const { result } = renderHook(() => useSyncConflictResolution(deps));

    await result.current.resolveSyncConflict(['c1', 'c2'], 'losing');

    expect(saveConflict).toHaveBeenCalledTimes(2);
    expect(deps.notify).toHaveBeenCalledWith('Applied losing values for 2 sync conflicts.');
  });

  it('loads the operation log before a bulk merge when memory is not hydrated yet', async () => {
    const { deps, engine } = makeDeps();
    deps.syncOperationsHydratedRef.current = false;
    const loadedOps = [{ op_id: 'loaded-op' } as unknown as SyncOperation];
    deps.loadSyncOperations = vi.fn(async () => loadedOps);
    const { result } = renderHook(() => useSyncConflictResolution(deps));

    await result.current.resolveSyncConflict(['c1', 'c2'], 'winning');

    expect(deps.loadSyncOperations).toHaveBeenCalledTimes(1);
    expect(engine.mergeOperations).toHaveBeenCalledWith(
      expect.anything(),
      loadedOps,
      expect.any(Array),
      'dev-1'
    );
    expect(deps.setSyncOperations).not.toHaveBeenCalled();
  });

  it('routes a single id through the single-conflict action', async () => {
    const { deps, saveConflict } = makeDeps();
    const { result } = renderHook(() => useSyncConflictResolution(deps));

    await result.current.resolveSyncConflict('c1', 'winning');

    expect(saveConflict).toHaveBeenCalledTimes(1);
    expect(deps.notify).toHaveBeenCalledWith('Applied chosen value for Animal c1 (name).');
  });
});
