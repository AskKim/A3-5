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
 * Walks the chain for that warning at the hydration boundary: a real `sql.js` database stamped
 * `SQLITE_SCHEMA_VERSION + 1`, booted through the real `WebSqliteAdapter`, read by
 * `loadStartupWorkspace`, and delivered to the screen by `useStartupHydration`'s own notice channel.
 * The adapter-level guard (import refusal) is covered elsewhere; this file is about the notice that
 * a boot-time database produces, and about the current-schema database staying silent. The mounted
 * store — what `App.tsx` renders — is `newerSchemaNoticeStore.test.ts`.
 */

import 'fake-indexeddb/auto';
import path from 'node:path';
import { renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('sql.js/dist/sql-wasm.wasm?url', () => ({
  default: path.resolve(process.cwd(), 'node_modules/sql.js/dist/sql-wasm.wasm'),
}));

import { makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import type { StorageAdapter } from '../../storage/storageAdapter';
import { SQLITE_SCHEMA_VERSION } from '../../storage/webSqliteSchema';
import { WebSqliteAdapter } from '../../storage/webSqliteAdapter';
import {
  loadStartupWorkspace,
  useStartupHydration,
} from '../workspaceStore/useStartupHydration';
import { bootAdapter, makeBackingStore, makeSqliteBytes } from './support/newerSchemaDatabase';

const NEWER_VERSION = SQLITE_SCHEMA_VERSION + 1;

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
  return {
    setters,
    deps: {
      adapterRef: { current: adapter },
      snapshotRef: { current: null },
      syncConflictsRef: { current: [] },
      refreshVaultAndColdStore: async () => {},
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
      refreshVaultAndColdStore: async () => {},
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

    await waitFor(() => expect(setters.setStartupSchemaNotice).toHaveBeenCalled());
    const shown = setters.setStartupSchemaNotice.mock.calls[0]?.[0] as string;
    expect(shown).toContain('newer version of the app');
    expect(shown).toContain(`SQLite schema v${NEWER_VERSION}`);
    // The warning is not an error: it keeps its own channel so one dismissal cannot hide the other.
    expect(setters.setErrorMessage).not.toHaveBeenCalled();
    expect(setters.setIsLoading).toHaveBeenCalledWith(false);

    view.unmount();
  });

  it('stays silent for a database this build wrote', async () => {
    const adapter = await bootAdapter(SQLITE_SCHEMA_VERSION, 'current-notice-boot');

    expect(adapter.getNewerSchemaNotice()).toBeNull();

    const result = await loadStartupWorkspace(adapter, {
      refreshVaultAndColdStore: async () => {},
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
    expect(setters.setStartupSchemaNotice).not.toHaveBeenCalled();
    expect(setters.setSnapshot).toHaveBeenCalled();

    view.unmount();
  });

  it('routes a schema notice and a corruption notice to their own channels', async () => {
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
    expect(setters.setErrorMessage).toHaveBeenCalledWith('database was recovered');
    expect(setters.setStartupSchemaNotice).toHaveBeenCalledWith('database is newer');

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
