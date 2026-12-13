// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The startup recovery paths exist so a keeper never meets an empty screen, which is exactly why
 * they must be exercised: a rollback, a disk re-save that fails after the repair, a probe that
 * throws and a URL cleanup the browser refuses all have to report themselves and still leave a
 * usable workspace on screen. These cases produce each failure on purpose.
 */
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import type { StorageAdapter } from '../../storage/storageAdapter';
import { listRollingSnapshotBackups } from '../../storage/storageProtection';
import { logDiagnosticEvent } from '../../storage/crashLogger';
import {
  loadStartupWorkspace,
  useStartupHydration,
} from '../workspaceStore/useStartupHydration';

vi.mock('../../storage/crashLogger', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/crashLogger')>();
  return { ...actual, logDiagnosticEvent: vi.fn(actual.logDiagnosticEvent) };
});

vi.mock('../../storage/storageProtection', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/storageProtection')>();
  return {
    ...actual,
    listRollingSnapshotBackups: vi.fn(async () => []),
    loadRollingSnapshotBackup: vi.fn(async () => null),
    requestPersistentStorage: vi.fn(async () => ({ granted: true })),
  };
});

const logSpy = vi.mocked(logDiagnosticEvent);

afterEach(() => {
  vi.restoreAllMocks();
  logSpy.mockClear();
  window.history.replaceState({}, '', '/');
});

function duplicateSpeciesSnapshot() {
  // Two profiles whose names differ only by case are the repairable issue the health scan reports,
  // which is what lets the deferred auto-repair path run at all.
  return makeEmptySnapshot({
    animals: [makeAnimal('a1')],
    speciesProfiles: [
      { name: 'Rabbit', gestationDays: 31 },
      { name: 'rabbit', gestationDays: 31 },
    ],
  } as never);
}

function mountHydration(
  overrides: {
    snapshot?: ReturnType<typeof makeEmptySnapshot>;
    replaceSnapshot?: () => Promise<void>;
    enqueueThrows?: boolean;
  } = {}
) {
  const snapshot = overrides.snapshot ?? makeEmptySnapshot();
  const adapter = {
    engineName: 'sqlite-wasm',
    initialize: vi.fn(async () => snapshot),
    replaceSnapshot: vi.fn(overrides.replaceSnapshot ?? (async () => {})),
  } as unknown as StorageAdapter;
  const snapshotRef = { current: null as typeof snapshot | null };
  const enqueueStoreMutation = overrides.enqueueThrows
    ? vi.fn(() => {
        throw new Error('write queue is gone');
      })
    : vi.fn(async (task: () => Promise<unknown>) => task());
  const deps = {
    adapterRef: { current: adapter },
    snapshotRef,
    setSnapshot: vi.fn((next) => {
      snapshotRef.current = typeof next === 'function' ? next(snapshotRef.current) : next;
    }),
    setIsLoading: vi.fn(),
    setWipedRecoveryContext: vi.fn(),
    setErrorMessage: vi.fn(),
    setStartupSchemaNotice: vi.fn(),
    setStatusMessage: vi.fn(),
    setPedigreeGenerations: vi.fn(),
    setActiveSpeciesName: vi.fn(),
    setSelectedAnimalId: vi.fn(),
    setHighlightedCageId: vi.fn(),
    setHighlightedTaskId: vi.fn(),
    setRoute: vi.fn(),
    setStorageStatus: vi.fn(),
    setSyncConflicts: vi.fn(),
    syncConflictsRef: { current: [] },
    refreshVaultAndColdStore: vi.fn(async () => {}),
    ensureMaxRevIndexInitialized: vi.fn(async () => {}),
    enqueueStoreMutation,
  } as unknown as Parameters<typeof useStartupHydration>[0];
  return { adapter, deps };
}

describe('startup recovery diagnostics', () => {
  it('reports a failed rolling-backup scan and still lands on the empty shell', async () => {
    vi.mocked(listRollingSnapshotBackups).mockRejectedValueOnce(new Error('OPFS is unavailable'));
    const adapter = {
      initialize: vi.fn(async () => {
        throw new Error('database is locked');
      }),
    } as unknown as StorageAdapter;

    const result = await loadStartupWorkspace(adapter, { refreshVaultAndColdStore: vi.fn(async () => {}) });

    expect(result.kind).toBe('recovered');
    if (result.kind !== 'recovered') return;
    // The empty shell is the promise; without this diagnostic the keeper sees sample data missing
    // and no reason why the backups could not be read.
    expect(result.snapshot.animals).toHaveLength(0);
    expect(logSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        level: 'warn',
        message: expect.stringContaining('Emergency startup rolling backup scan failed'),
      })
    );
  });

  it('keeps the repaired snapshot in memory when the re-save is refused', async () => {
    const { adapter, deps } = mountHydration({
      snapshot: duplicateSpeciesSnapshot(),
      replaceSnapshot: async () => {
        throw new Error('disk is read-only');
      },
    });
    renderHook(() => useStartupHydration(deps));

    await waitFor(() =>
      expect(logSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          message: expect.stringContaining('Startup auto-repair applied in memory'),
        })
      )
    );

    expect(adapter.replaceSnapshot).toHaveBeenCalledTimes(1);
    // The repair still reaches the screen even though the disk copy was refused.
    await waitFor(() => expect(deps.snapshotRef.current?.animals).toHaveLength(1));
  });

  it('reports a health check that throws instead of losing the loaded workspace', async () => {
    const { deps } = mountHydration({ snapshot: duplicateSpeciesSnapshot(), enqueueThrows: true });
    renderHook(() => useStartupHydration(deps));

    await waitFor(() =>
      expect(logSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          message: expect.stringContaining('Startup health scan skipped'),
        })
      )
    );
    expect(deps.snapshotRef.current?.animals).toHaveLength(1);
  });

  it('reports a deep-link URL cleanup the browser refuses and keeps the landing', async () => {
    window.history.replaceState({}, '', '/?animalId=a1');
    vi.spyOn(window.history, 'replaceState').mockImplementation(() => {
      throw new Error('history is frozen');
    });
    const { deps } = mountHydration();

    renderHook(() => useStartupHydration(deps));

    await waitFor(() =>
      expect(logSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          message: expect.stringContaining('Could not clean deep-link URL query parameters'),
        })
      )
    );
    expect(deps.setRoute).toHaveBeenCalled();
  });
});
