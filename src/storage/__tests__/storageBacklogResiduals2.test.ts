// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The leftover hard cases of the storage layer — a sync database that never
 * opens or is blocked by another tab, a saved sync folder whose permission probe throws, a delta file
 * that is too large, and the device probes that answer "no" when a browser hides a feature.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Row D6 of `workorder-coverage-repo-sweep-2`. Every case drives a public reader in
 * `localSyncFolderHandles` or `deviceCapabilityDetector` and asserts the honest answer for a hostile
 * browser, using a hand-built `indexedDB` factory only where fake-indexeddb cannot fail on demand.
 */

import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  readBrowserFeatureSignals,
  readBrowserHardwareSignals,
  probeWebpEncodeSupport,
} from '../deviceCapabilityDetector';
import {
  clearSyncCheckpointFromIdb,
  getExportedSyncCounter,
  getPersistedBackupSyncStatus,
  parseDeltaFileJson,
  parseDeltaFileTextAsync,
  pushBackupPayloadToSyncFolder,
  resumePersistedDirectorySyncIfGranted,
  saveSyncCheckpointToIdb,
  setBackupSyncHandleForTest,
  syncWithPickedDirectory,
  withSyncIdb,
  type SyncDirectoryHandleLike,
} from '../localSyncFolderHandles';
import {
  clearOpfsPruneSyncWarning,
  inspectOpfsNamespaces,
  isVersionError,
  readOpfsPruneSyncWarning,
} from '../opfsNamespaceAndCanary';
import { registerIndexedDbOpfsDumper } from '../storageProbes';
import { scopeStorageKey } from '../storageNamespace';

vi.mock('../crashLogger', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../crashLogger')>();
  return { ...actual, logDiagnosticEvent: vi.fn(), emitAsyncErrorToast: vi.fn() };
});

const { logDiagnosticEvent } = await import('../crashLogger');
const logMock = vi.mocked(logDiagnosticEvent);

interface FakeOpenRequest {
  result?: unknown;
  error?: unknown;
  onsuccess?: (() => void) | null;
  onerror?: (() => void) | null;
  onupgradeneeded?: (() => void) | null;
  onblocked?: (() => void) | null;
}

function installFakeIndexedDb(
  open: (name: string, version: number) => FakeOpenRequest
): void {
  vi.stubGlobal('indexedDB', { open });
}

const checkpoint = {
  taskId: 'directory_sync',
  folderName: 'Farm Sync',
  phase: 'scanning_peers' as const,
  peerFilesRead: 0,
  incomingOpsQueued: 0,
  updatedAtIso: '2026-12-11T00:00:00.000Z',
};

function handle(over: Partial<SyncDirectoryHandleLike> = {}): SyncDirectoryHandleLike {
  return {
    kind: 'directory',
    name: 'Farm Sync',
    async queryPermission() {
      return 'granted';
    },
    async *entries() {
      // Empty folder: nothing to read.
    },
    async getFileHandle() {
      throw new Error('write refused');
    },
    ...over,
  };
}

beforeEach(() => {
  logMock.mockClear();
  setBackupSyncHandleForTest(null);
  registerIndexedDbOpfsDumper(null);
  localStorage.clear();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  registerIndexedDbOpfsDumper(null);
  setBackupSyncHandleForTest(null);
});

describe('the sync database refuses to hang', () => {
  it('gives up on an open that never answers and still resolves the caller', async () => {
    vi.useFakeTimers();
    installFakeIndexedDb(() => ({}));
    const pending = saveSyncCheckpointToIdb(checkpoint);
    await vi.advanceTimersByTimeAsync(7000);
    await expect(pending).resolves.toBeUndefined();
    expect(logMock).toHaveBeenCalledWith(
      expect.objectContaining({ message: expect.stringMatching(/timed out after 7000ms/) })
    );
  });

  it('records a blocked upgrade and still writes once the request finally succeeds', async () => {
    const close = vi.fn();
    const request: FakeOpenRequest = {};
    installFakeIndexedDb(() => request);
    const pending = saveSyncCheckpointToIdb(checkpoint);
    request.onblocked?.();
    expect(logMock).toHaveBeenCalledWith(
      expect.objectContaining({ message: expect.stringMatching(/blocked by another tab/) })
    );
    request.result = { close, objectStoreNames: { contains: () => true } };
    request.onsuccess?.();
    await expect(pending).resolves.toBeUndefined();
  });

  it('closes a connection that arrives after the timeout already answered', async () => {
    vi.useFakeTimers();
    const close = vi.fn();
    const request: FakeOpenRequest = {};
    installFakeIndexedDb(() => request);
    const rejection = expect(withSyncIdb(async () => 'unreachable')).rejects.toThrow(
      /open timeout/
    );
    await vi.advanceTimersByTimeAsync(7000);
    await rejection;
    request.result = { close };
    request.onsuccess?.();
    expect(close).toHaveBeenCalledTimes(1);
  });

  it('creates the four stores on a fresh database', async () => {
    const created: string[] = [];
    const request: FakeOpenRequest = {};
    installFakeIndexedDb(() => request);
    const pending = saveSyncCheckpointToIdb(checkpoint);
    request.result = {
      close: vi.fn(),
      objectStoreNames: { contains: () => false },
      createObjectStore: (name: string) => {
        created.push(name);
      },
    };
    request.onupgradeneeded?.();
    request.onsuccess?.();
    await expect(pending).resolves.toBeUndefined();
    expect(created).toEqual(['sync_outbox', 'sync_conflicts', 'sync_handles', 'sync_checkpoints']);
  });

  it('dumps and rejects when the schema upgrade throws', async () => {
    const dump = vi.fn();
    registerIndexedDbOpfsDumper(dump);
    const request: FakeOpenRequest = {};
    installFakeIndexedDb(() => request);
    const pending = withSyncIdb(async () => 'unreachable');
    request.result = {
      objectStoreNames: { contains: () => false },
      createObjectStore: () => {
        throw new Error('schema refused');
      },
    };
    request.onupgradeneeded?.();
    await expect(pending).rejects.toThrow(/schema refused/);
    expect(dump).toHaveBeenCalledWith(expect.any(String), expect.stringMatching(/upgrade failed/));
  });

  it('dumps on a VersionError and rejects with the request error', async () => {
    const dump = vi.fn();
    registerIndexedDbOpfsDumper(dump);
    const request: FakeOpenRequest = { error: { name: 'VersionError', message: 'newer version' } };
    installFakeIndexedDb(() => request);
    const pending = withSyncIdb(async () => 'unreachable');
    request.onerror?.();
    await expect(pending).rejects.toBeTruthy();
    expect(dump).toHaveBeenCalledWith(expect.any(String), 'Sync outbox IndexedDB VersionError');
  });

  it('propagates a synchronous open failure instead of leaving the caller hanging', async () => {
    installFakeIndexedDb(() => {
      throw new Error('open exploded');
    });
    await expect(withSyncIdb(async () => 1)).rejects.toThrow(/open exploded/);
  });

  it('does nothing when the browser has no IndexedDB at all', async () => {
    vi.stubGlobal('indexedDB', undefined);
    await expect(saveSyncCheckpointToIdb(checkpoint)).resolves.toBeUndefined();
    await expect(clearSyncCheckpointFromIdb('directory_sync')).resolves.toBeUndefined();
  });
});

describe('the delta reader refuses what it cannot apply', () => {
  it('refuses a payload without an operations list', () => {
    expect(() => parseDeltaFileJson(JSON.stringify({ format: 'other' }))).toThrow(
      /not a valid Pedigree delta log/
    );
  });

  it('ignores an unreadable exported-counter map', () => {
    localStorage.setItem(scopeStorageKey('pedigree.syncExportedCounters.v1'), '{not json');
    expect(getExportedSyncCounter('dev-a')).toBe(0);
    localStorage.setItem(scopeStorageKey('pedigree.syncExportedCounters.v1'), '[1,2]');
    expect(getExportedSyncCounter('dev-a')).toBe(0);
    localStorage.setItem(
      scopeStorageKey('pedigree.syncExportedCounters.v1'),
      JSON.stringify({ 'dev-a': 'nine', 'dev-b': 4 })
    );
    expect(getExportedSyncCounter('dev-a')).toBe(0);
    expect(getExportedSyncCounter('dev-b')).toBe(4);
  });
});

describe('the persisted sync folder answers honestly', () => {
  it('ignores a corrupted stored folder record', async () => {
    localStorage.setItem(scopeStorageKey('pedigree.backupSyncMeta.v1'), '{broken');
    setBackupSyncHandleForTest(null);
    const status = await getPersistedBackupSyncStatus();
    expect(status.configured).toBe(false);
    expect(status.folderName).toBeNull();
  });

  it('reports a configured folder from a remembered handle while the picker is missing', async () => {
    localStorage.setItem(
      scopeStorageKey('pedigree.backupSyncMeta.v1'),
      JSON.stringify({
        folderName: 'Old Folder',
        configuredAtIso: '2026-12-01T00:00:00.000Z',
        lastPushError: 'stale',
      })
    );
    setBackupSyncHandleForTest(
      handle({
        async queryPermission() {
          throw new Error('probe refused');
        },
      })
    );
    const status = await getPersistedBackupSyncStatus();
    expect(status.supported).toBe(true);
    expect(status.configured).toBe(true);
    expect(status.folderName).toBe('Old Folder');
    expect(status.permissionState).toBe('prompt');
    expect(status.lastPushError).toBe('stale');
  });

  it('declines a background push while the permission probe throws', async () => {
    localStorage.setItem(
      scopeStorageKey('pedigree.backupSyncMeta.v1'),
      JSON.stringify({ folderName: 'Farm', configuredAtIso: '2026-12-01T00:00:00.000Z' })
    );
    setBackupSyncHandleForTest(
      handle({
        async queryPermission() {
          throw new Error('probe refused');
        },
      })
    );
    const result = await pushBackupPayloadToSyncFolder('backup.json', '{}');
    expect(result).toEqual({ ok: false, skippedReason: 'permission_required' });
    const meta = JSON.parse(localStorage.getItem(scopeStorageKey('pedigree.backupSyncMeta.v1')) || '{}') as {
      lastPushError?: string;
    };
    expect(meta.lastPushError).toMatch(/re-authorization/);
  });

  it('reports a folder that has never been connected', async () => {
    localStorage.clear();
    setBackupSyncHandleForTest(null);
    const status = await getPersistedBackupSyncStatus();
    expect(status.supported).toBe(false);
    expect(status.permissionState).toBe('unsupported');
    expect(status.configured).toBe(false);
  });

  it('refuses a foreground folder sync when the browser has no picker', async () => {
    await expect(
      syncWithPickedDirectory({
        deviceId: 'dev-a',
        localOperations: [],
        masterBackupJson: '{}',
      })
    ).rejects.toThrow(/Folder Sync API is not supported/);
  });

  it('resumes nothing when no folder was saved, and stops at a prompt', async () => {
    setBackupSyncHandleForTest(null);
    await expect(
      resumePersistedDirectorySyncIfGranted({
        deviceId: 'dev-a',
        localOperations: [],
        masterBackupJson: '{}',
      })
    ).resolves.toEqual({ resumed: false, reason: 'no_handle' });

    setBackupSyncHandleForTest(
      handle({
        async queryPermission() {
          return 'prompt';
        },
      })
    );
    await expect(
      resumePersistedDirectorySyncIfGranted({
        deviceId: 'dev-a',
        localOperations: [],
        masterBackupJson: '{}',
      })
    ).resolves.toEqual({ resumed: false, reason: 'permission_required', folderName: 'Farm Sync' });
  });

  it('refuses a folder handle that cannot write files', async () => {
    setBackupSyncHandleForTest(
      handle({
        async getFileHandle() {
          throw new Error('Selected sync folder handle does not support writing files.');
        },
      })
    );
    await expect(
      resumePersistedDirectorySyncIfGranted({
        deviceId: 'dev-a',
        localOperations: [],
        masterBackupJson: '{}',
      })
    ).rejects.toThrow(/does not support writing files/);
  });
});

describe('the OPFS prune warning is read back honestly', () => {
  it('ignores a corrupted or shapeless warning', () => {
    localStorage.setItem(scopeStorageKey('pedigree.opfsPruneWarning.v1'), '{broken');
    expect(readOpfsPruneSyncWarning()).toBeNull();
    localStorage.setItem(
      scopeStorageKey('pedigree.opfsPruneWarning.v1'),
      JSON.stringify({ count: 3 })
    );
    expect(readOpfsPruneSyncWarning()).toBeNull();
  });

  it('defaults an unknown reason and keeps a known one', () => {
    const key = scopeStorageKey('pedigree.opfsPruneWarning.v1');
    localStorage.setItem(
      key,
      JSON.stringify({ lastFileName: 'a.json', reason: 'odd', count: 2 })
    );
    const unknown = readOpfsPruneSyncWarning();
    expect(unknown?.reason).toBe('not_configured');
    expect(unknown?.retained).toBe(false);
    expect(unknown?.count).toBe(2);

    localStorage.setItem(
      key,
      JSON.stringify({ lastFileName: 'b.json', reason: 'permission_required' })
    );
    const known = readOpfsPruneSyncWarning();
    expect(known?.reason).toBe('permission_required');
    expect(known?.retained).toBe(true);
    expect(known?.count).toBe(1);
  });

  it('clears the warning', () => {
    const key = scopeStorageKey('pedigree.opfsPruneWarning.v1');
    localStorage.setItem(key, JSON.stringify({ lastFileName: 'a.json' }));
    clearOpfsPruneSyncWarning();
    expect(localStorage.getItem(key)).toBeNull();
  });

  it('recognises a VersionError by name or by message', () => {
    expect(isVersionError({ name: 'VersionError', message: 'nope' })).toBe(true);
    expect(isVersionError({ name: 'Other', message: 'schema version mismatch' })).toBe(true);
    expect(isVersionError(new Error('quota exceeded'))).toBe(false);
    expect(isVersionError(null)).toBe(false);
  });

  it('reports an unsupported namespace inspection when OPFS is absent', async () => {
    const report = await inspectOpfsNamespaces();
    expect(report.supported).toBe(false);
    expect(report.totalFiles).toBe(0);
    expect(report.namespaces.every((entry) => entry.exists === false)).toBe(true);
  });
});

describe('the device probe answers "no" for a hostile browser', () => {
  it('reports standalone from either the media query or the iOS flag', () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query === '(display-mode: standalone)',
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }));
    expect(readBrowserFeatureSignals().displayModeStandalone).toBe(true);

    vi.stubGlobal('matchMedia', () => {
      throw new Error('media refused');
    });
    Object.defineProperty(navigator, 'standalone', { configurable: true, value: true });
    expect(readBrowserFeatureSignals().displayModeStandalone).toBe(true);
    delete (navigator as Navigator & { standalone?: boolean }).standalone;
  });

  it('reports a native shell from any of the bridge globals', () => {
    (window as unknown as { AndroidBridge?: unknown }).AndroidBridge = {};
    expect(readBrowserFeatureSignals().nativeShell).toBe(true);
    delete (window as unknown as { AndroidBridge?: unknown }).AndroidBridge;

    (window as unknown as { pedigreeNative?: unknown }).pedigreeNative = {};
    expect(readBrowserFeatureSignals().nativeShell).toBe(true);
    delete (window as unknown as { pedigreeNative?: unknown }).pedigreeNative;

    (window as unknown as { webkit?: unknown }).webkit = {
      messageHandlers: { nativeStorage: {} },
    };
    expect(readBrowserFeatureSignals().nativeShell).toBe(true);
    delete (window as unknown as { webkit?: unknown }).webkit;
  });

  it('reads the heap figures when the browser exposes performance.memory', () => {
    const perf = {
      memory: { jsHeapSizeLimit: 2_000_000_000, usedJSHeapSize: 500_000_000 },
    } as unknown as Performance;
    vi.stubGlobal('performance', perf);
    const signals = readBrowserHardwareSignals();
    expect(signals.jsHeapLimitBytes).toBe(2_000_000_000);
    expect(signals.usedHeapBytes).toBe(500_000_000);
  });

  it('falls back to null figures when the screen is missing', () => {
    vi.stubGlobal('screen', undefined);
    const signals = readBrowserHardwareSignals();
    expect(signals.screenWidthPx).toBeNull();
    expect(signals.screenHeightPx).toBeNull();
  });

  it('reports the feature set a restrictive browser leaves out', () => {
    vi.stubGlobal('WebAssembly', undefined);
    vi.stubGlobal('showDirectoryPicker', undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined });
    Object.defineProperty(navigator, 'share', { configurable: true, value: undefined });
    const signals = readBrowserFeatureSignals();
    expect(signals.wasmSupported).toBe(false);
    expect(signals.directoryPickerSupported).toBe(false);
    expect(signals.clipboardWriteSupported).toBe(false);
    expect(signals.webShareFilesSupported).toBe(false);
  });

  it('reads the user-agent brand hints when the browser sends them', () => {
    Object.defineProperty(navigator, 'userAgentData', {
      configurable: true,
      value: { brands: [{ brand: 'Chromium', version: '131' }], platform: 'Android' },
    });
    Object.defineProperty(navigator, 'brave', { configurable: true, value: {} });
    const signals = readBrowserFeatureSignals();
    expect(signals.brandHints).toEqual([{ brand: 'Chromium', version: '131' }]);
    expect(signals.brandPlatform).toBe('Android');
    expect(signals.braveHint).toBe(true);
    delete (navigator as Navigator & { userAgentData?: unknown }).userAgentData;
    delete (navigator as Navigator & { brave?: unknown }).brave;
  });

  it('reports no WebP encoder when the canvas probe throws', () => {
    const canvas = {
      width: 0,
      height: 0,
      toDataURL: () => {
        throw new Error('canvas refused');
      },
      getContext: () => null,
    } as unknown as HTMLCanvasElement;
    vi.spyOn(document, 'createElement').mockReturnValue(canvas);
    expect(probeWebpEncodeSupport()).toBe(false);
  });

});
