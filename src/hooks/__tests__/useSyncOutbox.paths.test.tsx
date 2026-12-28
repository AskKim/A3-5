// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SyncOperation } from '../../domain/syncOutbox';

const hoisted = vi.hoisted(() => ({
  loadAll: vi.fn(),
  replaceInIdb: vi.fn(async (_ops: SyncOperation[]) => {}),
  getExported: vi.fn(() => 0),
  log: vi.fn(),
}));

vi.mock('../../storage/localSyncChannels', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/localSyncChannels')>();
  return {
    ...actual,
    loadAllSyncOperationsFromIdb: () => hoisted.loadAll(),
    replaceSyncOperationsInIdb: (ops: SyncOperation[]) => hoisted.replaceInIdb(ops),
    getExportedSyncCounter: () => hoisted.getExported(),
  };
});

vi.mock('../../storage/crashLogger', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/crashLogger')>();
  return { ...actual, logDiagnosticEvent: (entry: unknown) => hoisted.log(entry) };
});

import { useSyncOutbox } from '../workspaceStore/useSyncOutbox';

const op = (over: Partial<SyncOperation>): SyncOperation =>
  ({
    op_id: `op-${over.logical_counter ?? 1}`,
    entity_type: 'task',
    entity_uuid: 't1',
    device_id: 'device-1',
    timestamp: '2026-05-01T00:00:00.000Z',
    logical_counter: 1,
    field_name: 'title',
    new_value: 'Feed',
    record_rev: 2,
    ...over,
  }) as SyncOperation;

beforeEach(() => {
  vi.clearAllMocks();
  hoisted.loadAll.mockResolvedValue([]);
  hoisted.getExported.mockReturnValue(0);
});

describe('useSyncOutbox retention and revision index', () => {
  it('prunes expired operations and logs the retention summary', async () => {
    const setSyncOperations = vi.fn();
    const ref = { current: [] as SyncOperation[] };
    const { result } = renderHook(() =>
      useSyncOutbox({ syncOperationsRef: ref, setSyncOperations, deviceId: 'device-1' })
    );
    const old = op({
      entity_type: 'animal',
      device_id: 'other-device',
      timestamp: '2020-01-01T00:00:00.000Z',
    });
    const fresh = op({
      op_id: 'op-fresh',
      device_id: 'other-device',
      timestamp: new Date().toISOString(),
    });

    const retained = await act(async () =>
      result.current.replaceSyncOperationsWithRetention([old, fresh])
    );

    expect(retained.some((entry) => entry.op_id === 'op-fresh')).toBe(true);
    expect(hoisted.replaceInIdb).toHaveBeenCalledWith(retained);
    expect(hoisted.log).toHaveBeenCalledWith(
      expect.objectContaining({ message: expect.stringContaining('Sync outbox retention pruned') })
    );
  });

  it('works without a device id and keeps a small recent log intact', async () => {
    const setSyncOperations = vi.fn();
    const ref = { current: [] as SyncOperation[] };
    const { result } = renderHook(() =>
      useSyncOutbox({ syncOperationsRef: ref, setSyncOperations })
    );
    const entries = [op({ timestamp: new Date().toISOString() })];

    await act(async () => result.current.replaceSyncOperationsWithRetention(entries));

    expect(hoisted.replaceInIdb).toHaveBeenCalledWith(entries);
    expect(hoisted.log).not.toHaveBeenCalled();
  });

  it('loads and indexes the outbox, exposing the hydrated operations when requested', async () => {
    const ops = [
      op({ entity_uuid: 'a1', record_rev: 5, logical_counter: 1 }),
      op({ op_id: 'op-2', entity_uuid: 'a1', record_rev: 3, logical_counter: 2 }),
      op({ op_id: 'op-3', entity_uuid: 'b1', record_rev: 2, logical_counter: 3 }),
    ];
    hoisted.loadAll.mockResolvedValueOnce(ops);
    const setSyncOperations = vi.fn();
    const ref = { current: [] as SyncOperation[] };
    const { result } = renderHook(() =>
      useSyncOutbox({ syncOperationsRef: ref, setSyncOperations, deviceId: 'device-1' })
    );

    result.current.syncOperationsHydratedRef.current = true;
    await act(async () => {
      await result.current.ensureMaxRevIndexInitialized();
    });

    expect(ref.current).toEqual(ops);
    expect(setSyncOperations).toHaveBeenCalledWith(ops);
    expect(result.current.nextEntityRev('a1', 1)).toBe(6);
    expect(result.current.nextEntityRev('new')).toBe(1);
    act(() => {
      result.current.rebuildMaxRevIndex(ops);
      result.current.mergeMaxRevIndex(ops);
    });
    hoisted.loadAll.mockResolvedValueOnce(ops);
    await expect(result.current.loadSyncOperationsFromIdbAndIndex()).resolves.toEqual(ops);
  });

  it('logs a failed startup outbox load and records the index as ready', async () => {
    hoisted.loadAll.mockRejectedValueOnce(new Error('idb unavailable'));
    const setSyncOperations = vi.fn();
    const ref = { current: [] as SyncOperation[] };
    const { result } = renderHook(() =>
      useSyncOutbox({ syncOperationsRef: ref, setSyncOperations, deviceId: 'device-1' })
    );

    await act(async () => {
      await result.current.ensureMaxRevIndexInitialized();
    });

    expect(hoisted.log).toHaveBeenCalledWith(
      expect.objectContaining({
        level: 'warn',
        message: expect.stringContaining('Failed loading local sync outbox on startup'),
      })
    );
    hoisted.loadAll.mockClear();
    await act(async () => {
      await result.current.ensureMaxRevIndexInitialized();
    });
    expect(hoisted.loadAll).not.toHaveBeenCalled();
  });

  it('clears the revision index and starts fresh revisions again', async () => {
    const setSyncOperations = vi.fn();
    const ref = { current: [] as SyncOperation[] };
    const { result } = renderHook(() =>
      useSyncOutbox({ syncOperationsRef: ref, setSyncOperations, deviceId: 'device-1' })
    );
    result.current.rebuildMaxRevIndex([op({ entity_uuid: 'a1', record_rev: 8 })]);
    expect(result.current.nextEntityRev('a1')).toBe(9);

    act(() => result.current.clearMaxRevIndex());

    expect(result.current.nextEntityRev('a1')).toBe(1);
  });
});
