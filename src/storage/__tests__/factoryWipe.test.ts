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
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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
import {
  FACTORY_WIPE_DATABASE_NAMES,
  isOwnDeploymentStorageName,
  wipeAppOriginStorage,
} from '../factoryWipe';
import { scopeStorageKey } from '../storageNamespace';
import { WIPE_TOMBSTONE_STORAGE_KEY } from '../localSyncChannels';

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
    // Only the wipe tombstone remains: it is what stops another open tab resurrecting the herd.
    expect(localStorage.length).toBe(1);
    expect(localStorage.getItem(WIPE_TOMBSTONE_STORAGE_KEY)).not.toBeNull();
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

describe('the wipe is scoped to this deployment (audit #1 finding 5)', () => {
  it('own-name predicate: prefixed deployment owns only its prefix, live owns only unprefixed', () => {
    // Preview at /A3-5/: its own names carry the prefix; live Pedigree names must survive.
    expect(isOwnDeploymentStorageName('a3-5__pedigree_local_db', 'a3-5__')).toBe(true);
    expect(isOwnDeploymentStorageName('pedigree_local_db', 'a3-5__')).toBe(false);
    expect(isOwnDeploymentStorageName('pedigree.bootLog.v1', 'a3-5__')).toBe(false);
    expect(isOwnDeploymentStorageName('other__pedigree_local_db', 'a3-5__')).toBe(false);
    // Live at /Pedigree/ (unprefixed): sibling prefixed names must survive.
    expect(isOwnDeploymentStorageName('pedigree_local_db', '')).toBe(true);
    expect(isOwnDeploymentStorageName('a3-5__pedigree_local_db', '')).toBe(false);
    expect(isOwnDeploymentStorageName('someone-elses-db', '')).toBe(false);
    expect(isOwnDeploymentStorageName('sf-d', '')).toBe(true);
    expect(isOwnDeploymentStorageName('sf-d', 'a3-5__')).toBe(false);
    expect(isOwnDeploymentStorageName('someone-elses-sf-d', '')).toBe(false);
  });

  it('clears form drafts under raw and prefixed keys while sibling drafts survive', async () => {
    vi.stubEnv('BASE_URL', '/A3-5/');
    localStorage.setItem('pedigree.formDraft.raw', 'raw');
    localStorage.setItem('a3-5__pedigree.formDraft.own', 'own');
    localStorage.setItem('other__pedigree.formDraft.sibling', 'sibling');
    localStorage.setItem('pedigree.bootLog.v1', 'live');
    try {
      await wipeAppOriginStorage();

      expect(localStorage.getItem('pedigree.formDraft.raw')).toBeNull();
      expect(localStorage.getItem('a3-5__pedigree.formDraft.own')).toBeNull();
      expect(localStorage.getItem('other__pedigree.formDraft.sibling')).toBe('sibling');
      expect(localStorage.getItem('pedigree.bootLog.v1')).toBe('live');
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it('unprefixed wipe removes sf, sf-d and pedigree_local_db keys', async () => {
    localStorage.setItem('sf', '1');
    localStorage.setItem('sf-d', '1');
    localStorage.setItem('pedigree_local_db', '1');

    await wipeAppOriginStorage();

    expect(localStorage.getItem('sf')).toBeNull();
    expect(localStorage.getItem('sf-d')).toBeNull();
    expect(localStorage.getItem('pedigree_local_db')).toBeNull();
  });

  it('sibling prefixed database, keys, OPFS entries, cache and worker survive; own data is gone', async () => {
    const opfs = createInMemoryOpfsMock();
    setOpfsRootResolverForTest(async () => opfs.rootHandle);
    const root = testRoot(opfs);

    // Own (unprefixed, this test's deployment) and sibling (/A3-5/ preview) data side by side,
    // as on askkim.github.io where both deployments share one origin.
    await seedDatabase(LOCAL_DB, 'sqlite_files', 'k', 'own');
    await seedDatabase('a3-5__pedigree_local_db', 'sqlite_files', 'k', 'sibling-herd');
    await seedOpfs(root);
    const siblingDb = await root.getDirectoryHandle('a3-5__db', { create: true });
    await siblingDb.getFileHandle('pedigree_master.sqlite', { create: true });
    localStorage.setItem(scopeStorageKey('pedigree.bootLog.v1'), 'own');
    localStorage.setItem('a3-5__pedigree.bootLog.v1', 'sibling');
    localStorage.setItem('unrelated-app-key', 'not ours');
    sessionStorage.setItem(scopeStorageKey('pedigree_emergency_trace_v1'), 'own');
    sessionStorage.setItem('a3-5__pedigree_emergency_trace_v1', 'sibling');

    const origin = window.location.origin;
    const ownScope = `${origin}/`;
    const siblingScope = `${origin}/A3-5/`;
    const unregistered: string[] = [];
    const cacheEntries = new Map<string, Set<string>>([
      [`workbox-precache-v2-${ownScope}`, new Set([`${ownScope}assets/index.js`])],
      [`workbox-precache-v2-${siblingScope}`, new Set([`${siblingScope}assets/index.js`])],
      // Shared runtime cache name: only this deployment's entries may go.
      ['diagnostics-chunks', new Set([`${ownScope}assets/diag.js`, `${siblingScope}assets/diag.js`])],
    ]);
    const serviceWorker = {
      getRegistrations: async () =>
        [ownScope, siblingScope].map((scope) => ({
          scope,
          unregister: async () => {
            unregistered.push(scope);
            return true;
          },
        })),
    };
    Object.defineProperty(window.navigator, 'serviceWorker', {
      configurable: true,
      value: serviceWorker,
    });
    const cachesMock = {
      keys: async () => Array.from(cacheEntries.keys()),
      delete: async (name: string) => cacheEntries.delete(name),
      open: async (name: string) => ({
        keys: async () =>
          Array.from(cacheEntries.get(name) ?? []).map((url) => ({ url }) as Request),
        delete: async (request: Request) => cacheEntries.get(name)?.delete(request.url) ?? false,
      }),
    };
    Object.defineProperty(globalThis, 'caches', { configurable: true, value: cachesMock });

    try {
      const report = await wipeAppOriginStorage();

      expect(report.failures).toEqual([]);
      // Own data gone.
      expect(await databaseWasDeleted(LOCAL_DB)).toBe(true);
      expect(localStorage.getItem(scopeStorageKey('pedigree.bootLog.v1'))).toBeNull();
      expect(sessionStorage.getItem(scopeStorageKey('pedigree_emergency_trace_v1'))).toBeNull();
      expect(report.databasesDeleted).not.toContain('a3-5__pedigree_local_db');
      // Sibling deployment untouched.
      expect(await databaseWasDeleted('a3-5__pedigree_local_db')).toBe(false);
      expect(localStorage.getItem('a3-5__pedigree.bootLog.v1')).toBe('sibling');
      expect(localStorage.getItem('unrelated-app-key')).toBe('not ours');
      expect(sessionStorage.getItem('a3-5__pedigree_emergency_trace_v1')).toBe('sibling');
      expect(await opfsEntryNames(root)).toEqual(['a3-5__db']);
      expect(unregistered).toEqual([ownScope]);
      expect(cacheEntries.has(`workbox-precache-v2-${ownScope}`)).toBe(false);
      expect(cacheEntries.has(`workbox-precache-v2-${siblingScope}`)).toBe(true);
      expect(Array.from(cacheEntries.get('diagnostics-chunks') ?? [])).toEqual([
        `${siblingScope}assets/diag.js`,
      ]);
      // The tombstone is left behind for other tabs of this deployment.
      expect(localStorage.getItem(WIPE_TOMBSTONE_STORAGE_KEY)).not.toBeNull();
    } finally {
      Object.defineProperty(globalThis, 'caches', { configurable: true, value: undefined });
      Object.defineProperty(window.navigator, 'serviceWorker', {
        configurable: true,
        value: undefined,
      });
      indexedDB.deleteDatabase('a3-5__pedigree_local_db');
    }
  });
});

describe('the wipe holds the database write lock (audit #1 finding 6)', () => {
  it('deletes nothing when another tab holds the write lock, then wipes once it can', async () => {
    const opfs = createInMemoryOpfsMock();
    setOpfsRootResolverForTest(async () => opfs.rootHandle);
    await seedDatabase(LOCAL_DB, 'sqlite_files', 'k', 'own');
    localStorage.setItem(scopeStorageKey('pedigree.bootLog.v1'), 'own');

    const lockNames: string[] = [];
    Object.defineProperty(window.navigator, 'locks', {
      configurable: true,
      value: {
        request: async (name: string) => {
          lockNames.push(name);
          throw new Error('AbortError: lock request timed out');
        },
      },
    });
    try {
      const refused = await wipeAppOriginStorage();
      expect(lockNames).toEqual([scopeStorageKey('pedigree_db_write_v1')]);
      expect(refused.failures.join(' ')).toMatch(/is saving/i);
      expect(refused.databasesDeleted).toEqual([]);
      // Nothing was erased, but the tombstone already told other tabs to stop.
      expect(await databaseWasDeleted(LOCAL_DB)).toBe(false);
      expect(localStorage.getItem(scopeStorageKey('pedigree.bootLog.v1'))).toBe('own');
      expect(localStorage.getItem(WIPE_TOMBSTONE_STORAGE_KEY)).not.toBeNull();

      Object.defineProperty(window.navigator, 'locks', {
        configurable: true,
        value: {
          request: async (
            name: string,
            _options: unknown,
            callback: () => Promise<unknown>
          ) => {
            lockNames.push(name);
            return callback();
          },
        },
      });
      const wiped = await wipeAppOriginStorage();
      expect(wiped.failures).toEqual([]);
      expect(await databaseWasDeleted(LOCAL_DB)).toBe(true);
    } finally {
      Object.defineProperty(window.navigator, 'locks', {
        configurable: true,
        value: undefined,
      });
    }
  });
});
