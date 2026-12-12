// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: What happens when the device refuses a save. A full phone must not lose the
 * herd: the write clears the throw-away caches once and tries again, and only when that also fails
 * does the keeper get a sentence they can act on. The rest checks a real IndexedDB round-trip.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `src/storage/sqliteIdbPersistence.ts`. The write helper takes both the write and the purge as
 * arguments, so the refusal ladder is driven directly; the round-trip uses `fake-indexeddb/auto`,
 * which lives in devDependencies and never ships.
 */

import 'fake-indexeddb/auto';
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach } from 'vitest';
import type { DiagnosticLogEntry } from '../../domain/supportBundle';
import type { SyncOperation } from '../../domain/syncOutbox';
import {
  emitAsyncErrorToast,
  readEmergencySessionTrace,
  resetAsyncErrorToastsForTests,
  subscribeAsyncErrorToasts,
  writeEmergencySessionTraceSync,
} from '../crashLogStore';
import { useDeviceCapability } from '../deviceCapabilityDetector';
import {
  EncryptedSyncPassphraseError,
  getExportedSyncCounter,
  parseDeltaFileJson,
  parseDeltaFileTextAsync,
  queryDirectoryHandleReadPermission,
  recordExportedSyncOperations,
  selectExportedOperationsToTrim,
} from '../localSyncFolderHandles';
import { encryptTextWithPassphrase } from '../passphraseCrypto';
import { setOpfsRootResolverForTest } from '@engine/storage/opfsStream';
import {
  CANARY_FAILURE_COOLDOWN_MS,
  EXPORT_CANARY_INTERVAL_MS,
  clearOpfsPruneSyncWarning,
  readOpfsPruneSyncWarning,
  shouldRunExportCanary,
  withOpfsNamespaceLock,
} from '../opfsNamespaceAndCanary';
import { scopeStorageKey } from '../storageNamespace';
import { describe, expect, it, vi } from 'vitest';
import {
  executeIdbWriteWithQuotaRecovery,
  idbDelete,
  idbGet,
  idbSet,
  idbSetAtomic,
} from '../sqliteIdbPersistence';

/** The shape the browser throws when the origin is out of room. */
const quotaError = () => {
  const err = new Error('The quota has been exceeded.');
  err.name = 'QuotaExceededError';
  return err;
};

describe('executeIdbWriteWithQuotaRecovery', () => {
  it('writes once and never purges when the device has room', async () => {
    const writeOnce = vi.fn(async () => undefined);
    const purgeCaches = vi.fn(async () => undefined);

    await expect(executeIdbWriteWithQuotaRecovery(writeOnce, purgeCaches)).resolves.toEqual({
      retriedAfterQuotaPurge: false,
    });
    expect(writeOnce).toHaveBeenCalledTimes(1);
    expect(purgeCaches).not.toHaveBeenCalled();
  });

  it('rethrows an ordinary failure without deleting the caches', async () => {
    const failure = new Error('IndexedDB write transaction aborted.');
    const writeOnce = vi.fn(async () => {
      throw failure;
    });
    const purgeCaches = vi.fn(async () => undefined);

    await expect(executeIdbWriteWithQuotaRecovery(writeOnce, purgeCaches)).rejects.toBe(failure);
    expect(purgeCaches).not.toHaveBeenCalled();
  });

  it('clears caches once and saves on the retry when the device was full', async () => {
    let attempts = 0;
    const writeOnce = vi.fn(async () => {
      attempts += 1;
      if (attempts === 1) throw quotaError();
    });
    const purgeCaches = vi.fn(async () => undefined);

    await expect(executeIdbWriteWithQuotaRecovery(writeOnce, purgeCaches)).resolves.toEqual({
      retriedAfterQuotaPurge: true,
    });
    expect(purgeCaches).toHaveBeenCalledTimes(1);
    expect(writeOnce).toHaveBeenCalledTimes(2);
  });

  it('still retries when clearing the caches itself fails', async () => {
    let attempts = 0;
    const writeOnce = vi.fn(async () => {
      attempts += 1;
      if (attempts === 1) throw quotaError();
    });
    const purgeCaches = vi.fn(async () => {
      throw new Error('CacheStorage is not available');
    });

    await expect(executeIdbWriteWithQuotaRecovery(writeOnce, purgeCaches)).resolves.toEqual({
      retriedAfterQuotaPurge: true,
    });
  });

  it('tells the keeper what to do when the device is full even after a purge', async () => {
    const writeOnce = vi.fn(async () => {
      throw quotaError();
    });
    const purgeCaches = vi.fn(async () => undefined);

    // Not the raw DOMException: the sentence names the two things a keeper can do about a full device.
    await expect(executeIdbWriteWithQuotaRecovery(writeOnce, purgeCaches)).rejects.toThrow(
      'Browser storage quota reached (QuotaExceededError). Export a backup and clear older photos or install to Home Screen to elevate storage.'
    );
    expect(purgeCaches).toHaveBeenCalledTimes(1);
  });

  it('keeps an ordinary failure from the retry as it is', async () => {
    let attempts = 0;
    const retryFailure = new Error('IndexedDB connection closed');
    const writeOnce = vi.fn(async () => {
      attempts += 1;
      if (attempts === 1) throw quotaError();
      throw retryFailure;
    });
    const purgeCaches = vi.fn(async () => undefined);

    await expect(executeIdbWriteWithQuotaRecovery(writeOnce, purgeCaches)).rejects.toBe(
      retryFailure
    );
  });
});

describe('the real IndexedDB store', () => {
  it('saves a value, reads it back and forgets it after a delete', async () => {
    await idbSet('tail-residual-key', { animals: 3 });

    await expect(idbGet<{ animals: number }>('tail-residual-key')).resolves.toEqual({ animals: 3 });

    await idbDelete('tail-residual-key');
    await expect(idbGet('tail-residual-key')).resolves.toBeUndefined();
  });

  it('does nothing when asked to write an empty batch', async () => {
    await expect(idbSetAtomic([])).resolves.toBeUndefined();
    await expect(idbGet('never-written')).resolves.toBeUndefined();
  });
});

/**
 * The device tier is read from live browser globals, so the stub writes the same properties the
 * detector reads: `navigator.deviceMemory`, `navigator.hardwareConcurrency`, `navigator.userAgent`,
 * `navigator.maxTouchPoints` and `performance.memory`. Probed first: 1 GB / 2 cores / 256 MB heap
 * classifies as Tier 1, 2 GB as Tier 2, 8 GB on a desktop user agent as Tier 5.
 */
const OLD_PHONE = {
  userAgent:
    'Mozilla/5.0 (Linux; Android 9; SM-G960F) AppleWebKit/537.36 Chrome/78.0 Mobile Safari/537.36',
  deviceMemory: 1,
  hardwareConcurrency: 2,
  maxTouchPoints: 5,
};
const SMALL_PHONE = { deviceMemory: 2, hardwareConcurrency: 4, maxTouchPoints: 5 };
const DESKTOP = {
  userAgent: 'Mozilla/5.0 (X11; Linux x86_64) Chrome/120.0.0.0 Safari/537.36',
  deviceMemory: 8,
  hardwareConcurrency: 8,
  maxTouchPoints: 0,
};

function stubNavigator(patch: Record<string, unknown>): void {
  for (const [key, value] of Object.entries(patch)) {
    Object.defineProperty(navigator, key, { value, configurable: true });
  }
}

function stubHeapLimit(limitBytes: number): void {
  Object.defineProperty(performance, 'memory', {
    value: {
      jsHeapSizeLimit: limitBytes,
      totalJSHeapSize: limitBytes / 2,
      usedJSHeapSize: limitBytes / 4,
    },
    configurable: true,
  });
}

function stubDevice(
  patch: Record<string, unknown>,
  heapBytes = 256 * 1024 * 1024
): void {
  stubNavigator(patch);
  stubHeapLimit(heapBytes);
}

const HOME_KEY = 'pedigree.deviceCapability.homeDismissed.v1';
const SETTINGS_KEY = 'pedigree.deviceCapability.settingsDismissed.v1';

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  document.documentElement.className = '';
});

describe('useDeviceCapability dismissal rules', () => {
  it('will not close either notice on a phone below the minimum', () => {
    stubDevice(OLD_PHONE);
    const { result } = renderHook(() => useDeviceCapability());

    expect(result.current.assessment.tier).toBe(1);
    expect(result.current.canCloseOnHome).toBe(false);
    expect(result.current.canCloseInSettings).toBe(false);

    act(() => {
      result.current.dismissOnHome();
      result.current.dismissInSettings();
    });

    expect(result.current.homeVisible).toBe(true);
    expect(result.current.settingsVisible).toBe(true);
    expect(window.localStorage.getItem(HOME_KEY)).toBeNull();
    expect(window.localStorage.getItem(SETTINGS_KEY)).toBeNull();
  });

  it('lets a survival-mode phone hide the Home notice but keeps Settings permanent', () => {
    stubDevice(SMALL_PHONE);
    const first = renderHook(() => useDeviceCapability());
    expect(first.result.current.assessment.tier).toBe(2);

    act(() => first.result.current.dismissOnHome());
    expect(first.result.current.homeVisible).toBe(false);
    expect(window.localStorage.getItem(HOME_KEY)).toBe('1');
    first.unmount();

    // The dismissal is per device, so it survives a reload.
    const second = renderHook(() => useDeviceCapability());
    expect(second.result.current.homeVisible).toBe(false);

    // Even with the stored flag, a tier that may not close Settings shows it.
    window.localStorage.setItem(SETTINGS_KEY, '1');
    const third = renderHook(() => useDeviceCapability());
    expect(third.result.current.settingsVisible).toBe(true);
    act(() => third.result.current.dismissInSettings());
    expect(third.result.current.settingsVisible).toBe(true);
  });

  it('lets a desktop close both notices and reopen them', () => {
    stubDevice(DESKTOP, 4 * 1024 * 1024 * 1024);
    const { result } = renderHook(() => useDeviceCapability());
    expect(result.current.assessment.tier).toBe(5);

    act(() => {
      result.current.dismissOnHome();
      result.current.dismissInSettings();
    });
    expect(result.current.homeVisible).toBe(false);
    expect(result.current.settingsVisible).toBe(false);

    act(() => {
      result.current.reopenOnHome();
      result.current.reopenInSettings();
    });
    expect(result.current.homeVisible).toBe(true);
    expect(result.current.settingsVisible).toBe(true);
    expect(window.localStorage.getItem(HOME_KEY)).toBeNull();
  });

  it('marks a weak device as low power and clears the mark on a strong one', () => {
    stubDevice(OLD_PHONE);
    const weak = renderHook(() => useDeviceCapability());
    expect(document.documentElement.classList.contains('pedigree-low-power')).toBe(true);
    weak.unmount();
    expect(document.documentElement.classList.contains('pedigree-low-power')).toBe(false);

    stubDevice(DESKTOP, 4 * 1024 * 1024 * 1024);
    renderHook(() => useDeviceCapability());
    expect(document.documentElement.classList.contains('pedigree-low-power')).toBe(false);
  });

  it('re-reads the device when asked to refresh', () => {
    stubDevice(SMALL_PHONE);
    const { result } = renderHook(() => useDeviceCapability());
    expect(result.current.assessment.tier).toBe(2);

    stubDevice(DESKTOP, 4 * 1024 * 1024 * 1024);
    act(() => result.current.refreshDetection());

    expect(result.current.assessment.tier).toBe(5);
    expect(result.current.canCloseInSettings).toBe(true);
  });
});

/** One local sync edit, shaped like the ones the outbox writes. */
const deltaOp = (counter: number, deviceId = 'device-a'): SyncOperation => ({
  op_id: `${deviceId}-${counter}`,
  entity_type: 'animal',
  entity_uuid: 'animal-1',
  device_id: deviceId,
  timestamp: '2026-12-01T00:00:00.000Z',
  logical_counter: counter,
  field_name: 'weightGrams',
  new_value: counter,
});

describe('parseDeltaFileJson guards', () => {
  it('refuses a file that carries no operations instead of replaying nothing', () => {
    expect(() => parseDeltaFileJson('{"format":"pedigree-backup-v1"}')).toThrow(
      'Selected file is not a valid Pedigree delta log.'
    );
    expect(() => parseDeltaFileJson('"just a string"')).toThrow(
      'Selected file is not a valid Pedigree delta log.'
    );
  });

  it('refuses an empty delta file before it parses one', () => {
    expect(() => parseDeltaFileJson('')).toThrow('is empty (0 bytes)');
  });

  it('refuses a delta over the operation ceiling and names both counts', () => {
    const tooMany = {
      operations: Array.from({ length: 100_001 }, (_, index) => deltaOp(index + 1)),
    };
    expect(() => parseDeltaFileJson(JSON.stringify(tooMany))).toThrow(
      'Delta log contains 100,001 operations, exceeding the 100,000 operation safety limit.'
    );
  });

  it('keeps the operations that fit the sync schema and drops the rest', () => {
    const parsed = parseDeltaFileJson(
      JSON.stringify([deltaOp(1), { op_id: 'broken', entity_type: 'not-a-sync-type' }])
    );
    expect(parsed.map((op) => op.op_id)).toEqual(['device-a-1']);
  });
});

describe('encrypted sync delta files', () => {
  const encryptedDelta = async (ops: SyncOperation[]): Promise<string> =>
    JSON.stringify(
      await encryptTextWithPassphrase(
        JSON.stringify({
          format: 'pedigree-delta-v1',
          device_id: 'device-a',
          exported_at: '2026-12-01T00:00:00.000Z',
          operations: ops,
        }),
        'correct-horse',
        { payloadKind: 'delta_log' }
      )
    );

  it('asks for the passphrase instead of reading an encrypted file as garbage', async () => {
    const text = await encryptedDelta([deltaOp(1)]);
    const missing = await parseDeltaFileTextAsync(text).catch((error: unknown) => error);
    expect(missing).toBeInstanceOf(EncryptedSyncPassphraseError);
    expect((missing as EncryptedSyncPassphraseError).code).toBe('PASSPHRASE_REQUIRED');

    const wrong = await parseDeltaFileTextAsync(text, 'wrong-passphrase').catch(
      (error: unknown) => error
    );
    expect(wrong).toBeInstanceOf(EncryptedSyncPassphraseError);
    expect((wrong as EncryptedSyncPassphraseError).code).toBe('PASSPHRASE_INCORRECT');
  });

  it('unlocks the same operations with the right passphrase', async () => {
    const text = await encryptedDelta([deltaOp(1), deltaOp(2)]);
    const unlocked = await parseDeltaFileTextAsync(text, 'correct-horse');
    expect(unlocked.wasEncrypted).toBe(true);
    expect(unlocked.operations.map((op) => op.op_id)).toEqual(['device-a-1', 'device-a-2']);
  });
});

describe('directory handle read permission', () => {
  it('answers denied for no handle, prompt when the browser cannot say, and granted otherwise', async () => {
    await expect(queryDirectoryHandleReadPermission(null)).resolves.toBe('denied');

    const broken = {
      queryPermission: async () => {
        throw new Error('Permission query blocked');
      },
    };
    // A query that throws is a browser that will not answer, so the app asks the keeper to re-grant.
    await expect(queryDirectoryHandleReadPermission(broken)).resolves.toBe('prompt');

    await expect(
      queryDirectoryHandleReadPermission({ queryPermission: async () => 'granted' })
    ).resolves.toBe('granted');
  });
});

describe('exported sync counters and outbox trim', () => {
  it('remembers the highest counter a written delta carried and ignores malformed edits', () => {
    window.localStorage.clear();
    recordExportedSyncOperations([
      deltaOp(2),
      deltaOp(5),
      { ...deltaOp(9), logical_counter: Number.NaN },
    ]);

    expect(getExportedSyncCounter('device-a')).toBe(5);
    expect(getExportedSyncCounter('device-b')).toBe(0);
  });

  it('drops only already-exported local edits and keeps peer or newer ones', () => {
    const existing = [deltaOp(1), deltaOp(2), deltaOp(4), deltaOp(1, 'peer-device')];
    const trimmed = selectExportedOperationsToTrim({
      existing,
      overflow: 3,
      localDeviceId: 'device-a',
      exportedUpTo: 2,
    });
    expect(trimmed.map((op) => op.op_id)).toEqual(['device-a-1', 'device-a-2']);

    expect(
      selectExportedOperationsToTrim({
        existing,
        overflow: 0,
        localDeviceId: 'device-a',
        exportedUpTo: 2,
      })
    ).toEqual([]);
  });
});

/** One diagnostic entry, as the crash logger writes it. */
const diagEntry = (id: string, message = 'Write failed'): DiagnosticLogEntry => ({
  id,
  timestampIso: '2026-12-01T00:00:00.000Z',
  timestampMs: Date.parse('2026-12-01T00:00:00.000Z'),
  sessionId: 'sess-test',
  level: 'error',
  category: 'storage',
  route: 'herd',
  message,
});

/** A sessionStorage stand-in, so the trace survives without touching the real one. */
function memorySessionStore(refuseFirstWrite = false): Pick<
  Storage,
  'getItem' | 'setItem' | 'removeItem'
> {
  const data = new Map<string, string>();
  let refused = false;
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      if (refuseFirstWrite && !refused) {
        refused = true;
        throw new Error('QuotaExceededError');
      }
      data.set(key, value);
    },
    removeItem: (key: string) => {
      data.delete(key);
    },
  };
}

describe('crash-log session trace', () => {
  it('keeps only the last five entries when a session writes more', () => {
    const store = memorySessionStore();
    for (let i = 1; i <= 6; i += 1) {
      expect(writeEmergencySessionTraceSync(diagEntry(`entry-${i}`), store)).toBe(true);
    }
    expect(readEmergencySessionTrace(store).map((entry) => entry.id)).toEqual([
      'entry-2',
      'entry-3',
      'entry-4',
      'entry-5',
      'entry-6',
    ]);
  });

  it('replaces an entry with the same id instead of writing it twice', () => {
    const store = memorySessionStore();
    writeEmergencySessionTraceSync(diagEntry('same', 'First failure'), store);
    writeEmergencySessionTraceSync(diagEntry('same', 'Second failure'), store);

    const trace = readEmergencySessionTrace(store);
    expect(trace).toHaveLength(1);
    expect(trace[0].message).toBe('Second failure');
  });

  it('falls back to one entry when the full trace is refused', () => {
    const store = memorySessionStore(true);
    expect(writeEmergencySessionTraceSync(diagEntry('only'), store)).toBe(true);
    expect(readEmergencySessionTrace(store).map((entry) => entry.id)).toEqual(['only']);
  });

  it('reads an unreadable trace as empty instead of throwing', () => {
    const traceKey = scopeStorageKey('pedigree_emergency_trace_v1');
    const store = memorySessionStore();
    store.setItem(traceKey, 'not json');
    expect(readEmergencySessionTrace(store)).toEqual([]);

    store.setItem(traceKey, '{"not":"an array"}');
    expect(readEmergencySessionTrace(store)).toEqual([]);
  });
});

const PRUNE_WARNING_KEY = scopeStorageKey('pedigree.opfsPruneWarning.v1');
const CANARY_RUN_KEY = scopeStorageKey('pedigree.opfsCanaryLastRunMs.v1');
const CANARY_FAIL_KEY = scopeStorageKey('pedigree.opfsCanaryLastFailMs.v1');

describe('OPFS prune warning', () => {
  it('keeps a retained backup warning readable, with the defaults its reason implies', () => {
    window.localStorage.setItem(
      PRUNE_WARNING_KEY,
      JSON.stringify({
        count: 2,
        lastFileName: 'vault-a.json',
        kind: 'manual',
        reason: 'write_failed',
        timestampIso: '2026-12-01T00:00:00.000Z',
        message: 'Two backups could not offload',
      })
    );

    const warning = readOpfsPruneSyncWarning();
    expect(warning?.count).toBe(2);
    expect(warning?.lastFileName).toBe('vault-a.json');
    // A failed folder write keeps the file locally, so the warning defaults to "retained".
    expect(warning?.retained).toBe(true);

    window.localStorage.setItem(
      PRUNE_WARNING_KEY,
      JSON.stringify({ lastFileName: 'vault-b.json', reason: 'unsupported' })
    );
    const unsupported = readOpfsPruneSyncWarning();
    expect(unsupported?.reason).toBe('unsupported');
    expect(unsupported?.retained).toBe(false);
    expect(unsupported?.count).toBe(1);
  });

  it('reads a warning without a file name, or unreadable text, as no warning', () => {
    window.localStorage.setItem(PRUNE_WARNING_KEY, JSON.stringify({ count: 3 }));
    expect(readOpfsPruneSyncWarning()).toBeNull();

    window.localStorage.setItem(PRUNE_WARNING_KEY, 'not json');
    expect(readOpfsPruneSyncWarning()).toBeNull();
  });

  it('clears the warning once the keeper has seen it', () => {
    window.localStorage.setItem(
      PRUNE_WARNING_KEY,
      JSON.stringify({ lastFileName: 'vault-a.json', reason: 'not_configured' })
    );
    clearOpfsPruneSyncWarning();
    expect(readOpfsPruneSyncWarning()).toBeNull();
  });
});

describe('OPFS namespace lock queue', () => {
  it('runs the next task even after the previous one rejected', async () => {
    const first = withOpfsNamespaceLock('backups', async () => {
      throw new Error('first task failed');
    });
    await expect(first).rejects.toThrow('first task failed');

    const second = withOpfsNamespaceLock('backups', async () => 'second task ran');
    await expect(second).resolves.toBe('second task ran');
  });
});

describe('OPFS export canary schedule', () => {
  afterEach(() => {
    setOpfsRootResolverForTest(null);
    window.localStorage.clear();
  });

  it('never runs where OPFS is unavailable', () => {
    expect(shouldRunExportCanary()).toBe(false);
  });

  it('runs once a half day has passed and backs off for an hour after a failure', () => {
    // A resolver that answers null keeps the check honest without a real file system.
    setOpfsRootResolverForTest(async () => null);
    const now = Date.parse('2026-12-01T12:00:00.000Z');

    expect(shouldRunExportCanary(now)).toBe(true);

    // A stored timestamp that is not a number cannot date the last run, so the canary may run.
    window.localStorage.setItem(CANARY_RUN_KEY, 'yesterday');
    expect(shouldRunExportCanary(now)).toBe(true);
    window.localStorage.setItem(CANARY_RUN_KEY, '0');
    expect(shouldRunExportCanary(now)).toBe(true);

    window.localStorage.setItem(CANARY_RUN_KEY, String(now - EXPORT_CANARY_INTERVAL_MS / 2));
    expect(shouldRunExportCanary(now)).toBe(false);

    window.localStorage.setItem(CANARY_RUN_KEY, String(now - EXPORT_CANARY_INTERVAL_MS));
    expect(shouldRunExportCanary(now)).toBe(true);

    window.localStorage.setItem(CANARY_FAIL_KEY, String(now - CANARY_FAILURE_COOLDOWN_MS / 2));
    expect(shouldRunExportCanary(now)).toBe(false);

    window.localStorage.setItem(CANARY_FAIL_KEY, String(now - CANARY_FAILURE_COOLDOWN_MS));
    expect(shouldRunExportCanary(now)).toBe(true);
  });

  it('waits while the page is in the background', () => {
    setOpfsRootResolverForTest(async () => null);
    const visibility = Object.getOwnPropertyDescriptor(Document.prototype, 'visibilityState');
    Object.defineProperty(document, 'visibilityState', {
      value: 'hidden',
      configurable: true,
    });
    try {
      expect(shouldRunExportCanary()).toBe(false);
    } finally {
      if (visibility) {
        Object.defineProperty(Document.prototype, 'visibilityState', visibility);
      } else {
        Object.defineProperty(document, 'visibilityState', {
          value: 'visible',
          configurable: true,
        });
      }
    }
  });
});

describe('async error toast subscribers', () => {
  it('keeps delivering when one subscriber throws and stops after unsubscribe', () => {
    resetAsyncErrorToastsForTests();
    const good = vi.fn();
    const unsubscribeThrower = subscribeAsyncErrorToasts(() => {
      throw new Error('subscriber broke');
    });
    const unsubscribeGood = subscribeAsyncErrorToasts(good);

    expect(() =>
      emitAsyncErrorToast({
        title: 'Sync failed',
        detail: 'The outbox write was refused',
        severity: 'error',
      })
    ).not.toThrow();
    expect(good).toHaveBeenCalled();

    const callsBefore = good.mock.calls.length;
    unsubscribeThrower();
    unsubscribeGood();
    emitAsyncErrorToast({
      title: 'Second failure',
      detail: 'Another outbox write was refused',
      severity: 'error',
    });
    expect(good.mock.calls.length).toBe(callsBefore);
    resetAsyncErrorToastsForTests();
  });
});
