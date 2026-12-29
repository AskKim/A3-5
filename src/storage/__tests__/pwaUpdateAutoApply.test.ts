// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A new build must wait while the keeper's database is writing or a dialog is
 * open, then apply itself once both are clear. Manual "Apply Update & Reload" still applies at once.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Defect UPDATE-RELOAD-MID-WRITE-1. Job 39 proved that a waiting service worker used to take control
 * and reload the page while an OPFS save was still closing. This suite drives the real database save
 * path (with a deferred OPFS write) and the real update manager, proving the automatic path waits
 * for no pending database write and no open dialog, while the manual path is unchanged.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CURRENT_BACKUP_SCHEMA_VERSION } from '../../domain/models';

const world = vi.hoisted(() => ({
  files: new Map<string, Uint8Array>(),
  writeGate: null as null | { promise: Promise<void>; resolve: () => void },
  writeStarted: false,
  writeFinished: false,
}));

vi.mock('../crashLogger', () => ({
  logDiagnosticEvent: () => undefined,
}));

vi.mock('../opfsTempStream', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../opfsTempStream')>();
  return {
    ...actual,
    isOpfsSupported: () => true,
  getOpfsSubdir: async (namespace: string) => ({ namespace }),
  readOpfsFileBytes: async (_dir: unknown, name: string): Promise<Uint8Array | null> => {
    const stored = world.files.get(name);
    return stored ? new Uint8Array(stored) : null;
  },
  readOpfsFileText: async (_dir: unknown, name: string): Promise<string | null> => {
    const stored = world.files.get(name);
    return stored ? new TextDecoder().decode(stored) : null;
  },
  removeOpfsEntrySafe: async (_dir: unknown, name: string): Promise<boolean> =>
    world.files.delete(name),
  writeFileToOpfsDir: async (
    _dir: unknown,
    name: string,
    data: string | Uint8Array | Blob
  ): Promise<void> => {
    world.writeStarted = true;
    if (world.writeGate) await world.writeGate.promise;
    const bytes =
      data instanceof Uint8Array ? new Uint8Array(data) : new TextEncoder().encode(String(data));
    world.files.set(name, bytes);
    world.writeFinished = true;
  },
  };
});

import { writeDatabaseBytes, resetDatabaseStoreForTests } from '../databaseStore';
import { saveOpfsVaultBackup } from '../opfsStorage';
import {
  applyPwaUpdateNow,
  attachControllerChangeReloadGuard,
  initPwaUpdater,
  resetPwaUpdateManagerForTests,
} from '../pwaUpdateManager';
import { resetConnectivityStateForTests } from '../storageProtection';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import {
  saveManualOpfsVaultBackupAction,
  type OpfsVaultDeps,
  type OpfsVaultStoragePort,
} from '../../hooks/workspaceStore/useOpfsVaultActions';

function deferredWrite(): () => void {
  let resolve!: () => void;
  const promise = new Promise<void>((done) => {
    resolve = done;
  });
  world.writeGate = { promise, resolve };
  return () => {
    world.writeGate = null;
    resolve();
  };
}

function backupDeps(): OpfsVaultDeps {
  const snapshot = { ...makeEmptySnapshot(), animals: [makeAnimal('a1')] };
  const storage: OpfsVaultStoragePort = {
    isOpfsSupported: () => true,
    saveRollingSnapshotBackup: async () => true,
    saveOpfsVaultBackup,
    loadOpfsVaultBackup: async () => null,
    readOpfsVaultBackupBlob: async () => null,
    deleteOpfsVaultBackup: async () => true,
    downloadBlobDirect: async () => undefined,
  };
  return {
    notify: vi.fn(),
    reportPersistenceFailure: vi.fn(),
    snapshot,
    snapshotRef: { current: snapshot },
    wipedRecoveryDetected: false,
    opfsVaultBackups: [],
    hydrateSnapshotForExport: vi.fn(async (value) => value),
    saveSafetyRollingBackup: vi.fn(async () => undefined),
    mirrorToNativeVault: vi.fn(async () => false),
    replaceSnapshot: vi.fn(async () => undefined),
    clearPhotoCache: vi.fn(),
    clearLocalSyncAndBackupReminderState: vi.fn(async () => undefined),
    clearWipedRecoveryContext: vi.fn(),
    getActiveSpeciesName: () => 'Rabbit',
    setActiveSpeciesName: vi.fn(),
    reloadFromAdapter: vi.fn(async () => undefined),
    refreshVaultAndColdStore: vi.fn(async () => undefined),
    refreshStorageStatus: vi.fn(),
    recordBackupExport: vi.fn(async () => undefined),
    enqueueStoreMutation: vi.fn(async (task: () => Promise<unknown>) => task()) as unknown as OpfsVaultDeps['enqueueStoreMutation'],
    storage,
  };
}

function allowGateFetch(): typeof fetch {
  return vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    const body = url.includes('status.json')
      ? { allowUpdates: true, revokedVersions: [] }
      : {
          appVersion: '0.1.0-alpha.3',
          schemaVersion: CURRENT_BACKUP_SCHEMA_VERSION,
          minDirectUpgradeSchema: 4,
        };
    return new Response(JSON.stringify(body), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  }) as unknown as typeof fetch;
}

function setupAutoUpdater(): {
  waitForUpdate: ReturnType<typeof vi.fn>;
  triggerWaiting: () => void;
} {
  const postMessage = vi.fn();
  const update = vi.fn(async () => undefined);
  let hooks: Parameters<Parameters<typeof initPwaUpdater>[0]>[0] | null = null;

  initPwaUpdater((options) => {
    hooks = options;
    options?.onRegisteredSW?.('/sw.js', {
      waiting: { postMessage },
      installing: null,
      update,
      addEventListener: () => undefined,
    } as never);
    return async () => undefined;
  });

  return {
    waitForUpdate: postMessage,
    triggerWaiting: () => hooks?.onNeedRefresh?.(),
  };
}

beforeEach(() => {
  resetPwaUpdateManagerForTests();
  resetDatabaseStoreForTests();
  resetConnectivityStateForTests();
  world.files.clear();
  world.writeGate = null;
  world.writeStarted = false;
  world.writeFinished = false;
  document.body.innerHTML = '';
  vi.stubGlobal('fetch', allowGateFetch());
  vi.stubGlobal('caches', {
    keys: async () => [],
    delete: async () => true,
  });
});

afterEach(() => {
  vi.useRealTimers();
  world.writeGate?.resolve();
  world.writeGate = null;
  resetPwaUpdateManagerForTests();
  resetDatabaseStoreForTests();
  resetConnectivityStateForTests();
  document.body.innerHTML = '';
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('automatic update waits for database writes and dialogs (UPDATE-RELOAD-MID-WRITE-1)', () => {
  it('waits for a pending database write to finish, then applies the waiting update', async () => {
    const { waitForUpdate, triggerWaiting } = setupAutoUpdater();
    const releaseWrite = deferredWrite();
    const save = writeDatabaseBytes(new Uint8Array([1, 2, 3, 4, 5]), 'slow-save');
    await vi.waitFor(() => expect(world.writeStarted).toBe(true));

    vi.useFakeTimers();
    triggerWaiting();
    await vi.advanceTimersByTimeAsync(300);

    // The save is still closing: the page must not be told to swap workers yet.
    expect(world.writeFinished).toBe(false);
    expect(waitForUpdate).not.toHaveBeenCalled();
    vi.useRealTimers();

    releaseWrite();
    await save;

    await vi.waitFor(() => {
      expect(waitForUpdate).toHaveBeenCalledWith({ type: 'SKIP_WAITING' });
    });

    // Moved protection: an open modal dialog also holds the automatic swap until it closes.
    resetPwaUpdateManagerForTests();
    const dialogCase = setupAutoUpdater();
    const dialog = document.createElement('div');
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    document.body.appendChild(dialog);
    vi.useFakeTimers();
    try {
      dialogCase.triggerWaiting();
      await vi.advanceTimersByTimeAsync(300);
      expect(dialogCase.waitForUpdate).not.toHaveBeenCalled();
      dialog.remove();
      await vi.advanceTimersByTimeAsync(300);
      expect(dialogCase.waitForUpdate).toHaveBeenCalledWith({ type: 'SKIP_WAITING' });
    } finally {
      vi.useRealTimers();
    }
  });

  it('waits for a backup write to finish, then applies the waiting update', async () => {
    const { waitForUpdate, triggerWaiting } = setupAutoUpdater();
    const controllerListeners: Array<() => void> = [];
    const reload = vi.fn();
    attachControllerChangeReloadGuard(
      {
        controller: {},
        addEventListener: (_event: 'controllerchange', fn: () => void) => {
          controllerListeners.push(fn);
        },
      },
      reload
    );
    const releaseWrite = deferredWrite();
    const backup = saveManualOpfsVaultBackupAction(backupDeps());
    await vi.waitFor(() => expect(world.writeStarted).toBe(true));

    vi.useFakeTimers();
    triggerWaiting();
    await vi.advanceTimersByTimeAsync(300);

    // The backup file is still closing: no worker swap, no reload and no apply yet.
    expect(world.writeFinished).toBe(false);
    expect(waitForUpdate).not.toHaveBeenCalled();
    expect(reload).not.toHaveBeenCalled();
    vi.useRealTimers();

    releaseWrite();
    await backup;

    await vi.waitFor(() => {
      expect(waitForUpdate).toHaveBeenCalledWith({ type: 'SKIP_WAITING' });
    });
    expect(reload).not.toHaveBeenCalled();
    controllerListeners[0]();
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('keeps manual Apply Update & Reload applying at once while a dialog and write are open', async () => {
    const { waitForUpdate } = setupAutoUpdater();
    const dialog = document.createElement('div');
    dialog.setAttribute('role', 'dialog');
    document.body.appendChild(dialog);
    const releaseWrite = deferredWrite();
    const save = writeDatabaseBytes(new Uint8Array([6, 7, 8]), 'manual-save');
    await vi.waitFor(() => expect(world.writeStarted).toBe(true));
    const reload = vi.fn();

    const applied = await applyPwaUpdateNow({
      fetchImpl: allowGateFetch(),
      purgeImpl: async () => 0,
      reloadImpl: reload,
    });

    expect(applied).toBe(true);
    expect(waitForUpdate).toHaveBeenCalledWith({ type: 'SKIP_WAITING' });
    expect(reload).toHaveBeenCalledTimes(1);

    releaseWrite();
    await save;
  });
});
