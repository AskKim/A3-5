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
import {
  applyPwaUpdateNow,
  initPwaUpdater,
  resetPwaUpdateManagerForTests,
} from '../pwaUpdateManager';
import { resetConnectivityStateForTests } from '../storageProtection';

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

    triggerWaiting();
    await new Promise((resolve) => setTimeout(resolve, 30));

    // The save is still closing: the page must not be told to swap workers yet.
    expect(world.writeFinished).toBe(false);
    expect(waitForUpdate).not.toHaveBeenCalled();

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
    dialogCase.triggerWaiting();
    await new Promise((resolve) => setTimeout(resolve, 30));
    expect(dialogCase.waitForUpdate).not.toHaveBeenCalled();
    dialog.remove();
    await vi.waitFor(() => {
      expect(dialogCase.waitForUpdate).toHaveBeenCalledWith({ type: 'SKIP_WAITING' });
    });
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
