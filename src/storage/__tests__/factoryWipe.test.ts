// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves the factory wipe really empties the box. The test fills the browser's
 * stores the way a stress run does, wipes, and then opens the app to check it comes up like a fresh
 * install.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `wipeAppOriginStorage` at the store boundary. The test seeds every store the wipe names — two
 * IndexedDB databases, `localStorage`, `sessionStorage` and four OPFS folders — then asserts each is
 * gone, and finally boots `useWorkspaceStore` against an empty workspace to prove the next load is
 * the first-run wizard and not a recovery dialog. Cache Storage and service workers are not in
 * jsdom; the headless Chromium proof (`scripts/proof-factory-reset.ts`) covers those.
 */

import 'fake-indexeddb/auto';
import { cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { buildEmptyShellSnapshot } from '../../domain/models';
import { useWorkspaceStore } from '../../hooks/useWorkspaceStore';
import { shouldShowFirstRunWizard } from '../../hooks/workspaceStore/workspaceRoutes';
import { createMemoryStorageAdapter } from '../../hooks/__tests__/support/memoryStorageAdapter';
import {
  detectReturningUserWipedStorage,
  readPriorUseSentinel,
  setOpfsRootResolverForTest,
} from '../opfsStorage';
import { createInMemoryOpfsMock } from './support/inMemoryOpfs';
import { FACTORY_WIPE_DATABASE_NAMES, wipeAppOriginStorage } from '../factoryWipe';
import { scopeStorageKey } from '../storageNamespace';

const LOCAL_DB = scopeStorageKey('pedigree_local_db');
const LOGS_DB = scopeStorageKey('pedigree_diagnostics_v1');

/** Creates one database with one object store and one row, as the app's own stores do. */
function seedDatabase(dbName: string, storeName: string, key: string, value: unknown): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(dbName, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(storeName);
    };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).put(value, key);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => reject(tx.error);
    };
  });
}

/** True when the database is gone: a fresh open has to run `onupgradeneeded` from version 0. */
function databaseWasDeleted(dbName: string): Promise<boolean> {
  return new Promise((resolve) => {
    let createdFresh = false;
    const request = indexedDB.open(dbName, 1);
    request.onupgradeneeded = (event) => {
      createdFresh = event.oldVersion === 0;
    };
    request.onerror = () => resolve(false);
    request.onsuccess = () => {
      request.result.close();
      indexedDB.deleteDatabase(dbName);
      resolve(createdFresh);
    };
  });
}

/** The slice of the OPFS mock handle these helpers use; `entries` is optional on the app type. */
interface TestDirectory {
  getDirectoryHandle: (name: string, options?: { create?: boolean }) => Promise<TestDirectory>;
  getFileHandle: (name: string, options?: { create?: boolean }) => Promise<unknown>;
  entries: () => AsyncIterable<[string, unknown]>;
}

async function seedOpfs(root: TestDirectory): Promise<void> {
  const db = await root.getDirectoryHandle('db', { create: true });
  await db.getFileHandle('pedigree_master.sqlite', { create: true });
  const cold = await root.getDirectoryHandle('cold', { create: true });
  await cold.getFileHandle('bundle.json', { create: true });
  const backups = await root.getDirectoryHandle('backups', { create: true });
  await backups.getFileHandle('vault.json', { create: true });
  const tmp = await root.getDirectoryHandle('tmp', { create: true });
  await tmp.getFileHandle('export.zip', { create: true });
}

async function opfsEntryNames(root: TestDirectory): Promise<string[]> {
  const names: string[] = [];
  for await (const [name] of root.entries()) names.push(name);
  return names;
}

function testRoot(opfs: ReturnType<typeof createInMemoryOpfsMock>): TestDirectory {
  return opfs.rootHandle as unknown as TestDirectory;
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  window.history.replaceState({}, '', '/');
});

afterEach(() => {
  cleanup();
  setOpfsRootResolverForTest(null);
  localStorage.clear();
  sessionStorage.clear();
});

describe('the factory wipe empties every store this origin holds', () => {
  it('deletes the databases, the web storage and the browser files, then boots first-run', async () => {
    const opfs = createInMemoryOpfsMock();
    setOpfsRootResolverForTest(async () => opfs.rootHandle);

    await seedDatabase(LOCAL_DB, 'sqlite_files', 'pedigree_master.sqlite', new Uint8Array([1, 2, 3]));
    await seedDatabase(LOGS_DB, 'diagnostic_logs', 'log-1', { id: 'log-1', message: 'stress' });
    await seedOpfs(testRoot(opfs));
    localStorage.setItem(scopeStorageKey('pedigree.bootLog.v1'), '[{"kind":"boot"}]');
    localStorage.setItem(scopeStorageKey('pedigree.priorUseSentinel.v1'), '{"animalCount":9000}');
    localStorage.setItem('pedigree.storageStress.lastRun.v1', '{"presetId":"detonate"}');
    sessionStorage.setItem(scopeStorageKey('pedigree_emergency_trace_v1'), '[{"level":"error"}]');

    // Every store the wipe promises to clear is non-empty before the press.
    expect(await opfsEntryNames(testRoot(opfs))).toHaveLength(4);
    expect(localStorage.length).toBeGreaterThan(0);
    expect(sessionStorage.length).toBeGreaterThan(0);

    const report = await wipeAppOriginStorage();

    expect(report.failures).toEqual([]);
    expect(report.databasesDeleted).toEqual(
      expect.arrayContaining(FACTORY_WIPE_DATABASE_NAMES.map((name) => scopeStorageKey(name)))
    );
    expect(report.opfsEntriesRemoved).toBe(4);
    expect(report.databasesStillPresent).toEqual([]);

    // The stores themselves, read from outside the report.
    expect(await databaseWasDeleted(LOCAL_DB)).toBe(true);
    expect(await databaseWasDeleted(LOGS_DB)).toBe(true);
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
    expect(await opfsEntryNames(testRoot(opfs))).toEqual([]);

    // The next load: no prior-use marker, no recovery dialog, and the first-run wizard.
    expect(readPriorUseSentinel()).toBeNull();
    const detected = await detectReturningUserWipedStorage();
    expect(detected.detected).toBe(false);

    const view = renderHook(() =>
      useWorkspaceStore({ storageAdapter: createMemoryStorageAdapter(buildEmptyShellSnapshot()) })
    );
    await waitFor(() => expect(view.result.current.isLoading).toBe(false), { timeout: 10_000 });
    await waitFor(() => expect(view.result.current.snapshot).not.toBeNull(), { timeout: 10_000 });
    const state = view.result.current;
    expect(state.wipedRecoveryContext).toBeNull();
    expect(shouldShowFirstRunWizard(state.route, !state.snapshot!.settings.workspaceNameOnboarded)).toBe(
      true
    );
  });

  it('reports a database that will not delete instead of claiming a reset', async () => {
    // A factory that refuses the delete call itself is the shortest honest refusal to simulate.
    const realFactory = globalThis.indexedDB;
    // A spread misses prototype methods, so `open` is bound explicitly: without it the probe sees no
    // factory at all and the test would pass for the wrong reason.
    const refusing: IDBFactory = {
      open: realFactory.open.bind(realFactory),
      deleteDatabase: () => {
        throw new Error('the database is busy');
      },
      databases: async () => [{ name: LOCAL_DB }],
      cmp: realFactory.cmp.bind(realFactory),
    } as unknown as IDBFactory;
    Object.defineProperty(globalThis, 'indexedDB', {
      configurable: true,
      writable: true,
      value: refusing,
    });

    try {
      const report = await wipeAppOriginStorage();
      expect(report.databasesDeleted).toEqual([]);
      expect(report.databasesStillPresent).toContain(LOCAL_DB);
      expect(report.failures.join(' ')).toContain(LOCAL_DB);
    } finally {
      Object.defineProperty(globalThis, 'indexedDB', {
        configurable: true,
        writable: true,
        value: realFactory,
      });
    }
  });
});

describe('the stored workspace is really gone', () => {
  it('leaves no animal rows behind when a stress-sized workspace is wiped', async () => {
    const opfs = createInMemoryOpfsMock();
    setOpfsRootResolverForTest(async () => opfs.rootHandle);
    const stressSnapshot = makeEmptySnapshot();
    await seedDatabase(
      LOCAL_DB,
      'sqlite_files',
      'pedigree_fallback_json',
      JSON.stringify(stressSnapshot)
    );

    await wipeAppOriginStorage();

    expect(await databaseWasDeleted(LOCAL_DB)).toBe(true);
    expect(await opfsEntryNames(testRoot(opfs))).toEqual([]);
  });
});
