// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves the storage guard actually protects a keeper's herd: the clock
 * warning fires on a real server-date skew, offline mode is what stops a network action, the
 * rolling backups are written, listed, read back and pruned, and the quota preflight blocks a
 * heavy diagnostic action before it runs out of room.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Storage protection suite (`src/storage/__tests__/storageProtection.test.ts`).
 *
 * Exercises `recordServerDateHeaderSkew`, the adjusted clock helpers, `probeNetworkConnectivity`
 * against a stubbed `fetch`, `setManualOfflineMode` / `getConnectivitySnapshot`,
 * `isIosBrowser` / `isStandalonePwa`, `requestPersistentStorage` / `checkStorageStatus` with and
 * without a native bridge, the rolling IndexedDB backup lifecycle (`fake-indexeddb`, plus the
 * unavailable and throwing factories), and `verifyStorageQuotaForDiagnosticAction`. No browser
 * storage is touched: IndexedDB is `fake-indexeddb` and the storage manager is a plain object.
 */

import 'fake-indexeddb/auto';
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import {
  CLOCK_DRIFT_WARNING_THRESHOLD_MS,
  checkStorageStatus,
  configureStorageProtectionBridge,
  deleteRollingSnapshotBackup,
  formatClockSkewHuman,
  getAdjustedNowIsoUtc,
  getAdjustedNowMs,
  getConnectivitySnapshot,
  getEffectiveOnlineStatus,
  getRecordedClockSkewMs,
  isAndroidBrowser,
  isIosBrowser,
  isStandalonePwa,
  listRollingSnapshotBackups,
  loadRollingSnapshotBackup,
  probeNetworkConnectivity,
  recordServerDateHeaderSkew,
  requestPersistentStorage,
  resetConnectivityStateForTests,
  useConnectivityStatus,
  useOnlineStatus,
  usePWAInstall,
  saveRollingSnapshotBackup,
  setManualOfflineMode,
} from '../storageProtection';
import { verifyStorageQuotaForDiagnosticAction } from '../../app/ports/storageProtection';
import type { WorkspaceSnapshot } from '../../domain/models';

const ROLLING_DB = 'pedigree_rolling_backups';

function snapshotWithAnimals(count = 1): WorkspaceSnapshot {
  const animals = Array.from({ length: count }, (_, i) => makeAnimal(`a${i + 1}`));
  return makeEmptySnapshot({ animals });
}

async function deleteRollingDb(): Promise<void> {
  await new Promise<void>((resolve) => {
    const req = indexedDB.deleteDatabase(ROLLING_DB);
    req.onsuccess = () => resolve();
    req.onerror = () => resolve();
    req.onblocked = () => resolve();
  });
}

function setNavigatorOnline(online: boolean): void {
  Object.defineProperty(window.navigator, 'onLine', { configurable: true, get: () => online });
}

function setNavigatorUserAgent(userAgent: string): void {
  Object.defineProperty(window.navigator, 'userAgent', {
    configurable: true,
    get: () => userAgent,
  });
}

function setNavigatorMacTouchPoints(maxTouchPoints = 0): void {
  Object.defineProperty(window.navigator, 'maxTouchPoints', {
    configurable: true,
    get: () => maxTouchPoints,
  });
}

function installStorageManager(manager: unknown): void {
  Object.defineProperty(window.navigator, 'storage', {
    configurable: true,
    value: manager,
  });
}

function clearStorageManager(): void {
  Object.defineProperty(window.navigator, 'storage', {
    configurable: true,
    value: undefined,
  });
}

beforeEach(async () => {
  resetConnectivityStateForTests();
  configureStorageProtectionBridge(null);
  clearStorageManager();
  setNavigatorOnline(true);
  setNavigatorUserAgent('Mozilla/5.0 (X11; Linux x86_64) kgx');
  await deleteRollingDb();
});

afterEach(() => {
  resetConnectivityStateForTests();
  configureStorageProtectionBridge(null);
  clearStorageManager();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('clock skew', () => {
  it('ignores a missing or unparseable server date header', () => {
    expect(recordServerDateHeaderSkew(null)).toBeNull();
    expect(recordServerDateHeaderSkew(undefined)).toBeNull();
    expect(recordServerDateHeaderSkew('not a date')).toBeNull();
    expect(recordServerDateHeaderSkew('Thu, 01 Jan 1970 00:00:00 GMT')).toBeNull();
    expect(getRecordedClockSkewMs()).toBeNull();
  });

  it('records the skew and shifts the adjusted clock forward without storing a stale reading', () => {
    const localNow = Date.parse('2026-12-02T12:00:00.000Z');
    const skew = recordServerDateHeaderSkew('Wed, 02 Dec 2026 12:02:00 GMT', localNow);

    expect(skew).toBe(120_000);
    expect(getRecordedClockSkewMs()).toBe(120_000);
    expect(window.localStorage.getItem('pedigree_clock_skew_ms_v1')).toBeNull();

    const adjusted = getAdjustedNowMs();
    expect(Math.abs(adjusted - (Date.now() + 120_000))).toBeLessThan(2_000);
    expect(Number.isNaN(Date.parse(getAdjustedNowIsoUtc()))).toBe(false);
  });

  it('marks a skew past the threshold as a drift warning and a smaller one as safe', () => {
    const localNow = Date.parse('2026-12-02T12:00:00.000Z');
    recordServerDateHeaderSkew('Wed, 02 Dec 2026 12:01:00 GMT', localNow);
    expect(getConnectivitySnapshot().clockDriftWarning).toBe(false);

    recordServerDateHeaderSkew('Wed, 02 Dec 2026 12:05:00 GMT', localNow);
    expect(getConnectivitySnapshot().clockDriftWarning).toBe(true);
    expect(CLOCK_DRIFT_WARNING_THRESHOLD_MS).toBe(300_000);
  });

  it('does not trust a persisted skew after a reload', async () => {
    window.localStorage.setItem('pedigree_clock_skew_ms_v1', '1560000');
    vi.resetModules();
    const fresh = await import('../storageProtection');
    try {
      expect(fresh.getRecordedClockSkewMs()).toBeNull();
    } finally {
      fresh.resetConnectivityStateForTests();
      window.localStorage.removeItem('pedigree_clock_skew_ms_v1');
    }
  });

  it('formats a skew for the banner', () => {
    expect(formatClockSkewHuman(null)).toBe('0 minutes');
    expect(formatClockSkewHuman(undefined)).toBe('0 minutes');
    expect(formatClockSkewHuman(Number.NaN)).toBe('0 minutes');
    expect(formatClockSkewHuman(-30_000)).toBe('1 minute ahead');
    expect(formatClockSkewHuman(120_000)).toBe('2 minutes off');
    expect(formatClockSkewHuman(-5 * 60_000)).toBe('5 minutes ahead');
    expect(formatClockSkewHuman(150 * 60_000)).toBe('2.5 hours off');
    expect(formatClockSkewHuman(120 * 60_000)).toBe('2 hours off');
  });
});

describe('manual offline mode and connectivity snapshot', () => {
  it('starts online and reports why', () => {
    const snap = getConnectivitySnapshot();
    expect(snap.isEffectivelyOnline).toBe(true);
    expect(snap.reason).toBe('online');
    expect(getEffectiveOnlineStatus()).toBe(true);
  });

  it('holds every network action when manual offline is on, and persists the flag', () => {
    setManualOfflineMode(true);
    const snap = getConnectivitySnapshot();
    expect(snap.manualOffline).toBe(true);
    expect(snap.isEffectivelyOnline).toBe(false);
    expect(snap.reason).toBe('manual_offline');
    expect(snap.probeDetail).toContain('Manual App Offline Mode');
    expect(window.localStorage.getItem('pedigree_manual_offline_v1')).toBe('true');

    setManualOfflineMode(false);
    expect(getEffectiveOnlineStatus()).toBe(true);
    expect(window.localStorage.getItem('pedigree_manual_offline_v1')).toBe('false');
  });

  it('reports navigator_offline when the browser says it has no network', () => {
    setNavigatorOnline(false);
    const snap = getConnectivitySnapshot();
    expect(snap.navigatorOnline).toBe(false);
    expect(snap.reason).toBe('navigator_offline');
    expect(snap.isEffectivelyOnline).toBe(false);
  });

  it('NETWORK-GAIN-LOSS-1: clears the active manual-offline notice when the switch turns off without a probe', () => {
    setManualOfflineMode(true);
    expect(getConnectivitySnapshot().probeDetail).toContain('Manual App Offline Mode active');
    setManualOfflineMode(false);
    expect(getConnectivitySnapshot().probeDetail).toBe('');
    expect(getConnectivitySnapshot().probeStatus).toBe('idle');
  });

  it('clears an unreachable probe state when offline mode is turned back off', async () => {
    const fetchImpl = vi.fn(async () => {
      throw new Error('network down');
    });
    await probeNetworkConnectivity({ fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(getConnectivitySnapshot().probeStatus).toBe('unreachable');

    setManualOfflineMode(true);
    setManualOfflineMode(false);
    expect(getConnectivitySnapshot().probeStatus).toBe('idle');
  });
});

describe('probeNetworkConnectivity', () => {
  const okResponse = (body: unknown, headers: Record<string, string> = {}) => ({
    ok: true,
    status: 200,
    headers: { get: (name: string) => headers[name.toLowerCase()] ?? null },
    json: async () => body,
  });

  it('skips the probe entirely in manual offline mode', async () => {
    setManualOfflineMode(true);
    const fetchImpl = vi.fn();
    const snap = await probeNetworkConnectivity({ fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(snap.probeStatus).toBe('idle');
    expect(snap.probeDetail).toContain('Skipped probe');
  });

  it('reports unreachable without a request when the browser is offline', async () => {
    setNavigatorOnline(false);
    const fetchImpl = vi.fn();
    const snap = await probeNetworkConnectivity({ fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(snap.probeStatus).toBe('unreachable');
    expect(snap.lastProbeAtIso).not.toBeNull();
  });

  it('reaches a JSON manifest, records the server date and caches busts the URL', async () => {
    const fetchImpl = vi.fn(async () =>
      okResponse(
        { version: '1' },
        { 'content-type': 'application/json', date: 'Wed, 02 Dec 2026 12:02:00 GMT' }
      )
    );
    const snap = await probeNetworkConnectivity({
      fetchImpl: fetchImpl as unknown as typeof fetch,
      probeUrl: './version.json?x=1',
    });

    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const [url] = fetchImpl.mock.calls[0] as unknown as [string];
    expect(url.startsWith('./version.json?x=1&_probe=')).toBe(true);
    expect(snap.probeStatus).toBe('reachable');
    expect(snap.probeDetail).toBe('Live app manifest reachable.');
    expect(getRecordedClockSkewMs()).not.toBeNull();
  });

  it('asks the app base for version.json from a deep route (NETWORK-GAIN-LOSS-1-R)', async () => {
    const originalPath = window.location.pathname;
    vi.stubEnv('BASE_URL', '/A3-5/');
    window.history.replaceState({}, '', '/A3-5/herd/');
    try {
      const fetchImpl = vi.fn(async (input: RequestInfo | URL) => {
        const resolved = new URL(String(input), window.location.href);
        if (resolved.pathname === '/A3-5/version.json') {
          return okResponse(
            { appVersion: '0.1.0-alpha.3' },
            { 'content-type': 'application/json' }
          );
        }
        return {
          ok: false,
          status: 404,
          headers: { get: () => 'text/html' },
          json: async () => {
            throw new SyntaxError('Unexpected token <');
          },
        };
      });
      const snap = await probeNetworkConnectivity({
        fetchImpl: fetchImpl as unknown as typeof fetch,
      });

      const [url] = fetchImpl.mock.calls[0] as unknown as [string];
      expect(url.startsWith('/A3-5/version.json?')).toBe(true);
      expect(snap.probeStatus).toBe('reachable');
      expect(snap.reason).toBe('online');
    } finally {
      window.history.replaceState({}, '', originalPath);
      vi.unstubAllEnvs();
    }
  });

  it('treats a non-JSON content type as a captive portal', async () => {
    const fetchImpl = vi.fn(async () => okResponse({}, { 'content-type': 'text/html' }));
    const snap = await probeNetworkConnectivity({ fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(snap.probeStatus).toBe('unreachable');
    expect(snap.probeDetail).toContain('captive portal');
  });

  it('treats an HTTP error as unreachable', async () => {
    const fetchImpl = vi.fn(async () => ({
      ok: false,
      status: 503,
      headers: { get: () => null },
      json: async () => ({}),
    }));
    const snap = await probeNetworkConnectivity({ fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(snap.probeStatus).toBe('unreachable');
    expect(snap.probeDetail).toContain('HTTP 503');
  });

  it('does not record clock skew from a 503 or a captive HTML probe response (NETWORK-GAIN-LOSS-1-X)', async () => {
    const skewed = new Date(Date.now() + 2 * 60 * 60_000).toUTCString();
    const errorFetch = vi.fn(async () => ({
      ok: false,
      status: 503,
      headers: {
        get: (name: string) => (name.toLowerCase() === 'date' ? skewed : null),
      },
      json: async () => ({}),
    }));
    const errorSnap = await probeNetworkConnectivity({
      fetchImpl: errorFetch as unknown as typeof fetch,
    });
    expect(errorSnap.probeStatus).toBe('unreachable');
    expect(getRecordedClockSkewMs()).toBeNull();

    const captiveFetch = vi.fn(async () =>
      okResponse({}, { 'content-type': 'text/html', date: skewed })
    );
    const captiveSnap = await probeNetworkConnectivity({
      fetchImpl: captiveFetch as unknown as typeof fetch,
    });
    expect(captiveSnap.probeStatus).toBe('unreachable');
    expect(getRecordedClockSkewMs()).toBeNull();
  });

  it('names a timeout as a timeout', async () => {
    const fetchImpl = vi.fn(async () => {
      const err = new Error('aborted');
      err.name = 'AbortError';
      throw err;
    });
    const snap = await probeNetworkConnectivity({
      fetchImpl: fetchImpl as unknown as typeof fetch,
      timeoutMs: 900,
    });
    expect(snap.probeStatus).toBe('unreachable');
    expect(snap.probeDetail).toContain('timed out after 900ms');
  });

  it('names a network throw as a dead zone', async () => {
    const fetchImpl = vi.fn(async () => {
      throw new TypeError('Failed to fetch');
    });
    const snap = await probeNetworkConnectivity({ fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(snap.probeStatus).toBe('unreachable');
    expect(snap.probeDetail).toContain('holding edits locally');
  });

  it('reports unreachable when the Fetch API itself is missing', async () => {
    vi.stubGlobal('fetch', undefined);
    try {
      const snap = await probeNetworkConnectivity();
      expect(snap.probeStatus).toBe('unreachable');
      expect(snap.probeDetail).toContain('Fetch API unavailable');
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe('install state detection', () => {
  it('detects an iPhone user agent but not a Windows Phone pretending with MSStream', () => {
    setNavigatorUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)');
    expect(isIosBrowser()).toBe(true);

    (window as unknown as { MSStream?: unknown }).MSStream = {};
    expect(isIosBrowser()).toBe(false);
    delete (window as unknown as { MSStream?: unknown }).MSStream;
  });

  it('detects iPadOS reporting a Macintosh desktop user agent with touch points', () => {
    setNavigatorUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605.1.15');
    setNavigatorMacTouchPoints(5);
    expect(isIosBrowser()).toBe(true);
    setNavigatorMacTouchPoints(0);
    expect(isIosBrowser()).toBe(false);
  });

  it('detects an Android browser but not WebViews or in-app browsers', () => {
    setNavigatorUserAgent(
      'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'
    );
    expect(isAndroidBrowser()).toBe(true);

    setNavigatorUserAgent(
      'Mozilla/5.0 (Linux; Android 14; Pixel 8; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36'
    );
    expect(isAndroidBrowser()).toBe(false);

    setNavigatorUserAgent(
      'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36 FBAN/FB4A'
    );
    expect(isAndroidBrowser()).toBe(false);

    setNavigatorUserAgent('Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36');
    expect(isAndroidBrowser()).toBe(false);
  });

  it('reads the legacy standalone flag and the display-mode query', () => {
    expect(isStandalonePwa()).toBe(false);

    Object.defineProperty(window.navigator, 'standalone', { configurable: true, value: true });
    expect(isStandalonePwa()).toBe(true);
    Object.defineProperty(window.navigator, 'standalone', { configurable: true, value: false });

    const matchMedia = vi.fn((query: string) => ({
      matches: query === '(display-mode: standalone)',
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
    Object.defineProperty(window, 'matchMedia', { configurable: true, value: matchMedia });
    expect(isStandalonePwa()).toBe(true);

    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: () => {
        throw new Error('unsupported');
      },
    });
    expect(isStandalonePwa()).toBe(false);
  });
});

describe('storage status', () => {
  it('reports unsupported when there is no storage manager', async () => {
    const status = await checkStorageStatus();
    expect(status.supported).toBe(false);
    expect(status.persisted).toBe(false);
    expect(status.percentUsed).toBe(0);

    const requested = await requestPersistentStorage();
    expect(requested.supported).toBe(false);
  });

  it('reports usage and quota from the storage manager', async () => {
    installStorageManager({
      persisted: async () => true,
      estimate: async () => ({ usage: 2_550, quota: 10_000 }),
    });

    const status = await checkStorageStatus();
    expect(status.supported).toBe(true);
    expect(status.persisted).toBe(true);
    expect(status.usageBytes).toBe(2_550);
    expect(status.quotaBytes).toBe(10_000);
    expect(status.percentUsed).toBe(25.5);
  });

  it('asks for persistence when it is not yet granted', async () => {
    const persist = vi.fn(async () => true);
    installStorageManager({
      persisted: async () => false,
      persist,
      estimate: async () => ({ usage: 0, quota: 0 }),
    });

    const status = await requestPersistentStorage();
    expect(persist).toHaveBeenCalledTimes(1);
    expect(status.persisted).toBe(true);
    expect(status.percentUsed).toBe(0);

    const checked = await checkStorageStatus();
    expect(checked.persisted).toBe(false);
  });

  it('survives a throwing manager and a missing estimate', async () => {
    installStorageManager({
      persisted: async () => {
        throw new Error('denied');
      },
      persist: async () => {
        throw new Error('denied');
      },
      estimate: async () => {
        throw new Error('denied');
      },
    });

    const status = await requestPersistentStorage();
    expect(status.persisted).toBe(false);
    expect(status.usageBytes).toBe(0);
    expect(status.quotaBytes).toBe(0);
  });

  it('reports the native container from the configured bridge', async () => {
    const containerInfo = {
      platform: 'android',
      isNative: true,
      appVersion: '1.0.0',
      buildNumber: '7',
    };
    installStorageManager({
      persisted: async () => true,
      estimate: async () => ({ usage: 1, quota: 4 }),
    });
    configureStorageProtectionBridge({
      getCapabilities: () => ({ hasNativeBridge: true }),
      getContainerInfo: async () => containerInfo,
    } as unknown as Parameters<typeof configureStorageProtectionBridge>[0]);

    const status = await checkStorageStatus();
    expect(status.isNativeWrapper).toBe(true);
    expect(status.nativeContainerInfo).toEqual(containerInfo);
    expect(status.percentUsed).toBe(25);
  });
});

describe('rolling snapshot backups', () => {
  it('writes, lists, loads and deletes a backup', async () => {
    const snapshot = snapshotWithAnimals(2);
    await saveRollingSnapshotBackup(snapshot, { dehydratePhotos: false });

    const list = await listRollingSnapshotBackups();
    expect(list).toHaveLength(1);
    expect(list[0].animalCount).toBe(2);
    expect(list[0].speciesCount).toBe(snapshot.speciesProfiles.length);
    expect(list[0].byteSize).toBeGreaterThan(512);

    const loaded = await loadRollingSnapshotBackup(list[0].key);
    expect(loaded).not.toBeNull();
    expect(loaded?.animals).toHaveLength(2);
    expect(loaded?.settings).toBeDefined();

    expect(await deleteRollingSnapshotBackup(list[0].key)).toBe(true);
    expect(await loadRollingSnapshotBackup(list[0].key)).toBeNull();
    expect(await listRollingSnapshotBackups()).toHaveLength(0);
  });

  it('skips an empty workspace unless the caller allows it', async () => {
    await saveRollingSnapshotBackup(makeEmptySnapshot());
    expect(await listRollingSnapshotBackups()).toHaveLength(0);

    await saveRollingSnapshotBackup(makeEmptySnapshot(), { allowEmpty: true });
    const list = await listRollingSnapshotBackups();
    expect(list).toHaveLength(1);
    expect(list[0].animalCount).toBe(0);
  });

  it('keeps a rolling backup for real records even when no animal exists yet', async () => {
    const memoOnly = makeEmptySnapshot({
      speciesProfiles: [
        { ...makeEmptySnapshot().speciesProfiles[0], memoText: 'Spring weigh-in notes' },
      ],
    });

    await saveRollingSnapshotBackup(memoOnly, { dehydratePhotos: false });

    const list = await listRollingSnapshotBackups();
    expect(list).toHaveLength(1);
    expect(list[0].animalCount).toBe(0);
  });

  it('prunes older backups down to the requested cap, newest first', async () => {
    const nowSpy = vi.spyOn(Date, 'now');
    for (let i = 0; i < 3; i++) {
      nowSpy.mockReturnValue(Date.UTC(2026, 11, 2, 12, 0, i));
      await saveRollingSnapshotBackup(snapshotWithAnimals(i + 1), {
        maxRollingBackups: 1,
        dehydratePhotos: false,
      });
    }

    const list = await listRollingSnapshotBackups();
    expect(list).toHaveLength(1);
    expect(list[0].animalCount).toBe(3);
    expect(list[0].savedAtIso).toBe('2026-12-02T12:00:02.000Z');
  });

  it('dehydrates photo payloads when asked and keeps them when not', async () => {
    const photo = {
      id: 'p1',
      species: 'Rabbit',
      animalId: 'a1',
      isPrimary: true,
      sortOrder: 0,
      caption: '',
      originalFileName: 'a.jpg',
      mimeType: 'image/jpeg',
      width: 10,
      height: 10,
      originalBytes: 4,
      storedBytes: 4,
      thumbnailDataUrl: 'data:image/jpeg;base64,AAAA',
      dataUrl: 'data:image/jpeg;base64,BBBB',
      createdAt: '2026-12-02T00:00:00.000Z',
      updatedAt: '2026-12-02T00:00:00.000Z',
    };
    const snapshot = makeEmptySnapshot({ animals: [makeAnimal('a1')], animalPhotos: [photo] });

    await saveRollingSnapshotBackup(snapshot, { dehydratePhotos: false });
    let list = await listRollingSnapshotBackups();
    let loaded = await loadRollingSnapshotBackup(list[0].key);
    expect(loaded?.animalPhotos[0].dataUrl).toBe(photo.dataUrl);

    await deleteRollingSnapshotBackup(list[0].key);
    await saveRollingSnapshotBackup(snapshot, { dehydratePhotos: true });
    list = await listRollingSnapshotBackups();
    loaded = await loadRollingSnapshotBackup(list[0].key);
    expect(loaded?.animalPhotos[0].dataUrl).toBe('');
    expect(list[0].photoCount).toBe(1);
  });

  it('answers absent and unavailable instead of throwing', async () => {
    expect(await loadRollingSnapshotBackup('missing')).toBeNull();
    expect(await deleteRollingSnapshotBackup('missing')).toBe(true);

    const originalIdb = globalThis.indexedDB;
    Object.defineProperty(globalThis, 'indexedDB', { configurable: true, value: undefined });
    try {
      await expect(saveRollingSnapshotBackup(snapshotWithAnimals())).resolves.toBe(false);
      expect(await listRollingSnapshotBackups()).toEqual([]);
      expect(await loadRollingSnapshotBackup('any')).toBeNull();
      expect(await deleteRollingSnapshotBackup('any')).toBe(false);
    } finally {
      Object.defineProperty(globalThis, 'indexedDB', { configurable: true, value: originalIdb });
    }
  });

  it('swallows a factory that throws on open for every reader and writer', async () => {
    const originalIdb = globalThis.indexedDB;
    Object.defineProperty(globalThis, 'indexedDB', {
      configurable: true,
      value: {
        open: () => {
          throw new Error('open exploded');
        },
      },
    });
    try {
      await expect(saveRollingSnapshotBackup(snapshotWithAnimals())).resolves.toBe(false);
      expect(await listRollingSnapshotBackups()).toEqual([]);
      expect(await loadRollingSnapshotBackup('any')).toBeNull();
      expect(await deleteRollingSnapshotBackup('any')).toBe(false);
    } finally {
      Object.defineProperty(globalThis, 'indexedDB', { configurable: true, value: originalIdb });
    }
  });

  it('gives up on a rolling store that never answers and reports no backups', async () => {
    vi.useFakeTimers();
    const originalIdb = globalThis.indexedDB;
    Object.defineProperty(globalThis, 'indexedDB', {
      configurable: true,
      value: { open: () => ({}) },
    });
    try {
      const pending = listRollingSnapshotBackups();
      const guard = expect(pending).resolves.toEqual([]);
      await vi.advanceTimersByTimeAsync(7001);
      await guard;
    } finally {
      vi.useRealTimers();
      Object.defineProperty(globalThis, 'indexedDB', { configurable: true, value: originalIdb });
    }
  });

  it('answers no backups when the rolling store reports an open error', async () => {
    const originalIdb = globalThis.indexedDB;
    let request: { onerror?: () => void } = {};
    Object.defineProperty(globalThis, 'indexedDB', {
      configurable: true,
      value: {
        open: () => {
          request = {};
          return request;
        },
      },
    });
    try {
      const pending = listRollingSnapshotBackups();
      // The reader attaches its handlers synchronously inside the open request's executor.
      request.onerror?.();
      await expect(pending).resolves.toEqual([]);
    } finally {
      Object.defineProperty(globalThis, 'indexedDB', { configurable: true, value: originalIdb });
    }
  });
});

describe('verifyStorageQuotaForDiagnosticAction', () => {
  it('passes a small action on a roomy device', async () => {
    installStorageManager({
      persisted: async () => true,
      estimate: async () => ({ usage: 1_000, quota: 100_000_000 }),
    });

    const result = await verifyStorageQuotaForDiagnosticAction({
      operation: 'support_bundle_zip',
      operationLabel: 'Support bundle ZIP',
      estimatedRequiredBytes: 5_000,
    });

    expect(result.statusSnapshot.supported).toBe(true);
    expect(result.level).toBe('ok');
    expect(result.headline.length).toBeGreaterThan(0);
  });

  it('refuses a large action that cannot fit the remaining quota', async () => {
    installStorageManager({
      persisted: async () => true,
      estimate: async () => ({ usage: 9_999_000, quota: 10_000_000 }),
    });

    const result = await verifyStorageQuotaForDiagnosticAction({
      operation: 'support_bundle_zip',
      operationLabel: 'Support bundle ZIP',
      estimatedRequiredBytes: 50_000_000,
    });

    expect(result.level).not.toBe('ok');
    expect(result.detail.length).toBeGreaterThan(0);
  });
});

describe('connectivity hooks', () => {
  it('re-renders with the new state when manual offline is toggled', () => {
    const { result } = renderHook(() => useConnectivityStatus());
    expect(result.current.isEffectivelyOnline).toBe(true);

    act(() => result.current.setManualOffline(true));
    expect(result.current.manualOffline).toBe(true);
    expect(result.current.isEffectivelyOnline).toBe(false);

    act(() => result.current.setManualOffline(false));
    expect(result.current.isEffectivelyOnline).toBe(true);
  });

  it('probes through the hook and clears an unreachable probe on the browser online event', async () => {
    setNavigatorOnline(false);
    const { result } = renderHook(() => useConnectivityStatus());

    await act(async () => {
      await result.current.probeNow({ timeoutMs: 600 });
    });
    expect(result.current.probeStatus).toBe('unreachable');

    setNavigatorOnline(true);
    act(() => {
      window.dispatchEvent(new Event('online'));
    });
    expect(result.current.probeStatus).toBe('idle');
  });

  it('follows a manual offline change made in another tab (NETWORK-GAIN-LOSS-1-V)', () => {
    const postMessage = vi.fn();
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: { controller: { postMessage } },
    });
    try {
      const { result } = renderHook(() => useConnectivityStatus());
      expect(result.current.manualOffline).toBe(false);
      expect(result.current.isEffectivelyOnline).toBe(true);

      act(() => {
        window.dispatchEvent(
          new StorageEvent('storage', {
            key: 'pedigree_manual_offline_v1',
            oldValue: 'false',
            newValue: 'true',
          })
        );
      });
      expect(result.current.manualOffline).toBe(true);
      expect(result.current.isEffectivelyOnline).toBe(false);
      expect(getConnectivitySnapshot().reason).toBe('manual_offline');
      expect(postMessage).toHaveBeenCalledWith({ type: 'OFFLINE', on: true });

      act(() => {
        window.dispatchEvent(
          new StorageEvent('storage', {
            key: 'pedigree_manual_offline_v1',
            oldValue: 'true',
            newValue: 'false',
          })
        );
      });
      expect(result.current.manualOffline).toBe(false);
      expect(result.current.isEffectivelyOnline).toBe(true);
      expect(postMessage).toHaveBeenLastCalledWith({ type: 'OFFLINE', on: false });
    } finally {
      Reflect.deleteProperty(navigator, 'serviceWorker');
    }
  });

  it('ignores a storage event for a different key (NETWORK-GAIN-LOSS-1-V)', () => {
    const { result } = renderHook(() => useConnectivityStatus());
    act(() => {
      window.dispatchEvent(
        new StorageEvent('storage', {
          key: 'some_other_key',
          oldValue: 'false',
          newValue: 'true',
        })
      );
    });
    expect(result.current.manualOffline).toBe(false);
    expect(result.current.isEffectivelyOnline).toBe(true);
  });

  it('exposes the effective online flag on its own', () => {
    const { result } = renderHook(() => useOnlineStatus());
    expect(result.current).toBe(true);

    act(() => setManualOfflineMode(true));
    expect(result.current).toBe(false);
  });
});

describe('usePWAInstall', () => {
  it('starts unavailable and resolves an accepted prompt', async () => {
    const prompt = vi.fn(async () => undefined);
    const userChoice = Promise.resolve({ outcome: 'accepted' as const, platform: 'web' });
    const { result } = renderHook(() => usePWAInstall());
    expect(result.current.canPromptInstall).toBe(false);
    expect(await result.current.promptInstall()).toBe('unavailable');

    act(() => {
      const event = Object.assign(new Event('beforeinstallprompt'), { prompt, userChoice });
      window.dispatchEvent(event);
    });

    expect(result.current.canPromptInstall).toBe(true);
    await act(async () => {
      expect(await result.current.promptInstall()).toBe('accepted');
    });
    expect(prompt).toHaveBeenCalledTimes(1);
    expect(result.current.isInstalled).toBe(true);
    expect(result.current.canPromptInstall).toBe(false);
  });

  it('answers unavailable when the browser rejects the install prompt', async () => {
    const prompt = vi.fn(async () => {
      throw new Error('prompt refused');
    });
    const userChoice = Promise.resolve({ outcome: 'accepted' as const, platform: 'web' });
    const { result } = renderHook(() => usePWAInstall());

    act(() => {
      const event = Object.assign(new Event('beforeinstallprompt'), { prompt, userChoice });
      window.dispatchEvent(event);
    });
    await act(async () => {
      expect(await result.current.promptInstall()).toBe('unavailable');
    });
    expect(result.current.isInstalled).toBe(false);
  });

  it('reports a dismissed prompt and clears the deferred event on appinstalled', async () => {
    const prompt = vi.fn(async () => undefined);
    const userChoice = Promise.resolve({ outcome: 'dismissed' as const, platform: 'web' });
    const { result } = renderHook(() => usePWAInstall());

    act(() => {
      const event = Object.assign(new Event('beforeinstallprompt'), { prompt, userChoice });
      window.dispatchEvent(event);
    });
    await act(async () => {
      expect(await result.current.promptInstall()).toBe('dismissed');
    });
    expect(result.current.isInstalled).toBe(false);

    act(() => {
      window.dispatchEvent(new Event('appinstalled'));
    });
    expect(result.current.canPromptInstall).toBe(false);
    expect(result.current.isInstalled).toBe(true);

    // Moved protection: legacy addListener fallback registers and cleans up on unmount.
    const originalMatchMedia = window.matchMedia;
    const legacyAdd = vi.fn();
    const legacyRemove = vi.fn();
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: () => ({
        matches: false,
        media: '(display-mode: standalone)',
        addListener: legacyAdd,
        removeListener: legacyRemove,
      }),
    });
    try {
      const legacy = renderHook(() => usePWAInstall());
      expect(legacyAdd).toHaveBeenCalledTimes(1);
      legacy.unmount();
      expect(legacyRemove).toHaveBeenCalledTimes(1);
    } finally {
      Object.defineProperty(window, 'matchMedia', {
        configurable: true,
        value: originalMatchMedia,
      });
    }
  });
});
