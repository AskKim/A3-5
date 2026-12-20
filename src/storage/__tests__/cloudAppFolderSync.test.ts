/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CloudDeltaChunkBundle,
  CloudRemoteFileEntry,
} from '../../domain/cloudAppFolderSync';
import { createOutboxOperation, SyncOperation } from '../../domain/syncOutbox';
import {
  clearAllCloudSyncState,
  clearCloudSyncMemoryToken,
  CloudSyncTransport,
  CloudSyncTransportError,
  consumeCloudOAuthPkceCallback,
  createGoogleDriveAppFolderTransport,
  createOneDriveAppRootTransport,
  getCloudSyncClientState,
  getCloudSyncMemoryToken,
  hasCloudSyncMemoryToken,
  resetPersistedCloudCircuitBreaker,
  runCloudAppFolderSync,
  setCloudSyncMemoryToken,
  startCloudOAuthPkceRedirect,
  updatePersistedCloudSyncSettings,
} from '../cloudAppFolderSync';
import { makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import type { Mock } from 'vitest';
import { logDiagnosticEvent } from '../crashLogger';
import { getRecordedClockSkewMs, resetConnectivityStateForTests } from '../storageProtection';

vi.mock('../crashLogger', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../crashLogger')>();
  return { ...actual, logDiagnosticEvent: vi.fn() };
});

const logDiagnosticEventMock = vi.mocked(logDiagnosticEvent);

type FetchArgs = [string, RequestInit | undefined];

function createMemoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      return map.has(key) ? map.get(key)! : null;
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null;
    },
    removeItem(key: string) {
      map.delete(key);
    },
    setItem(key: string, value: string) {
      map.set(key, String(value));
    },
  };
}

describe('storage/cloudAppFolderSync — memory-only tokens, chunk checkpoints & 403/507 breaker', () => {
  let memoryLocalStorage: Storage;
  let memorySessionStorage: Storage;

  beforeEach(() => {
    memoryLocalStorage = createMemoryStorage();
    memorySessionStorage = createMemoryStorage();
    Object.defineProperty(globalThis, 'localStorage', {
      value: memoryLocalStorage,
      configurable: true,
    });
    Object.defineProperty(globalThis, 'sessionStorage', {
      value: memorySessionStorage,
      configurable: true,
    });
    clearAllCloudSyncState();
  });

  afterEach(() => {
    clearAllCloudSyncState();
  });

  it('keeps OAuth access tokens strictly in JS memory and never persists them to storage', () => {
    expect(hasCloudSyncMemoryToken('google_drive')).toBe(false);
    const ok = setCloudSyncMemoryToken('google_drive', 'secret-ya29-token');
    expect(ok).toBe(true);
    expect(getCloudSyncMemoryToken('google_drive')).toBe('secret-ya29-token');

    updatePersistedCloudSyncSettings({ enabled: true, provider: 'google_drive' });
    const serializedLocal = memoryLocalStorage.getItem('pedigree.cloudSyncState.v1') || '';
    expect(serializedLocal).not.toContain('secret-ya29-token');
    expect(memorySessionStorage.length).toBe(0);

    clearCloudSyncMemoryToken('google_drive');
    expect(getCloudSyncMemoryToken('google_drive')).toBeNull();
  });

  it('checkpoints tight-storage chunks and pulls peer remote operations while skipping already-known op_ids', async () => {
    updatePersistedCloudSyncSettings({
      enabled: true,
      provider: 'onedrive',
      autoBackgroundSync: true,
      rollingBackupRetentionCount: 1,
      storageTightThresholdPercent: 75,
    });
    setCloudSyncMemoryToken('onedrive', 'secret-onedrive-token');

    const localOps = Array.from({ length: 30 }, (_, i) =>
      createOutboxOperation({
        entityType: 'animal',
        entityUuid: `a-${i + 1}`,
        deviceId: 'dev-local',
        logicalCounter: i + 1,
        fieldName: 'name',
        newValue: `Rabbit ${i + 1}`,
      })
    );

    const peerOp = createOutboxOperation({
      entityType: 'animal',
      entityUuid: 'peer-animal-1',
      deviceId: 'dev-peer',
      logicalCounter: 1,
      fieldName: 'name',
      newValue: 'Peer Doe',
    });

    const peerBundle: CloudDeltaChunkBundle = {
      format: 'pedigree-cloud-delta-chunk-v1',
      deviceId: 'dev-peer',
      chunkIndex: 1,
      totalChunks: 1,
      createdAtIso: '2026-11-23T11:00:00.000Z',
      strategy: 'normal',
      operations: [peerOp, localOps[0]], // includes duplicate local op_id that should be skipped
    };

    const uploadedFiles: Array<{ name: string; text: string }> = [];
    const deletedIds: string[] = [];

    const mockTransport: CloudSyncTransport = {
      provider: 'onedrive',
      async listFiles(): Promise<CloudRemoteFileEntry[]> {
        return [
          { id: 'peer-chunk-1', name: 'cp-delta-dev-peer-20261123T110000Z-c001.json' },
          { id: 'old-rolling-1', name: 'cp-rolling-20261120T100000Z-dev-local.json' },
          { id: 'old-rolling-2', name: 'cp-rolling-20261121T100000Z-dev-local.json' },
        ];
      },
      async downloadFileText(file): Promise<string> {
        if (file.id === 'peer-chunk-1') {
          return JSON.stringify(peerBundle);
        }
        return '{malformed';
      },
      async uploadJsonFile(fileName, jsonText): Promise<CloudRemoteFileEntry> {
        uploadedFiles.push({ name: fileName, text: jsonText });
        return { id: `up-${uploadedFiles.length}`, name: fileName };
      },
      async deleteFile(file): Promise<void> {
        deletedIds.push(file.id);
      },
    };

    const mergedOps: SyncOperation[] = [];
    const result = await runCloudAppFolderSync({
      trigger: 'manual',
      deviceId: 'dev-local',
      transport: mockTransport,
      loadLocalSyncOperations: async () => [...localOps, ...mergedOps],
      getSnapshotForRollingBackup: async () => makeEmptySnapshot(),
      onMergeRemoteOperations: async (ops) => {
        mergedOps.push(...ops);
      },
      getStorageStatus: async () => ({
        supported: true,
        usageBytes: 850,
        quotaBytes: 1000,
        percentUsed: 85,
        persisted: true,
        checkedAtIso: '2026-11-23T12:00:00.000Z',
        isNativeWrapper: false,
        nativeContainerInfo: null,
      }),
      getDeviceTier: () => 3,
      isOnline: () => true,
      isHidden: () => false,
      nowIso: () => '2026-11-23T12:00:00.000Z',
    });

    expect(result.ok).toBe(true);
    expect(result.chunkStrategy).toBe('tight_storage_incremental');
    expect(result.pulledOpsCount).toBe(1);
    expect(mergedOps.map((o) => o.op_id)).toEqual([peerOp.op_id]);
    expect(result.uploadedChunksCount).toBe(2); // 30 ops split into 25 + 5
    expect(result.uploadedOpsCount).toBe(30);
    expect(result.uploadedRollingBackupName).toContain('cp-rolling-');
    expect(result.prunedRollingCount).toBe(2); // kept newest 1 rolling backup, deleted 2 old ones
    expect(deletedIds).toEqual(['old-rolling-2', 'old-rolling-1']);
    expect(result.state.uploadedOpIdsByProvider.onedrive).toHaveLength(31);
  });

  it('trips 507/403 quota circuit breaker immediately, prunes rolling backups, preserves partial chunk progress, and pauses auto sync without throwing', async () => {
    updatePersistedCloudSyncSettings({
      enabled: true,
      provider: 'google_drive',
      autoBackgroundSync: true,
      rollingBackupRetentionCount: 3,
    });
    setCloudSyncMemoryToken('google_drive', 'secret-drive-token');

    const localOps = Array.from({ length: 30 }, (_, i) =>
      createOutboxOperation({
        entityType: 'animal',
        entityUuid: `a-${i + 1}`,
        deviceId: 'dev-1',
        logicalCounter: i + 1,
        fieldName: 'name',
        newValue: `Rabbit ${i + 1}`,
      })
    );

    let uploadCallCount = 0;
    const deletedIds: string[] = [];

    const quotaTransport: CloudSyncTransport = {
      provider: 'google_drive',
      async listFiles(): Promise<CloudRemoteFileEntry[]> {
        return [
          { id: 'r1', name: 'cp-rolling-20261119T100000Z-dev-1.json' },
          { id: 'r2', name: 'cp-rolling-20261120T100000Z-dev-1.json' },
          { id: 'r3', name: 'cp-rolling-20261121T100000Z-dev-1.json' },
        ];
      },
      async downloadFileText(): Promise<string> {
        return '';
      },
      async uploadJsonFile(fileName): Promise<CloudRemoteFileEntry> {
        uploadCallCount += 1;
        if (uploadCallCount === 2) {
          throw new CloudSyncTransportError('google_drive', {
            status: 507,
            kind: 'insufficient_storage_507',
            isQuotaBreakerTrigger: true,
            isAuthExpired: false,
            breakerStatusCode: 507,
            reason: 'HTTP 507 Insufficient Storage',
          });
        }
        return { id: `up-${uploadCallCount}`, name: fileName };
      },
      async deleteFile(file): Promise<void> {
        deletedIds.push(file.id);
      },
    };

    const failResult = await runCloudAppFolderSync({
      trigger: 'auto_background',
      deviceId: 'dev-1',
      transport: quotaTransport,
      loadLocalSyncOperations: async () => localOps,
      getSnapshotForRollingBackup: async () => makeEmptySnapshot(),
      onMergeRemoteOperations: async () => {},
      getStorageStatus: async () => ({
        supported: true,
        usageBytes: 900,
        quotaBytes: 1000,
        percentUsed: 90,
        persisted: true,
        checkedAtIso: '2026-11-23T12:15:00.000Z',
        isNativeWrapper: false,
        nativeContainerInfo: null,
      }),
      getDeviceTier: () => 2,
      isOnline: () => true,
      isHidden: () => false,
      nowIso: () => '2026-11-23T12:15:00.000Z',
    });

    expect(failResult.ok).toBe(false);
    expect(failResult.circuitBreakerTripped).toBe(true);
    expect(failResult.prunedRollingCount).toBe(2); // Kept 1 newest rolling backup, pruned 2 oldest
    expect(deletedIds).toEqual(['r2', 'r1']);

    // Partial chunk #1 progress (25 op_ids) must remain persisted!
    const persistedAfter = getCloudSyncClientState();
    expect(persistedAfter.circuitBreaker.tripped).toBe(true);
    expect(persistedAfter.circuitBreaker.statusCode).toBe(507);
    expect(persistedAfter.circuitBreaker.pausedAutomatedSync).toBe(true);
    expect(persistedAfter.uploadedOpIdsByProvider.google_drive).toHaveLength(25);

    // Subsequent automated sync must be skipped immediately without touching transport
    let transportCalledWhileTripped = false;
    const skippedAuto = await runCloudAppFolderSync({
      trigger: 'auto_background',
      deviceId: 'dev-1',
      transport: {
        ...quotaTransport,
        async listFiles() {
          transportCalledWhileTripped = true;
          return [];
        },
      },
      loadLocalSyncOperations: async () => localOps,
      getSnapshotForRollingBackup: async () => makeEmptySnapshot(),
      onMergeRemoteOperations: async () => {},
      isOnline: () => true,
      isHidden: () => false,
    });
    expect(skippedAuto.skipped).toBe(true);
    expect(skippedAuto.circuitBreakerTripped).toBe(true);
    expect(transportCalledWhileTripped).toBe(false);

    // Resetting breaker clears pause and allows remaining 5 ops to sync
    const resetState = resetPersistedCloudCircuitBreaker();
    expect(resetState.circuitBreaker.tripped).toBe(false);

    const retryUploads: string[] = [];
    const retryResult = await runCloudAppFolderSync({
      trigger: 'manual',
      deviceId: 'dev-1',
      transport: {
        provider: 'google_drive',
        async listFiles() {
          return [];
        },
        async downloadFileText() {
          return '';
        },
        async uploadJsonFile(fileName) {
          retryUploads.push(fileName);
          return { id: `retry-${retryUploads.length}`, name: fileName };
        },
        async deleteFile() {},
      },
      loadLocalSyncOperations: async () => localOps,
      getSnapshotForRollingBackup: async () => null,
      onMergeRemoteOperations: async () => {},
      isOnline: () => true,
      isHidden: () => false,
      nowIso: () => '2026-11-23T12:20:00.000Z',
    });

    expect(retryResult.ok).toBe(true);
    expect(retryResult.uploadedOpsCount).toBe(5);
    expect(getCloudSyncClientState().uploadedOpIdsByProvider.google_drive).toHaveLength(30);
  });

  it('clears in-memory token automatically on HTTP 401 expiry', async () => {
    updatePersistedCloudSyncSettings({
      enabled: true,
      provider: 'google_drive',
    });
    setCloudSyncMemoryToken('google_drive', 'expired-token-xyz');

    const res = await runCloudAppFolderSync({
      trigger: 'manual',
      deviceId: 'dev-1',
      transport: {
        provider: 'google_drive',
        async listFiles() {
          throw new CloudSyncTransportError('google_drive', {
            status: 401,
            kind: 'auth_expired_401',
            isQuotaBreakerTrigger: false,
            isAuthExpired: true,
            breakerStatusCode: null,
            reason: 'Expired token',
          });
        },
        async downloadFileText() {
          return '';
        },
        async uploadJsonFile() {
          return { id: '1', name: 'x' };
        },
        async deleteFile() {},
      },
      loadLocalSyncOperations: async () => [],
      getSnapshotForRollingBackup: async () => null,
      onMergeRemoteOperations: async () => {},
      isOnline: () => true,
      isHidden: () => false,
    });

    expect(res.ok).toBe(false);
    expect(res.circuitBreakerTripped).toBe(false);
    expect(hasCloudSyncMemoryToken('google_drive')).toBe(false);
  });
});

describe('storage/cloudAppFolderSync — real provider transports', () => {
  let memoryLocalStorage: Storage;
  let memorySessionStorage: Storage;

  beforeEach(() => {
    memoryLocalStorage = createMemoryStorage();
    memorySessionStorage = createMemoryStorage();
    Object.defineProperty(globalThis, 'localStorage', {
      value: memoryLocalStorage,
      configurable: true,
    });
    Object.defineProperty(globalThis, 'sessionStorage', {
      value: memorySessionStorage,
      configurable: true,
    });
    clearAllCloudSyncState();
  });

  afterEach(() => {
    clearAllCloudSyncState();
    vi.unstubAllGlobals();
  });

  function stubFetchJson(body: unknown, status = 200) {
    const mock = vi.fn(async (..._args: FetchArgs) =>
      new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
    );
    vi.stubGlobal('fetch', mock);
    return mock;
  }

  it('refuses to call Google Drive or OneDrive without a memory-only token', async () => {
    const fetchMock = stubFetchJson({ files: [] });
    const drive = createGoogleDriveAppFolderTransport();
    const oneDrive = createOneDriveAppRootTransport();

    for (const [transport, provider, reason] of [
      [drive, 'google_drive', 'Google Drive AppFolder access token is missing.'],
      [oneDrive, 'onedrive', 'OneDrive AppRoot access token is missing.'],
    ] as const) {
      await expect(transport.listFiles()).rejects.toMatchObject({
        name: 'CloudSyncTransportError',
        provider,
        classification: { kind: 'auth_expired_401', isAuthExpired: true, status: 401 },
      });
      expect(reason).toContain(provider === 'onedrive' ? 'OneDrive' : 'Google Drive');
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('lists Google Drive app-folder files, dropping rows without an id or name', async () => {
    setCloudSyncMemoryToken('google_drive', 'drive-token');
    const fetchMock = stubFetchJson({
      files: [
        { id: 'f1', name: 'cp-delta-a.json', size: '42', modifiedTime: '2026-11-23T10:00:00Z' },
        { id: 'f2', name: 'cp-delta-b.json', size: 'not-a-number' },
        { id: 'f3' },
        { name: 'no-id.json' },
      ],
    });

    const files = await createGoogleDriveAppFolderTransport().listFiles();

    expect(files).toEqual([
      { id: 'f1', name: 'cp-delta-a.json', sizeBytes: 42, modifiedAtIso: '2026-11-23T10:00:00Z' },
      { id: 'f2', name: 'cp-delta-b.json', sizeBytes: undefined, modifiedAtIso: undefined },
    ]);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toContain('spaces=appDataFolder');
    expect(url).toContain('pageSize=200');
    expect(init?.method).toBe('GET');
    expect(init?.headers).toMatchObject({ Authorization: 'Bearer drive-token' });
  });

  it('does not record clock skew from an error response (NETWORK-GAIN-LOSS-1-X)', async () => {
    resetConnectivityStateForTests();
    try {
      setCloudSyncMemoryToken('google_drive', 'drive-token');
      const skewed = new Date(Date.now() + 2 * 60 * 60_000).toUTCString();
      vi.stubGlobal(
        'fetch',
        vi.fn(async () => new Response('unavailable', { status: 503, headers: { date: skewed } }))
      );
      await expect(createGoogleDriveAppFolderTransport().listFiles()).rejects.toBeDefined();
      expect(getRecordedClockSkewMs()).toBeNull();
    } finally {
      resetConnectivityStateForTests();
    }
  });

  it('downloads Google Drive file text through the encoded media URL', async () => {
    setCloudSyncMemoryToken('google_drive', 'drive-token');
    const mock = vi.fn(async (..._args: FetchArgs) => new Response('{"format":"chunk"}', { status: 200 }));
    vi.stubGlobal('fetch', mock);

    const text = await createGoogleDriveAppFolderTransport().downloadFileText({
      id: 'folder/file 1',
      name: 'cp-delta-a.json',
    });

    expect(text).toBe('{"format":"chunk"}');
    const [url, init] = mock.mock.calls[0];
    expect(url).toBe(
      'https://www.googleapis.com/drive/v3/files/folder%2Ffile%201?alt=media'
    );
    expect(init?.method).toBe('GET');
  });

  it('creates a Google Drive file with a multipart body and falls back to the file name', async () => {
    setCloudSyncMemoryToken('google_drive', 'drive-token');
    const fetchMock = stubFetchJson({ id: 'created-1', size: '0' });

    const created = await createGoogleDriveAppFolderTransport().uploadJsonFile(
      'cp-delta-a.json',
      '{"ops":[]}'
    );

    expect(created).toEqual({
      id: 'created-1',
      name: 'cp-delta-a.json',
      sizeBytes: undefined,
      modifiedAtIso: undefined,
    });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toContain('uploadType=multipart');
    expect(init?.method).toBe('POST');
    const contentType = (init?.headers as Record<string, string>)['Content-Type'];
    const boundary = contentType.replace('multipart/related; boundary=', '');
    const body = String(init?.body);
    expect(body).toContain(`--${boundary}`);
    expect(body).toContain('"parents":["appDataFolder"]');
    expect(body).toContain('"name":"cp-delta-a.json"');
    expect(body).toContain('{"ops":[]}');
    expect(body.endsWith(`--${boundary}--`)).toBe(true);
  });

  it('patches an existing Google Drive file and keeps its id and name when the reply is empty', async () => {
    setCloudSyncMemoryToken('google_drive', 'drive-token');
    const fetchMock = stubFetchJson({});

    const updated = await createGoogleDriveAppFolderTransport().uploadJsonFile(
      'cp-delta-a.json',
      '{"ops":[1]}',
      'existing-9'
    );

    expect(updated).toEqual({
      id: 'existing-9',
      name: 'cp-delta-a.json',
      sizeBytes: undefined,
      modifiedAtIso: undefined,
    });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(
      'https://www.googleapis.com/upload/drive/v3/files/existing-9?uploadType=media&fields=id,name,size,modifiedTime'
    );
    expect(init?.method).toBe('PATCH');
    expect(init?.body).toBe('{"ops":[1]}');
  });

  it('deletes Google Drive files through the encoded file id', async () => {
    setCloudSyncMemoryToken('google_drive', 'drive-token');
    const fetchMock = vi.fn(async (..._args: FetchArgs) => new Response(null, { status: 204 }));
    vi.stubGlobal('fetch', fetchMock);

    await createGoogleDriveAppFolderTransport().deleteFile({ id: 'a b', name: 'x.json' });

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://www.googleapis.com/drive/v3/files/a%20b');
    expect(init?.method).toBe('DELETE');
  });

  it('classifies Google Drive write and read failures from the response body', async () => {
    setCloudSyncMemoryToken('google_drive', 'drive-token');
    const drive = createGoogleDriveAppFolderTransport();

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('{"error":"quota failed"}', { status: 403 }))
    );
    await expect(drive.uploadJsonFile('a.json', '{}')).rejects.toMatchObject({
      provider: 'google_drive',
      classification: { kind: 'quota_exceeded_403', isQuotaBreakerTrigger: true },
    });

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('{"error":"insufficientPermissions"}', { status: 403 }))
    );
    await expect(drive.listFiles()).rejects.toMatchObject({
      classification: { kind: 'forbidden_403_other', isQuotaBreakerTrigger: false },
    });

    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 503 })));
    await expect(drive.downloadFileText({ id: 'f1', name: 'a.json' })).rejects.toMatchObject({
      classification: { kind: 'network_or_server', status: 503 },
    });
  });

  it('still classifies a failure whose body cannot be read', async () => {
    setCloudSyncMemoryToken('google_drive', 'drive-token');
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        ({
          ok: false,
          status: 401,
          headers: { get: () => null },
          text: async () => {
            throw new Error('stream already consumed');
          },
        }) as unknown as Response
      )
    );

    await expect(createGoogleDriveAppFolderTransport().listFiles()).rejects.toMatchObject({
      classification: { kind: 'auth_expired_401', isAuthExpired: true },
    });
  });

  it('lists, downloads, uploads and deletes OneDrive AppRoot files', async () => {
    setCloudSyncMemoryToken('onedrive', 'od-token');
    const oneDrive = createOneDriveAppRootTransport();

    const listMock = stubFetchJson({
      value: [
        { id: 'i1', name: 'cp-delta.json', size: 128, lastModifiedDateTime: '2026-11-23T09:00:00Z' },
        { id: 'i2', name: 'cp-delta-2.json', size: '128' },
        { name: 'no-id.json' },
      ],
    });
    expect(await oneDrive.listFiles()).toEqual([
      { id: 'i1', name: 'cp-delta.json', sizeBytes: 128, modifiedAtIso: '2026-11-23T09:00:00Z' },
      { id: 'i2', name: 'cp-delta-2.json', sizeBytes: undefined, modifiedAtIso: undefined },
    ]);
    expect(String(listMock.mock.calls[0][0])).toContain('special/approot/children');

    const downloadMock = vi.fn(async (..._args: FetchArgs) => new Response('{"a":1}', { status: 200 }));
    vi.stubGlobal('fetch', downloadMock);
    expect(await oneDrive.downloadFileText({ id: 'i 1', name: 'cp-delta.json' })).toBe('{"a":1}');
    expect(String(downloadMock.mock.calls[0][0])).toBe(
      'https://graph.microsoft.com/v1.0/me/drive/items/i%201/content'
    );

    const uploadMock = stubFetchJson({ id: 'up-1', size: 64 });
    expect(await oneDrive.uploadJsonFile('cp delta.json', '{"ops":[]}')).toEqual({
      id: 'up-1',
      name: 'cp delta.json',
      sizeBytes: 64,
      modifiedAtIso: undefined,
    });
    const [uploadUrl, uploadInit] = uploadMock.mock.calls[0];
    expect(uploadUrl).toBe(
      'https://graph.microsoft.com/v1.0/me/drive/special/approot:/cp%20delta.json:/content'
    );
    expect(uploadInit?.method).toBe('PUT');
    expect(uploadInit?.body).toBe('{"ops":[]}');

    const deleteMock = vi.fn(async (..._args: FetchArgs) => new Response(null, { status: 204 }));
    vi.stubGlobal('fetch', deleteMock);
    await oneDrive.deleteFile({ id: 'i 1', name: 'cp-delta.json' });
    const [deleteUrl, deleteInit] = deleteMock.mock.calls[0];
    expect(deleteUrl).toBe('https://graph.microsoft.com/v1.0/me/drive/items/i%201');
    expect(deleteInit?.method).toBe('DELETE');
  });

  it('reports a OneDrive permission denial as a plain forbidden response', async () => {
    setCloudSyncMemoryToken('onedrive', 'od-token');
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('{"error":"accessNotConfigured"}', { status: 403 }))
    );

    await expect(
      createOneDriveAppRootTransport().uploadJsonFile('a.json', '{}')
    ).rejects.toMatchObject({
      provider: 'onedrive',
      classification: { kind: 'forbidden_403_other', isQuotaBreakerTrigger: false },
    });
  });

  it('fails fast without a fetch runtime and aborts a request that never answers', async () => {
    setCloudSyncMemoryToken('google_drive', 'drive-token');
    vi.stubGlobal('fetch', undefined);
    await expect(createGoogleDriveAppFolderTransport().listFiles()).rejects.toThrow(
      'Fetch API is unavailable in this runtime.'
    );

    vi.useFakeTimers();
    try {
      vi.stubGlobal(
        'fetch',
        vi.fn(
          (..._args: FetchArgs) =>
            new Promise<Response>((_resolve, reject) => {
              const signal = _args[1]?.signal;
              signal?.addEventListener('abort', () => reject(new Error('request aborted')));
            })
        )
      );
      const pending = createGoogleDriveAppFolderTransport().listFiles();
      const settled = expect(pending).rejects.toThrow('request aborted');
      await vi.advanceTimersByTimeAsync(20_001);
      await settled;
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('storage/cloudAppFolderSync — OAuth PKCE redirect', () => {
  let memorySessionStorage: Storage;

  function stubWindow(options: {
    crypto?: unknown;
    href?: string;
    origin?: string;
    pathname?: string;
    tauri?: boolean;
    loopbackRedirectUri?: string;
    pedigreeNative?: unknown;
  }): {
    assign: Mock<(url: string) => void>;
    replaceState: Mock<(data: unknown, title: string, url: string) => void>;
    pOAuth: Mock<(url: string, pendingKey: string) => Promise<boolean>>;
  } {
    const assign = vi.fn<(url: string) => void>();
    const replaceState = vi.fn<(data: unknown, title: string, url: string) => void>();
    const pOAuth = vi.fn(async (_url: string, _pendingKey: string) => true);
    const origin = options.origin ?? 'https://app.example';
    const pathname = options.pathname ?? '/pedigree/';
    const win: Record<string, unknown> = {
      crypto: options.crypto ?? globalThis.crypto,
      location: {
        origin,
        pathname,
        href: options.href ?? `${origin}${pathname}`,
        assign,
      },
      history: { replaceState },
      ...(options.tauri ? { __pOAuth: pOAuth, __TAURI_INTERNALS__: { invoke: vi.fn() } } : {}),
      ...(options.loopbackRedirectUri
        ? {
            __PEDIGREE_DESKTOP_CONFIG__: {
              oauthLoopbackRedirectUri: options.loopbackRedirectUri,
            },
          }
        : {}),
    };
    if (options.pedigreeNative) win.pedigreeNative = options.pedigreeNative;
    vi.stubGlobal('window', win);
    return { assign, replaceState, pOAuth };
  }

  beforeEach(() => {
    memorySessionStorage = createMemoryStorage();
    Object.defineProperty(globalThis, 'sessionStorage', {
      value: memorySessionStorage,
      configurable: true,
    });
    Object.defineProperty(globalThis, 'localStorage', {
      value: createMemoryStorage(),
      configurable: true,
    });
    clearAllCloudSyncState();
    vi.stubEnv('BASE_URL', '/pedigree/');
  });

  afterEach(() => {
    clearAllCloudSyncState();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('refuses a blank client id and a browser without WebCrypto PKCE', async () => {
    stubWindow({});
    await expect(startCloudOAuthPkceRedirect('google_drive', '   ')).rejects.toThrow(
      'Enter your OAuth Client ID first, or paste a memory-only access token.'
    );

    stubWindow({ crypto: {} });
    await expect(startCloudOAuthPkceRedirect('google_drive', 'client-1')).rejects.toThrow(
      'Browser WebCrypto PKCE is unavailable; paste a memory-only access token instead.'
    );
  });

  it('refuses to start when session storage is blocked', async () => {
    stubWindow({});
    Object.defineProperty(globalThis, 'sessionStorage', {
      value: {
        getItem: () => null,
        setItem: () => {
          throw new Error('storage blocked');
        },
        removeItem: () => {},
        clear: () => {},
        key: () => null,
        length: 0,
      },
      configurable: true,
    });

    await expect(startCloudOAuthPkceRedirect('onedrive', 'client-2')).rejects.toThrow(
      'Session storage is blocked in this browser; paste a memory-only access token instead.'
    );
  });

  it('stores a PKCE verifier and redirects to the provider authorize endpoint', async () => {
    const { assign } = stubWindow({});

    await startCloudOAuthPkceRedirect('google_drive', '  client-abc  ');

    const pending = JSON.parse(memorySessionStorage.getItem('pedigree.cloudPkcePending.v1') || '{}');
    expect(pending.provider).toBe('google_drive');
    expect(pending.clientId).toBe('client-abc');
    expect(pending.codeVerifier.length).toBeGreaterThan(20);
    expect(pending.state.startsWith('cpcloud_')).toBe(true);
    expect(pending.redirectUri).toBe('https://app.example/pedigree/');

    const redirect = String(assign.mock.calls[0][0]);
    const url = new URL(redirect);
    expect(`${url.origin}${url.pathname}`).toBe('https://accounts.google.com/o/oauth2/v2/auth');
    expect(url.searchParams.get('client_id')).toBe('client-abc');
    expect(url.searchParams.get('response_type')).toBe('code');
    expect(url.searchParams.get('code_challenge_method')).toBe('S256');
    expect(url.searchParams.get('code_challenge')).toBeTruthy();
    expect(url.searchParams.get('state')).toBe(pending.state);
    expect(url.searchParams.get('redirect_uri')).toBe('https://app.example/pedigree/');
  });

  it('OAUTH-REDIRECT-BASE-1 uses the build base when sign-in starts from a nested screen', async () => {
    for (const [origin, base, startPath] of [
      ['https://askkim.github.io', '/Pedigree/', '/Pedigree/settings/'],
      ['https://askkim.github.io', '/A3-5/', '/A3-5/import-export/'],
    ] as const) {
      vi.stubEnv('BASE_URL', base);
      const { assign } = stubWindow({ origin, pathname: startPath });
      await startCloudOAuthPkceRedirect('google_drive', 'client-abc');
      const pending = JSON.parse(memorySessionStorage.getItem('pedigree.cloudPkcePending.v1') || '{}');
      expect(pending.redirectUri).toBe(`${origin}${base}`);
      const url = new URL(String(assign.mock.calls[0][0]));
      expect(url.searchParams.get('redirect_uri')).toBe(`${origin}${base}`);
    }
  });

  it('uses the configured loopback redirect URI in the desktop shell', async () => {
    const { assign, pOAuth } = stubWindow({
      tauri: true,
      loopbackRedirectUri: 'http://127.0.0.1:45871/oauth/callback',
    });

    await startCloudOAuthPkceRedirect('google_drive', 'client-abc');

    const pending = JSON.parse(memorySessionStorage.getItem('pedigree.cloudPkcePending.v1') || '{}');
    expect(pending.redirectUri).toBe('http://127.0.0.1:45871/oauth/callback');
    expect(assign).not.toHaveBeenCalled();
    expect(pOAuth).toHaveBeenCalledWith(expect.any(String), 'pedigree.cloudPkcePending.v1');
    const url = new URL(String(pOAuth.mock.calls[0][0]));
    expect(url.searchParams.get('redirect_uri')).toBe(
      'http://127.0.0.1:45871/oauth/callback'
    );
  });

  it('ignores a non-loopback redirect configuration in the desktop shell', async () => {
    const { assign, pOAuth } = stubWindow({
      tauri: true,
      loopbackRedirectUri: 'https://evil.example/cb',
    });

    await startCloudOAuthPkceRedirect('google_drive', 'client-abc');

    expect(assign).not.toHaveBeenCalled();
    expect(pOAuth).toHaveBeenCalledWith(expect.any(String), 'pedigree.cloudPkcePending.v1');
    const url = new URL(String(pOAuth.mock.calls[0][0]));
    expect(url.searchParams.get('redirect_uri')).toBe('https://app.example/pedigree/');
  });

  it('redirects OneDrive sign-in to the Microsoft identity endpoint', async () => {
    const { assign } = stubWindow({});
    await startCloudOAuthPkceRedirect('onedrive', 'client-od');
    expect(String(assign.mock.calls[0][0])).toMatch(
      /^https:\/\/login\.microsoftonline\.com\/common\/oauth2\/v2\.0\/authorize\?/
    );
  });

  it('returns through the Android wrapper scheme when window.pedigreeNative is present', async () => {
    const { assign } = stubWindow({ pedigreeNative: { postMessage: vi.fn() } });

    await startCloudOAuthPkceRedirect('google_drive', 'client-abc');

    const pending = JSON.parse(memorySessionStorage.getItem('pedigree.cloudPkcePending.v1') || '{}');
    expect(pending.redirectUri).toBe('org.askkim.wrapper.oauth:/oauth2redirect');
    const url = new URL(String(assign.mock.calls[0][0]));
    expect(url.searchParams.get('redirect_uri')).toBe('org.askkim.wrapper.oauth:/oauth2redirect');
    expect(url.searchParams.get('code_challenge_method')).toBe('S256');
  });

  it('ignores a callback with no window, no pending request or a foreign state', async () => {
    expect(await consumeCloudOAuthPkceCallback()).toEqual({ handled: false });

    stubWindow({ href: 'https://app.example/pedigree/?state=cpcloud_x&code=c' });
    expect(await consumeCloudOAuthPkceCallback()).toEqual({ handled: false });

    memorySessionStorage.setItem(
      'pedigree.cloudPkcePending.v1',
      JSON.stringify({ provider: 'google_drive', clientId: 'c', codeVerifier: 'v', state: 'cpcloud_a' })
    );
    stubWindow({ href: 'https://app.example/pedigree/?state=other&code=c' });
    expect(await consumeCloudOAuthPkceCallback()).toEqual({ handled: false });
    expect(memorySessionStorage.getItem('pedigree.cloudPkcePending.v1')).toBeTruthy();
  });

  it('ignores a native result for the Google Calendar flow and keeps a pending cloud sign-in', async () => {
    stubWindow({});
    expect(
      await consumeCloudOAuthPkceCallback({
        outcome: 'code',
        code: 'auth-code',
        state: 'cpcal_1',
      })
    ).toEqual({ handled: false });

    memorySessionStorage.setItem(
      'pedigree.cloudPkcePending.v1',
      JSON.stringify({ provider: 'google_drive', clientId: 'c', codeVerifier: 'v', state: 'cpcloud_a' })
    );
    expect(
      await consumeCloudOAuthPkceCallback({
        outcome: 'code',
        code: 'auth-code',
        state: 'cpcal_1',
      })
    ).toEqual({ handled: false });
    expect(memorySessionStorage.getItem('pedigree.cloudPkcePending.v1')).toBeTruthy();
  });

  it('ignores a browser callback for the Google Calendar flow and keeps a pending cloud sign-in', async () => {
    stubWindow({ href: 'https://app.example/pedigree/?state=cpcal_1&code=auth-code' });
    expect(await consumeCloudOAuthPkceCallback()).toEqual({ handled: false });

    memorySessionStorage.setItem(
      'pedigree.cloudPkcePending.v1',
      JSON.stringify({ provider: 'google_drive', clientId: 'c', codeVerifier: 'v', state: 'cpcloud_a' })
    );
    stubWindow({ href: 'https://app.example/pedigree/?state=cpcal_1&code=auth-code' });
    expect(await consumeCloudOAuthPkceCallback()).toEqual({ handled: false });
    expect(memorySessionStorage.getItem('pedigree.cloudPkcePending.v1')).toBeTruthy();
  });

  it('reports a corrupted pending request and a state mismatch as handled errors', async () => {
    memorySessionStorage.setItem('pedigree.cloudPkcePending.v1', '{not-json');
    stubWindow({ href: 'https://app.example/pedigree/?state=cpcloud_x&code=c' });
    expect(await consumeCloudOAuthPkceCallback()).toEqual({
      handled: true,
      error: 'The saved sign-in request could not be read. Press Connect to try again.',
    });
    expect(memorySessionStorage.getItem('pedigree.cloudPkcePending.v1')).toBeNull();

    memorySessionStorage.setItem(
      'pedigree.cloudPkcePending.v1',
      JSON.stringify({ provider: 'google_drive', clientId: 'c', codeVerifier: 'v', state: 'cpcloud_a' })
    );
    stubWindow({ href: 'https://app.example/pedigree/?state=cpcloud_b&code=c' });
    expect(await consumeCloudOAuthPkceCallback()).toEqual({
      handled: true,
      error: 'Sign-in did not match this request. Press Connect to try again.',
    });
    expect(memorySessionStorage.getItem('pedigree.cloudPkcePending.v1')).toBeNull();
  });

  it('reports a declined consent and a callback without an authorization code', async () => {
    memorySessionStorage.setItem(
      'pedigree.cloudPkcePending.v1',
      JSON.stringify({ provider: 'google_drive', clientId: 'c', codeVerifier: 'v', state: 'cpcloud_a' })
    );
    stubWindow({ href: 'https://app.example/pedigree/?state=cpcloud_a&error=access_denied' });
    expect(await consumeCloudOAuthPkceCallback()).toEqual({
      handled: true,
      provider: 'google_drive',
      error: 'Sign-in was cancelled. Press Connect to try again.',
    });
    expect(memorySessionStorage.getItem('pedigree.cloudPkcePending.v1')).toBeNull();

    memorySessionStorage.setItem(
      'pedigree.cloudPkcePending.v1',
      JSON.stringify({ provider: 'google_drive', clientId: 'c', codeVerifier: 'v', state: 'cpcloud_a' })
    );
    stubWindow({ href: 'https://app.example/pedigree/?state=cpcloud_a' });
    expect(await consumeCloudOAuthPkceCallback()).toEqual({
      handled: true,
      provider: 'google_drive',
      error: 'Sign-in did not return a code. Press Connect to try again.',
    });
  });

  it('finishes a native bridge result, keeps PKCE, and uses the native redirect URI', async () => {
    memorySessionStorage.setItem(
      'pedigree.cloudPkcePending.v1',
      JSON.stringify({
        provider: 'google_drive',
        clientId: 'client-abc',
        codeVerifier: 'verifier-1',
        state: 'cpcloud_a',
        redirectUri: 'org.askkim.wrapper.oauth:/oauth2redirect',
      })
    );
    const { replaceState } = stubWindow({ href: 'https://app.example/pedigree/' });
    const fetchMock = vi.fn(async (..._args: FetchArgs) =>
      new Response(JSON.stringify({ access_token: 'ya29-token' }), { status: 200 })
    );
    vi.stubGlobal('fetch', fetchMock);

    const result = await consumeCloudOAuthPkceCallback({
      outcome: 'code',
      code: 'auth-code',
      state: 'cpcloud_a',
    });

    expect(result).toEqual({ handled: true, provider: 'google_drive' });
    expect(getCloudSyncMemoryToken('google_drive')).toBe('ya29-token');
    expect(memorySessionStorage.getItem('pedigree.cloudPkcePending.v1')).toBeNull();
    expect(replaceState).not.toHaveBeenCalled();
    const [tokenUrl, tokenInit] = fetchMock.mock.calls[0];
    expect(tokenUrl).toBe('https://oauth2.googleapis.com/token');
    const body = new URLSearchParams(String(tokenInit?.body));
    expect(body.get('code_verifier')).toBe('verifier-1');
    expect(body.get('redirect_uri')).toBe('org.askkim.wrapper.oauth:/oauth2redirect');
  });

  it('clears the pending record and explains a native cancel, mismatch or expiry', async () => {
    memorySessionStorage.setItem(
      'pedigree.cloudPkcePending.v1',
      JSON.stringify({ provider: 'google_drive', clientId: 'c', codeVerifier: 'v', state: 'cpcloud_a' })
    );
    stubWindow({});
    expect(
      await consumeCloudOAuthPkceCallback({
        outcome: 'cancelled',
        state: 'cpcloud_a',
        error: 'access_denied',
      })
    ).toEqual({
      handled: true,
      provider: 'google_drive',
      error: 'Sign-in was cancelled. Press Connect to try again.',
    });
    expect(memorySessionStorage.getItem('pedigree.cloudPkcePending.v1')).toBeNull();

    memorySessionStorage.setItem(
      'pedigree.cloudPkcePending.v1',
      JSON.stringify({ provider: 'google_drive', clientId: 'c', codeVerifier: 'v', state: 'cpcloud_a' })
    );
    const mismatch = await consumeCloudOAuthPkceCallback({
      outcome: 'code',
      code: 'auth-code',
      state: 'cpcloud_b',
    });
    expect(mismatch).toEqual({
      handled: true,
      error: 'Sign-in did not match this request. Press Connect to try again.',
    });
    expect(memorySessionStorage.getItem('pedigree.cloudPkcePending.v1')).toBeNull();

    memorySessionStorage.setItem(
      'pedigree.cloudPkcePending.v1',
      JSON.stringify({ provider: 'google_drive', clientId: 'c', codeVerifier: 'v', state: 'cpcloud_a' })
    );
    expect(
      await consumeCloudOAuthPkceCallback({ outcome: 'error', error: 'state_mismatch' })
    ).toEqual({
      handled: true,
      provider: 'google_drive',
      error: 'Sign-in did not match this request. Press Connect to try again.',
    });
    expect(memorySessionStorage.getItem('pedigree.cloudPkcePending.v1')).toBeNull();

    expect(
      await consumeCloudOAuthPkceCallback({ outcome: 'code', code: 'auth-code', state: 'cpcloud_a' })
    ).toEqual({
      handled: true,
      error: 'Sign-in expired or was already used. Press Connect to try again.',
    });
  });

  it('exchanges the authorization code for a memory-only token and cleans the URL', async () => {
    memorySessionStorage.setItem(
      'pedigree.cloudPkcePending.v1',
      JSON.stringify({
        provider: 'google_drive',
        clientId: 'client-abc',
        codeVerifier: 'verifier-1',
        state: 'cpcloud_a',
        redirectUri: 'https://app.example/pedigree/',
      })
    );
    const { replaceState } = stubWindow({
      href: 'https://app.example/pedigree/?state=cpcloud_a&code=auth-code&scope=drive#/home',
    });
    const fetchMock = vi.fn(async (..._args: FetchArgs) =>
      new Response(JSON.stringify({ access_token: 'ya29-token' }), { status: 200 })
    );
    vi.stubGlobal('fetch', fetchMock);

    const result = await consumeCloudOAuthPkceCallback();

    expect(result).toEqual({ handled: true, provider: 'google_drive' });
    expect(getCloudSyncMemoryToken('google_drive')).toBe('ya29-token');
    expect(getCloudSyncClientState().settings).toMatchObject({ enabled: true, provider: 'google_drive' });

    const [tokenUrl, tokenInit] = fetchMock.mock.calls[0];
    expect(tokenUrl).toBe('https://oauth2.googleapis.com/token');
    expect(tokenInit?.method).toBe('POST');
    const body = new URLSearchParams(String(tokenInit?.body));
    expect(body.get('grant_type')).toBe('authorization_code');
    expect(body.get('code')).toBe('auth-code');
    expect(body.get('code_verifier')).toBe('verifier-1');
    expect(body.get('client_id')).toBe('client-abc');

    expect(String(replaceState.mock.calls[0][2])).toBe('/pedigree/#/home');
    expect(memorySessionStorage.getItem('pedigree.cloudPkcePending.v1')).toBeNull();
  });

  it('reports token-exchange failures without storing a token', async () => {
    const pending = JSON.stringify({
      provider: 'onedrive',
      clientId: 'client-od',
      codeVerifier: 'verifier-2',
      state: 'cpcloud_od',
      redirectUri: 'https://app.example/pedigree/',
    });
    memorySessionStorage.setItem('pedigree.cloudPkcePending.v1', pending);
    stubWindow({ href: 'https://app.example/pedigree/?state=cpcloud_od&code=auth-code' });
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 400 })));

    expect(await consumeCloudOAuthPkceCallback()).toEqual({
      handled: true,
      provider: 'onedrive',
      error: 'OAuth token exchange failed (HTTP 400).',
    });
    expect(hasCloudSyncMemoryToken('onedrive')).toBe(false);

    memorySessionStorage.setItem('pedigree.cloudPkcePending.v1', pending);
    stubWindow({ href: 'https://app.example/pedigree/?state=cpcloud_od&code=auth-code' });
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 200 })));
    expect(await consumeCloudOAuthPkceCallback()).toEqual({
      handled: true,
      provider: 'onedrive',
      error: 'OAuth token exchange succeeded without access_token.',
    });

    memorySessionStorage.setItem('pedigree.cloudPkcePending.v1', pending);
    stubWindow({ href: 'https://app.example/pedigree/?state=cpcloud_od&code=auth-code' });
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new Error('network down');
      })
    );
    expect(await consumeCloudOAuthPkceCallback()).toEqual({
      handled: true,
      provider: 'onedrive',
      error: 'network down',
    });
    expect(hasCloudSyncMemoryToken('onedrive')).toBe(false);
  });

  it('says the persisted cloud state was unreadable instead of silently reading as never connected', () => {
    logDiagnosticEventMock.mockClear();
    (globalThis.localStorage as Storage).setItem('pedigree.cloudSyncState.v1', '{not json');

    expect(() => getCloudSyncClientState()).not.toThrow();
    expect(logDiagnosticEventMock).toHaveBeenCalledWith(
      expect.objectContaining({
        level: 'warn',
        category: 'storage',
        message: 'Cloud sync state could not be read; starting from defaults',
      })
    );
  });

  it('keeps the in-memory cloud state when a private-mode write refuses to persist it', () => {
    logDiagnosticEventMock.mockClear();
    const quotaErr = Object.assign(new Error('QuotaExceededError'), {
      name: 'QuotaExceededError',
    });
    (globalThis.localStorage as Storage).setItem = () => {
      throw quotaErr;
    };

    expect(() => updatePersistedCloudSyncSettings({ enabled: true, provider: 'google_drive' })).not.toThrow();
    expect(logDiagnosticEventMock).toHaveBeenCalledWith(
      expect.objectContaining({
        level: 'warn',
        category: 'storage',
        message: 'Cloud sync state could not be saved',
        error: quotaErr,
      })
    );
  });
});
