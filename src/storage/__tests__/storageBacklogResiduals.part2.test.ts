/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Storage backlog residual tests (fallback worker, IndexedDB, folder sync and outbox).
 * Shared mocks and fixtures live in storageBacklogResiduals.helper.ts.
 */

// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DiagnosticLogEntry,
  EncryptedSyncPassphraseError,
  SyncDirectoryHandleLike,
  appendSyncOperationsToIdb,
  archiveInspectorStub,
  archiveStub,
  buildCompleteBackupZipOffThread,
  buildCompleteBackupZipToOpfsTmpOffThread,
  buildPhotosOnlyZipOffThread,
  buildPhotosOnlyZipToOpfsTmpOffThread,
  buildSupportBundleZipOffThread,
  clearAllDiagnosticLogs,
  clearSyncCheckpointFromIdb,
  configureBackupSyncFolder,
  deleteNamedDirectoryHandleFromIdb,
  disconnectBackupSyncFolder,
  emitAsyncErrorToast,
  emitAsyncErrorToastMock,
  emptyShellSnapshot,
  entry,
  getActiveAsyncErrorToasts,
  getDiagnosticConfig,
  getDiagnosticSummary,
  getExportedSyncCounter,
  getOrCreateLocalDeviceId,
  getPersistedBackupSyncStatus,
  inspectBackupArchiveOffThread,
  listDiagnosticLogs,
  loadNamedDirectoryHandleFromIdb,
  logDiagnosticEventMock,
  markTempOpfsFileActiveMock,
  operation,
  parseBackupArchiveOffThread,
  parseDeltaFileJson,
  parseExternalImportOffThread,
  persistEntryToIdb,
  pushBackupPayloadToSyncFolder,
  queueSyncOperations,
  reauthorizeBackupSyncFolder,
  recordExportedSyncOperations,
  registryStub,
  resetArchiveWorkerForTests,
  resetAsyncErrorToastsForTests,
  resumePersistedDirectorySyncIfGranted,
  saveNamedDirectoryHandleToIdb,
  saveSyncCheckpointToIdb,
  scopeStorageKey,
  setBackupSyncHandleForTest,
  subscribeDiagnosticLogs,
  supportBundleStub,
  syncWithPickedDirectory,
  updateDiagnosticConfig,
  writeRingBufferSync,
} from './storageBacklogResiduals.helper';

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
    const snapshot = emptyShellSnapshot();

    await expect(buildCompleteBackupZipOffThread(snapshot)).resolves.toMatchObject({ byteSize: 1 });
    await expect(buildPhotosOnlyZipOffThread(snapshot)).resolves.toMatchObject({ byteSize: 1 });

    expect(archiveStub.buildCompleteBackupZipArchive).toHaveBeenCalledWith(snapshot, undefined, undefined);
    expect(archiveStub.buildPhotosOnlyZipArchive).toHaveBeenCalledWith(snapshot, undefined);
  });

  it('parses a backup and an external import inline', async () => {
    await expect(
      parseBackupArchiveOffThread(new Uint8Array([1]), 'backup.zip', emptyShellSnapshot().settings)
    ).resolves.toEqual({ parsed: true });
    expect(archiveStub.parseBackupArchiveInput).toHaveBeenCalled();

    await expect(
      parseExternalImportOffThread('herdboss', [], emptyShellSnapshot(), {} as never)
    ).resolves.toEqual({ preview: true });
    expect(registryStub.getPlatformImporterById).toHaveBeenCalledWith('herdboss');
    expect(registryStub.parse).toHaveBeenCalled();
  });

  it('builds a support bundle and inspects an archive inline', async () => {
    await expect(buildSupportBundleZipOffThread({} as never)).resolves.toMatchObject({ byteSize: 1 });
    expect(supportBundleStub.buildSupportBundleZipArchive).toHaveBeenCalled();

    await expect(
      inspectBackupArchiveOffThread(new Uint8Array([1]), 'backup.zip', emptyShellSnapshot(), true)
    ).resolves.toEqual({ parsed: { parsed: true }, inspection: { inspection: true } });
    expect(archiveInspectorStub.inspectParsedArchiveBeforeRestorePure).toHaveBeenCalledWith(
      { parsed: true },
      expect.anything(),
      expect.objectContaining({ fileName: 'backup.zip', encrypted: true })
    );
  });

  it('streams both OPFS temp files inline and returns their bytes', async () => {
    const snapshot = emptyShellSnapshot();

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
      error: expect.stringContaining('save files to the sync folder'),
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
      error: expect.stringContaining('Cannot write the backup copy'),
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
      payloadKind: 'delta_log',
      createdAtIso: '2026-12-24T00:00:00.000Z',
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
      error: expect.stringContaining('save files to the sync folder'),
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
      error: expect.stringContaining('Cannot write the backup copy'),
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
    ).rejects.toThrow(/Cannot open a shared folder/);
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
    const pending = buildPhotosOnlyZipToOpfsTmpOffThread(emptyShellSnapshot());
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
    const snapshot = emptyShellSnapshot();

    await expect(buildPhotosOnlyZipToOpfsTmpOffThread(snapshot)).resolves.toMatchObject({
      byteSize: 1,
    });
    expect(archiveStub.streamPhotosOnlyZipArchive).toHaveBeenCalled();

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

