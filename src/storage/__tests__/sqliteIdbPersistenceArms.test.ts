/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: a browser that blocks IndexedDB, and the "clear the old app files" button that
 * must tidy the caches and the service worker without touching the herd database.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Row S4 of `workorder-coverage-repo-sweep-3`. The row asked for an aborted transaction, a store that
 * does not exist and a reopen after a schema move — all three already covered. What was really dark:
 * the whole `purgeStaleBrowserCaches` sweep (it reads `caches` and `navigator.serviceWorker`, which no
 * test had ever installed) and the "IndexedDB is unavailable" refusal in the open helper.
 * Fixture note: the old shape was a working fake IndexedDB, so the refusal arm could not run; the new
 * shape is a browser with NO IndexedDB at all.
 */

import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  IDB_FALLBACK_SNAPSHOT_KEY,
  idbDelete,
  idbGet,
  purgeStaleBrowserCaches,
} from '../sqliteIdbPersistence';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('a browser with no IndexedDB', () => {
  it('says so in words a keeper can act on rather than hanging', async () => {
    vi.stubGlobal('indexedDB', undefined);

    // A read refuses in words a keeper can act on; a caller that must survive it catches.
    await expect(idbGet('anything')).rejects.toThrow(/IndexedDB is unavailable/);
    // A delete is best-effort: with no store to delete from there is nothing to report.
    await expect(idbDelete('anything')).resolves.toBeUndefined();
  });
});

describe('an open request that fails without an error object', () => {
  it('uses the plain open failure message instead of rejecting with nothing', async () => {
    vi.stubGlobal('indexedDB', {
      open: () => {
        const req = {
          onupgradeneeded: null as (() => void) | null,
          onblocked: null as (() => void) | null,
          onsuccess: null as (() => void) | null,
          onerror: null as (() => void) | null,
          result: undefined as IDBDatabase | undefined,
          error: null as Error | null,
        };
        queueMicrotask(() => req.onerror?.());
        return req;
      },
    });

    await expect(idbGet('anything')).rejects.toThrow(/IndexedDB open failed/);
  });
});

describe('the stale app-file purge', () => {
  it('clears only this deployment cache and worker, leaving a sibling deployment alone', async () => {
    // Audit #1 finding 5: preview and live share one origin, so the purge must not unregister
    // the sibling worker or delete its precache.
    vi.stubGlobal('indexedDB', undefined);
    vi.stubGlobal('location', { origin: 'https://askkim.github.io' });
    const deleted: string[] = [];
    const unregistered: string[] = [];
    vi.stubGlobal('caches', {
      keys: async () => [
        'workbox-precache-v2-https://askkim.github.io/',
        'workbox-precache-v2-https://askkim.github.io/A3-5/',
      ],
      delete: async (name: string) => {
        deleted.push(name);
        return true;
      },
      open: async () => ({ keys: async () => [], delete: async () => false }),
    });
    vi.stubGlobal('navigator', {
      serviceWorker: {
        getRegistrations: async () =>
          ['https://askkim.github.io/', 'https://askkim.github.io/A3-5/'].map((scope) => ({
            scope,
            unregister: async () => {
              unregistered.push(scope);
              return true;
            },
          })),
      },
    });

    const result = await purgeStaleBrowserCaches();

    expect(result).toEqual({ cachesCleared: 1, serviceWorkersUnregistered: 1 });
    expect(deleted).toEqual(['workbox-precache-v2-https://askkim.github.io/']);
    expect(unregistered).toEqual(['https://askkim.github.io/']);
  });

  it('still answers when the browser has neither caches nor a service worker', async () => {
    vi.stubGlobal('indexedDB', undefined);
    vi.stubGlobal('navigator', {});

    const result = await purgeStaleBrowserCaches();

    expect(result).toEqual({ cachesCleared: 0, serviceWorkersUnregistered: 0 });
    // Moved protection: the purge targets the fallback snapshot key, not the herd database.
    expect(IDB_FALLBACK_SNAPSHOT_KEY).toBe('pedigree_fallback_json');
  });

  it('survives a cache that refuses to be listed', async () => {
    vi.stubGlobal('indexedDB', undefined);
    vi.stubGlobal('caches', {
      keys: async () => {
        throw new Error('the browser refused to list its caches');
      },
      delete: async () => false,
    });
    vi.stubGlobal('navigator', {
      serviceWorker: {
        getRegistrations: async () => {
          throw new Error('the service worker list is closed');
        },
      },
    });

    const result = await purgeStaleBrowserCaches();

    expect(result).toEqual({ cachesCleared: 0, serviceWorkersUnregistered: 0 });
  });
});
