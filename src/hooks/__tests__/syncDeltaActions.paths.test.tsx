// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { WorkspaceSnapshot } from '../../domain/models';
import type { SyncConflictEntry, SyncOperation } from '../../domain/syncOutbox';
import { makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { createMemoryStorageAdapter } from './support/memoryStorageAdapter';
import type { SyncActionsDeps } from '../workspaceStore/syncActionTypes';

const hoisted = vi.hoisted(() => ({
  mergeDeltaOperations: vi.fn(),
  appendConflicts: vi.fn(async (_conflicts: SyncConflictEntry[]) => {}),
  recordExported: vi.fn(async (_ops: SyncOperation[]) => {}),
}));

vi.mock('../../domain/syncOutbox/merge', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../domain/syncOutbox/merge')>();
  return {
    ...actual,
    mergeDeltaOperations: (...args: unknown[]) => hoisted.mergeDeltaOperations(...args),
  };
});

vi.mock('../../storage/localSyncChannels', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/localSyncChannels')>();
  return {
    ...actual,
    appendSyncConflictsToIdb: (conflicts: SyncConflictEntry[]) =>
      hoisted.appendConflicts(conflicts),
    recordExportedSyncOperations: (ops: SyncOperation[]) => hoisted.recordExported(ops),
  };
});

import { useSyncDeltaActions } from '../workspaceStore/syncDeltaActions';

const snapshotWith = (items = makeEmptySnapshot()): WorkspaceSnapshot => items;

function makeOp(id: string, over: Partial<SyncOperation> = {}): SyncOperation {
  return {
    op_id: id,
    entity_type: 'task',
    entity_uuid: 't1',
    device_id: 'remote',
    timestamp: '2026-06-01T00:00:00.000Z',
    logical_counter: 1,
    field_name: 'title',
    new_value: 'Feed',
    record_rev: 1,
    ...over,
  };
}

function makeDeps(over: Partial<SyncActionsDeps> = {}) {
  const snapshot = snapshotWith();
  const adapter = createMemoryStorageAdapter(snapshot);
  const replaceSnapshot = vi.spyOn(adapter, 'replaceSnapshot');
  const deps = {
    enqueueStoreMutation: async <T,>(task: () => Promise<T>) => task(),
    snapshotRef: { current: snapshot },
    snapshot,
    adapterRef: { current: adapter },
    deviceId: 'local-device',
    nextEntityRev: vi.fn(() => 2),
    allocateNextLogicalCounter: vi.fn(() => 1),
    nowIsoUtc: vi.fn(() => '2026-06-01T00:00:00.000Z'),
    recordOutboxOps: vi.fn(async () => {}),
    reloadFromAdapter: vi.fn(async () => {}),
    notify: vi.fn(),
    reportPersistenceFailure: vi.fn(),
    loadSyncOperationsFromIdbAndIndex: vi.fn(async () => [] as SyncOperation[]),
    replaceSyncOperationsWithRetention: vi.fn(async (ops: SyncOperation[]) => ops),
    rebuildMaxRevIndex: vi.fn(),
    syncOperationsRef: { current: [] as SyncOperation[] },
    syncOperationsHydratedRef: { current: true },
    syncOperations: [] as SyncOperation[],
    setSyncOperations: vi.fn(),
    setSyncConflicts: vi.fn(),
    ...over,
  } as unknown as SyncActionsDeps;
  return { deps, adapter, replaceSnapshot, snapshot };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('useSyncDeltaActions importDeltaOperations', () => {
  it('returns early when no snapshot is loaded', async () => {
    const { deps } = makeDeps({ snapshotRef: { current: null }, snapshot: null });
    const { result } = renderHook(() => useSyncDeltaActions(deps));

    await act(async () => {
      await result.current.importDeltaOperations([]);
    });

    expect(hoisted.mergeDeltaOperations).not.toHaveBeenCalled();
  });

  it('notifies and skips writes for a no-op merge', async () => {
    const snap = snapshotWith();
    hoisted.mergeDeltaOperations.mockReturnValueOnce({
      nextSnapshot: snap,
      mergedOperations: [],
      newConflicts: [],
      appliedOpCount: 0,
    });
    const { deps } = makeDeps({
      snapshotRef: { current: snap },
      syncOperationsHydratedRef: { current: true },
    });
    const { result } = renderHook(() => useSyncDeltaActions(deps));

    await act(async () => {
      await result.current.importDeltaOperations([]);
    });

    expect(deps.notify).toHaveBeenCalledWith(
      'Delta sync checked — no new changes from other devices needed to be applied.'
    );
    expect(deps.replaceSyncOperationsWithRetention).not.toHaveBeenCalled();
  });

  it('loads the outbox when not hydrated, then writes the snapshot, outbox and conflicts', async () => {
    const snap = snapshotWith();
    const merged = snapshotWith();
    const conflict = { conflict_id: 'c1', entity_type: 'task' } as SyncConflictEntry;
    const mergedOps = [makeOp('remote-1')];
    const retained = [makeOp('retained-1')];
    hoisted.mergeDeltaOperations.mockReturnValueOnce({
      nextSnapshot: merged,
      mergedOperations: mergedOps,
      newConflicts: [conflict],
      appliedOpCount: 2,
    });
    const { deps, replaceSnapshot } = makeDeps({
      snapshotRef: { current: snap },
      snapshot: snap,
      syncOperationsHydratedRef: { current: true },
      loadSyncOperationsFromIdbAndIndex: vi.fn(async () => [] as SyncOperation[]),
      replaceSyncOperationsWithRetention: vi.fn(async () => retained),
    });
    const { result } = renderHook(() => useSyncDeltaActions(deps));

    await act(async () => {
      await result.current.importDeltaOperations([makeOp('remote-1')]);
    });

    expect(replaceSnapshot).toHaveBeenCalledWith(merged);
    expect(deps.replaceSyncOperationsWithRetention).toHaveBeenCalledWith(mergedOps);
    expect(deps.rebuildMaxRevIndex).toHaveBeenCalledWith(retained);
    expect(deps.syncOperationsRef.current).toEqual(retained);
    expect(deps.setSyncOperations).toHaveBeenCalledWith(retained);
    expect(hoisted.appendConflicts).toHaveBeenCalledWith([conflict]);
    expect(deps.setSyncConflicts).toHaveBeenCalledWith(expect.any(Function));
    const updateConflicts = vi.mocked(deps.setSyncConflicts).mock.calls[0][0];
    if (typeof updateConflicts === 'function') {
      expect(updateConflicts([])).toEqual([conflict]);
    }
    expect(deps.reloadFromAdapter).toHaveBeenCalled();
    expect(deps.notify).toHaveBeenCalledWith(
      'Merged 2 field operation(s); 1 field collision(s) logged for review.'
    );
  });

  it('uses a non-array retention result and clean merge toast', async () => {
    const snap = snapshotWith();
    const mergedOps = [makeOp('merged-2')];
    hoisted.mergeDeltaOperations.mockReturnValueOnce({
      nextSnapshot: snap,
      mergedOperations: mergedOps,
      newConflicts: [],
      appliedOpCount: 1,
    });
    const { deps } = makeDeps({
      snapshotRef: { current: snap },
      syncOperationsHydratedRef: { current: false },
      loadSyncOperationsFromIdbAndIndex: vi.fn(async () => [makeOp('existing')]),
      replaceSyncOperationsWithRetention: vi.fn(async () => undefined),
    });
    const { result } = renderHook(() => useSyncDeltaActions(deps));

    await act(async () => {
      await result.current.importDeltaOperations([makeOp('merged-2')]);
    });

    expect(deps.loadSyncOperationsFromIdbAndIndex).toHaveBeenCalled();
    expect(deps.rebuildMaxRevIndex).toHaveBeenCalledWith(mergedOps);
    expect(deps.setSyncOperations).not.toHaveBeenCalled();
    expect(deps.notify).toHaveBeenCalledWith(
      'Merged 1 field operation(s) cleanly with zero collisions.'
    );
  });

  it('reports and rethrows a failed delta merge', async () => {
    const snap = snapshotWith();
    hoisted.mergeDeltaOperations.mockImplementationOnce(() => {
      throw new Error('merge failed');
    });
    const { deps } = makeDeps({
      snapshotRef: { current: snap },
      syncOperationsHydratedRef: { current: true },
    });
    const { result } = renderHook(() => useSyncDeltaActions(deps));

    await expect(
      act(async () => {
        await result.current.importDeltaOperations([]);
      })
    ).rejects.toThrow('merge failed');
    expect(deps.reportPersistenceFailure).toHaveBeenCalledWith(
      'apply delta sync operations',
      expect.any(Error)
    );
  });
});

describe('useSyncDeltaActions reconcileP2pOutboxOps and delta payload', () => {
  it('summarizes an empty reconciliation when no snapshot is loaded', async () => {
    const { deps } = makeDeps({ snapshotRef: { current: null }, snapshot: null });
    const { result } = renderHook(() => useSyncDeltaActions(deps));

    const summary = await act(async () =>
      result.current.reconcileP2pOutboxOps([makeOp('op-1')], 'peer-a')
    );

    expect(summary.peerDeviceId).toBe('peer-a');
    expect(summary.appliedOpCount).toBe(0);
  });

  it('writes the snapshot and reloads when P2P reconciliation applies operations', async () => {
    const snap = snapshotWith();
    const merged = snapshotWith();
    hoisted.mergeDeltaOperations.mockReturnValueOnce({
      nextSnapshot: merged,
      mergedOperations: [makeOp('m1')],
      newConflicts: [],
      appliedOpCount: 1,
    });
    const { deps, replaceSnapshot } = makeDeps({
      snapshotRef: { current: snap },
      syncOperationsHydratedRef: { current: false },
      loadSyncOperationsFromIdbAndIndex: vi.fn(async () => [] as SyncOperation[]),
      replaceSyncOperationsWithRetention: vi.fn(async () => undefined),
    });
    const { result } = renderHook(() => useSyncDeltaActions(deps));

    const summary = await act(async () =>
      result.current.reconcileP2pOutboxOps([makeOp('m1')], 'peer-b')
    );

    expect(replaceSnapshot).toHaveBeenCalledWith(merged);
    expect(deps.reloadFromAdapter).toHaveBeenCalled();
    expect(deps.notify).toHaveBeenCalledWith('LAN P2P merged 1 op(s) cleanly.');
    expect(summary.peerDeviceId).toBe('peer-b');
    expect(summary.appliedOpCount).toBe(1);
    expect(summary.reconciledAtIso).toBeTruthy();
  });

  it('handles conflict-only reconciliation without replacing the snapshot or reloading', async () => {
    const snap = snapshotWith();
    const conflict = { conflict_id: 'c2', entity_type: 'task' } as SyncConflictEntry;
    hoisted.mergeDeltaOperations.mockReturnValueOnce({
      nextSnapshot: snap,
      mergedOperations: [makeOp('m2')],
      newConflicts: [conflict],
      appliedOpCount: 0,
    });
    const { deps, replaceSnapshot } = makeDeps({
      snapshotRef: { current: snap },
      syncOperationsHydratedRef: { current: true },
      replaceSyncOperationsWithRetention: vi.fn(async () => undefined),
    });
    const { result } = renderHook(() => useSyncDeltaActions(deps));

    const summary = await act(async () =>
      result.current.reconcileP2pOutboxOps([], undefined)
    );

    expect(replaceSnapshot).not.toHaveBeenCalled();
    expect(deps.reloadFromAdapter).not.toHaveBeenCalled();
    expect(hoisted.appendConflicts).toHaveBeenCalledWith([conflict]);
    expect(deps.notify).toHaveBeenCalledWith(
      'LAN P2P merged 0 op(s); 1 conflict(s) logged.'
    );
    expect(summary.peerDeviceId).toBe('peer');
  });

  it('notifies and returns a summary without writes when reconciliation is a no-op', async () => {
    const snap = snapshotWith();
    hoisted.mergeDeltaOperations.mockReturnValueOnce({
      nextSnapshot: snap,
      mergedOperations: [],
      newConflicts: [],
      appliedOpCount: 0,
    });
    const { deps } = makeDeps({
      snapshotRef: { current: snap },
      syncOperationsHydratedRef: { current: true },
    });
    const { result } = renderHook(() => useSyncDeltaActions(deps));

    const summary = await act(async () =>
      result.current.reconcileP2pOutboxOps([])
    );

    expect(deps.replaceSyncOperationsWithRetention).not.toHaveBeenCalled();
    expect(deps.notify).not.toHaveBeenCalled();
    expect(summary.appliedOpCount).toBe(0);
  });

  it('reports and rethrows a failed P2P reconciliation', async () => {
    const snap = snapshotWith();
    hoisted.mergeDeltaOperations.mockImplementationOnce(() => {
      throw new Error('p2p failed');
    });
    const { deps } = makeDeps({
      snapshotRef: { current: snap },
      syncOperationsHydratedRef: { current: true },
    });
    const { result } = renderHook(() => useSyncDeltaActions(deps));

    await expect(
      act(async () => {
        await result.current.reconcileP2pOutboxOps([]);
      })
    ).rejects.toThrow('p2p failed');
    expect(deps.reportPersistenceFailure).toHaveBeenCalledWith(
      'reconcile LAN P2P outbox',
      expect.any(Error)
    );
  });

  it('builds a local delta payload and records exported operations only when asked', () => {
    const localOp = makeOp('local-1', { device_id: 'local-device' });
    const remoteOp = makeOp('remote-1', { device_id: 'remote' });
    const { deps } = makeDeps({
      syncOperations: [localOp, remoteOp],
      deviceId: 'local-device',
    });
    const { result } = renderHook(() => useSyncDeltaActions(deps));

    const payload = result.current.buildLocalDeltaJsonPayload();

    expect(payload.filename).toBe('delta_local-device.json');
    expect(JSON.parse(payload.content).operations).toEqual([localOp]);
    expect(hoisted.recordExported).not.toHaveBeenCalled();
    payload.markExported?.();
    expect(hoisted.recordExported).toHaveBeenCalledWith([localOp]);
  });
});
