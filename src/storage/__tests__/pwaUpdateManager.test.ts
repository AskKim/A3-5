/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves when an app update is offered, refused or applied, and that a reload
 * happens exactly once however many times the browser announces a new worker.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Manual Service Worker Update Governor (`src/storage/__tests__/pwaUpdateManager.test.ts`).
 *
 * Covers the state machine the existing `es2018AndPwaUpdate` suite only samples: the policy that
 * gates everything (auto / notify / pinned, including its persisted form), the offline short-circuit,
 * the uncached `version.json` / `status.json` gate (paused, revoked, unverified schema jump, a
 * non-JSON captive response, a failed response), the single-reload handshake under duplicate
 * installation and two racing apply presses, the waiting-worker `SKIP_WAITING` fallback, the
 * installing→installed transition, the focus/visibility auto-check, and the banner's dismiss rules.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  applyPwaUpdateNow,
  attachControllerChangeReloadGuard,
  checkForPwaUpdateNow,
  dismissPwaUpdateBanner,
  getPwaUpdatePolicy,
  getPwaUpdateState,
  hasBlockingModalOpen,
  initPwaUpdater,
  markPreUpgradeBackupVerified,
  rearmDismissedUpdateNotice,
  resetPwaUpdateManagerForTests,
  setPwaUpdatePolicy,
  UPDATE_NOTICE_REARM_MS,
} from '../pwaUpdateManager';
import {
  getConnectivitySnapshot,
  getRecordedClockSkewMs,
  resetConnectivityStateForTests,
  setManualOfflineMode,
} from '../storageProtection';
import { CURRENT_BACKUP_SCHEMA_VERSION } from '../../domain/models';

const POLICY_STORAGE_KEY = 'pedigree_pwa_update_policy_v1';

interface FakeStorage extends Storage {
  readonly entries: Map<string, string>;
}

function createMemoryStorage(): FakeStorage {
  const entries = new Map<string, string>();
  const storage = {
    entries,
    get length(): number {
      return entries.size;
    },
    clear: () => entries.clear(),
    getItem: (key: string): string | null => (entries.has(key) ? entries.get(key)! : null),
    key: (index: number): string | null => Array.from(entries.keys())[index] ?? null,
    removeItem: (key: string): void => {
      entries.delete(key);
    },
    setItem: (key: string, value: string): void => {
      entries.set(key, String(value));
    },
  };
  return storage as FakeStorage;
}

interface ManifestOptions {
  appVersion?: string;
  schemaVersion?: number;
  minDirectUpgradeSchema?: number;
  allowUpdates?: boolean;
  revokedVersions?: string[];
  contentType?: string;
  status?: number;
  dateHeader?: string;
}

type FetchMock = typeof fetch & { mock: { calls: unknown[][] } };

/** Builds the two-manifest fetch the governor reads, with one knob per gate decision. */
function manifestFetch(options: ManifestOptions = {}): FetchMock {
  const {
    appVersion = '0.1.0-alpha.3',
    schemaVersion = CURRENT_BACKUP_SCHEMA_VERSION,
    minDirectUpgradeSchema = 4,
    allowUpdates = true,
    revokedVersions = [],
    contentType = 'application/json',
    status = 200,
    dateHeader,
  } = options;

  return vi.fn(async (input: RequestInfo | URL): Promise<Response> => {
    const url = String(input);
    const headers: Record<string, string> = { 'content-type': contentType };
    if (dateHeader) {
      headers.date = dateHeader;
    }
    if (status !== 200) {
      return new Response('unavailable', { status, headers });
    }
    const body = url.includes('status.json')
      ? { allowUpdates, revokedVersions }
      : { appVersion, schemaVersion, minDirectUpgradeSchema };
    return new Response(JSON.stringify(body), { status: 200, headers });
  }) as unknown as FetchMock;
}

interface FakeRegistration {
  waiting: { postMessage: ReturnType<typeof vi.fn> } | null;
  installing: unknown;
  update: ReturnType<typeof vi.fn>;
  addEventListener: (type: string, fn: () => void) => void;
}

function createRegistration(): {
  registration: FakeRegistration;
  fireUpdateFound: () => void;
  installing: { state: string; addEventListener: (type: string, fn: () => void) => void };
  fireStateChange: () => void;
} {
  let updateFoundHandler: (() => void) | null = null;
  let stateChangeHandler: (() => void) | null = null;
  const installing = {
    state: 'installing',
    addEventListener: (type: string, fn: () => void) => {
      if (type === 'statechange') stateChangeHandler = fn;
    },
  };
  const registration: FakeRegistration = {
    waiting: null,
    installing,
    update: vi.fn(async () => {}),
    addEventListener: (type, fn) => {
      if (type === 'updatefound') updateFoundHandler = fn;
    },
  };
  return {
    registration,
    installing,
    fireUpdateFound: () => updateFoundHandler?.(),
    fireStateChange: () => stateChangeHandler?.(),
  };
}

interface DomHost {
  emitWindow: (type: string) => void;
  emitDocument: (type: string) => void;
  setVisibility: (value: 'visible' | 'hidden') => void;
  reload: ReturnType<typeof vi.fn>;
}

function createDomHost(): DomHost {
  const windowListeners = new Map<string, Set<() => void>>();
  const documentListeners = new Map<string, Set<() => void>>();
  const reload = vi.fn();
  const documentHost = {
    visibilityState: 'visible' as 'visible' | 'hidden',
    addEventListener: (type: string, fn: () => void) => {
      const set = documentListeners.get(type) ?? new Set();
      set.add(fn);
      documentListeners.set(type, set);
    },
    removeEventListener: (type: string, fn: () => void) => {
      documentListeners.get(type)?.delete(fn);
    },
    querySelector: vi.fn(() => null),
  };
  vi.stubGlobal('window', {
    location: { reload },
    addEventListener: (type: string, fn: () => void) => {
      const set = windowListeners.get(type) ?? new Set();
      set.add(fn);
      windowListeners.set(type, set);
    },
    removeEventListener: (type: string, fn: () => void) => {
      windowListeners.get(type)?.delete(fn);
    },
  });
  vi.stubGlobal('document', documentHost);

  return {
    reload,
    emitWindow: (type) => {
      for (const fn of windowListeners.get(type) ?? []) fn();
    },
    emitDocument: (type) => {
      for (const fn of documentListeners.get(type) ?? []) fn();
    },
    setVisibility: (value) => {
      documentHost.visibilityState = value;
    },
  };
}

describe('pwaUpdateManager governor', () => {
  beforeEach(() => {
    vi.unstubAllGlobals();
    resetPwaUpdateManagerForTests();
    resetConnectivityStateForTests();
  });

  afterEach(() => {
    resetPwaUpdateManagerForTests();
    resetConnectivityStateForTests();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    vi.resetModules();
  });

  describe('update notice dismissal', () => {
    it('re-arms a dismissed notice after the quiet window, and only while an update waits', () => {
      const updateSpy = vi.fn(async () => undefined);
      initPwaUpdater((options) => {
        options?.onNeedRefresh?.();
        return updateSpy;
      });

      expect(getPwaUpdateState().updateAvailable).toBe(true);
      dismissPwaUpdateBanner();
      expect(getPwaUpdateState().dismissed).toBe(true);

      // Still inside the window: a keeper who just tapped "Later" is not asked again.
      expect(rearmDismissedUpdateNotice(Date.now())).toBe(false);
      expect(getPwaUpdateState().dismissed).toBe(true);

      expect(rearmDismissedUpdateNotice(Date.now() + UPDATE_NOTICE_REARM_MS + 1)).toBe(true);
      expect(getPwaUpdateState().dismissed).toBe(false);
      // Nothing left to re-arm once the notice is visible again.
      expect(rearmDismissedUpdateNotice(Date.now() + UPDATE_NOTICE_REARM_MS + 2)).toBe(false);
    });
  });

  describe('update policy', () => {
    it('defaults to auto, persists a chosen policy and keeps a dismissal only while pinned', () => {
      const storage = createMemoryStorage();
      vi.stubGlobal('localStorage', storage);

      expect(getPwaUpdatePolicy()).toBe('auto');

      setPwaUpdatePolicy('notify');
      expect(getPwaUpdatePolicy()).toBe('notify');
      expect(storage.getItem(POLICY_STORAGE_KEY)).toBe('notify');

      dismissPwaUpdateBanner();
      expect(getPwaUpdateState().dismissed).toBe(true);

      setPwaUpdatePolicy('pinned');
      expect(getPwaUpdateState().dismissed).toBe(true);

      setPwaUpdatePolicy('auto');
      expect(getPwaUpdateState().dismissed).toBe(false);
    });

    it('restores a persisted policy, falls back to auto for an unknown value and survives blocked storage', async () => {
      const pinnedStorage = createMemoryStorage();
      pinnedStorage.setItem(POLICY_STORAGE_KEY, 'pinned');
      vi.stubGlobal('localStorage', pinnedStorage);
      vi.resetModules();
      const pinnedModule = await import('../pwaUpdateManager');
      expect(pinnedModule.getPwaUpdatePolicy()).toBe('pinned');

      const garbageStorage = createMemoryStorage();
      garbageStorage.setItem(POLICY_STORAGE_KEY, 'sometimes');
      vi.stubGlobal('localStorage', garbageStorage);
      vi.resetModules();
      const garbageModule = await import('../pwaUpdateManager');
      expect(garbageModule.getPwaUpdatePolicy()).toBe('auto');

      vi.stubGlobal('localStorage', {
        getItem: () => {
          throw new Error('storage blocked');
        },
        setItem: () => {
          throw new Error('storage blocked');
        },
        removeItem: () => {
          throw new Error('storage blocked');
        },
      });
      vi.resetModules();
      const blockedModule = await import('../pwaUpdateManager');
      expect(blockedModule.getPwaUpdatePolicy()).toBe('auto');
      expect(() => blockedModule.setPwaUpdatePolicy('notify')).not.toThrow();
      expect(blockedModule.getPwaUpdatePolicy()).toBe('notify');
    });

    it('stops an automatic check and a direct swap while pinned, and force still checks', async () => {
      const fetchImpl = manifestFetch();
      setPwaUpdatePolicy('pinned');

      expect(await checkForPwaUpdateNow({ fetchImpl })).toBe('pinned');
      expect(fetchImpl).not.toHaveBeenCalled();
      expect(await applyPwaUpdateNow({ fetchImpl })).toBe(false);
      expect(getPwaUpdateState().applying).toBe(false);

      expect(await checkForPwaUpdateNow({ force: true, fetchImpl })).toBe('checked');
      expect(fetchImpl).toHaveBeenCalled();
    });
  });

  describe('manifest location', () => {
    // A relative `./version.json` resolved against the page, so `/herd/` asked for
    // `/herd/version.json` and the 404 read as "no update". The requests must name the build root.
    it('asks the build root for both manifests while a deep route is open', async () => {
      // This suite runs without a DOM, so the deep route is stubbed: the point is that the module
      // never asks the page where it is, and a reader can see the path it deliberately ignores.
      const deepLocation = { pathname: '/herd/', href: 'https://example.test/herd/', origin: 'https://example.test' };
      vi.stubGlobal('window', { location: deepLocation });
      vi.stubGlobal('location', deepLocation);
      const fetchImpl = manifestFetch();

      expect(await checkForPwaUpdateNow({ fetchImpl })).toBe('checked');

      const urls = fetchImpl.mock.calls.map((call) => String(call[0]));
      expect(urls.some((url) => url.startsWith('/version.json?'))).toBe(true);
      expect(urls.some((url) => url.startsWith('/status.json?'))).toBe(true);
      expect(urls.filter((url) => url.includes('/herd/'))).toEqual([]);
    });

    it('keeps both manifests under a sub-path deployment base', async () => {
      vi.stubEnv('BASE_URL', '/Pedigree/');
      const fetchImpl = manifestFetch();

      await checkForPwaUpdateNow({ fetchImpl });

      const urls = fetchImpl.mock.calls.map((call) => String(call[0]));
      expect(urls.some((url) => /^\/Pedigree\/version\.json\?/.test(url))).toBe(true);
      expect(urls.some((url) => /^\/Pedigree\/status\.json\?/.test(url))).toBe(true);
    });

    it('still reports offline without asking the network for either manifest', async () => {
      setManualOfflineMode(true);
      const fetchImpl = manifestFetch();

      expect(await checkForPwaUpdateNow({ force: true, fetchImpl })).toBe('offline');
      expect(fetchImpl).not.toHaveBeenCalled();

      setManualOfflineMode(false);
    });
  });

  describe('uncached version gate', () => {
    it('reports offline without touching the network', async () => {
      const fetchImpl = manifestFetch();
      setManualOfflineMode(true);

      expect(await checkForPwaUpdateNow({ fetchImpl })).toBe('offline');
      expect(await checkForPwaUpdateNow({ force: true, fetchImpl })).toBe('offline');
      expect(fetchImpl).not.toHaveBeenCalled();

      setManualOfflineMode(false);
    });

    it('reports blocked when status.json pauses the release', async () => {
      const decision = await checkForPwaUpdateNow({
        fetchImpl: manifestFetch({ allowUpdates: false }),
      });

      expect(decision).toBe('blocked');
      expect(getPwaUpdateState().gateDecision?.status).toBe('blocked_paused');
      expect(getPwaUpdateState().remoteStatus?.allowUpdates).toBe(false);
    });

    it('reports blocked when status.json revokes the installed release', async () => {
      const decision = await checkForPwaUpdateNow({
        fetchImpl: manifestFetch({ revokedVersions: ['0.1.0-alpha.3'] }),
      });

      expect(decision).toBe('blocked');
      expect(getPwaUpdateState().gateDecision?.status).toBe('blocked_revoked');
    });

    it('treats a captive HTML response and a failed request as no decision at all', async () => {
      expect(
        await checkForPwaUpdateNow({ fetchImpl: manifestFetch({ contentType: 'text/html' }) })
      ).toBe('unavailable');
      expect(getPwaUpdateState().gateDecision).toBeNull();
      expect(getConnectivitySnapshot().reason).toBe('captive_or_unreachable');

      resetConnectivityStateForTests();
      expect(await checkForPwaUpdateNow({ fetchImpl: manifestFetch({ status: 503 }) })).toBe(
        'unavailable'
      );
      expect(getPwaUpdateState().gateDecision).toBeNull();
    });

    it('keeps the app online when a poll fails once during a short hiccup, and still reports offline when both attempts fail', async () => {
      vi.useFakeTimers();
      try {
        resetConnectivityStateForTests();
        const manifestResponse = (input: RequestInfo | URL): Response =>
          new Response(
            JSON.stringify(
              String(input).includes('status.json')
                ? { allowUpdates: true, revokedVersions: [] }
                : {
                    appVersion: '0.1.0-alpha.3',
                    schemaVersion: CURRENT_BACKUP_SCHEMA_VERSION,
                    minDirectUpgradeSchema: 4,
                  }
            ),
            { status: 200, headers: { 'content-type': 'application/json' } }
          );
        const failuresByManifest = new Map<string, number>();
        const hiccupFetch = vi.fn(async (input: RequestInfo | URL): Promise<Response> => {
          const key = String(input).includes('status.json') ? 'status' : 'version';
          const failures = failuresByManifest.get(key) ?? 0;
          if (failures === 0) {
            failuresByManifest.set(key, 1);
            throw new TypeError('Failed to fetch');
          }
          return manifestResponse(input);
        });

        const onlineCheck = checkForPwaUpdateNow({ fetchImpl: hiccupFetch as unknown as typeof fetch });
        await vi.advanceTimersByTimeAsync(1_000);
        await expect(onlineCheck).resolves.toBe('checked');
        expect(getConnectivitySnapshot().isEffectivelyOnline).toBe(true);
        expect(getConnectivitySnapshot().reason).toBe('online');
        expect(getConnectivitySnapshot().probeStatus).not.toBe('unreachable');

        resetPwaUpdateManagerForTests();
        resetConnectivityStateForTests();
        let networkBack = false;
        const downFetch = vi.fn(async (input: RequestInfo | URL): Promise<Response> => {
          if (!networkBack) throw new TypeError('Failed to fetch');
          return manifestResponse(input);
        });
        const offlineCheck = checkForPwaUpdateNow({ fetchImpl: downFetch as unknown as typeof fetch });
        await vi.advanceTimersByTimeAsync(1_000);
        await expect(offlineCheck).resolves.toBe('unavailable');
        expect(getConnectivitySnapshot().isEffectivelyOnline).toBe(false);
        expect(getConnectivitySnapshot().reason).toBe('captive_or_unreachable');
        expect(getConnectivitySnapshot().probeStatus).toBe('unreachable');

        networkBack = true;
        await vi.advanceTimersByTimeAsync(5_000);
        await expect.poll(() => getConnectivitySnapshot().isEffectivelyOnline).toBe(true);
      } finally {
        vi.useRealTimers();
      }
    });

    it('records the server Date header as clock skew on a successful read', async () => {
      const skewed = new Date(Date.now() + 90_000).toUTCString();

      expect(await checkForPwaUpdateNow({ fetchImpl: manifestFetch({ dateHeader: skewed }) })).toBe(
        'checked'
      );

      const snapshot = getConnectivitySnapshot();
      expect(typeof snapshot.clockSkewMs).toBe('number');
      expect(snapshot.clockSkewMs).toBeGreaterThan(0);
      expect(getPwaUpdateState().lastCheckedAtIso).not.toBeNull();
    });

    it('does not record clock skew from a captive HTML or error response (NETWORK-GAIN-LOSS-1-N)', async () => {
      const skewed = new Date(Date.now() + 120 * 60_000).toUTCString();

      expect(
        await checkForPwaUpdateNow({
          fetchImpl: manifestFetch({ contentType: 'text/html', dateHeader: skewed }),
        })
      ).toBe('unavailable');
      expect(getRecordedClockSkewMs()).toBeNull();
      expect(getConnectivitySnapshot().reason).toBe('captive_or_unreachable');

      resetConnectivityStateForTests();
      expect(
        await checkForPwaUpdateNow({ fetchImpl: manifestFetch({ status: 503, dateHeader: skewed }) })
      ).toBe('unavailable');
      expect(getRecordedClockSkewMs()).toBeNull();
    });

    it('refuses a schema jump until a verified backup is recorded, then allows it', async () => {
      const updateSpy = vi.fn(async () => {});
      initPwaUpdater(() => updateSpy);
      const schemaJump = manifestFetch({
        schemaVersion: CURRENT_BACKUP_SCHEMA_VERSION + 2,
      });

      expect(await checkForPwaUpdateNow({ fetchImpl: schemaJump })).toBe('checked');
      expect(getPwaUpdateState().gateDecision?.status).toBe('requires_verified_backup');
      expect(await applyPwaUpdateNow({ fetchImpl: schemaJump })).toBe(false);
      expect(updateSpy).not.toHaveBeenCalled();

      markPreUpgradeBackupVerified(true);
      expect(getPwaUpdateState().gateDecision?.status).toBe('allowed');
      expect(await applyPwaUpdateNow({ fetchImpl: schemaJump })).toBe(true);
      expect(updateSpy).toHaveBeenCalledWith(true);
    });

    it('keeps a null gate decision when a backup is verified before any manifest is read', () => {
      markPreUpgradeBackupVerified(true);

      expect(getPwaUpdateState().preUpgradeBackupVerified).toBe(true);
      expect(getPwaUpdateState().gateDecision).toBeNull();
    });
  });

  describe('service worker handshake', () => {
    it('attaches one controllerchange listener no matter how often the guard is installed', () => {
      const listeners: Array<() => void> = [];
      // IMP-618 D: the guard reloads only a page that booted under a worker.
      const container = {
        controller: { state: 'activated' },
        addEventListener: (event: 'controllerchange', fn: () => void) => {
          if (event === 'controllerchange') listeners.push(fn);
        },
      };
      const reload = vi.fn();

      attachControllerChangeReloadGuard(container, reload);
      attachControllerChangeReloadGuard(container, reload);
      attachControllerChangeReloadGuard(undefined, reload);

      expect(listeners).toHaveLength(1);
      listeners[0]();
      listeners[0]();
      expect(reload).toHaveBeenCalledTimes(1);

      // Moved protection: a first claim on a page that booted with no controller does not
      // reload; a later takeover after that first claim reloads once.
      resetPwaUpdateManagerForTests();
      const firstClaimListeners: Array<() => void> = [];
      const firstReload = vi.fn();
      attachControllerChangeReloadGuard(
        {
          controller: null,
          addEventListener: (_event: 'controllerchange', fn: () => void) => {
            firstClaimListeners.push(fn);
          },
        },
        firstReload
      );
      firstClaimListeners[0]();
      expect(firstReload).not.toHaveBeenCalled();
      firstClaimListeners[0]();
      firstClaimListeners[0]();
      expect(firstReload).toHaveBeenCalledTimes(1);
    });

    it('defers an old tab takeover reload while that tab has a dialog open', async () => {
      const dom = createDomHost();
      const documentHost = globalThis.document as unknown as {
        querySelector: (selector: string) => unknown;
      };
      let dialogOpen = true;
      documentHost.querySelector = vi.fn((selector: string) =>
        selector === '[role="dialog"]' && dialogOpen ? {} : null
      );

      initPwaUpdater(() => vi.fn(async () => {}));
      const listeners: Array<() => void> = [];
      const reload = vi.fn();
      attachControllerChangeReloadGuard(
        {
          controller: { state: 'activated' },
          addEventListener: (_event: 'controllerchange', fn: () => void) => {
            listeners.push(fn);
          },
        },
        reload
      );

      listeners[0]();
      expect(reload).not.toHaveBeenCalled();
      expect(dom.reload).not.toHaveBeenCalled();

      dialogOpen = false;
      await vi.waitFor(() => expect(reload).toHaveBeenCalledTimes(1));
      listeners[0]();
      expect(reload).toHaveBeenCalledTimes(1);
    });

    it('applies at most one swap when two presses race the same waiting update', async () => {
      const updateSpy = vi.fn(async () => {});
      initPwaUpdater(() => updateSpy);

      const [first, second] = await Promise.all([
        applyPwaUpdateNow({ fetchImpl: manifestFetch() }),
        applyPwaUpdateNow({ fetchImpl: manifestFetch() }),
      ]);

      expect([first, second].filter(Boolean)).toHaveLength(1);
      expect(updateSpy).toHaveBeenCalledTimes(1);
      expect(getPwaUpdateState().applying).toBe(true);
    });

    it('falls back to SKIP_WAITING when only a waiting worker is known, and reports false otherwise', async () => {
      const { registration } = createRegistration();
      const postMessage = vi.fn();
      registration.waiting = { postMessage };

      initPwaUpdater((options) => {
        options?.onRegisteredSW?.(
          './sw.js',
          registration as unknown as ServiceWorkerRegistration
        );
        // A registration without a reload handle leaves the waiting-worker path in charge.
        return undefined as unknown as (reloadPage?: boolean) => Promise<void>;
      });

      expect(await applyPwaUpdateNow({ fetchImpl: manifestFetch() })).toBe(true);
      expect(postMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' });

      resetPwaUpdateManagerForTests();
      initPwaUpdater(() => {
        throw new Error('no service worker here');
      });
      expect(await applyPwaUpdateNow({ fetchImpl: manifestFetch() })).toBe(false);
      expect(getPwaUpdateState().applying).toBe(false);
    });

    it('clears applying when the swap trigger rejects', async () => {
      initPwaUpdater(() => async () => {
        throw new Error('activation failed');
      });

      expect(await applyPwaUpdateNow({ fetchImpl: manifestFetch() })).toBe(false);
      expect(getPwaUpdateState().applying).toBe(false);

      // Moved protection: initPwaUpdater is idempotent for a remount.
      resetPwaUpdateManagerForTests();
      const register = vi.fn(() => vi.fn(async () => {}));
      initPwaUpdater(register);
      initPwaUpdater(register);
      expect(register).toHaveBeenCalledTimes(1);
    });

    it('surfaces an update from the installing worker reaching installed behind a controller', async () => {
      vi.stubGlobal('navigator', {
        serviceWorker: { controller: {}, addEventListener: vi.fn() },
      });
      const { registration, installing, fireUpdateFound, fireStateChange } = createRegistration();

      initPwaUpdater((options) => {
        options?.onRegisteredSW?.(
          './sw.js',
          registration as unknown as ServiceWorkerRegistration
        );
        return vi.fn(async () => {});
      });

      fireUpdateFound();
      installing.state = 'installed';
      fireStateChange();

      expect(getPwaUpdateState().updateAvailable).toBe(true);
      expect(getPwaUpdateState().dismissed).toBe(false);
    });
  });

  describe('banner and modal guard', () => {
    it('detects an open dialog before a forced reload and tolerates a host without a document', async () => {
      expect(hasBlockingModalOpen()).toBe(false);

      const dom = createDomHost();
      expect(hasBlockingModalOpen()).toBe(false);
      const documentHost = globalThis.document as unknown as {
        querySelector: (selector: string) => unknown;
      };
      documentHost.querySelector = vi.fn((selector: string) =>
        selector === '[role="dialog"]' ? {} : null
      );
      expect(hasBlockingModalOpen()).toBe(true);
      expect(dom.reload).not.toHaveBeenCalled();

      // Moved protection: auto policy checks on a visible focus and teardown drops the hook.
      const focusFetch = manifestFetch();
      vi.stubGlobal('fetch', focusFetch);
      const focusRegistration = createRegistration().registration;
      setPwaUpdatePolicy('notify');
      initPwaUpdater((options) => {
        options?.onRegisteredSW?.(
          './sw.js',
          focusRegistration as unknown as ServiceWorkerRegistration
        );
        return vi.fn(async () => {});
      });
      expect(focusRegistration.update).not.toHaveBeenCalled();
      setPwaUpdatePolicy('auto');
      dom.emitWindow('focus');
      await vi.waitFor(() => {
        expect(focusRegistration.update).toHaveBeenCalledTimes(1);
      });
      resetPwaUpdateManagerForTests();
      dom.emitWindow('focus');
      expect(focusRegistration.update).toHaveBeenCalledTimes(1);
    });
  });
});
