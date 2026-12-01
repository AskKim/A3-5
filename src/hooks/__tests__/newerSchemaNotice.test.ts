// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: If a newer version of the app wrote this device's database, opening it still
 * works — refusing would leave no way to export — but the window has to say so before the owner keeps
 * typing, because saving from the older build can drop the columns the newer one added.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The only test that walks the whole chain for that warning: a real `sql.js` database stamped
 * `SQLITE_SCHEMA_VERSION + 1`, booted through the real `WebSqliteAdapter`, read by
 * `loadStartupWorkspace`, and delivered to the screen by `useStartupHydration`'s `setErrorMessage`.
 * The adapter-level guard (import refusal) is covered elsewhere; this file is about the notice that
 * a boot-time database produces, and about the current-schema database staying silent.
 */

import 'fake-indexeddb/auto';
import path from 'node:path';
import { renderHook, waitFor } from '@testing-library/react';
import initSqlJs from 'sql.js';
import { describe, expect, it, vi } from 'vitest';

vi.mock('sql.js/dist/sql-wasm.wasm?url', () => ({
  default: path.resolve(process.cwd(), 'node_modules/sql.js/dist/sql-wasm.wasm'),
}));

import type { IStorageAdapter } from '@engine/storage/storageAdapter.interface';
import { makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { IDB_PRIMARY_KEY } from '../../storage/sqliteIdbPersistence';
import type { StorageAdapter } from '../../storage/storageAdapter';
import {
  applySchemaMigrations,
  SQLITE_SCHEMA_VERSION,
  WebSqliteAdapter,
} from '../../storage/webSqliteAdapter';
import {
  loadStartupWorkspace,
  useStartupHydration,
} from '../workspaceStore/useStartupHydration';

const WASM_PATH = path.resolve(process.cwd(), 'node_modules/sql.js/dist/sql-wasm.wasm');
const NEWER_VERSION = SQLITE_SCHEMA_VERSION + 1;

/** A complete, queryable database at `userVersion` — the same schema the app writes, no rows. */
async function makeSqliteBytes(userVersion: number): Promise<Uint8Array> {
  const SQL = await initSqlJs({ locateFile: () => WASM_PATH, useOldExtensionFunctions: false });
  const db = new SQL.Database();
  try {
    applySchemaMigrations(db);
    db.run(`PRAGMA user_version = ${userVersion};`);
    return db.export();
  } finally {
    db.close();
  }
}

/**
 * The exact stand-in the adapter accepts: one stored database under the primary key, swappable so a
 * later boot can read a different file.
 */
function makeBackingStore(bytes: Uint8Array): {
  store: IStorageAdapter;
  setBytes: (next: Uint8Array) => void;
} {
  const items = new Map<string, Uint8Array | string>([[IDB_PRIMARY_KEY, bytes]]);
  const store = {
    name: 'TestBackingStore',
    capabilities: {
      driver: 'memory',
      isPersistent: false,
      supportsBinary: true,
      supportsTransactions: true,
      supportsFlush: false,
      supportsClose: false,
      supportsQuerying: false,
      supportsStreaming: false,
    },
    isSupported: async () => true,
    initialize: async () => {},
    getItem: async (key) => items.get(key) ?? null,
    setItem: async (key, value) => {
      items.set(key, value);
    },
    removeItem: async (key) => {
      items.delete(key);
    },
    clear: async () => {
      items.clear();
    },
    keys: async () => [...items.keys()],
    hasItem: async (key) => items.has(key),
    getQuotaInfo: async () => ({
      usageBytes: 0,
      quotaBytes: 0,
      usageRatio: 0,
      nearQuota: false,
    }),
  } as IStorageAdapter;
  return {
    store,
    setBytes: (next) => {
      items.set(IDB_PRIMARY_KEY, next);
    },
  };
}

async function bootAdapter(userVersion: number, tabId: string): Promise<WebSqliteAdapter> {
  const adapter = new WebSqliteAdapter(
    tabId,
    makeBackingStore(await makeSqliteBytes(userVersion)).store
  );
  await adapter.initialize({ lightweightPhotos: true });
  return adapter;
}

type ScreenSetters = Record<string, ReturnType<typeof vi.fn>>;

/** The deps `useStartupHydration` needs, with every screen setter a spy. */
function makeHydrationDeps(adapter: StorageAdapter | WebSqliteAdapter): {
  deps: Record<string, unknown>;
  setters: ScreenSetters;
} {
  const setters: ScreenSetters = {
    setSnapshot: vi.fn(),
    setIsLoading: vi.fn(),
    setWipedRecoveryContext: vi.fn(),
    setErrorMessage: vi.fn(),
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
  return {
    setters,
    deps: {
      adapterRef: { current: adapter },
      snapshotRef: { current: null },
      syncConflictsRef: { current: [] },
      refreshVaultAndArchives: async () => {},
      ensureMaxRevIndexInitialized: async () => {},
      enqueueStoreMutation: <T>(task: () => Promise<T>) => task(),
      ...setters,
    },
  };
}

describe('newer-schema database — boot notice', () => {
  it('boots a database from a newer build and records the notice instead of refusing it', async () => {
    const adapter = await bootAdapter(NEWER_VERSION, 'newer-notice-boot');

    const notice = adapter.getNewerSchemaNotice();

    expect(notice).toContain('newer version of the app');
    expect(notice).toContain(`SQLite schema v${NEWER_VERSION}`);
    expect(notice).toContain(`reads up to v${SQLITE_SCHEMA_VERSION}`);
    // Both numbers are in the sentence, so the owner can quote them in a support report.
    expect(adapter.engineName).toContain('SQLite');
  });

  it('carries that notice through loadStartupWorkspace on the loaded result', async () => {
    const adapter = await bootAdapter(NEWER_VERSION, 'newer-notice-load');

    const result = await loadStartupWorkspace(adapter, {
      refreshVaultAndArchives: async () => {},
    });

    expect(result.kind).toBe('loaded');
    if (result.kind !== 'loaded') return;
    expect(result.schemaNotice).toContain('newer version of the app');
    expect(result.schemaNotice).toContain(`SQLite schema v${NEWER_VERSION}`);
    // The workspace still opens: a boot-time refusal would leave the owner no way to export.
    expect(result.snapshot.speciesProfiles.length).toBeGreaterThan(0);
  });

  it('shows that notice on screen through useStartupHydration', async () => {
    const adapter = await bootAdapter(NEWER_VERSION, 'newer-notice-hydration');
    const { deps, setters } = makeHydrationDeps(adapter);

    const view = renderHook(() =>
      useStartupHydration(deps as unknown as Parameters<typeof useStartupHydration>[0])
    );

    await waitFor(() => expect(setters.setErrorMessage).toHaveBeenCalled());
    const shown = setters.setErrorMessage.mock.calls[0]?.[0] as string;
    expect(shown).toContain('newer version of the app');
    expect(shown).toContain(`SQLite schema v${NEWER_VERSION}`);
    expect(setters.setIsLoading).toHaveBeenCalledWith(false);

    view.unmount();
  });

  it('stays silent for a database this build wrote', async () => {
    const adapter = await bootAdapter(SQLITE_SCHEMA_VERSION, 'current-notice-boot');

    expect(adapter.getNewerSchemaNotice()).toBeNull();

    const result = await loadStartupWorkspace(adapter, {
      refreshVaultAndArchives: async () => {},
    });
    expect(result.kind).toBe('loaded');
    if (result.kind !== 'loaded') return;
    expect(result.schemaNotice).toBeNull();
  });

  it('shows no startup message for a current-schema database', async () => {
    const adapter = await bootAdapter(SQLITE_SCHEMA_VERSION, 'current-notice-hydration');
    const { deps, setters } = makeHydrationDeps(adapter);

    const view = renderHook(() =>
      useStartupHydration(deps as unknown as Parameters<typeof useStartupHydration>[0])
    );

    await waitFor(() => expect(setters.setIsLoading).toHaveBeenCalledWith(false));
    expect(setters.setErrorMessage).not.toHaveBeenCalled();
    expect(setters.setSnapshot).toHaveBeenCalled();

    view.unmount();
  });

  it('shows the schema notice ahead of a corruption notice without dropping either', async () => {
    const adapter = {
      initialize: async () => makeEmptySnapshot(),
      getNewerSchemaNotice: () => 'database is newer',
      getCorruptionRecoveryNotice: () => 'database was recovered',
    } as unknown as StorageAdapter;
    const { deps, setters } = makeHydrationDeps(adapter);

    const view = renderHook(() =>
      useStartupHydration(deps as unknown as Parameters<typeof useStartupHydration>[0])
    );

    await waitFor(() => expect(setters.setErrorMessage).toHaveBeenCalled());
    expect(setters.setErrorMessage).toHaveBeenCalledWith(
      'database is newer database was recovered'
    );

    view.unmount();
  });

  it('clears a stale notice once the stored database is a current-schema file again', async () => {
    const backing = makeBackingStore(await makeSqliteBytes(NEWER_VERSION));
    const adapter = new WebSqliteAdapter('notice-clears', backing.store);

    await adapter.initialize({ lightweightPhotos: true });
    expect(adapter.getNewerSchemaNotice()).toContain('newer version of the app');

    // A second boot reads the file again: the warning belongs to that file, not to the instance.
    backing.setBytes(await makeSqliteBytes(SQLITE_SCHEMA_VERSION));
    await adapter.initialize({ lightweightPhotos: true });

    expect(adapter.getNewerSchemaNotice()).toBeNull();
  });
});
