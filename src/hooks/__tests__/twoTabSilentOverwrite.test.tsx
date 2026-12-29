// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Two-tab overwrite guards: a save whose main record landed but whose
 * cross-tab marker failed says partly saved and keeps the row; a failed stale sync stops a
 * whole-snapshot write instead of replacing newer data.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Rows 1 and 3 of audit 270. Row 1 drives the real WebSqliteAdapter through a vault that refuses
 * only the epoch-marker write, then reads the store's error line and the saved row. Row 3 makes
 * the stale-sync read reject before a whole-snapshot species rename and proves replaceSnapshot
 * never runs.
 */
import 'fake-indexeddb/auto';
import path from 'node:path';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('sql.js/dist/sql-wasm.wasm?url', () => ({
  default: path.resolve(process.cwd(), 'node_modules/sql.js/dist/sql-wasm.wasm'),
}));

import type { IStorageAdapter } from '@engine/storage/storageAdapter.interface';
import type { Animal } from '../../domain/models';
import { makeAnimal, makeCompactSampleSnapshot } from '../../domain/__tests__/testFixtures';
import { setOpfsRootResolverForTest } from '../../storage/opfsStorage';
import { WebSqliteAdapter } from '../../storage/webSqliteAdapter';
import { IDB_WRITE_EPOCH_KEY } from '../../storage/sqliteIdbPersistence';
import { useWorkspaceStore } from '../useWorkspaceStore';
import { createMemoryStorageAdapter } from './support/memoryStorageAdapter';

class FailingMarkerVault implements IStorageAdapter {
  readonly name = 'Failing Marker Vault';
  readonly map = new Map<string, Uint8Array | string>();
  failEpoch = false;

  get capabilities() {
    return {
      driver: 'memory' as const,
      isPersistent: true,
      supportsBinary: true,
      supportsTransactions: false,
      supportsFlush: true,
      supportsClose: false,
      supportsQuerying: false,
      supportsStreaming: false,
    };
  }

  async isSupported(): Promise<boolean> {
    return true;
  }
  async initialize(): Promise<void> {}
  async getItem(key: string): Promise<Uint8Array | string | null> {
    return this.map.get(key) ?? null;
  }
  async setItem(key: string, value: Uint8Array | string): Promise<void> {
    if (this.failEpoch && key === IDB_WRITE_EPOCH_KEY) {
      throw new Error('epoch marker write refused');
    }
    this.map.set(key, value instanceof Uint8Array ? new Uint8Array(value) : value);
  }
  async removeItem(key: string): Promise<void> {
    this.map.delete(key);
  }
  async clear(): Promise<void> {
    this.map.clear();
  }
  async keys(): Promise<string[]> {
    return [...this.map.keys()];
  }
  async hasItem(key: string): Promise<boolean> {
    return this.map.has(key);
  }
  async getQuotaInfo(): Promise<{ bytesUsed: number }> {
    return { bytesUsed: 0 };
  }
  async flush(): Promise<void> {}
}

afterEach(() => {
  cleanup();
  setOpfsRootResolverForTest(null);
  vi.restoreAllMocks();
});

describe('two-tab silent overwrite guards (audit 270 rows 1 and 3)', () => {
  it('reports a failed cross-tab marker as partly saved and keeps the committed record', async () => {
    const vault = new FailingMarkerVault();
    const adapter = new WebSqliteAdapter('marker-failure-tab', vault);
    const view = renderHook(() => useWorkspaceStore({ storageAdapter: adapter }));
    await waitFor(() => expect(view.result.current.isLoading).toBe(false), { timeout: 15_000 });
    await waitFor(() => expect(view.result.current.snapshot).not.toBeNull(), { timeout: 15_000 });

    vault.failEpoch = true;
    const draft = makeAnimal('marker-failure-animal', { name: 'Marker Doe' }) as Animal;
    await act(async () => {
      await view.result.current.saveAnimal(draft);
    });

    expect(view.result.current.errorMessage).toBe(
      'Partly saved: the main record for save Marker Doe is saved here, but a finishing step failed. ' +
        'Check the record before trying again so nothing is entered twice.'
    );
    expect((await adapter.loadSnapshot({ lightweightPhotos: true })).animals.map((a) => a.id)).toContain(
      'marker-failure-animal'
    );
    await waitFor(() =>
      expect(view.result.current.snapshot!.animals.map((a) => a.id)).toContain('marker-failure-animal')
    );

    vault.failEpoch = false;
    await act(async () => {
      await view.result.current.saveAnimal({ ...draft, name: 'Marker Doe Retry' } as Animal);
    });
    expect((await adapter.loadSnapshot({ lightweightPhotos: true })).animals[0]?.name).toBe(
      'Marker Doe Retry'
    );
  });

  it('stops a whole-snapshot write when the stale sync rejects instead of overwriting newer data', async () => {
    const adapter = createMemoryStorageAdapter(makeCompactSampleSnapshot());
    const view = renderHook(() => useWorkspaceStore({ storageAdapter: adapter }));
    await waitFor(() => expect(view.result.current.isLoading).toBe(false), { timeout: 10_000 });
    await waitFor(() => expect(view.result.current.snapshot).not.toBeNull(), { timeout: 10_000 });

    const originalReplace = adapter.replaceSnapshot.bind(adapter);
    const replaceSnapshot = vi.fn((snapshot: Parameters<typeof originalReplace>[0]) =>
      originalReplace(snapshot)
    );
    adapter.replaceSnapshot = replaceSnapshot;
    adapter.syncFromPersistedStorageIfStale = async () => {
      throw Object.assign(
        new Error(
          'A newer copy of your records was saved in another tab but could not be read here. Reload this tab before editing.'
        ),
        { keeperMessage: true }
      );
    };

    const profile = view.result.current.snapshot!.speciesProfiles[0];
    await act(async () => {
      await expect(
        view.result.current.saveSpeciesProfile({ ...profile, name: 'Renamed In Stale Tab' })
      ).rejects.toThrow(/A newer copy of your records was saved in another tab/);
    });

    expect(replaceSnapshot).not.toHaveBeenCalled();
    expect(
      view.result.current.snapshot!.speciesProfiles.find((sp) => sp.id === profile.id)?.name
    ).toBe(profile.name);
  });
});
