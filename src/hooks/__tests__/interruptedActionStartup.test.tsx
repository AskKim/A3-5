// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Boot consumes a pending action mark once, shows the exact interrupted line only for the old
 * state, clears stale marks silently, and never lets a landing or recovery notice replace it.
 */
import { renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import type { WorkspaceSnapshot } from '../../domain/models';
import type { StorageAdapter } from '../../storage/storageAdapter';
import {
  LAST_BACKUP_META_STORAGE_KEY,
  PENDING_KEEPER_ACTION_STORAGE_KEY,
  pendingKeeperAction,
} from '../workspaceStore/backupReminder';
import { useStartupHydration } from '../workspaceStore/useStartupHydration';

vi.mock('../../storage/storageProtection', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/storageProtection')>();
  return {
    ...actual,
    requestPersistentStorage: vi.fn(async () => ({
      supported: true,
      persisted: true,
      usageBytes: 0,
      quotaBytes: 0,
      percentUsed: 0,
      checkedAtIso: '2026-12-18T00:00:00.000Z',
      isNativeWrapper: false,
      nativeContainerInfo: null,
    })),
    listRollingSnapshotBackups: vi.fn(async () => []),
    loadRollingSnapshotBackup: vi.fn(async () => null),
  };
});

vi.mock('../../storage/localSyncChannels', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/localSyncChannels')>();
  return {
    ...actual,
    loadAllSyncConflictsFromIdb: vi.fn(async () => []),
    deleteSyncConflictsFromIdb: vi.fn(async () => undefined),
  };
});

vi.mock('../../storage/bootLog', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/bootLog')>();
  return {
    ...actual,
    beginBoot: vi.fn(() => ({ id: 'boot-test', bootNumber: 1 })),
    finishBoot: vi.fn(),
    recordBootEntry: vi.fn(),
  };
});

vi.mock('../../storage/crashLogger', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/crashLogger')>();
  return { ...actual, logDiagnosticEvent: vi.fn() };
});

function makeAdapter(initialize: () => Promise<WorkspaceSnapshot>): StorageAdapter {
  return {
    engineName: 'sqlite-wasm',
    initialize: vi.fn(initialize),
    replaceSnapshot: vi.fn(async () => undefined),
    getWipedRecoveryContext: () => null,
    getCorruptionRecoveryNotice: () => null,
    getNewerSchemaNotice: () => null,
    syncFromPersistedStorageIfStale: async () => false,
  } as unknown as StorageAdapter;
}

function makeDeps(adapter: StorageAdapter) {
  const setters = {
    setSnapshot: vi.fn(),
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
  };
  const deps = {
    adapterRef: { current: adapter },
    snapshotRef: { current: null },
    syncConflictsRef: { current: [] },
    refreshVaultAndColdStore: vi.fn(async () => undefined),
    ensureMaxRevIndexInitialized: vi.fn(async () => undefined),
    enqueueStoreMutation: vi.fn(async (task: () => Promise<unknown>) => task()),
    ...setters,
  } as unknown as Parameters<typeof useStartupHydration>[0];
  return { deps, setters };
}

const NOTICES = {
  save: 'Save did not finish. Nothing changed.',
  import: 'Import did not finish. Nothing changed.',
  backup: 'Backup did not finish. Nothing changed.',
};

const oldSnapshot = makeEmptySnapshot({
  animals: [makeAnimal('a1', { name: 'Half Write Baseline' })],
});

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState({}, '', '/');
});

afterEach(() => {
  localStorage.clear();
  window.history.replaceState({}, '', '/');
  vi.clearAllMocks();
});

describe('boot interrupted-action notice', () => {
  it.each(['save', 'import', 'backup'] as const)(
    'shows the %s line when the reopened state is still old, then consumes the mark',
    async (action) => {
      if (action === 'backup') {
        localStorage.setItem(
          LAST_BACKUP_META_STORAGE_KEY,
          JSON.stringify({
            exportedAtIso: '2026-12-20T10:00:00.000Z',
            format: 'zip',
            fileName: 'pedigree-archive-old.zip',
          })
        );
      }
      pendingKeeperAction(action, oldSnapshot);
      const { deps, setters } = makeDeps(makeAdapter(async () => oldSnapshot));

      const view = renderHook(() => useStartupHydration(deps));
      await waitFor(() =>
        expect(setters.setStatusMessage).toHaveBeenCalledWith(
          NOTICES[action]
        )
      );
      expect(localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY)).toBeNull();
      view.unmount();
    }
  );

  it('stays quiet and removes the mark when the new state is present', async () => {
    const newSnapshot = makeEmptySnapshot({
      animals: [makeAnimal('a1', { name: 'Half Write Edited' })],
    });
    pendingKeeperAction('save', oldSnapshot);
    const { deps, setters } = makeDeps(makeAdapter(async () => newSnapshot));

    const view = renderHook(() => useStartupHydration(deps));
    await waitFor(() => expect(setters.setIsLoading).toHaveBeenCalledWith(false));
    expect(setters.setStatusMessage).not.toHaveBeenCalledWith(
      NOTICES.save
    );
    expect(localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY)).toBeNull();
    view.unmount();

    const oldMeta = {
      exportedAtIso: '2026-12-20T10:00:00.000Z',
      format: 'zip',
      fileName: 'pedigree-archive-old.zip',
    };
    localStorage.setItem(LAST_BACKUP_META_STORAGE_KEY, JSON.stringify(oldMeta));
    pendingKeeperAction('backup', oldSnapshot);
    localStorage.setItem(
      LAST_BACKUP_META_STORAGE_KEY,
      JSON.stringify({
        ...oldMeta,
        exportedAtIso: '2026-12-20T10:05:00.000Z',
        fileName: 'pedigree-archive-new.zip',
      })
    );
    const backup = makeDeps(makeAdapter(async () => oldSnapshot));
    const backupView = renderHook(() => useStartupHydration(backup.deps));
    await waitFor(() => expect(backup.setters.setIsLoading).toHaveBeenCalledWith(false));
    expect(backup.setters.setStatusMessage).not.toHaveBeenCalledWith(
      NOTICES.backup
    );
    expect(localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY)).toBeNull();
    backupView.unmount();
  });

  it('removes a corrupt mark with no line and clears the mark on a recovered boot', async () => {
    localStorage.setItem(PENDING_KEEPER_ACTION_STORAGE_KEY, '{broken');
    const normal = makeDeps(makeAdapter(async () => oldSnapshot));
    const view = renderHook(() => useStartupHydration(normal.deps));
    await waitFor(() => expect(normal.setters.setIsLoading).toHaveBeenCalledWith(false));
    expect(normal.setters.setStatusMessage).not.toHaveBeenCalledWith(
      NOTICES.save
    );
    expect(localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY)).toBeNull();
    view.unmount();

    pendingKeeperAction('import', oldSnapshot);
    const recovered = makeDeps(
      makeAdapter(async () => {
        throw new Error('database is locked');
      })
    );
    const recoveredView = renderHook(() => useStartupHydration(recovered.deps));
    await waitFor(() =>
      expect(recovered.setters.setErrorMessage).toHaveBeenCalledWith(
        'The database could not be opened, so the app used a saved copy. Review recent edits and download a backup.'
      )
    );
    expect(recovered.setters.setStatusMessage).not.toHaveBeenCalledWith(
      NOTICES.import
    );
    expect(localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY)).toBeNull();
    recoveredView.unmount();
  });

  it('keeps the interrupted line ahead of a landing notice', async () => {
    window.history.replaceState({}, '', '/?animalId=missing-animal');
    pendingKeeperAction('save', oldSnapshot);
    const { deps, setters } = makeDeps(makeAdapter(async () => oldSnapshot));

    const view = renderHook(() => useStartupHydration(deps));
    await waitFor(() =>
      expect(setters.setStatusMessage).toHaveBeenCalledWith(NOTICES.save)
    );
    expect(setters.setStatusMessage).not.toHaveBeenCalledWith(
      expect.stringContaining('Scanned animal profile was not found')
    );
    view.unmount();
  });
});
