/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Storage backlog residual tests (worker failures, crash log, sync core, canary and subscribers).
 * Shared mocks and fixtures live in storageBacklogResiduals.helper.ts.
 */

// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CANARY_FAILURE_COOLDOWN_MS,
  DiagnosticLogEntry,
  EXPORT_CANARY_INTERVAL_MS,
  SyncDirectoryHandleLike,
  buildCompleteBackupZipOffThread,
  buildCompleteBackupZipToOpfsTmpOffThread,
  buildDeltaFilePayload,
  buildImporterWorkerSnapshot,
  captureMemorySample,
  clearEmergencySessionTrace,
  clearOpfsPruneSyncWarning,
  dismissAsyncErrorToast,
  emitAsyncErrorToast,
  emptyShellSnapshot,
  entry,
  fakeSessionStore,
  getActiveAsyncErrorToasts,
  getCurrentDiagnosticRoute,
  getDiagnosticSummary,
  getExportedSyncCounter,
  getOrCreateLocalDeviceId,
  inspectBackupArchiveOffThread,
  isArchiveWorkerDisabled,
  isMemoryLikeError,
  isOpfsSupportedMock,
  isVersionError,
  logDiagnosticEventMock,
  markBootStable,
  markTempOpfsFileActiveMock,
  normalizeStoredDiagnosticEntry,
  operation,
  parseDeltaFileJson,
  parseDeltaFileTextAsync,
  queryDirectoryHandleReadPermission,
  readEmergencySessionTrace,
  readOpfsPruneSyncWarning,
  recordExportedSyncOperations,
  reportLoggerSelfFailure,
  resetArchiveWorkerForTests,
  resetAsyncErrorToastsForTests,
  resetBootStableForTests,
  resolveEffectiveStoragePolicy,
  runOpfsExportCanary,
  sanitizeLogString,
  scopeStorageKey,
  selectExportedOperationsToTrim,
  setCurrentDiagnosticRoute,
  setFallbackConsoleError,
  shouldIgnoreConsoleDiagnosticMessage,
  shouldLogPressureSample,
  shouldRunExportCanary,
  subscribeAsyncErrorToasts,
  supportsDirectoryPicker,
  terminateIdleArchiveWorker,
  updateSessionHeartbeat,
  withCrossTabLock,
  writeEmergencySessionTraceSync,
} from './storageBacklogResiduals.helper';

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
    const pending = buildCompleteBackupZipOffThread(emptyShellSnapshot());
    await vi.waitFor(() => expect(FakeWorker.instances[0]?.sent.length).toBe(1));
    const sent = FakeWorker.instances[0].sent[0] as { id: string; kind: string };
    expect(sent.kind).toBe('buildCompleteBackupZip');

    FakeWorker.instances[0].onmessage?.({
      data: { id: sent.id, ok: true, result: { bytes: new Uint8Array([1, 2]), byteSize: 2 } },
    });

    await expect(pending).resolves.toEqual({ bytes: new Uint8Array([1, 2]), byteSize: 2 });
  });

  it('rejects a job the worker reports as failed', async () => {
    const pending = buildCompleteBackupZipOffThread(emptyShellSnapshot());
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
      emptyShellSnapshot()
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
    const pending = buildCompleteBackupZipOffThread(emptyShellSnapshot());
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
    const pending = buildCompleteBackupZipOffThread(emptyShellSnapshot());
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
    swallow(buildCompleteBackupZipOffThread(emptyShellSnapshot()));
    await vi.waitFor(() => expect(FakeWorker.instances[0]?.sent.length).toBe(1));
    const first = FakeWorker.instances[0];

    first.onerror?.({ message: 'one' });
    swallow(buildCompleteBackupZipOffThread(emptyShellSnapshot()));
    await vi.waitFor(() => expect(FakeWorker.instances.length).toBe(2));
    FakeWorker.instances[1].onerror?.({ message: 'two' });
    swallow(buildCompleteBackupZipOffThread(emptyShellSnapshot()));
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
    const pending = buildCompleteBackupZipOffThread(emptyShellSnapshot());
    const expectation = expect(pending).rejects.toThrow(/timed out in background worker/);
    await vi.advanceTimersByTimeAsync(90_000);
    await expectation;
  });

  it('rejects when postMessage throws and schedules the idle check again', async () => {
    const pending = buildCompleteBackupZipOffThread(emptyShellSnapshot());
    await vi.waitFor(() => expect(FakeWorker.instances[0]?.sent.length).toBe(1));
    const worker = FakeWorker.instances[0];
    vi.spyOn(worker, 'postMessage').mockImplementation(() => {
      throw new Error('structured clone failed');
    });

    const second = buildCompleteBackupZipOffThread(emptyShellSnapshot());

    await expect(second).rejects.toThrow('structured clone failed');
    const sent = worker.sent[0] as { id: string };
    worker.onmessage?.({ data: { id: sent.id, ok: true, result: { bytes: new Uint8Array(), byteSize: 0 } } });
    await expect(pending).resolves.toBeTruthy();
  });

  it('refuses to terminate while a job is pending, and terminates an idle worker', async () => {
    const pending = buildCompleteBackupZipOffThread(emptyShellSnapshot());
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
    const pending = buildCompleteBackupZipOffThread(emptyShellSnapshot());
    await vi.waitFor(() => expect(FakeWorker.instances[0]?.sent.length).toBe(1));
    const worker = FakeWorker.instances[0];
    const sent = worker.sent[0] as { id: string };

    worker.onmessage?.({ data: { id: sent.id, ok: true, result: { bytes: new Uint8Array(), byteSize: 0 } } });
    await pending;

    await vi.advanceTimersByTimeAsync(60_000);
    expect(worker.terminate).toHaveBeenCalledTimes(1);
  });

  it('reuses one worker for two jobs and marks a temp OPFS file active', async () => {
    const pending = buildCompleteBackupZipToOpfsTmpOffThread(emptyShellSnapshot());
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
    const snapshot = emptyShellSnapshot();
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
    expect(isMemoryLikeError('RangeError: maximum call stack')).toBe(false);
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
    expect(getExportedSyncCounter('dev-a')).toBe(0);
    recordExportedSyncOperations(payload.operations);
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
    const snapshot = emptyShellSnapshot();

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
    expect(again?.title).toBe('C6 signature 0');
    expect(emitAsyncErrorToast({ title: 'C6 signature 0', detail: 'd', severity: 'error' })).toBeNull();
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
