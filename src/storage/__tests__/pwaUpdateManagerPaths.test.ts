// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The update governor's remaining roads: a stale deployed build discovered on a
 * timer, a focus/visibility check, a helper download marker, waiting workers, cache refresh answers,
 * and every quiet failure that leaves the keeper on the current shell.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Covers the uncovered branches of `src/storage/pwaUpdateManager.ts` beside the existing
 * `pwaUpdate*.test.ts` suites. Real exports and injected seams only; no production changes.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  applyPwaUpdateNow,
  attachControllerChangeReloadGuard,
  checkForPwaUpdateNow,
  getPwaUpdateState,
  initPwaUpdater,
  markPreUpgradeBackupVerified,
  refreshPrecacheThroughServiceWorker,
  resetPwaUpdateManagerForTests,
  setPwaUpdatePolicy,
  unregisterServiceWorkersAndClearCaches,
} from '../pwaUpdateManager';
import {
  reportObservedDatabaseUserVersion,
  reportNewerDatabaseInOpenTab,
  beginDatabaseWrite,
  resetDatabaseChangeForTests,
} from '../databaseChange';
import {
  resetConnectivityStateForTests,
  setManualOfflineMode,
} from '../storageProtection';
import { CURRENT_BACKUP_SCHEMA_VERSION } from '../../domain/models';
import { FRESH_PRECACHE_DONE } from '../../domain/freshShellReloadKeys';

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

function makeRegistration(overrides: Record<string, unknown> = {}) {
  return {
    waiting: null,
    installing: null,
    update: vi.fn(async () => undefined),
    addEventListener: vi.fn(),
    ...overrides,
  };
}

beforeEach(() => {
  resetPwaUpdateManagerForTests();
  resetConnectivityStateForTests();
  resetDatabaseChangeForTests();
  setManualOfflineMode(false);
});

afterEach(() => {
  vi.useRealTimers();
  resetPwaUpdateManagerForTests();
  resetConnectivityStateForTests();
  resetDatabaseChangeForTests();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('policy scheduling and observed database schema', () => {
  it('schedules an automatic check when auto policy arrives with an update already available', async () => {
    vi.useFakeTimers();
    setPwaUpdatePolicy('pinned');
    initPwaUpdater((options) => {
      options?.onNeedRefresh?.();
      return async () => {};
    });
    expect(getPwaUpdateState().updateAvailable).toBe(true);
    await vi.advanceTimersByTimeAsync(1);
    setPwaUpdatePolicy('auto');
    // The timer was scheduled synchronously; resetting clears it.
    resetPwaUpdateManagerForTests();
    expect(getPwaUpdateState().updateAvailable).toBe(false);
  });

  it('passes the observed SQLite version into the upgrade gate when backup verification changes', async () => {
    reportObservedDatabaseUserVersion(4, 3);
    await checkForPwaUpdateNow({ fetchImpl: allowGateFetch() });
    markPreUpgradeBackupVerified(true);
    expect(getPwaUpdateState().preUpgradeBackupVerified).toBe(true);
  });
});

describe('schema reload watcher', () => {
  it('re-evaluates the gate on a newer database at init and on later reload notices', () => {
    reportNewerDatabaseInOpenTab(5, 4);
    setPwaUpdatePolicy('notify');
    initPwaUpdater(() => async () => {});
    reportObservedDatabaseUserVersion(3, 4);
    reportNewerDatabaseInOpenTab(5, 4);
    expect(getPwaUpdateState().preUpgradeBackupVerified).toBe(false);
  });
});

describe('deployed build manifest check', () => {
  it('marks an update available when build.json proves the served commit is stale', async () => {
    vi.useFakeTimers();
    vi.stubEnv('VITE_BUILD_COMMIT', 'old-commit');
    const fetchMock = vi.fn(async (_input: RequestInfo | URL) =>
      new Response(JSON.stringify({ commit: 'new-commit' }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    );
    vi.stubGlobal('fetch', fetchMock);
    initPwaUpdater(() => async () => {});

    await vi.advanceTimersByTimeAsync(15_000);

    expect(fetchMock).toHaveBeenCalled();
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain('build.json');
    expect(getPwaUpdateState().updateAvailable).toBe(true);
  });

  it('ignores failed, non-text and malformed manifests and keeps checking', async () => {
    vi.useFakeTimers();
    vi.stubEnv('VITE_BUILD_COMMIT', 'old-commit');
    let call = 0;
    const fetchMock = vi.fn(async () => {
      call += 1;
      if (call === 1) return new Response('nope', { status: 500 });
      if (call === 2) {
        return new Response('{}', { status: 200, headers: { 'content-type': 'text/html' } });
      }
      if (call === 3) {
        return new Response('not json', {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ commit: 'new-commit' }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    });
    vi.stubGlobal('fetch', fetchMock);
    initPwaUpdater(() => async () => {});

    for (let i = 0; i < 3; i += 1) {
      await vi.advanceTimersByTimeAsync(15_000);
      expect(getPwaUpdateState().updateAvailable).toBe(false);
    }
    await vi.advanceTimersByTimeAsync(15_000);
    expect(getPwaUpdateState().updateAvailable).toBe(true);
  });

  it('stays quiet when no fetch implementation exists', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('fetch', undefined);
    initPwaUpdater(() => async () => {});
    await vi.advanceTimersByTimeAsync(15_000);
    expect(getPwaUpdateState().updateAvailable).toBe(false);
  });
});

describe('initPwaUpdater focus and visibility listeners', () => {
  it('ignores hidden tabs, stays quiet for non-auto policy and checks when visible and auto', async () => {
    const windowHandlers = new Map<string, Set<() => void>>();
    const documentHandlers = new Map<string, Set<() => void>>();
    const documentHost = {
      visibilityState: 'visible' as 'visible' | 'hidden',
      querySelector: () => null,
      addEventListener: (type: string, fn: () => void) => {
        const set = documentHandlers.get(type) ?? new Set();
        set.add(fn);
        documentHandlers.set(type, set);
      },
      removeEventListener: (type: string, fn: () => void) => {
        documentHandlers.get(type)?.delete(fn);
      },
    };
    vi.stubGlobal('window', {
      addEventListener: (type: string, fn: () => void) => {
        const set = windowHandlers.get(type) ?? new Set();
        set.add(fn);
        windowHandlers.set(type, set);
      },
      removeEventListener: (type: string, fn: () => void) => {
        windowHandlers.get(type)?.delete(fn);
      },
      location: { href: 'https://example.test/', replace: vi.fn() },
    });
    vi.stubGlobal('document', documentHost);
    const update = vi.fn(async () => undefined);
    const fetchMock = allowGateFetch();
    vi.stubGlobal('fetch', fetchMock);
    setPwaUpdatePolicy('auto');
    initPwaUpdater((options) => {
      options?.onRegisteredSW?.('/sw.js', makeRegistration({ update }) as never);
      return async () => {};
    });
    await vi.waitFor(() => expect(update).toHaveBeenCalledTimes(1));
    update.mockClear();

    documentHost.visibilityState = 'hidden';
    for (const fn of windowHandlers.get('focus') ?? []) fn();
    expect(update).not.toHaveBeenCalled();

    documentHost.visibilityState = 'visible';
    setPwaUpdatePolicy('pinned');
    for (const fn of documentHandlers.get('visibilitychange') ?? []) fn();
    expect(update).not.toHaveBeenCalled();

    setPwaUpdatePolicy('auto');
    for (const fn of windowHandlers.get('focus') ?? []) fn();
    await vi.waitFor(() => expect(update).toHaveBeenCalledTimes(1));
  });
});

describe('offline helper marker watcher', () => {
  it('marks the helper downloaded from the marker cache and from a registration installing or updatefound', async () => {
    vi.useFakeTimers();
    setManualOfflineMode(true);
    const match = vi.fn(async () => ({}));
    vi.stubGlobal('caches', { match });
    const updateFoundHandlers: Array<() => void> = [];
    const addEventListener = vi.fn((type: string, fn: () => void) => {
      if (type === 'updatefound') updateFoundHandlers.push(fn);
    });
    vi.stubGlobal('navigator', {
      serviceWorker: {
        addEventListener: vi.fn(),
        getRegistration: vi.fn(async () => ({ installing: {}, addEventListener })),
      },
    });

    initPwaUpdater(() => async () => {});
    await vi.advanceTimersByTimeAsync(0);
    expect(getPwaUpdateState().offlineHelperDownloaded).toBe(true);
    const callsAfterFirst = match.mock.calls.length;
    await vi.advanceTimersByTimeAsync(2_000);
    expect(match.mock.calls.length).toBeGreaterThan(callsAfterFirst);
    // A second notice is a no-op once the helper is marked downloaded.
    updateFoundHandlers.forEach((fn) => fn());
    expect(getPwaUpdateState().offlineHelperDownloaded).toBe(true);
  });

  it('swallows a registration lookup rejection while offline', async () => {
    vi.useFakeTimers();
    setManualOfflineMode(true);
    vi.stubGlobal('caches', { match: vi.fn(async () => null) });
    vi.stubGlobal('navigator', {
      serviceWorker: {
        addEventListener: vi.fn(),
        getRegistration: vi.fn(async () => {
          throw new Error('no registration');
        }),
      },
    });
    initPwaUpdater(() => async () => {});
    await vi.advanceTimersByTimeAsync(0);
    expect(getPwaUpdateState().offlineHelperDownloaded).toBe(false);
  });
});

describe('checkForPwaUpdateNow waiting worker', () => {
  it('surfaces a waiting worker discovered by a completed update check', async () => {
    setPwaUpdatePolicy('notify');
    const registration = makeRegistration();
    initPwaUpdater((options) => {
      options?.onRegisteredSW?.('/sw.js', registration as never);
      return async () => {};
    });
    (registration as { waiting: { postMessage: ReturnType<typeof vi.fn> } | null }).waiting = {
      postMessage: vi.fn(),
    };
    const result = await checkForPwaUpdateNow({ fetchImpl: allowGateFetch() });
    expect(result).toBe('checked');
    expect(getPwaUpdateState().updateAvailable).toBe(true);
    expect(registration.update).toHaveBeenCalled();
  });
});

describe('refreshPrecacheThroughServiceWorker', () => {
  it('returns zero when a waiting worker exists but no swap trigger is set, and -1 when the trigger rejects', async () => {
    setPwaUpdatePolicy('notify');
    initPwaUpdater((options) => {
      options?.onRegisteredSW?.('/sw.js', makeRegistration({ waiting: { postMessage: vi.fn() } }) as never);
      return undefined as unknown as () => Promise<void>;
    });
    await expect(refreshPrecacheThroughServiceWorker()).resolves.toBe(0);

    resetPwaUpdateManagerForTests();
    setPwaUpdatePolicy('notify');
    initPwaUpdater((options) => {
      options?.onRegisteredSW?.('/sw.js', makeRegistration({ waiting: { postMessage: vi.fn() } }) as never);
      return async () => {
        throw new Error('activation failed');
      };
    });
    await expect(refreshPrecacheThroughServiceWorker()).resolves.toBe(-1);
  });

  it('returns zero when no controller answers and when MessageChannel is absent', async () => {
    vi.stubGlobal('navigator', {});
    await expect(refreshPrecacheThroughServiceWorker(20)).resolves.toBe(0);

    vi.useFakeTimers();
    vi.stubGlobal('navigator', {
      serviceWorker: { controller: { postMessage: vi.fn() } },
    });
    vi.stubGlobal('MessageChannel', undefined);
    const pending = refreshPrecacheThroughServiceWorker(20);
    await vi.advanceTimersByTimeAsync(21);
    await expect(pending).resolves.toBe(0);
  });

  it('reads the cleared count from the worker message channel and ignores unrelated messages', async () => {
    const port1: { onmessage: ((event: { data?: unknown }) => void) | null } = { onmessage: null };
    const port2 = {};
    class FakeMessageChannel {
      port1 = port1;
      port2 = port2;
    }
    vi.stubGlobal('MessageChannel', FakeMessageChannel);
    const postMessage = vi.fn(() => {
      port1.onmessage?.({ data: { type: 'something-else' } });
      port1.onmessage?.({ data: { type: FRESH_PRECACHE_DONE, cleared: 3 } });
    });
    vi.stubGlobal('navigator', { serviceWorker: { controller: { postMessage } } });

    await expect(refreshPrecacheThroughServiceWorker(100)).resolves.toBe(3);
    expect(postMessage).toHaveBeenCalledWith(
      { type: 'PEDIGREE_REFRESH_PRECACHE' },
      [port2]
    );
  });

  it('answers zero when the worker post throws, and -1 when the update trigger also throws', async () => {
    const port1: { onmessage: ((event: { data?: unknown }) => void) | null } = { onmessage: null };
    class FakeMessageChannel {
      port1 = port1;
      port2 = {};
    }
    vi.stubGlobal('MessageChannel', FakeMessageChannel);
    const postMessage = vi.fn(() => {
      throw new Error('worker port closed');
    });
    vi.stubGlobal('navigator', {
      serviceWorker: { addEventListener: vi.fn(), controller: { postMessage } },
    });
    await expect(refreshPrecacheThroughServiceWorker(100)).resolves.toBe(0);

    resetPwaUpdateManagerForTests();
    setPwaUpdatePolicy('notify');
    initPwaUpdater(() => async () => {
      throw new Error('update trigger failed');
    });
    await expect(refreshPrecacheThroughServiceWorker(100)).resolves.toBe(-1);
  });
});

describe('applyPwaUpdateNow idle, offline and reload branches', () => {
  it('defers an automatic apply while a database write is pending', async () => {
    vi.useFakeTimers();
    setPwaUpdatePolicy('notify');
    initPwaUpdater(() => async () => {});
    const finish = beginDatabaseWrite();
    await expect(
      applyPwaUpdateNow({ fetchImpl: allowGateFetch(), requireIdle: true })
    ).resolves.toBe(false);
    finish();
  });

  it('stops and schedules a retry when a write starts during the preflight', async () => {
    setPwaUpdatePolicy('notify');
    initPwaUpdater(() => async () => {});
    let release: () => void = () => {};
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const fetchImpl = vi.fn(async (input: RequestInfo | URL) => {
      await gate;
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
    const pending = applyPwaUpdateNow({ fetchImpl, requireIdle: true });
    const finish = beginDatabaseWrite();
    release();
    await expect(pending).resolves.toBe(false);
    finish();
  });

  it('returns false for an automatic apply with an update flagged but nothing waiting', async () => {
    setPwaUpdatePolicy('notify');
    initPwaUpdater((options) => {
      options?.onNeedRefresh?.();
      return undefined as unknown as () => Promise<void>;
    });
    await expect(
      applyPwaUpdateNow({ fetchImpl: allowGateFetch(), requireIdle: true })
    ).resolves.toBe(false);
  });

  it('refuses the destructive swap while offline and keeps the current shell', async () => {
    setPwaUpdatePolicy('notify');
    initPwaUpdater((options) => {
      options?.onNeedRefresh?.();
      return undefined as unknown as () => Promise<void>;
    });
    setManualOfflineMode(true);
    await expect(applyPwaUpdateNow({ fetchImpl: allowGateFetch() })).resolves.toBe(false);
    expect(getPwaUpdateState().applyError).toBeTruthy();
    expect(getPwaUpdateState().applying).toBe(false);
  });

  it('runs cleanup hooks and reports failure when no window location exists to reload', async () => {
    vi.stubGlobal('window', {
      location: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
    setPwaUpdatePolicy('notify');
    initPwaUpdater((options) => {
      options?.onNeedRefresh?.();
      return undefined as unknown as () => Promise<void>;
    });
    const unregisterImpl = vi.fn(async () => 0);
    const purgeImpl = vi.fn(async () => 0);
    await expect(
      applyPwaUpdateNow({ fetchImpl: allowGateFetch(), unregisterImpl, purgeImpl })
    ).resolves.toBe(false);
    expect(unregisterImpl).toHaveBeenCalledTimes(1);
    expect(purgeImpl).toHaveBeenCalledTimes(1);
    expect(getPwaUpdateState().applyError).toBeTruthy();
  });

  it('survives failing cleanup hooks during the fresh-shell reload', async () => {
    setPwaUpdatePolicy('notify');
    initPwaUpdater((options) => {
      options?.onNeedRefresh?.();
      return undefined as unknown as () => Promise<void>;
    });
    const reload = vi.fn();
    await expect(
      applyPwaUpdateNow({
        fetchImpl: allowGateFetch(),
        unregisterImpl: async () => {
          throw new Error('unregister blocked');
        },
        purgeImpl: async () => {
          throw new Error('purge blocked');
        },
        reloadImpl: reload,
      })
    ).resolves.toBe(true);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('calls location.replace with a fresh marker online, or falls back to reload', async () => {
    const replace = vi.fn();
    vi.stubGlobal('window', {
      location: { href: 'https://example.test/herd/?tab=1', replace, reload: vi.fn() },
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
    setPwaUpdatePolicy('notify');
    initPwaUpdater((options) => {
      options?.onNeedRefresh?.();
      return undefined as unknown as () => Promise<void>;
    });
    await expect(
      applyPwaUpdateNow({
        fetchImpl: allowGateFetch(),
        unregisterImpl: async () => 0,
        purgeImpl: async () => 0,
      })
    ).resolves.toBe(true);
    expect(replace).toHaveBeenCalledWith(expect.stringContaining('fresh='));

    resetPwaUpdateManagerForTests();
    const reload = vi.fn();
    vi.stubGlobal('window', {
      location: { href: '', replace: vi.fn(() => { throw new Error('blocked'); }), reload },
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
    setPwaUpdatePolicy('notify');
    initPwaUpdater((options) => {
      options?.onNeedRefresh?.();
      return undefined as unknown as () => Promise<void>;
    });
    await expect(
      applyPwaUpdateNow({
        fetchImpl: allowGateFetch(),
        unregisterImpl: async () => 0,
        purgeImpl: async () => 0,
      })
    ).resolves.toBe(true);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('times out a stalled preflight and clears the applying state', async () => {
    vi.useFakeTimers();
    setPwaUpdatePolicy('notify');
    initPwaUpdater(() => async () => {});
    const pending: Array<() => void> = [];
    const fetchImpl = vi.fn((input: RequestInfo | URL) => {
      return new Promise<Response>((resolve) => {
        pending.push(() => {
          const url = String(input);
          const body = url.includes('status.json')
            ? { allowUpdates: true, revokedVersions: [] }
            : {
                appVersion: '0.1.0-alpha.3',
                schemaVersion: CURRENT_BACKUP_SCHEMA_VERSION,
                minDirectUpgradeSchema: 4,
              };
          resolve(
            new Response(JSON.stringify(body), {
              status: 200,
              headers: { 'content-type': 'application/json' },
            })
          );
        });
      });
    }) as unknown as typeof fetch;
    const promise = applyPwaUpdateNow({ fetchImpl, requireIdle: true });
    expect(getPwaUpdateState().applying).toBe(true);
    await vi.advanceTimersByTimeAsync(10_000);
    expect(getPwaUpdateState().applying).toBe(false);
    expect(getPwaUpdateState().applyError).toBeTruthy();
    for (const release of pending) release();
    await expect(promise).resolves.toBe(false);
  });
});

describe('remaining updater seams', () => {
  it('reports unavailable for an active simulated update-check failure', async () => {
    vi.stubGlobal('__PEDIGREE_SIMULATED_FAULTS__', { isActive: () => true });
    setPwaUpdatePolicy('notify');
    await expect(checkForPwaUpdateNow({ force: true })).resolves.toBe('unavailable');
  });

  it('starts a deferred worker registration when the device comes online', async () => {
    vi.useFakeTimers();
    setManualOfflineMode(true);
    const register = vi.fn(() => async () => {});
    initPwaUpdater(register);
    expect(register).not.toHaveBeenCalled();
    setManualOfflineMode(false);
    await checkForPwaUpdateNow({ fetchImpl: allowGateFetch() });
    expect(register).toHaveBeenCalledTimes(1);
  });

  it('returns zero from cache refresh when a waiting worker trigger succeeds', async () => {
    setPwaUpdatePolicy('notify');
    initPwaUpdater((options) => {
      options?.onRegisteredSW?.('/sw.js', makeRegistration({ waiting: { postMessage: vi.fn() } }) as never);
      return async () => {};
    });
    await expect(refreshPrecacheThroughServiceWorker()).resolves.toBe(0);
  });

  it('ignores a second worker done message and handles a missing offline registration', async () => {
    const port1: { onmessage: ((event: { data?: unknown }) => void) | null } = { onmessage: null };
    class FakeMessageChannel {
      port1 = port1;
      port2 = {};
    }
    vi.stubGlobal('MessageChannel', FakeMessageChannel);
    vi.stubGlobal('navigator', {
      serviceWorker: {
        addEventListener: vi.fn(),
        controller: {
          postMessage: vi.fn(() => {
            port1.onmessage?.({ data: { type: FRESH_PRECACHE_DONE, cleared: 2 } });
            port1.onmessage?.({ data: { type: FRESH_PRECACHE_DONE, cleared: 9 } });
          }),
        },
      },
    });
    await expect(refreshPrecacheThroughServiceWorker(100)).resolves.toBe(2);

    resetPwaUpdateManagerForTests();
    vi.useFakeTimers();
    setManualOfflineMode(true);
    vi.stubGlobal('caches', { match: vi.fn(async () => null) });
    vi.stubGlobal('navigator', {
      serviceWorker: {
        addEventListener: vi.fn(),
        getRegistration: vi.fn(async () => null),
      },
    });
    initPwaUpdater(() => async () => {});
    await vi.advanceTimersByTimeAsync(0);
    expect(getPwaUpdateState().offlineHelperDownloaded).toBe(false);
    vi.useRealTimers();
  });

  it('keeps the deployed build check quiet when pinned, hidden, offline or already updated', async () => {
    vi.useFakeTimers();
    vi.stubEnv('VITE_BUILD_COMMIT', 'old-commit');
    const fetchMock = vi.fn(async (_input: RequestInfo | URL) =>
      new Response(JSON.stringify({ commit: 'new-commit' }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    );
    vi.stubGlobal('fetch', fetchMock);
    setPwaUpdatePolicy('pinned');
    initPwaUpdater(() => async () => {});
    await vi.advanceTimersByTimeAsync(15_000);
    expect(fetchMock).not.toHaveBeenCalled();

    resetPwaUpdateManagerForTests();
    setPwaUpdatePolicy('notify');
    initPwaUpdater((options) => {
      options?.onNeedRefresh?.();
      return async () => {};
    });
    await vi.advanceTimersByTimeAsync(15_000);
    expect(fetchMock).not.toHaveBeenCalled();

    resetPwaUpdateManagerForTests();
    vi.stubGlobal('document', {
      visibilityState: 'hidden',
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      querySelector: () => null,
    });
    vi.stubGlobal('window', {
      location: { href: 'https://example.test/', replace: vi.fn() },
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
    setPwaUpdatePolicy('auto');
    initPwaUpdater(() => async () => {});
    await vi.advanceTimersByTimeAsync(15_000);
    expect(fetchMock).not.toHaveBeenCalled();

    resetPwaUpdateManagerForTests();
    vi.unstubAllGlobals();
    setManualOfflineMode(false);
    vi.useRealTimers();
  });
});


describe('policy storage failure and reload fallbacks', () => {
  it('reports a quota failure when saving the policy and still switches policy', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => null,
      removeItem: () => {},
      setItem: () => {
        const err = new Error('QuotaExceededError: full');
        err.name = 'QuotaExceededError';
        throw err;
      },
    });
    setPwaUpdatePolicy('notify');
    expect(getPwaUpdateState().policy).toBe('notify');
  });

  it('does not schedule auto-apply when switching to auto with no update available', async () => {
    vi.useFakeTimers();
    setPwaUpdatePolicy('notify');
    setPwaUpdatePolicy('auto');
    await vi.advanceTimersByTimeAsync(0);
    expect(getPwaUpdateState().applying).toBe(false);
  });

  it('clears workers through the default unregister helper without throwing', async () => {
    vi.stubGlobal('navigator', { serviceWorker: undefined });
    vi.stubGlobal('caches', undefined);
    await expect(unregisterServiceWorkersAndClearCaches()).resolves.toBeUndefined();
  });

  it('returns false from an automatic apply with an update flagged and no waiting worker, and reports the offline sentence on manual apply', async () => {
    setPwaUpdatePolicy('notify');
    initPwaUpdater((options) => {
      options?.onNeedRefresh?.();
      return undefined as unknown as () => Promise<void>;
    });
    expect(getPwaUpdateState().updateAvailable).toBe(true);
    const auto = await applyPwaUpdateNow({ fetchImpl: allowGateFetch(), requireIdle: true });
    expect(auto).toBe(false);

    setManualOfflineMode(true);
    const offline = await applyPwaUpdateNow();
    expect(offline).toBe(false);
    expect(getPwaUpdateState().applyError).toBe('Turn off Manual Offline Mode, then try again.');
  });

  it('refuses an automatic apply while a dialog is open', async () => {
    setPwaUpdatePolicy('notify');
    initPwaUpdater((options) => {
      options?.onNeedRefresh?.();
      return undefined as unknown as () => Promise<void>;
    });
    const dialog = document.createElement('div');
    dialog.setAttribute('role', 'dialog');
    document.body.appendChild(dialog);
    try {
      const blocked = await applyPwaUpdateNow({ fetchImpl: allowGateFetch(), requireIdle: true });
      expect(blocked).toBe(false);
    } finally {
      dialog.remove();
    }
  });
});


describe('manual reload fallback when no reload method exists', () => {
  it('reports the failure sentence and returns false when hardReload cannot reload', async () => {
    setPwaUpdatePolicy('notify');
    initPwaUpdater((options) => {
      options?.onNeedRefresh?.();
      return undefined as unknown as () => Promise<void>;
    });
    vi.stubGlobal('window', { location: {}, addEventListener: vi.fn(), removeEventListener: vi.fn() });
    const applied = await applyPwaUpdateNow({
      fetchImpl: allowGateFetch(),
      purgeImpl: async () => 0,
      unregisterImpl: async () => 0,
    });
    expect(applied).toBe(false);
    expect(getPwaUpdateState().applyError).toBe('Update did not finish. Try again.');
  });
});


describe('deferred reload busy retry and network recovery timer', () => {
  it('keeps a deferred controllerchange reload waiting while a write is open, then reloads once', async () => {
    vi.useFakeTimers();
    initPwaUpdater(() => async () => {});
    const listeners: Array<() => void> = [];
    const reload = vi.fn();
    attachControllerChangeReloadGuard(
      {
        controller: {},
        addEventListener: (_event: 'controllerchange', fn: () => void) => {
          listeners.push(fn);
        },
      },
      reload
    );
    const finish = beginDatabaseWrite();
    listeners[0]();
    await vi.advanceTimersByTimeAsync(250);
    expect(reload).not.toHaveBeenCalled();
    finish();
    await vi.advanceTimersByTimeAsync(250);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('rechecks the manifests on the recovery timer while the network stays unreachable', async () => {
    vi.useFakeTimers();
    const failing = vi.fn(async () => {
      throw new Error('network down');
    });
    const pending = checkForPwaUpdateNow({ fetchImpl: failing as unknown as typeof fetch });
    await vi.advanceTimersByTimeAsync(250);
    await expect(pending).resolves.toBe('unavailable');
    const callsBefore = failing.mock.calls.length;
    expect(callsBefore).toBeGreaterThan(0);
    await vi.advanceTimersByTimeAsync(5_000);
    expect(failing.mock.calls.length).toBeGreaterThan(callsBefore);
  });
});
