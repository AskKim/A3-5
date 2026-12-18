// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Delta sync is how another device's edits reach this one, and the wiped-recovery
 * panel is what a breeder sees when the database came back empty. Applying a delta twice must not
 * double-apply it, and starting fresh has to say so plainly instead of leaving a half-reset barn.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `importDeltaOperations`, `startFreshAfterWipedRecovery` and `restoreLatestOpfsOnWipedRecovery` in
 * `useWorkspaceStore` (this file).
 *
 * The merge itself is `mergeDeltaOperations` in `domain/syncOutbox` and stays real, so the applied
 * counts and the resulting snapshot are the ones the app produces. Re-applying the same payload is
 * the idempotency guarantee that makes delta sync safe to retry, so it is asserted explicitly. The
 * wiped-recovery actions are exercised for the messages they report and for the adapter they rebuild
 * through; only the OPFS backup listing is mocked, because jsdom has no OPFS.
 */

import 'fake-indexeddb/auto';
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { WorkspaceTask } from '../../domain/models';
import type { SyncOperation } from '../../domain/inputSanitization';
import { createOutboxOperation } from '../../domain/syncOutbox';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { useWorkspaceStore } from '../useWorkspaceStore';
import { createMemoryStorageAdapter } from './support/memoryStorageAdapter';

const TS = '2026-01-15T12:00:00.000Z';

const vaults = vi.hoisted(() => ({ list: vi.fn() }));

vi.mock('../../storage/opfsStorage', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/opfsStorage')>();
  return {
    ...actual,
    listOpfsVaultBackups: (...args: unknown[]) => vaults.list(...args),
  };
});

function makeTask(overrides: Partial<WorkspaceTask> = {}): WorkspaceTask {
  return {
    id: 'task-1',
    species: 'Rabbit',
    title: 'Clean nestbox',
    category: 'Nestbox',
    priority: 'Normal',
    startDateIso: '',
    dueDateIso: '2026-12-01',
    linkedAnimalId: '',
    linkedAnimalName: '',
    linkedBreedingId: '',
    completed: false,
    _rev: 1,
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

function titleOp(title: string, logicalCounter: number): SyncOperation {
  return createOutboxOperation({
    entityType: 'task',
    entityUuid: 'task-1',
    deviceId: 'peer-device',
    logicalCounter,
    fieldName: 'title',
    newValue: title,
    timestamp: new Date().toISOString(),
    recordRev: 2,
  });
}

const mountedViews: Array<{ unmount: () => void }> = [];

afterEach(async () => {
  vaults.list.mockReset();
  await act(async () => {
    for (const view of mountedViews.splice(0)) view.unmount();
  });
});

async function bootStore(snapshotOverrides = {}) {
  const adapter = createMemoryStorageAdapter(makeEmptySnapshot(snapshotOverrides));
  const view = renderHook(() => useWorkspaceStore({ storageAdapter: adapter }));
  mountedViews.push(view);
  await waitFor(() => expect(view.result.current.isLoading).toBe(false), { timeout: 10_000 });
  await waitFor(() => expect(view.result.current.snapshot).not.toBeNull(), { timeout: 10_000 });
  return { view, adapter };
}

describe('Delta operation merge', () => {
  it('applies a remote field edit and reports a clean merge', async () => {
    const { view } = await bootStore({ tasks: [makeTask()] });

    await act(async () => {
      await view.result.current.importDeltaOperations([titleOp('Fresh bedding', 5)]);
    });

    expect(view.result.current.snapshot?.tasks[0].title).toBe('Fresh bedding');
    expect(view.result.current.statusMessage).toBe(
      'Merged 1 field operation(s) cleanly with zero collisions.'
    );
  });

  it('does not re-apply a payload it has already merged', async () => {
    const { view } = await bootStore({ tasks: [makeTask()] });
    const ops = [titleOp('Fresh bedding', 5)];

    await act(async () => {
      await view.result.current.importDeltaOperations(ops);
    });
    await act(async () => {
      await view.result.current.importDeltaOperations(ops);
    });

    expect(view.result.current.snapshot?.tasks[0].title).toBe('Fresh bedding');
    expect(view.result.current.statusMessage).toBe(
      'Delta sync checked — no new remote operations needed applying.'
    );
  });

  it('reports an empty payload without writing', async () => {
    const { view, adapter } = await bootStore({ tasks: [makeTask()] });
    const before = await adapter.loadSnapshot();

    await act(async () => {
      await view.result.current.importDeltaOperations([]);
    });

    expect(await adapter.loadSnapshot()).toEqual(before);
    expect(view.result.current.statusMessage).toBe(
      'Delta sync checked — no new remote operations needed applying.'
    );
  });

  it('reports a refused delta write and rethrows for the sync caller', async () => {
    const { view, adapter } = await bootStore({ tasks: [makeTask()] });
    const original = adapter.replaceSnapshot;
    adapter.replaceSnapshot = async () => {
      throw new Error('disk full');
    };

    await act(async () => {
      await expect(
        view.result.current.importDeltaOperations([titleOp('Fresh bedding', 5)])
      ).rejects.toThrow('disk full');
    });

    adapter.replaceSnapshot = original;
    expect(view.result.current.errorMessage).toBe(
      'Could not apply delta sync operations. Your last saved records are unchanged. Try again.'
    );
    expect(view.result.current.snapshot?.tasks[0].title).toBe('Clean nestbox');
  });
});

describe('Wiped-recovery actions', () => {
  it('rebuilds a clean database and opens the starter herd', async () => {
    const { view, adapter } = await bootStore({
      animals: [makeAnimal('animal-1')],
      tasks: [makeTask()],
    });
    adapter.rebuildCleanDatabase = async () =>
      makeEmptySnapshot({ animals: [makeAnimal('sample-1'), makeAnimal('sample-2')] });

    await act(async () => {
      await view.result.current.startFreshAfterWipedRecovery();
    });

    const snapshot = view.result.current.snapshot;
    expect(snapshot?.animals.map((a) => a.id)).toEqual(['sample-1', 'sample-2']);
    expect(snapshot?.tasks).toEqual([]);
    expect(view.result.current.route).toBe('home');
    expect(view.result.current.activeSpeciesName).toBe('Rabbit');
    expect(view.result.current.statusMessage).toBe(
      'Reloaded the sample herds (2 sample animals).'
    );
  });

  it('reports a failed rebuild and leaves the current barn in place', async () => {
    const { view, adapter } = await bootStore({ animals: [makeAnimal('animal-1')] });
    const original = adapter.initialize;
    adapter.initialize = async () => {
      throw new Error('database locked');
    };

    await act(async () => {
      await view.result.current.startFreshAfterWipedRecovery();
    });

    adapter.initialize = original;
    expect(view.result.current.errorMessage).toBe(
      'Could not reload sample starter herds. Your last saved records are unchanged. Try again.'
    );
    expect(view.result.current.snapshot?.animals.map((a) => a.id)).toEqual(['animal-1']);
  });

  it('says so when there is no OPFS vault backup to restore', async () => {
    vaults.list.mockResolvedValue([]);
    const { view } = await bootStore();

    await act(async () => {
      await view.result.current.restoreLatestOpfsOnWipedRecovery();
    });

    expect(view.result.current.statusMessage).toBe('No local backup found to restore.');
  });
});
