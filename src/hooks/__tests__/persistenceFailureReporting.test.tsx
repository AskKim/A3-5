// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Row 5 of `handoff-error-logging`: the persisted-write failure reporter.
 *
 * The eleven action suites stub `reportPersistenceFailure`, so the real
 * `useWorkspaceStore.reportPersistenceFailure` never ran: a device-full save and
 * a plain write error were both untested paths. These tests render the real hook,
 * fail a real adapter write, and read the message the screen would show plus the
 * diagnostics entry the device keeps.
 */
import 'fake-indexeddb/auto';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Animal } from '../../domain/models';
import { diffEntityFieldsToOperations } from '../../domain/syncOutbox';
import {
  makeAnimal,
  makeCompactSampleSnapshot,
  makeEmptySnapshot,
} from '../../domain/__tests__/testFixtures';
import { logDiagnosticEvent } from '../../storage/crashLogger';
import { useWorkspaceStore } from '../useWorkspaceStore';
import { createMemoryStorageAdapter } from './support/memoryStorageAdapter';

vi.mock('../../storage/crashLogger', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/crashLogger')>();
  return { ...actual, logDiagnosticEvent: vi.fn() };
});

/** Lets one test make the background cloud scheduler throw without breaking boot. */
const cloudState = vi.hoisted(() => ({ throwOnRead: false }));
vi.mock('../../storage/cloudAppFolderSyncClientState', async (importOriginal) => {
  const actual = await importOriginal<
    typeof import('../../storage/cloudAppFolderSyncClientState')
  >();
  return {
    ...actual,
    getCloudSyncClientState: () => {
      if (cloudState.throwOnRead) throw new Error('cloud sync state unavailable');
      return actual.getCloudSyncClientState();
    },
  };
});

const syncChannels = vi.hoisted(() => ({ replaceFailure: null as unknown }));
vi.mock('../../storage/localSyncChannels', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/localSyncChannels')>();
  return {
    ...actual,
    replaceSyncOperationsInIdb: async (
      ops: Parameters<typeof actual.replaceSyncOperationsInIdb>[0]
    ) => {
      if (syncChannels.replaceFailure) throw syncChannels.replaceFailure;
      return actual.replaceSyncOperationsInIdb(ops);
    },
  };
});

const logDiagnosticEventMock = vi.mocked(logDiagnosticEvent);

afterEach(() => {
  cleanup();
  cloudState.throwOnRead = false;
  syncChannels.replaceFailure = null;
  window.localStorage.clear();
  logDiagnosticEventMock.mockClear();
});

async function bootedStore(failWith: unknown) {
  const adapter = createMemoryStorageAdapter(makeCompactSampleSnapshot());
  const view = renderHook(() => useWorkspaceStore({ storageAdapter: adapter }));
  await waitFor(() => expect(view.result.current.isLoading).toBe(false), { timeout: 10_000 });
  await waitFor(() => expect(view.result.current.snapshot).not.toBeNull(), { timeout: 10_000 });
  await act(async () => {
    view.result.current.setRoute('herd');
  });
  adapter.saveAnimal = async () => {
    throw failWith;
  };
  logDiagnosticEventMock.mockClear();
  return { view, adapter };
}

describe('reportPersistenceFailure — the real reporter', () => {
  it('turns a full device into the storage-recovery message and a diagnostics entry', async () => {
    const quotaErr = Object.assign(new Error('QuotaExceededError'), {
      name: 'QuotaExceededError',
    });
    const { view } = await bootedStore(quotaErr);
    const draft = {
      ...view.result.current.snapshot!.animals[0],
      id: 'row5-quota-animal',
      name: 'Render Test Ewe',
    } as Animal;

    await act(async () => {
      await view.result.current.saveAnimal(draft);
    });

    expect(view.result.current.errorMessage).toBe(
      "This app's storage in this browser is full. Free some space, or export a backup first."
    );
    expect(logDiagnosticEventMock).toHaveBeenCalledWith(
      expect.objectContaining({
        level: 'error',
        message: 'save Render Test Ewe failed',
        error: quotaErr,
      })
    );
  });

  it('turns any other write failure into the generic message that names the cause', async () => {
    const { view } = await bootedStore(new Error('write blocked'));
    const draft = {
      ...view.result.current.snapshot!.animals[0],
      id: 'row5-generic-animal',
      name: 'Render Test Ewe',
    } as Animal;

    await act(async () => {
      await view.result.current.saveAnimal(draft);
    });

    expect(view.result.current.errorMessage).toBe(
      'Could not save Render Test Ewe. Nothing was saved; try again.'
    );
    expect(logDiagnosticEventMock).toHaveBeenCalledWith(
      expect.objectContaining({ level: 'error', message: 'save Render Test Ewe failed' })
    );
  });

  it('surfaces a quota sync write as the full-storage sentence and another sync write error as a failure line', async () => {
    const cases: ReadonlyArray<readonly [Error, string]> = [
      [
        Object.assign(new Error('QuotaExceededError'), { name: 'QuotaExceededError' }),
        "This app's storage in this browser is full. Free some space, or export a backup first.",
      ],
      [
        new Error('sync write blocked'),
        'Could not apply delta sync operations. Nothing was saved; try again.',
      ],
    ];
    for (const [failure, expectedLine] of cases) {
      syncChannels.replaceFailure = failure;
      const adapter = createMemoryStorageAdapter(
        makeEmptySnapshot({ animals: [makeAnimal('sync-write-animal')] })
      );
      const view = renderHook(() => useWorkspaceStore({ storageAdapter: adapter }));
      await waitFor(() => expect(view.result.current.isLoading).toBe(false), { timeout: 10_000 });
      await waitFor(() => expect(view.result.current.snapshot).not.toBeNull(), { timeout: 10_000 });
      const base = view.result.current.snapshot!.animals[0];
      const nextRev = (base._rev ?? 0) + 1;
      const op = diffEntityFieldsToOperations({
        entityType: 'animal',
        previous: base,
        next: {
          ...base,
          name: 'Peer Rename',
          _rev: nextRev,
          updatedAt: '2026-12-27T01:00:00.000Z',
        },
        deviceId: 'peer-device',
        nextCounter: () => 9,
        timestamp: '2026-12-27T01:00:00.000Z',
        recordRev: nextRev,
      })[0]!;

      await act(async () => {
        await expect(view.result.current.importDeltaOperations([op])).rejects.toThrow();
      });

      expect(view.result.current.errorMessage).toBe(expectedLine);
      view.unmount();
    }
  });

  it('keeps the local write when the background cloud scheduler throws', async () => {
    const adapter = createMemoryStorageAdapter(makeCompactSampleSnapshot());
    const view = renderHook(() => useWorkspaceStore({ storageAdapter: adapter }));
    await waitFor(() => expect(view.result.current.isLoading).toBe(false), { timeout: 10_000 });
    await waitFor(() => expect(view.result.current.snapshot).not.toBeNull(), { timeout: 10_000 });
    const draft = {
      ...view.result.current.snapshot!.animals[0],
      id: 'row5-outbox-animal',
      name: 'Outbox Test Ewe',
    } as Animal;

    // The post-outbox safeguard (:559-560) must swallow a scheduler failure: IndexedDB already
    // committed, so cloud sync is best-effort and its failure may not roll the save back.
    cloudState.throwOnRead = true;
    await act(async () => {
      await view.result.current.saveAnimal(draft);
    });

    expect(view.result.current.snapshot?.animals.some((a) => a.id === 'row5-outbox-animal')).toBe(
      true
    );
    expect(view.result.current.errorMessage ?? '').not.toContain('cloud sync state unavailable');
  });
});
