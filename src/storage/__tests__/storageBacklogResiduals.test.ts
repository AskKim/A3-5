// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The storage corner that still had dark arms after the earlier children: the
 * worker client's failure paths, the crash-log store's emergency trace and toast bookkeeping, the
 * delta-file reader and the OPFS canary clock.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Residual coverage for four `src/storage` modules, driven through their public seams only:
 * `offThreadWorkerClient` (worker message/error/timeout/postMessage/idle arms with a fake `Worker`),
 * `crashLogStore` (self-failure reporting, emergency trace, pressure sampling, async toasts),
 * `localSyncFolderHandles` (device id, delta build/read, folder permission probes) and
 * `opfsNamespaceAndCanary` (prune warning, canary scheduling, policy override, VersionError test).
 * No source file is edited and IndexedDB is left absent, which is the branch these arms sit on.
 */

import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DiagnosticLogEntry } from '../crashLogStore';
import { scopeStorageKey } from '../storageNamespace';
import { buildEmptyShellSnapshot } from '../../domain/models';

const logDiagnosticEventMock = vi.hoisted(() => vi.fn());
const emitAsyncErrorToastMock = vi.hoisted(() => vi.fn());
const isOpfsSupportedMock = vi.hoisted(() => vi.fn(() => true));
const markTempOpfsFileActiveMock = vi.hoisted(() => vi.fn());
const pushBackupPayloadToSyncFolderMock = vi.hoisted(() => vi.fn());

vi.mock('../crashLogger', () => ({
  logDiagnosticEvent: logDiagnosticEventMock,
  emitAsyncErrorToast: emitAsyncErrorToastMock,
}));

vi.mock('../localSyncChannels', () => ({
  pushBackupPayloadToSyncFolder: pushBackupPayloadToSyncFolderMock,
}));

vi.mock('../opfsTempStream', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../opfsTempStream')>();
  return { ...actual, isOpfsSupported: isOpfsSupportedMock };
});

vi.mock('@engine/storage/opfsStream', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@engine/storage/opfsStream')>();
  return { ...actual, markTempOpfsFileActive: markTempOpfsFileActiveMock };
});

const archiveStub = vi.hoisted(() => ({
  buildCompleteBackupZipArchive: vi.fn(async () => ({ bytes: new Uint8Array([9]), byteSize: 1 })),
  buildPhotosOnlyZipArchive: vi.fn(async () => ({ bytes: new Uint8Array([8]), byteSize: 1 })),
  parseBackupArchiveInput: vi.fn(() => ({ parsed: true })),
  streamCompleteBackupZipArchive: vi.fn(
    async (_snapshot: unknown, onChunk: (chunk: Uint8Array) => Promise<void>) => {
      await onChunk(new Uint8Array([1, 2]));
      return { photoCount: 1, animalCount: 2, binderCount: 0, totalImageBinaryBytes: 2, skippedPhotoCount: 0 };
    }
  ),
  streamPhotosOnlyZipArchive: vi.fn(
    async (_snapshot: unknown, onChunk: (chunk: Uint8Array) => Promise<void>) => {
      await onChunk(new Uint8Array([3]));
      return { photoCount: 1, animalCount: 0, binderCount: 0, totalImageBinaryBytes: 1, skippedPhotoCount: 0 };
    }
  ),
}));
const supportBundleStub = vi.hoisted(() => ({
  buildSupportBundleZipArchive: vi.fn(async () => ({ bytes: new Uint8Array([7]), byteSize: 1 })),
}));
const registryStub = vi.hoisted(() => {
  const parse = vi.fn(async () => ({ preview: true }));
  return {
    parse,
    getPlatformImporterById: vi.fn(() => ({ parse })),
  };
});
const archiveInspectorStub = vi.hoisted(() => ({
  inspectParsedArchiveBeforeRestorePure: vi.fn(() => ({ inspection: true })),
}));

vi.mock('../../domain/backupArchive', () => archiveStub);
vi.mock('../../domain/supportBundle', () => supportBundleStub);
vi.mock('../../domain/importers/registry', () => ({
  getPlatformImporterById: registryStub.getPlatformImporterById,
}));
vi.mock('../../domain/archiveInspector', () => archiveInspectorStub);

import {
  buildCompleteBackupZipOffThread,
  buildCompleteBackupZipToOpfsTmpOffThread,
  buildImporterWorkerSnapshot,
  buildPhotosOnlyZipOffThread,
  buildPhotosOnlyZipToOpfsTmpOffThread,
  buildSupportBundleZipOffThread,
  inspectBackupArchiveOffThread,
  isArchiveWorkerDisabled,
  parseBackupArchiveOffThread,
  parseExternalImportOffThread,
  resetArchiveWorkerForTests,
  terminateIdleArchiveWorker,
} from '../offThreadWorkerClient';
import {
  clearAllDiagnosticLogs,
  clearEmergencySessionTrace,
  captureMemorySample,
  dismissAsyncErrorToast,
  getDiagnosticConfig,
  listDiagnosticLogs,
  persistEntryToIdb,
  subscribeDiagnosticLogs,
  updateDiagnosticConfig,
  writeRingBufferSync,
  emitAsyncErrorToast,
  getActiveAsyncErrorToasts,
  getCurrentDiagnosticRoute,
  getDiagnosticSummary,
  isMemoryLikeError,
  normalizeStoredDiagnosticEntry,
  readEmergencySessionTrace,
  reportLoggerSelfFailure,
  resetAsyncErrorToastsForTests,
  sanitizeLogString,
  setCurrentDiagnosticRoute,
  setFallbackConsoleError,
  shouldIgnoreConsoleDiagnosticMessage,
  shouldLogPressureSample,
  subscribeAsyncErrorToasts,
  updateSessionHeartbeat,
  writeEmergencySessionTraceSync,
} from '../crashLogStore';
import { markBootStable, resetBootStableForTests } from '../bootLog';
import {
  EncryptedSyncPassphraseError,
  appendSyncOperationsToIdb,
  buildDeltaFilePayload,
  clearSyncCheckpointFromIdb,
  configureBackupSyncFolder,
  deleteNamedDirectoryHandleFromIdb,
  disconnectBackupSyncFolder,
  getExportedSyncCounter,
  getPersistedBackupSyncStatus,
  loadNamedDirectoryHandleFromIdb,
  queueSyncOperations,
  reauthorizeBackupSyncFolder,
  resumePersistedDirectorySyncIfGranted,
  saveNamedDirectoryHandleToIdb,
  saveSyncCheckpointToIdb,
  setBackupSyncHandleForTest,
  getOrCreateLocalDeviceId,
  parseDeltaFileJson,
  parseDeltaFileTextAsync,
  pushBackupPayloadToSyncFolder,
  queryDirectoryHandleReadPermission,
  recordExportedSyncOperations,
  selectExportedOperationsToTrim,
  supportsDirectoryPicker,
  syncWithPickedDirectory,
  withCrossTabLock,
  type SyncDirectoryHandleLike,
} from '../localSyncFolderHandles';
import {
  EXPORT_CANARY_INTERVAL_MS,
  CANARY_FAILURE_COOLDOWN_MS,
  clearOpfsPruneSyncWarning,
  isVersionError,
  readOpfsPruneSyncWarning,
  reportLostOpfsRead,
  resolveEffectiveStoragePolicy,
  runOpfsExportCanary,
  shouldRunExportCanary,
} from '../opfsNamespaceAndCanary';
import type { SyncOperation } from '../../domain/syncOutbox';

function operation(deviceId: string, counter: number): SyncOperation {
  return {
    op_id: `${deviceId}-${counter}`,
    entity_type: 'animal',
    entity_uuid: 'animal-1',
    device_id: deviceId,
    timestamp: new Date(Date.UTC(2026, 11, 1, 0, 0, counter)).toISOString(),
    logical_counter: counter,
    field_name: 'weightGrams',
    new_value: counter,
  };
}

function entry(id: string, overrides: Partial<DiagnosticLogEntry> = {}): DiagnosticLogEntry {
  return {
    id,
    timestampIso: '2026-12-11T00:00:00.000Z',
    timestampMs: Date.parse('2026-12-11T00:00:00.000Z'),
    sessionId: 'sess-test',
    level: 'error',
    category: 'runtime',
    route: '/herd',
    message: `message ${id}`,
    ...overrides,
  };
}

/** Smallest in-memory session store the emergency-trace arms read and write. */
function fakeSessionStore(options: { throwOnSet?: number; throwOnRemove?: boolean } = {}) {
  const map = new Map<string, string>();
  let setCalls = 0;
  const store = {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      setCalls += 1;
      if (options.throwOnSet !== undefined && setCalls <= options.throwOnSet) {
        throw new Error('quota exceeded');
      }
      map.set(key, value);
    },
    removeItem: (key: string) => {
      if (options.throwOnRemove) throw new Error('session storage blocked');
      map.delete(key);
    },
  };
  return { store, map };
}

describe('the archive worker client answers every failure arm', () => {
  class FakeWorker {
    static instances: FakeWorker[] = [];
    onmessage: ((event: { data: unknown }) => void) | null = null;
    onerror: ((event: { message?: string }) => void) | null = null;
    sent: unknown[] = [];
    terminate = vi.fn();

    constructor() {
      FakeWorker.instances.push(this);
    }

    postMessage(payload: unknown): void {
      this.sent.push(payload);
    }
  }

  beforeEach(() => {
    FakeWorker.instances = [];
    resetArchiveWorkerForTests();
    logDiagnosticEventMock.mockClear();
    markTempOpfsFileActiveMock.mockClear();
    vi.stubGlobal('Worker', FakeWorker);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    resetArchiveWorkerForTests();
  });

  it('posts one job and resolves it with the worker result', async () => {
    const pending = buildCompleteBackupZipOffThread(buildEmptyShellSnapshot());
    await vi.waitFor(() => expect(FakeWorker.instances[0]?.sent.length).toBe(1));
    const sent = FakeWorker.instances[0].sent[0] as { id: string; kind: string };
    expect(sent.kind).toBe('buildCompleteBackupZip');

    FakeWorker.instances[0].onmessage?.({
      data: { id: sent.id, ok: true, result: { bytes: new Uint8Array([1, 2]), byteSize: 2 } },
    });

    await expect(pending).resolves.toEqual({ bytes: new Uint8Array([1, 2]), byteSize: 2 });
  });

  it('rejects a job the worker reports as failed', async () => {
    const pending = buildCompleteBackupZipOffThread(buildEmptyShellSnapshot());
    await vi.waitFor(() => expect(FakeWorker.instances[0]?.sent.length).toBe(1));
    const sent = FakeWorker.instances[0].sent[0] as { id: string };

    FakeWorker.instances[0].onmessage?.({
      data: { id: sent.id, ok: false, error: 'zip writer exploded' },
    });

    await expect(pending).rejects.toThrow('zip writer exploded');
  });

  it('keeps a SyntaxError from the worker reply so the restore door can say half a backup', async () => {
    const pending = inspectBackupArchiveOffThread(
      new TextEncoder().encode('{"animals":[{"id":"a1"'),
      'cut-short.json',
      buildEmptyShellSnapshot()
    );
    await vi.waitFor(() => expect(FakeWorker.instances[0]?.sent.length).toBe(1));
    const sent = FakeWorker.instances[0].sent[0] as { id: string };

    FakeWorker.instances[0].onmessage?.({
      data: {
        id: sent.id,
        ok: false,
        error: 'Unexpected end of JSON input',
        errorName: 'SyntaxError',
      },
    });

    await expect(pending).rejects.toBeInstanceOf(SyntaxError);
  });

  it('ignores a message with no id or with an unknown id', async () => {
    const pending = buildCompleteBackupZipOffThread(buildEmptyShellSnapshot());
    await vi.waitFor(() => expect(FakeWorker.instances[0]?.sent.length).toBe(1));
    const worker = FakeWorker.instances[0];

    worker.onmessage?.({ data: { ok: true, result: {} } });
    worker.onmessage?.({ data: { id: 'no-such-job', ok: true, result: {} } });
    expect(worker.terminate).not.toHaveBeenCalled();

    const sent = worker.sent[0] as { id: string };
    worker.onmessage?.({ data: { id: sent.id, ok: true, result: { bytes: new Uint8Array(), byteSize: 0 } } });
    await expect(pending).resolves.toEqual({ bytes: new Uint8Array(), byteSize: 0 });
  });

  it('rejects the job and keeps the worker usable after one runtime error', async () => {
    const pending = buildCompleteBackupZipOffThread(buildEmptyShellSnapshot());
    await vi.waitFor(() => expect(FakeWorker.instances[0]?.sent.length).toBe(1));
    const worker = FakeWorker.instances[0];

    worker.onerror?.({ message: 'worker crashed' });

    await expect(pending).rejects.toThrow('worker crashed');
    expect(isArchiveWorkerDisabled()).toBe(false);
    expect(logDiagnosticEventMock).toHaveBeenCalledWith(
      expect.objectContaining({
        level: 'warn',
        message: expect.stringContaining('resetting worker pool'),
      })
    );
    expect(worker.terminate).toHaveBeenCalled();
  });

  it('disables the worker after three runtime errors and names the fallback', async () => {
    const swallow = (promise: Promise<unknown>) => promise.catch(() => undefined);
    swallow(buildCompleteBackupZipOffThread(buildEmptyShellSnapshot()));
    await vi.waitFor(() => expect(FakeWorker.instances[0]?.sent.length).toBe(1));
    const first = FakeWorker.instances[0];

    first.onerror?.({ message: 'one' });
    swallow(buildCompleteBackupZipOffThread(buildEmptyShellSnapshot()));
    await vi.waitFor(() => expect(FakeWorker.instances.length).toBe(2));
    FakeWorker.instances[1].onerror?.({ message: 'two' });
    swallow(buildCompleteBackupZipOffThread(buildEmptyShellSnapshot()));
    await vi.waitFor(() => expect(FakeWorker.instances.length).toBe(3));
    FakeWorker.instances[2].onerror?.({ message: 'three' });
    await vi.waitFor(() => expect(isArchiveWorkerDisabled()).toBe(true));

    expect(isArchiveWorkerDisabled()).toBe(true);
    expect(logDiagnosticEventMock).toHaveBeenLastCalledWith(
      expect.objectContaining({
        message: expect.stringContaining('switched to main-thread async fallback'),
      })
    );
  });

  it('rejects the pending job when the worker never answers', async () => {
    vi.useFakeTimers();
    const pending = buildCompleteBackupZipOffThread(buildEmptyShellSnapshot());
    const expectation = expect(pending).rejects.toThrow(/timed out in background worker/);
    await vi.advanceTimersByTimeAsync(90_000);
    await expectation;
  });

  it('rejects when postMessage throws and schedules the idle check again', async () => {
    const pending = buildCompleteBackupZipOffThread(buildEmptyShellSnapshot());
    await vi.waitFor(() => expect(FakeWorker.instances[0]?.sent.length).toBe(1));
    const worker = FakeWorker.instances[0];
    vi.spyOn(worker, 'postMessage').mockImplementation(() => {
      throw new Error('structured clone failed');
    });

    const second = buildCompleteBackupZipOffThread(buildEmptyShellSnapshot());

    await expect(second).rejects.toThrow('structured clone failed');
    const sent = worker.sent[0] as { id: string };
    worker.onmessage?.({ data: { id: sent.id, ok: true, result: { bytes: new Uint8Array(), byteSize: 0 } } });
    await expect(pending).resolves.toBeTruthy();
  });

  it('refuses to terminate while a job is pending, and terminates an idle worker', async () => {
    const pending = buildCompleteBackupZipOffThread(buildEmptyShellSnapshot());
    await vi.waitFor(() => expect(FakeWorker.instances[0]?.sent.length).toBe(1));
    const worker = FakeWorker.instances[0];

    expect(terminateIdleArchiveWorker()).toBe(false);

    const sent = worker.sent[0] as { id: string };
    worker.onmessage?.({ data: { id: sent.id, ok: true, result: { bytes: new Uint8Array(), byteSize: 0 } } });
    await pending;

    expect(terminateIdleArchiveWorker()).toBe(true);
    expect(worker.terminate).toHaveBeenCalled();
    expect(terminateIdleArchiveWorker()).toBe(false);
  });

  it('terminates the cached worker when it stays idle for a minute', async () => {
    vi.useFakeTimers();
    const pending = buildCompleteBackupZipOffThread(buildEmptyShellSnapshot());
    await vi.waitFor(() => expect(FakeWorker.instances[0]?.sent.length).toBe(1));
    const worker = FakeWorker.instances[0];
    const sent = worker.sent[0] as { id: string };

    worker.onmessage?.({ data: { id: sent.id, ok: true, result: { bytes: new Uint8Array(), byteSize: 0 } } });
    await pending;

    await vi.advanceTimersByTimeAsync(60_000);
    expect(worker.terminate).toHaveBeenCalledTimes(1);
  });

  it('reuses one worker for two jobs and marks a temp OPFS file active', async () => {
    const pending = buildCompleteBackupZipToOpfsTmpOffThread(buildEmptyShellSnapshot());
    await vi.waitFor(() => expect(FakeWorker.instances[0]?.sent.length).toBe(1));
    const worker = FakeWorker.instances[0];
    const sent = worker.sent[0] as { id: string };

    worker.onmessage?.({
      data: { id: sent.id, ok: true, result: { opfsTempFileName: 'archive-1.zip', byteSize: 3 } },
    });
    await expect(pending).resolves.toMatchObject({ opfsTempFileName: 'archive-1.zip' });
    expect(markTempOpfsFileActiveMock).toHaveBeenCalledWith('archive-1.zip');
    expect(FakeWorker.instances).toHaveLength(1);
  });

  it('strips photo payloads for the importer worker only when photos exist', () => {
    const snapshot = buildEmptyShellSnapshot();
    expect(buildImporterWorkerSnapshot(snapshot)).toBe(snapshot);

    const withPhotos = {
      ...snapshot,
      animalPhotos: [
        {
          id: 'p1',
          animalId: 'a1',
          dataUrl: 'data:image/png;base64,AAA',
          thumbnailDataUrl: 'data:image/png;base64,BBB',
        },
      ],
    } as unknown as typeof snapshot;

    const light = buildImporterWorkerSnapshot(withPhotos);
    expect(light.animalPhotos?.[0].dataUrl).toBe('');
    expect(light.animalPhotos?.[0].thumbnailDataUrl).toBe('');
  });
});

describe('the crash-log store reports its own failures', () => {
  afterEach(() => {
    setFallbackConsoleError(null);
  });

  it('reports one self failure once and includes the error when given', () => {
    const sink = vi.fn();
    setFallbackConsoleError(sink);

    reportLoggerSelfFailure('residual-suite unique failure');
    reportLoggerSelfFailure('residual-suite unique failure');
    reportLoggerSelfFailure('residual-suite unique failure with cause', new Error('cause'));

    expect(sink).toHaveBeenCalledTimes(2);
    expect(sink).toHaveBeenNthCalledWith(1, '[crashLogger] residual-suite unique failure');
    expect(sink).toHaveBeenNthCalledWith(
      2,
      '[crashLogger] residual-suite unique failure with cause',
      expect.objectContaining({ message: 'cause' })
    );
  });

  it('survives a fallback console that throws', () => {
    setFallbackConsoleError(() => {
      throw new Error('console is gone');
    });

    expect(() => reportLoggerSelfFailure('residual-suite throwing console')).not.toThrow();
  });

  it('sanitizes errors, cyclic objects, image data and long strings', () => {
    expect(sanitizeLogString(new Error('boom'), 100)).toBe('Error: boom');

    const cyclic: Record<string, unknown> = {};
    cyclic.self = cyclic;
    expect(sanitizeLogString(cyclic, 100)).toBe('[object Object]');

    const image = `data:image/png;base64,${'A'.repeat(120)}`;
    expect(sanitizeLogString(image, 400)).toBe('[image-data-uri omitted]');

    expect(sanitizeLogString('x'.repeat(20), 5)).toBe('xxxxx… [truncated]');
  });

  it('samples heap and device memory when the host exposes them', () => {
    Object.defineProperty(performance, 'memory', {
      configurable: true,
      value: { usedJSHeapSize: 50, totalJSHeapSize: 80, jsHeapSizeLimit: 200 },
    });
    Object.defineProperty(navigator, 'deviceMemory', { configurable: true, value: 6 });

    const sample = captureMemorySample();

    expect(sample.usedHeapBytes).toBe(50);
    expect(sample.heapPercent).toBe(25);
    expect(sample.deviceMemoryGb).toBe(6);
  });

  it('classifies memory-like errors', () => {
    expect(isMemoryLikeError(new Error('Out of memory'))).toBe(true);
    expect(isMemoryLikeError('QuotaExceededError: no space')).toBe(true);
    expect(isMemoryLikeError('RangeError: maximum call stack')).toBe(true);
    expect(isMemoryLikeError('all good')).toBe(false);
  });

  it('logs a pressure sample on a band change or after the cooldown', () => {
    expect(shouldLogPressureSample('heap-high', 1_000)).toBe(true);
    expect(shouldLogPressureSample('heap-high', 1_500)).toBe(false);
    expect(shouldLogPressureSample('heap-critical', 2_000)).toBe(true);
    expect(shouldLogPressureSample('heap-critical', 2_000 + 10 * 60_000)).toBe(true);
  });

  it('ignores only the Vite socket chatter', () => {
    expect(shouldIgnoreConsoleDiagnosticMessage('[vite] connecting...')).toBe(true);
    expect(shouldIgnoreConsoleDiagnosticMessage('[vite] Failed to connect to WebSocket')).toBe(true);
    expect(shouldIgnoreConsoleDiagnosticMessage('Failed to connect to WebSocket')).toBe(false);
    expect(shouldIgnoreConsoleDiagnosticMessage('[vite] hmr update')).toBe(false);
    expect(shouldIgnoreConsoleDiagnosticMessage('   ')).toBe(false);
  });

  it('drops malformed stored entries and ignored console noise', () => {
    expect(normalizeStoredDiagnosticEntry(null)).toBeNull();
    expect(normalizeStoredDiagnosticEntry({ id: 'x' } as never)).toBeNull();

    const noise = entry('noise', { category: 'console', message: '[vite] connecting...' });
    expect(normalizeStoredDiagnosticEntry(noise)).toBeNull();

    const kept = entry('kept');
    expect(normalizeStoredDiagnosticEntry(kept)).toBe(kept);
  });

  it('reads only well-formed emergency trace entries and tolerates junk', () => {
    const traceKey = scopeStorageKey('pedigree_emergency_trace_v1');
    const valid = entry('trace-1');
    const { store } = fakeSessionStore();
    store.setItem(traceKey, JSON.stringify([valid, { id: 'bad' }]));
    expect(readEmergencySessionTrace(store)).toEqual([valid]);

    const nonArray = fakeSessionStore();
    nonArray.store.setItem(traceKey, JSON.stringify({ not: 'an array' }));
    expect(readEmergencySessionTrace(nonArray.store)).toEqual([]);

    const broken = { getItem: () => { throw new Error('blocked'); } };
    expect(readEmergencySessionTrace(broken)).toEqual([]);
    expect(readEmergencySessionTrace(null)).toEqual([]);
  });

  it('clears the emergency trace and tolerates a blocked store', () => {
    const { store, map } = fakeSessionStore();
    map.set(scopeStorageKey('pedigree_emergency_trace_v1'), 'value');

    clearEmergencySessionTrace(store);
    expect(map.size).toBe(0);

    const blocked = {
      removeItem: () => {
        throw new Error('blocked');
      },
    };
    expect(() => clearEmergencySessionTrace(blocked)).not.toThrow();
    expect(() => clearEmergencySessionTrace(null)).not.toThrow();
  });

  it('writes a trimmed emergency trace, falls back on quota, and gives up cleanly', () => {
    const first = fakeSessionStore();
    expect(writeEmergencySessionTraceSync(entry('trace-a'), first.store)).toBe(true);
    const stored = JSON.parse([...first.map.values()][0]) as DiagnosticLogEntry[];
    expect(stored.at(-1)?.id).toBe('trace-a');

    const quota = fakeSessionStore({ throwOnSet: 1 });
    expect(writeEmergencySessionTraceSync(entry('trace-b'), quota.store)).toBe(true);
    const single = JSON.parse([...quota.map.values()][0]) as DiagnosticLogEntry[];
    expect(single).toHaveLength(1);
    expect(single[0].id).toBe('trace-b');

    const dead = fakeSessionStore({ throwOnSet: 2 });
    expect(writeEmergencySessionTraceSync(entry('trace-c'), dead.store)).toBe(false);
    expect(writeEmergencySessionTraceSync(entry('trace-d'), null)).toBe(false);
  });

  it('remembers the diagnostic route and writes the session heartbeat', () => {
    setCurrentDiagnosticRoute('/journal');
    expect(getCurrentDiagnosticRoute()).toBe('/journal');

    localStorage.clear();
    updateSessionHeartbeat(true);
    const keys = Object.keys(localStorage);
    const heartbeat = keys
      .map((key) => localStorage.getItem(key) || '')
      .find((value) => value.includes('"active":true'));
    expect(heartbeat).toBeTruthy();
    expect(JSON.parse(heartbeat as string)).toMatchObject({ active: true, lastRoute: '/journal' });
  });

  it('summarizes prefetched entries without reading storage', async () => {
    const summary = await getDiagnosticSummary([
      entry('a'),
      entry('b', { level: 'fatal' }),
      entry('c', { category: 'memory', level: 'warn' }),
      entry('d', { level: 'info' as never }),
    ]);

    expect(summary.totalEntries).toBe(4);
    expect(summary.errorCount).toBe(2);
    expect(summary.memoryWarningCount).toBe(1);
    expect(summary.crashCount).toBe(1);
  });

  it('emits one deduplicated toast, auto-dismisses a warning and notifies subscribers', () => {
    vi.useFakeTimers();
    // Post-boot behaviour: a warning dismisses itself only after the workspace has painted.
    markBootStable();
    const seen: number[] = [];
    const unsubscribe = subscribeAsyncErrorToasts((notices) => seen.push(notices.length));
    expect(seen).toEqual([0]);

    const notice = emitAsyncErrorToast({
      title: 'Row C6 toast',
      detail: 'detail',
      severity: 'warning',
    });
    expect(notice).toBeTruthy();
    expect(emitAsyncErrorToast({ title: 'Row C6 toast', detail: 'detail', severity: 'warning' })).toBeNull();
    expect(getActiveAsyncErrorToasts()).toHaveLength(1);

    vi.advanceTimersByTime(9_000);
    expect(getActiveAsyncErrorToasts()).toHaveLength(0);

    const sticky = emitAsyncErrorToast({ title: 'Row C6 sticky', detail: 'x', severity: 'error' });
    expect(sticky?.sticky).toBe(true);
    dismissAsyncErrorToast(sticky?.id as string);
    expect(getActiveAsyncErrorToasts()).toHaveLength(0);
    dismissAsyncErrorToast('never-existed');

    unsubscribe();
    resetAsyncErrorToastsForTests();
    resetBootStableForTests();
    vi.useRealTimers();
  });
});

describe('the local sync core answers the dark guards', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('keeps one device id across calls and falls back when storage is blocked', () => {
    const first = getOrCreateLocalDeviceId();
    expect(first).toMatch(/^dev-[0-9a-f]{8}$/);
    expect(getOrCreateLocalDeviceId()).toBe(first);

    const getItem = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('storage blocked');
    });
    const fallback = getOrCreateLocalDeviceId();
    getItem.mockRestore();

    expect(fallback).toMatch(/^dev-[0-9a-f]{8}$/);
  });

  it('builds a delta for one device and records the counters it carried', () => {
    const payload = buildDeltaFilePayload('dev-a', [operation('dev-a', 3), operation('dev-b', 9)]);

    expect(payload.operations.map((op) => op.device_id)).toEqual(['dev-a']);
    expect(payload.format).toBe('pedigree-delta-v1');
    expect(getExportedSyncCounter('dev-a')).toBe(3);
    expect(getExportedSyncCounter('dev-b')).toBe(0);
  });

  it('records only counters that move forward and ignores broken operations', () => {
    recordExportedSyncOperations([]);
    recordExportedSyncOperations([operation('dev-c', 5), { device_id: 'no-counter' } as never]);
    recordExportedSyncOperations([
      operation('dev-c', 2),
      { ...operation('dev-d', 1), logical_counter: Number.NaN },
    ]);

    expect(getExportedSyncCounter('dev-c')).toBe(5);
    expect(getExportedSyncCounter('dev-d')).toBe(0);
  });

  it('trims only local operations a delta already carried, oldest first', () => {
    const existing = [
      operation('dev-a', 4),
      operation('dev-b', 1),
      operation('dev-a', 1),
      operation('dev-a', 8),
    ];

    expect(selectExportedOperationsToTrim({ existing, overflow: 0, localDeviceId: 'dev-a', exportedUpTo: 9 })).toEqual([]);
    expect(
      selectExportedOperationsToTrim({ existing, overflow: 2, localDeviceId: 'dev-a', exportedUpTo: 4 }).map(
        (op) => op.logical_counter
      )
    ).toEqual([1, 4]);
    expect(
      selectExportedOperationsToTrim({ existing, overflow: 5, localDeviceId: 'dev-a', exportedUpTo: 7 })
    ).toHaveLength(2);
  });

  it('refuses a delta file with no operations list and accepts an empty one', () => {
    expect(() => parseDeltaFileJson('{"operations":"nope"}')).toThrow(/not a valid Pedigree delta log/);
    expect(parseDeltaFileJson('{"format":"pedigree-delta-v1","operations":[]}')).toEqual([]);
  });

  it('reads a plain delta asynchronously without marking it encrypted', async () => {
    const text = JSON.stringify({ format: 'pedigree-delta-v1', operations: [operation('dev-a', 2)] });

    await expect(parseDeltaFileTextAsync(text)).resolves.toMatchObject({ wasEncrypted: false });
  });

  it('answers directory read permission for every probe outcome', async () => {
    expect(await queryDirectoryHandleReadPermission(null)).toBe('denied');

    const granted: SyncDirectoryHandleLike = {
      kind: 'directory',
      name: 'Farm',
      queryPermission: async () => 'granted',
    };
    expect(await queryDirectoryHandleReadPermission(granted)).toBe('granted');

    const unknown: SyncDirectoryHandleLike = {
      kind: 'directory',
      name: 'Farm',
      queryPermission: async () => 'weird' as never,
    };
    expect(await queryDirectoryHandleReadPermission(unknown)).toBe('granted');

    const throwing: SyncDirectoryHandleLike = {
      kind: 'directory',
      name: 'Farm',
      queryPermission: async () => {
        throw new Error('no permission api');
      },
    };
    expect(await queryDirectoryHandleReadPermission(throwing)).toBe('prompt');
  });

  it('reports the directory picker and passes the cross-tab lock through', async () => {
    expect(supportsDirectoryPicker()).toBe(false);

    const win = window as unknown as { showDirectoryPicker?: () => void };
    win.showDirectoryPicker = () => undefined;
    expect(supportsDirectoryPicker()).toBe(true);
    delete win.showDirectoryPicker;

    await expect(withCrossTabLock('c6-lock', async () => 'done')).resolves.toBe('done');
  });
});

describe('the OPFS canary clock and prune warning', () => {
  const pruneKey = scopeStorageKey('pedigree.opfsPruneWarning.v1');

  beforeEach(() => {
    localStorage.clear();
    isOpfsSupportedMock.mockReturnValue(true);
    logDiagnosticEventMock.mockClear();
  });

  afterEach(() => {
    isOpfsSupportedMock.mockReturnValue(true);
  });

  it('reads a stored prune warning with its normalized reason', () => {
    localStorage.setItem(
      pruneKey,
      JSON.stringify({
        count: 2,
        lastFileName: 'vault-1.zip',
        kind: 'manual',
        reason: 'write_failed',
        timestampIso: '2026-12-11T00:00:00.000Z',
        message: 'could not sync',
      })
    );

    expect(readOpfsPruneSyncWarning()).toMatchObject({
      count: 2,
      lastFileName: 'vault-1.zip',
      reason: 'write_failed',
      retained: true,
    });

    localStorage.setItem(pruneKey, JSON.stringify({ lastFileName: 'x.zip', reason: 'mystery' }));
    expect(readOpfsPruneSyncWarning()).toMatchObject({ count: 1, reason: 'not_configured' });

    localStorage.setItem(pruneKey, 'not json');
    expect(readOpfsPruneSyncWarning()).toBeNull();

    clearOpfsPruneSyncWarning();
    expect(readOpfsPruneSyncWarning()).toBeNull();
  });

  it('runs the canary only when OPFS is on, the page is visible and the interval passed', () => {
    expect(shouldRunExportCanary(1_000)).toBe(true);

    isOpfsSupportedMock.mockReturnValue(false);
    expect(shouldRunExportCanary(1_000)).toBe(false);
    isOpfsSupportedMock.mockReturnValue(true);

    const hidden = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    expect(shouldRunExportCanary(1_000)).toBe(false);
    hidden.mockRestore();

    localStorage.setItem(scopeStorageKey('pedigree.opfsCanaryLastFailMs.v1'), '900');
    expect(shouldRunExportCanary(1_000)).toBe(false);

    localStorage.clear();
    localStorage.setItem(scopeStorageKey('pedigree.opfsCanaryLastRunMs.v1'), '500');
    expect(shouldRunExportCanary(500 + EXPORT_CANARY_INTERVAL_MS - 1)).toBe(false);
    expect(shouldRunExportCanary(500 + EXPORT_CANARY_INTERVAL_MS)).toBe(true);
    expect(shouldRunExportCanary(500 + EXPORT_CANARY_INTERVAL_MS + CANARY_FAILURE_COOLDOWN_MS)).toBe(true);
  });

  it('skips the canary when OPFS is absent or the page is hidden', async () => {
    const snapshot = buildEmptyShellSnapshot();

    isOpfsSupportedMock.mockReturnValue(false);
    await expect(runOpfsExportCanary(snapshot)).resolves.toEqual({ ok: true, skipped: true });

    isOpfsSupportedMock.mockReturnValue(true);
    const hidden = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    await expect(runOpfsExportCanary(snapshot)).resolves.toEqual({ ok: true, skipped: true });
    hidden.mockRestore();
  });

  it('recognizes a VersionError by name or message', () => {
    expect(isVersionError({ name: 'VersionError', message: '' })).toBe(true);
    expect(isVersionError(new Error('requested version is lower'))).toBe(true);
    expect(isVersionError(new Error('other'))).toBe(false);
    expect(isVersionError('version')).toBe(false);
  });

  it('merges a policy override over the detected tier policy', () => {
    const base = resolveEffectiveStoragePolicy();
    const merged = resolveEffectiveStoragePolicy({ monthlyCap: 7 });

    expect(merged.monthlyCap).toBe(7);
    expect(merged.preUpgradeCap).toBe(base.preUpgradeCap);
  });

  it('logs a lost OPFS read as a storage error', () => {
    reportLostOpfsRead('vault file vanished', new Error('gone'));

    expect(logDiagnosticEventMock).toHaveBeenCalledWith({
      level: 'error',
      category: 'storage',
      message: 'vault file vanished',
      error: expect.any(Error),
    });
  });
});

describe('the worker client falls back to the main thread for every job kind', () => {
  beforeEach(() => {
    resetArchiveWorkerForTests();
    vi.stubGlobal('Worker', undefined);
    archiveStub.buildCompleteBackupZipArchive.mockClear();
    archiveStub.buildPhotosOnlyZipArchive.mockClear();
    archiveStub.parseBackupArchiveInput.mockClear();
    archiveStub.streamCompleteBackupZipArchive.mockClear();
    archiveStub.streamPhotosOnlyZipArchive.mockClear();
    supportBundleStub.buildSupportBundleZipArchive.mockClear();
    registryStub.getPlatformImporterById.mockClear();
    registryStub.parse.mockClear();
    archiveInspectorStub.inspectParsedArchiveBeforeRestorePure.mockClear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    resetArchiveWorkerForTests();
  });

  it('builds both archive kinds inline when no worker exists', async () => {
    const snapshot = buildEmptyShellSnapshot();

    await expect(buildCompleteBackupZipOffThread(snapshot)).resolves.toMatchObject({ byteSize: 1 });
    await expect(buildPhotosOnlyZipOffThread(snapshot)).resolves.toMatchObject({ byteSize: 1 });

    expect(archiveStub.buildCompleteBackupZipArchive).toHaveBeenCalledWith(snapshot, undefined, undefined);
    expect(archiveStub.buildPhotosOnlyZipArchive).toHaveBeenCalledWith(snapshot, undefined);
  });

  it('parses a backup and an external import inline', async () => {
    await expect(
      parseBackupArchiveOffThread(new Uint8Array([1]), 'backup.zip', buildEmptyShellSnapshot().settings)
    ).resolves.toEqual({ parsed: true });
    expect(archiveStub.parseBackupArchiveInput).toHaveBeenCalled();

    await expect(
      parseExternalImportOffThread('herdboss', [], buildEmptyShellSnapshot(), {} as never)
    ).resolves.toEqual({ preview: true });
    expect(registryStub.getPlatformImporterById).toHaveBeenCalledWith('herdboss');
    expect(registryStub.parse).toHaveBeenCalled();
  });

  it('builds a support bundle and inspects an archive inline', async () => {
    await expect(buildSupportBundleZipOffThread({} as never)).resolves.toMatchObject({ byteSize: 1 });
    expect(supportBundleStub.buildSupportBundleZipArchive).toHaveBeenCalled();

    await expect(
      inspectBackupArchiveOffThread(new Uint8Array([1]), 'backup.zip', buildEmptyShellSnapshot(), true)
    ).resolves.toEqual({ parsed: { parsed: true }, inspection: { inspection: true } });
    expect(archiveInspectorStub.inspectParsedArchiveBeforeRestorePure).toHaveBeenCalledWith(
      { parsed: true },
      expect.anything(),
      expect.objectContaining({ fileName: 'backup.zip', encrypted: true })
    );
  });

  it('streams both OPFS temp files inline and returns their bytes', async () => {
    const snapshot = buildEmptyShellSnapshot();

    await expect(buildCompleteBackupZipToOpfsTmpOffThread(snapshot)).resolves.toMatchObject({
      opfsTempFileName: null,
      byteSize: 2,
      photoCount: 1,
    });
    await expect(buildPhotosOnlyZipToOpfsTmpOffThread(snapshot)).resolves.toMatchObject({
      opfsTempFileName: null,
      byteSize: 1,
    });
  });
});

describe('the crash-log config, ring buffer and IndexedDB store', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('falls back to defaults and normalizes a patched config', () => {
    expect(getDiagnosticConfig().retentionDays).toBe(7);

    const patched = updateDiagnosticConfig({
      retentionDays: 5 as never,
      supportEmail: 'not-an-email',
    });
    expect(patched.retentionDays).toBe(7);
    expect(patched.supportEmail).toBe('');

    const kept = updateDiagnosticConfig({ retentionDays: 14, supportEmail: 'help@example.com' });
    expect(kept.retentionDays).toBe(14);
    expect(kept.supportEmail).toBe('help@example.com');
    expect(getDiagnosticConfig()).toMatchObject({ retentionDays: 14, supportEmail: 'help@example.com' });
  });

  it('notifies subscribers on a config change until they unsubscribe', () => {
    const listener = vi.fn();
    const unsubscribe = subscribeDiagnosticLogs(listener);

    updateDiagnosticConfig({ verboseEnabled: true });
    expect(listener).toHaveBeenCalledTimes(1);

    unsubscribe();
    updateDiagnosticConfig({ verboseEnabled: false });
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('writes the ring buffer, replaces a duplicate id and trims to one entry on quota', () => {
    writeRingBufferSync(entry('ring-1'));
    writeRingBufferSync(entry('ring-1', { message: 'updated' }));

    const ringKey = scopeStorageKey('pedigree_crash_ring_v1');
    const stored = JSON.parse(localStorage.getItem(ringKey) as string) as DiagnosticLogEntry[];
    expect(stored).toHaveLength(1);
    expect(stored[0].message).toBe('updated');

    const original = Storage.prototype.setItem;
    let calls = 0;
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (
      this: Storage,
      key: string,
      value: string
    ) {
      calls += 1;
      if (calls === 1) throw new Error('quota full');
      return original.call(this, key, value);
    });
    writeRingBufferSync(entry('ring-2'));
    spy.mockRestore();

    const trimmed = JSON.parse(localStorage.getItem(ringKey) as string) as DiagnosticLogEntry[];
    expect(trimmed.map((e) => e.id)).toEqual(['ring-2']);
  });

  it('survives a ring buffer that cannot be written at all', () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('storage is full');
    });
    expect(() => writeRingBufferSync(entry('ring-3'))).not.toThrow();
    spy.mockRestore();

    expect(localStorage.getItem(scopeStorageKey('pedigree_crash_ring_v1'))).toBeNull();
  });

  it('persists, lists and clears diagnostic entries through IndexedDB', async () => {
    const nowMs = Date.now();
    await persistEntryToIdb(
      entry('idb-1', {
        message: 'persisted entry',
        timestampIso: new Date(nowMs).toISOString(),
        timestampMs: nowMs,
      })
    );

    const listed = await listDiagnosticLogs();
    expect(listed.some((e) => e.id === 'idb-1')).toBe(true);

    const summary = await getDiagnosticSummary();
    expect(summary.totalEntries).toBeGreaterThan(0);

    await clearAllDiagnosticLogs();
    const afterClear = await listDiagnosticLogs();
    expect(afterClear.some((e) => e.id === 'idb-1')).toBe(false);
  });

  it('keeps at most two active toasts and drops the oldest', () => {
    resetAsyncErrorToastsForTests();

    emitAsyncErrorToast({ title: 'overflow one', detail: 'a', severity: 'error' });
    emitAsyncErrorToast({ title: 'overflow two', detail: 'b', severity: 'error' });
    emitAsyncErrorToast({ title: 'overflow three', detail: 'c', severity: 'error' });

    const active = getActiveAsyncErrorToasts();
    expect(active).toHaveLength(2);
    expect(active.map((t) => t.title)).toEqual(['overflow two', 'overflow three']);
    resetAsyncErrorToastsForTests();
  });
});

describe('the backup sync folder status and outbox writes', () => {
  afterEach(() => {
    setBackupSyncHandleForTest(null);
    delete (window as unknown as { showDirectoryPicker?: unknown }).showDirectoryPicker;
    localStorage.clear();
  });

  it('reports an unsupported browser without a picker or a saved handle', async () => {
    await expect(getPersistedBackupSyncStatus()).resolves.toMatchObject({
      supported: false,
      configured: false,
      permissionState: 'unsupported',
    });
  });

  it('refuses to configure without a picker and when permission is denied', async () => {
    await expect(configureBackupSyncFolder()).rejects.toThrow(/not supported in this browser/);

    (window as unknown as { showDirectoryPicker?: unknown }).showDirectoryPicker = async () => ({
      kind: 'directory',
      name: 'Farm',
      requestPermission: async () => 'denied',
    });
    await expect(configureBackupSyncFolder()).rejects.toThrow(/permission was not granted/);
  });

  it('configures a granted folder, reauthorizes it and disconnects it', async () => {
    // A real FileSystemDirectoryHandle is structured-cloneable; a plain object keeps the fake
    // cloneable too, and the missing permission methods read as an already-granted handle.
    (window as unknown as { showDirectoryPicker?: unknown }).showDirectoryPicker = async () => ({
      kind: 'directory',
      name: 'Farm Sync',
    });

    const configured = await configureBackupSyncFolder();
    expect(configured).toMatchObject({
      supported: true,
      configured: true,
      folderName: 'Farm Sync',
      permissionState: 'granted',
    });

    await expect(reauthorizeBackupSyncFolder()).resolves.toMatchObject({ configured: true });
    await expect(disconnectBackupSyncFolder()).resolves.toMatchObject({ configured: false });
  });

  it('reauthorizes a saved handle without a picker', async () => {
    setBackupSyncHandleForTest({
      kind: 'directory',
      name: 'Saved Folder',
      requestPermission: async () => 'granted',
      queryPermission: async () => 'granted',
    });

    await expect(reauthorizeBackupSyncFolder()).resolves.toMatchObject({
      supported: true,
      configured: true,
      folderName: 'Saved Folder',
    });
  });

  it('writes checkpoints and outbox operations without throwing', async () => {
    await expect(
      saveSyncCheckpointToIdb({
        taskId: 'task-1',
        folderName: 'Farm',
        phase: 'writing_delta',
        peerFilesRead: 1,
        incomingOpsQueued: 2,
        updatedAtIso: '2026-12-11T00:00:00.000Z',
      })
    ).resolves.toBeUndefined();
    await expect(clearSyncCheckpointFromIdb('task-1')).resolves.toBeUndefined();

    await expect(appendSyncOperationsToIdb([])).resolves.toEqual([]);
    await expect(appendSyncOperationsToIdb([operation('dev-a', 1)])).resolves.toHaveLength(1);
    await expect(queueSyncOperations([operation('dev-a', 2)])).resolves.toMatchObject({ ok: true });
  });
});

describe('the backup offload push to the sync folder', () => {
  afterEach(() => {
    setBackupSyncHandleForTest(null);
    localStorage.clear();
  });

  it('reports an unsupported host and a missing folder', async () => {
    await expect(pushBackupPayloadToSyncFolder('vault.zip', new Uint8Array([1]))).resolves.toEqual({
      ok: false,
      skippedReason: 'unsupported',
    });

    (window as unknown as { showDirectoryPicker?: unknown }).showDirectoryPicker = async () => ({
      kind: 'directory',
      name: 'Farm',
    });
    await expect(pushBackupPayloadToSyncFolder('vault.zip', new Uint8Array([1]))).resolves.toEqual({
      ok: false,
      skippedReason: 'not_configured',
    });
    delete (window as unknown as { showDirectoryPicker?: unknown }).showDirectoryPicker;
  });

  it('refuses a folder whose permission is not granted', async () => {
    setBackupSyncHandleForTest({
      kind: 'directory',
      name: 'Farm',
      queryPermission: async () => 'prompt',
    });

    await expect(pushBackupPayloadToSyncFolder('vault.zip', new Uint8Array([1]))).resolves.toEqual({
      ok: false,
      skippedReason: 'permission_required',
    });
  });

  it('writes the payload through the archive subdirectory and records the push', async () => {
    const written: unknown[] = [];
    const writable = {
      write: async (data: unknown) => {
        written.push(data);
      },
      flush: async () => undefined,
      close: async () => undefined,
    };
    setBackupSyncHandleForTest({
      kind: 'directory',
      name: 'Farm',
      queryPermission: async () => 'granted',
      getDirectoryHandle: async () => ({
        kind: 'directory',
        name: 'pedigree-vault-archive',
        getFileHandle: async () => ({ createWritable: async () => writable }),
      }),
    });

    await expect(pushBackupPayloadToSyncFolder('vault.zip', new Uint8Array([1, 2]))).resolves.toEqual({
      ok: true,
    });
    expect(written).toHaveLength(1);
  });

  it('reports a write failure and a handle that cannot create files', async () => {
    setBackupSyncHandleForTest({
      kind: 'directory',
      name: 'Farm',
      queryPermission: async () => 'granted',
      getDirectoryHandle: async () => ({ kind: 'directory', name: 'cold' }),
    });
    await expect(pushBackupPayloadToSyncFolder('vault.zip', 'text')).resolves.toMatchObject({
      ok: false,
      skippedReason: 'write_failed',
      error: expect.stringContaining('does not support creating files'),
    });

    setBackupSyncHandleForTest({
      kind: 'directory',
      name: 'Farm',
      queryPermission: async () => 'granted',
      getDirectoryHandle: async () => ({
        kind: 'directory',
        name: 'cold',
        getFileHandle: async () => ({}),
      }),
    });
    await expect(pushBackupPayloadToSyncFolder('vault.zip', 'text')).resolves.toMatchObject({
      ok: false,
      skippedReason: 'write_failed',
      error: expect.stringContaining('createWritable'),
    });
  });
});

describe('the local sync outbox renumbers, trims and reports its cap', () => {
  beforeEach(() => {
    localStorage.clear();
    resetAsyncErrorToastsForTests();
  });

  afterEach(() => {
    resetAsyncErrorToastsForTests();
  });

  it('renumbers a duplicate logical counter and records the new maximum', async () => {
    const first = await appendSyncOperationsToIdb([operation('dev-dup', 1)]);
    expect(first[0].logical_counter).toBe(1);

    const second = await appendSyncOperationsToIdb([operation('dev-dup', 1)]);
    expect(second[0].logical_counter).toBe(2);
    expect(localStorage.getItem('pedigree_logical_counter_v1')).toBe('2');
  });

  it('keeps unexported work and warns when nothing can be trimmed', async () => {
    await appendSyncOperationsToIdb([operation('dev-cap', 1)], { maxOperations: 1 });
    resetAsyncErrorToastsForTests();

    const written = await appendSyncOperationsToIdb([operation('dev-cap', 2)], { maxOperations: 1 });

    expect(written).toHaveLength(1);
    expect(emitAsyncErrorToastMock).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Sync Outbox Is Full', sticky: true })
    );
    expect(logDiagnosticEventMock).toHaveBeenCalledWith(
      expect.objectContaining({
        level: 'warn',
        message: expect.stringContaining('that no delta file has carried yet'),
      })
    );
  });

  it('trims already-exported local operations without a toast', async () => {
    const localDevice = getOrCreateLocalDeviceId();
    await appendSyncOperationsToIdb([operation(localDevice, 1)], { maxOperations: 2 });
    recordExportedSyncOperations([operation(localDevice, 1)]);
    resetAsyncErrorToastsForTests();

    const written = await appendSyncOperationsToIdb([operation(localDevice, 2)], { maxOperations: 2 });

    expect(written).toHaveLength(1);
    expect(getActiveAsyncErrorToasts()).toHaveLength(0);
    expect(logDiagnosticEventMock).toHaveBeenCalledWith(
      expect.objectContaining({ message: expect.stringContaining('already-exported operations') })
    );
  });

  it('returns without writing when the exported counters did not move', () => {
    recordExportedSyncOperations([operation('dev-flat', 4)]);
    expect(getExportedSyncCounter('dev-flat')).toBe(4);

    recordExportedSyncOperations([operation('dev-flat', 4)]);
    expect(getExportedSyncCounter('dev-flat')).toBe(4);
  });

  it('survives a blocked localStorage when recording exported counters', () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('storage blocked');
    });
    expect(() => recordExportedSyncOperations([operation('dev-blocked', 7)])).not.toThrow();
    spy.mockRestore();
  });

  it('refuses an encrypted delta envelope and filters invalid operations', () => {
    const envelope = JSON.stringify({
      format: 'pedigree-encrypted-v1',
      cipher: 'AES-256-GCM',
      kdf: 'PBKDF2-SHA256',
      iterations: 210_000,
      saltBase64: 'c2FsdA==',
      ivBase64: 'aXY=',
      ciphertextBase64: 'Y2lwaGVy',
    });
    expect(() => parseDeltaFileJson(envelope)).toThrow(EncryptedSyncPassphraseError);

    expect(parseDeltaFileJson('{"operations":[{"bad":true},{"op_id":"ok"}]}')).toEqual([]);
  });
});

describe('the named directory handles and the resumed folder sync', () => {
  afterEach(() => {
    setBackupSyncHandleForTest(null);
    localStorage.clear();
  });

  it('saves, loads and deletes a named directory handle', async () => {
    const handle: SyncDirectoryHandleLike = { kind: 'directory', name: 'Named Farm' };

    await saveNamedDirectoryHandleToIdb('c6-named', handle, 'Named Farm');
    const loaded = await loadNamedDirectoryHandleFromIdb('c6-named');
    expect(loaded?.folderName).toBe('Named Farm');
    expect(loaded?.handle.name).toBe('Named Farm');

    await deleteNamedDirectoryHandleFromIdb('c6-named');
    await expect(loadNamedDirectoryHandleFromIdb('c6-named')).resolves.toBeNull();
  });

  it('reports a saved folder name while the picker is unsupported', async () => {
    localStorage.setItem(
      scopeStorageKey('pedigree.backupSyncMeta.v1'),
      JSON.stringify({ folderName: 'Old Folder', configuredAtIso: '2026-12-01T00:00:00.000Z' })
    );

    await expect(getPersistedBackupSyncStatus()).resolves.toMatchObject({
      supported: false,
      configured: true,
      folderName: 'Old Folder',
      permissionState: 'unsupported',
    });
  });

  it('reports a supported browser with no saved handle as prompt', async () => {
    (window as unknown as { showDirectoryPicker?: unknown }).showDirectoryPicker = async () => ({
      kind: 'directory',
      name: 'Farm',
    });

    await expect(getPersistedBackupSyncStatus()).resolves.toMatchObject({
      supported: true,
      configured: false,
      permissionState: 'prompt',
    });
    delete (window as unknown as { showDirectoryPicker?: unknown }).showDirectoryPicker;
  });

  it('reports a throwing permission probe as prompt', async () => {
    setBackupSyncHandleForTest({
      kind: 'directory',
      name: 'Farm',
      queryPermission: async () => {
        throw new Error('no permission api');
      },
    });

    await expect(getPersistedBackupSyncStatus()).resolves.toMatchObject({
      supported: true,
      configured: true,
      permissionState: 'prompt',
    });
  });

  it('records the re-authorization note when an offload needs permission', async () => {
    localStorage.setItem(
      scopeStorageKey('pedigree.backupSyncMeta.v1'),
      JSON.stringify({ folderName: 'Farm', configuredAtIso: '2026-12-01T00:00:00.000Z' })
    );
    setBackupSyncHandleForTest({
      kind: 'directory',
      name: 'Farm',
      queryPermission: async () => 'prompt',
    });

    await expect(pushBackupPayloadToSyncFolder('vault.zip', new Uint8Array([1]))).resolves.toEqual({
      ok: false,
      skippedReason: 'permission_required',
    });
    const meta = JSON.parse(localStorage.getItem(scopeStorageKey('pedigree.backupSyncMeta.v1')) as string) as {
      lastPushError?: string;
    };
    expect(meta.lastPushError).toContain('re-authorization');
  });

  it('refuses a folder handle without file creation and a file without createWritable', async () => {
    setBackupSyncHandleForTest({
      kind: 'directory',
      name: 'Farm',
      queryPermission: async () => 'granted',
    });
    await expect(pushBackupPayloadToSyncFolder('vault.zip', 'text')).resolves.toMatchObject({
      ok: false,
      skippedReason: 'write_failed',
      error: expect.stringContaining('does not support creating files'),
    });

    setBackupSyncHandleForTest({
      kind: 'directory',
      name: 'Farm',
      queryPermission: async () => 'granted',
      getDirectoryHandle: async () => ({
        kind: 'directory',
        name: 'cold',
        getFileHandle: async () => ({}),
      }),
    });
    await expect(pushBackupPayloadToSyncFolder('vault.zip', 'text')).resolves.toMatchObject({
      ok: false,
      skippedReason: 'write_failed',
      error: expect.stringContaining('createWritable'),
    });
  });

  it('reports a folder write that throws', async () => {
    setBackupSyncHandleForTest({
      kind: 'directory',
      name: 'Farm',
      queryPermission: async () => 'granted',
      getDirectoryHandle: async () => ({
        kind: 'directory',
        name: 'cold',
        getFileHandle: async () => ({
          createWritable: async () => ({
            write: async () => {
              throw new Error('disk is full');
            },
            close: async () => undefined,
          }),
        }),
      }),
    });

    await expect(pushBackupPayloadToSyncFolder('vault.zip', 'text')).resolves.toMatchObject({
      ok: false,
      skippedReason: 'write_failed',
      error: 'disk is full',
    });
  });

  it('refuses to resume without a handle and without permission', async () => {
    await disconnectBackupSyncFolder();
    await expect(
      resumePersistedDirectorySyncIfGranted({
        deviceId: 'dev-resume',
        localOperations: [],
        masterBackupJson: '{}',
      })
    ).resolves.toEqual({ resumed: false, reason: 'no_handle' });

    setBackupSyncHandleForTest({
      kind: 'directory',
      name: 'Farm',
      queryPermission: async () => 'prompt',
    });
    await expect(
      resumePersistedDirectorySyncIfGranted({
        deviceId: 'dev-resume',
        localOperations: [],
        masterBackupJson: '{}',
      })
    ).resolves.toMatchObject({ resumed: false, reason: 'permission_required', folderName: 'Farm' });
  });

  it('resumes a granted folder and writes the delta and master files', async () => {
    const written: string[] = [];
    const writable = () => ({
      write: async (data: unknown) => {
        written.push(String(data));
      },
      close: async () => undefined,
    });
    setBackupSyncHandleForTest({
      kind: 'directory',
      name: 'Farm',
      queryPermission: async () => 'granted',
      getFileHandle: async () => ({ createWritable: async () => writable() }),
    });

    const res = await resumePersistedDirectorySyncIfGranted({
      deviceId: 'dev-resume',
      localOperations: [operation('dev-resume', 1)],
      masterBackupJson: '{"animals":[]}',
    });

    expect(res).toMatchObject({ resumed: true, folderName: 'Farm', peerFilesRead: 0 });
    expect(written).toHaveLength(2);
    expect(written[0]).toContain('pedigree-delta-v1');
    expect(written[1]).toBe('{"animals":[]}');
  });

  it('refuses a picked directory sync when the picker is absent', async () => {
    await expect(
      syncWithPickedDirectory({
        deviceId: 'dev-pick',
        localOperations: [],
        masterBackupJson: '{}',
      })
    ).rejects.toThrow(/not supported in this browser/);
  });
});

describe('the worker client covers the photos-only OPFS job and its fallbacks', () => {
  class FakeWorker {
    static instances: FakeWorker[] = [];
    onmessage: ((event: { data: unknown }) => void) | null = null;
    onerror: ((event: { message?: string }) => void) | null = null;
    sent: unknown[] = [];
    terminate = vi.fn();

    constructor() {
      FakeWorker.instances.push(this);
    }

    postMessage(payload: unknown): void {
      this.sent.push(payload);
    }
  }

  beforeEach(() => {
    FakeWorker.instances = [];
    resetArchiveWorkerForTests();
    markTempOpfsFileActiveMock.mockClear();
    archiveStub.streamPhotosOnlyZipArchive.mockClear();
    archiveStub.buildCompleteBackupZipArchive.mockClear();
    archiveStub.buildPhotosOnlyZipArchive.mockClear();
    registryStub.getPlatformImporterById.mockClear();
    registryStub.parse.mockClear();
    supportBundleStub.buildSupportBundleZipArchive.mockClear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    resetArchiveWorkerForTests();
  });

  it('marks the photos-only OPFS temp file the worker reports', async () => {
    vi.stubGlobal('Worker', FakeWorker);
    const pending = buildPhotosOnlyZipToOpfsTmpOffThread(buildEmptyShellSnapshot());
    await vi.waitFor(() => expect(FakeWorker.instances[0]?.sent.length).toBe(1));
    const sent = FakeWorker.instances[0].sent[0] as { id: string };

    FakeWorker.instances[0].onmessage?.({
      data: { id: sent.id, ok: true, result: { opfsTempFileName: 'photos-1.zip', byteSize: 4 } },
    });

    await expect(pending).resolves.toMatchObject({ opfsTempFileName: 'photos-1.zip' });
    expect(markTempOpfsFileActiveMock).toHaveBeenCalledWith('photos-1.zip');
  });

  it('streams the photos-only OPFS cold store inline without a worker', async () => {
    vi.stubGlobal('Worker', undefined);

    await expect(buildPhotosOnlyZipToOpfsTmpOffThread(buildEmptyShellSnapshot())).resolves.toMatchObject({
      byteSize: 1,
    });
    expect(archiveStub.streamPhotosOnlyZipArchive).toHaveBeenCalled();
  });

  it('passes the species filter and extra metadata through the inline fallbacks', async () => {
    vi.stubGlobal('Worker', undefined);
    const snapshot = buildEmptyShellSnapshot();

    await buildCompleteBackupZipOffThread(snapshot, 'Rabbit', { backupScope: 'species' });
    expect(archiveStub.buildCompleteBackupZipArchive).toHaveBeenCalledWith(snapshot, 'Rabbit', {
      backupScope: 'species',
    });

    await buildPhotosOnlyZipOffThread(snapshot, 'Rabbit');
    expect(archiveStub.buildPhotosOnlyZipArchive).toHaveBeenCalledWith(snapshot, 'Rabbit');
  });

  it('builds the support bundle inline when no worker exists', async () => {
    vi.stubGlobal('Worker', undefined);

    await expect(buildSupportBundleZipOffThread({} as never)).resolves.toMatchObject({ byteSize: 1 });
    expect(supportBundleStub.buildSupportBundleZipArchive).toHaveBeenCalled();
  });
});

describe('the crash-log store tolerates broken subscribers and storage', () => {
  afterEach(() => {
    resetAsyncErrorToastsForTests();
    localStorage.clear();
  });

  it('survives a toast subscriber that throws on subscribe and on emit', () => {
    const unsubscribe = subscribeAsyncErrorToasts(() => {
      throw new Error('subscriber exploded');
    });

    expect(() =>
      emitAsyncErrorToast({ title: 'C6 throwing subscriber', detail: 'x', severity: 'warning' })
    ).not.toThrow();
    unsubscribe();
  });

  it('keeps the toast signature map bounded', () => {
    for (let i = 0; i < 40; i++) {
      emitAsyncErrorToast({ title: `C6 signature ${i}`, detail: 'd', severity: 'error' });
    }

    const again = emitAsyncErrorToast({ title: 'C6 signature 0', detail: 'd', severity: 'error' });
    expect(again).toBeTruthy();
  });

  it('reads an empty emergency trace and survives a blocked heartbeat write', () => {
    const empty = fakeSessionStore();
    expect(readEmergencySessionTrace(empty.store)).toEqual([]);

    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('storage blocked');
    });
    expect(() => updateSessionHeartbeat(true)).not.toThrow();
    spy.mockRestore();
  });
});
