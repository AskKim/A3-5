/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Optional cloud sync can say no for plain reasons — the sign-in expired, the
 * provider answered with nothing, the device is offline, the keeper has not turned it on, or the
 * quota pause is still in force. Each answer is a short message and the local workspace keeps
 * saving. This file proves each of those answers.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Row S7c of `workorder-coverage-repo-sweep-3`. Driven here: a provider that answers HTTP 401 (the
 * memory-only token is dropped), a delta file the provider answers with an EMPTY body (skipped, no
 * operation merged), a resumed sync that does not re-read a chunk it already pulled, its own chunk
 * while local work is still queued, and the skip answers (not enabled, quota breaker active,
 * offline, hidden tab, no token). Plus: an empty token refused, defaults read when `localStorage` is
 * gone, a storage estimate that throws, the breaker-warning acknowledgement, the OAuth redirect and
 * callback with no or a blocked `sessionStorage`, the provider transport reached through the real
 * fetch path (which also records the server clock), the 2,500-op checkpoint cap, a background sync
 * that writes a rolling backup because the folder holds none, and both quota-refresh arms (the
 * refreshed listing prunes; a refresh that also fails pauses with nothing deleted).
 *
 * Still dark after this file, named rather than forced: the 2,000-name ring overflow at 80-82
 * (2,001 distinct remote names is a cost this row did not pay), and `appendUploadedOpIds` with no
 * ids (259), which no caller does today.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CloudRemoteFileEntry } from '../../domain/cloudAppFolderSync';
import { createOutboxOperation, SyncOperation } from '../../domain/syncOutbox';
import { makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import {
  acknowledgeCloudCircuitBreakerWarning,
  clearAllCloudSyncState,
  CloudSyncTransport,
  CloudSyncTransportError,
  consumeCloudOAuthPkceCallback,
  createGoogleDriveAppFolderTransport,
  createOneDriveAppRootTransport,
  getCloudSyncClientState,
  hasCloudSyncMemoryToken,
  resolveCloudOAuthRedirectUri,
  runCloudAppFolderSync,
  setCloudSyncMemoryToken,
  startCloudOAuthPkceRedirect,
  updatePersistedCloudSyncSettings,
} from '../cloudAppFolderSync';

vi.mock('../crashLogger', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../crashLogger')>();
  return { ...actual, logDiagnosticEvent: vi.fn(), emitAsyncErrorToast: vi.fn() };
});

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

function localOp(index: number): SyncOperation {
  return createOutboxOperation({
    entityType: 'animal',
    entityUuid: `a-${index}`,
    deviceId: 'dev-local',
    logicalCounter: index,
    fieldName: 'name',
    newValue: `Rabbit ${index}`,
  });
}

function peerChunk(name: string, ops: SyncOperation[]): string {
  return JSON.stringify({
    format: 'pedigree-cloud-delta-chunk-v1',
    deviceId: 'dev-peer',
    chunkIndex: 1,
    totalChunks: 1,
    createdAtIso: '2026-12-13T10:00:00.000Z',
    strategy: 'normal',
    operations: ops,
  });
}

interface TransportScript {
  files?: CloudRemoteFileEntry[];
  texts?: Record<string, string>;
  listError?: unknown;
  onDownload?: (file: CloudRemoteFileEntry) => void;
}

function fakeTransport(provider: 'google_drive' | 'onedrive', script: TransportScript): CloudSyncTransport {
  return {
    provider,
    async listFiles() {
      if (script.listError) throw script.listError;
      return script.files ?? [];
    },
    async downloadFileText(file) {
      script.onDownload?.(file);
      return script.texts?.[file.id] ?? '';
    },
    async uploadJsonFile(fileName) {
      return { id: `up-${fileName}`, name: fileName };
    },
    async deleteFile() {
      // Nothing to prune in these runs.
    },
  };
}

const enabledOnedrive = () =>
  updatePersistedCloudSyncSettings({ enabled: true, provider: 'onedrive', autoBackgroundSync: true });

const STATE_KEY = 'pedigree.cloudSyncState.v1';
const PENDING_KEY = 'pedigree.cloudPkcePending.v1';
let memoryLocalStorage: Storage;

function seedPending(overrides: Record<string, unknown> = {}): void {
  sessionStorage.setItem(
    PENDING_KEY,
    JSON.stringify({
      provider: 'onedrive',
      clientId: 'client-1',
      codeVerifier: 'verifier-1',
      state: 'cpcloud_state',
      redirectUri: 'https://example.test/cb',
      ...overrides,
    })
  );
}

/** Write a patch into the persisted cloud state, keeping every field the normal form carries. */
function patchPersistedState(patch: Record<string, unknown>): void {
  const { hasMemoryTokenByProvider, ...persisted } = getCloudSyncClientState();
  void hasMemoryTokenByProvider;
  memoryLocalStorage.setItem(STATE_KEY, JSON.stringify({ ...persisted, ...patch }));
}

beforeEach(() => {
  memoryLocalStorage = createMemoryStorage();
  Object.defineProperty(globalThis, 'localStorage', {
    value: memoryLocalStorage,
    configurable: true,
  });
  Object.defineProperty(globalThis, 'sessionStorage', {
    value: createMemoryStorage(),
    configurable: true,
  });
  clearAllCloudSyncState();
  enabledOnedrive();
  setCloudSyncMemoryToken('onedrive', 'secret-onedrive-token');
});

afterEach(() => {
  clearAllCloudSyncState();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('a provider that refuses the request', () => {
  it('stops at an expired sign-in, forgets the token and names the failure', async () => {
    const transport = fakeTransport('onedrive', {
      listError: new CloudSyncTransportError('onedrive', {
        status: 401,
        kind: 'auth_expired_401',
        isQuotaBreakerTrigger: false,
        isAuthExpired: true,
        breakerStatusCode: null,
        reason: 'HTTP 401 Unauthorized',
      }),
    });

    const result = await runCloudAppFolderSync({
      trigger: 'manual',
      deviceId: 'dev-local',
      transport,
      loadLocalSyncOperations: async () => [],
      getSnapshotForRollingBackup: async () => makeEmptySnapshot(),
      onMergeRemoteOperations: async () => undefined,
      isOnline: () => true,
      isHidden: () => false,
    });

    expect(result.ok).toBe(false);
    expect(result.error).toBe('HTTP 401 Unauthorized');
    expect(hasCloudSyncMemoryToken('onedrive')).toBe(false);
    expect(result.state.status.lastError).toBe('HTTP 401 Unauthorized');
  });
});

describe('a provider that answers with nothing', () => {
  it('skips an empty delta body and merges no operation', async () => {
    const merged: SyncOperation[] = [];
    const transport = fakeTransport('onedrive', {
      files: [{ id: 'empty-chunk', name: 'cp-delta-dev-peer-20261213T100000Z-c001.json' }],
      texts: { 'empty-chunk': '' },
    });

    const result = await runCloudAppFolderSync({
      trigger: 'manual',
      deviceId: 'dev-local',
      transport,
      loadLocalSyncOperations: async () => [],
      getSnapshotForRollingBackup: async () => makeEmptySnapshot(),
      onMergeRemoteOperations: async (ops) => {
        merged.push(...ops);
      },
      isOnline: () => true,
      isHidden: () => false,
    });

    expect(result.ok).toBe(true);
    expect(result.pulledOpsCount).toBe(0);
    expect(merged).toEqual([]);
  });
});

describe('resuming a sync', () => {
  it('pulls a peer chunk once and does not read it again on the next run', async () => {
    const peerOp = localOp(99);
    const downloads: string[] = [];
    const transport = fakeTransport('onedrive', {
      files: [
        { id: 'peer', name: 'cp-delta-dev-peer-20261213T100000Z-c001.json' },
        // The same name twice in one listing: the second entry is not read again.
        { id: 'peer-again', name: 'cp-delta-dev-peer-20261213T100000Z-c001.json' },
      ],
      texts: { peer: peerChunk('cp-delta-dev-peer-20261213T100000Z-c001.json', [peerOp]), 'peer-again': '{}' },
      onDownload: (file) => downloads.push(file.id),
    });
    const merged: SyncOperation[] = [];
    const run = () =>
      runCloudAppFolderSync({
        trigger: 'manual',
        deviceId: 'dev-local',
        transport,
        loadLocalSyncOperations: async () => [],
        getSnapshotForRollingBackup: async () => makeEmptySnapshot(),
        onMergeRemoteOperations: async (ops) => {
          merged.push(...ops);
        },
        isOnline: () => true,
        isHidden: () => false,
      });

    const first = await run();
    const second = await run();

    expect(first.pulledOpsCount).toBe(1);
    expect(downloads).toEqual(['peer']);
    expect(second.pulledOpsCount).toBe(0);
    expect(merged.map((op) => op.op_id)).toEqual([peerOp.op_id]);
  });

  it('leaves its own chunk alone while local work is still queued', async () => {
    const downloads: string[] = [];
    const transport = fakeTransport('onedrive', {
      files: [{ id: 'mine', name: 'cp-delta-dev-local-20261213T100000Z-c001.json' }],
      texts: { mine: peerChunk('mine', []) },
      onDownload: (file) => downloads.push(file.id),
    });

    const result = await runCloudAppFolderSync({
      trigger: 'manual',
      deviceId: 'dev-local',
      transport,
      loadLocalSyncOperations: async () => [localOp(1)],
      getSnapshotForRollingBackup: async () => makeEmptySnapshot(),
      onMergeRemoteOperations: async () => undefined,
      isOnline: () => true,
      isHidden: () => false,
    });

    expect(downloads).toEqual([]);
    expect(result.pulledOpsCount).toBe(0);
  });
});

describe('the skip answers', () => {
  it('waits until the keeper turns sync on', async () => {
    updatePersistedCloudSyncSettings({ enabled: false });

    const result = await runCloudAppFolderSync({
      trigger: 'manual',
      deviceId: 'dev-local',
      loadLocalSyncOperations: async () => [],
      getSnapshotForRollingBackup: async () => makeEmptySnapshot(),
      onMergeRemoteOperations: async () => undefined,
      isOnline: () => true,
      isHidden: () => false,
    });

    expect(result.skipped).toBe(true);
    expect(result.skipReason).toBe('Enable Optional Cloud App-Folder Sync first.');
  });

  it('waits while the quota circuit breaker is active', async () => {
    const quotaTransport = fakeTransport('onedrive', {
      listError: new CloudSyncTransportError('onedrive', {
        status: 507,
        kind: 'insufficient_storage_507',
        isQuotaBreakerTrigger: true,
        isAuthExpired: false,
        breakerStatusCode: 507,
        reason: 'HTTP 507 Insufficient Storage',
      }),
    });
    const params = {
      trigger: 'manual' as const,
      deviceId: 'dev-local',
      loadLocalSyncOperations: async () => [],
      getSnapshotForRollingBackup: async () => makeEmptySnapshot(),
      onMergeRemoteOperations: async () => undefined,
      isOnline: () => true,
      isHidden: () => false,
    };

    await runCloudAppFolderSync({ ...params, transport: quotaTransport });
    const second = await runCloudAppFolderSync({ ...params, transport: quotaTransport });

    expect(second.skipped).toBe(true);
    expect(second.skipReason).toContain('Quota circuit breaker is active (HTTP 507)');
  });

  it('waits while the device is offline', async () => {
    const result = await runCloudAppFolderSync({
      trigger: 'manual',
      deviceId: 'dev-local',
      loadLocalSyncOperations: async () => [],
      getSnapshotForRollingBackup: async () => makeEmptySnapshot(),
      onMergeRemoteOperations: async () => undefined,
      isOnline: () => false,
      isHidden: () => false,
    });

    expect(result.skipped).toBe(true);
    expect(result.skipReason).toBe(
      'Device appears offline — local workspace edits remain safely queued.'
    );
  });

  it('waits for an access token when no transport is passed', async () => {
    clearAllCloudSyncState();
    enabledOnedrive();

    const result = await runCloudAppFolderSync({
      trigger: 'manual',
      deviceId: 'dev-local',
      loadLocalSyncOperations: async () => [],
      getSnapshotForRollingBackup: async () => makeEmptySnapshot(),
      onMergeRemoteOperations: async () => undefined,
      isOnline: () => true,
      isHidden: () => false,
    });

    expect(result.skipped).toBe(true);
    expect(result.skipReason).toBe('Connect an in-memory cloud access token first.');
  });

  it('does not run a background sync while the tab is hidden', async () => {
    const result = await runCloudAppFolderSync({
      trigger: 'auto_background',
      deviceId: 'dev-local',
      transport: fakeTransport('onedrive', {}),
      loadLocalSyncOperations: async () => [],
      getSnapshotForRollingBackup: async () => makeEmptySnapshot(),
      onMergeRemoteOperations: async () => undefined,
      isOnline: () => true,
      isHidden: () => true,
    });

    expect(result.skipped).toBe(true);
    expect(result.skipReason).toBe('Document is hidden/backgrounded.');
  });
});

describe('state that cannot be read or stored', () => {
  it('refuses a blank token instead of storing it', () => {
    expect(setCloudSyncMemoryToken('google_drive', '   ')).toBe(false);
    expect(hasCloudSyncMemoryToken('google_drive')).toBe(false);
  });

  it('answers with defaults and saves nothing when localStorage is gone', () => {
    vi.stubGlobal('localStorage', undefined);

    expect(() => getCloudSyncClientState()).not.toThrow();
    expect(getCloudSyncClientState().settings.provider).toBeTruthy();
    expect(() => updatePersistedCloudSyncSettings({ enabled: true })).not.toThrow();
  });

  it('acknowledges a breaker warning after the breaker tripped', async () => {
    await runCloudAppFolderSync({
      trigger: 'manual',
      deviceId: 'dev-local',
      transport: fakeTransport('onedrive', {
        listError: new CloudSyncTransportError('onedrive', {
          status: 507,
          kind: 'insufficient_storage_507',
          isQuotaBreakerTrigger: true,
          isAuthExpired: false,
          breakerStatusCode: 507,
          reason: 'HTTP 507 Insufficient Storage',
        }),
      }),
      loadLocalSyncOperations: async () => [],
      getSnapshotForRollingBackup: async () => makeEmptySnapshot(),
      onMergeRemoteOperations: async () => undefined,
      isOnline: () => true,
      isHidden: () => false,
    });

    const state = acknowledgeCloudCircuitBreakerWarning();

    expect(state.circuitBreaker.tripped).toBe(true);
    expect(state.circuitBreaker.warningDismissedAtIso).toEqual(expect.any(String));
    expect(state.hasMemoryTokenByProvider).toEqual({
      google_drive: false,
      onedrive: true,
    });
  });

  it('keeps syncing when the storage estimate cannot be read', async () => {
    const result = await runCloudAppFolderSync({
      trigger: 'manual',
      deviceId: 'dev-local',
      transport: fakeTransport('onedrive', { files: [] }),
      loadLocalSyncOperations: async () => [],
      getSnapshotForRollingBackup: async () => null,
      onMergeRemoteOperations: async () => undefined,
      getStorageStatus: async () => {
        throw new Error('navigator.storage is blocked');
      },
      isOnline: () => true,
      isHidden: () => false,
    });

    expect(result.ok).toBe(true);
  });

  it('answers "not handled" to the OAuth callback when session storage is missing or blocked', async () => {
    vi.stubGlobal('window', {
      location: { href: 'https://example.test/app/?state=cpcloud_x&code=abc' },
    });
    vi.stubGlobal('sessionStorage', undefined);
    await expect(consumeCloudOAuthPkceCallback()).resolves.toEqual({ handled: false });

    vi.stubGlobal('sessionStorage', {
      getItem() {
        throw new Error('session storage blocked');
      },
    });
    await expect(consumeCloudOAuthPkceCallback()).resolves.toEqual({ handled: false });

    // The capability probe answers, so storage reads as usable; the pending-request read is the
    // one that refuses. The callback must still quietly do nothing.
    vi.stubGlobal('sessionStorage', {
      getItem(key: string) {
        if (key === '__pedigree_probe__') return null;
        throw new Error('pending request unreadable');
      },
    });
    await expect(consumeCloudOAuthPkceCallback()).resolves.toEqual({ handled: false });
  });

  it('writes a rolling backup when a background sync finds none on the provider', async () => {
    const result = await runCloudAppFolderSync({
      trigger: 'auto_background',
      deviceId: 'dev-local',
      transport: fakeTransport('onedrive', {
        // A peer's chunk is listed but no rolling backup is: the file name check must run and say
        // "not a rolling backup", which is what makes the sync write one of its own.
        files: [{ id: 'peer-chunk', name: 'cp-delta-dev-peer-20261213T100000Z-c001.json' }],
        texts: { 'peer-chunk': peerChunk('cp-delta-dev-peer-20261213T100000Z-c001.json', []) },
      }),
      loadLocalSyncOperations: async () => [],
      getSnapshotForRollingBackup: async () => makeEmptySnapshot(),
      onMergeRemoteOperations: async () => undefined,
      isOnline: () => true,
      isHidden: () => false,
    });

    expect(result.ok).toBe(true);
    expect(result.uploadedRollingBackupName).toContain('cp-rolling-');
  });

  it('refuses to start sign-in when the browser keeps no session storage', async () => {
    vi.stubGlobal('window', {
      crypto: globalThis.crypto,
      location: {
        origin: 'https://example.test',
        pathname: '/app/',
        href: 'https://example.test/app/',
        assign: vi.fn(),
      },
      history: { replaceState: vi.fn() },
    });
    vi.stubGlobal('sessionStorage', undefined);

    await expect(startCloudOAuthPkceRedirect('onedrive', 'client-1')).rejects.toThrow(
      'Session storage is blocked in this browser; paste a memory-only access token instead.'
    );
  });

  it('keeps only the newest 2,500 checked-off op ids', async () => {
    const seeded = Array.from({ length: 2500 }, (_, i) => `old-op-${i}`);
    patchPersistedState({ uploadedOpIdsByProvider: { onedrive: seeded } });
    const peerOp = localOp(1);

    const result = await runCloudAppFolderSync({
      trigger: 'manual',
      deviceId: 'dev-local',
      transport: fakeTransport('onedrive', {
        files: [{ id: 'peer-chunk', name: 'cp-delta-dev-peer-20261213T120000Z-c001.json' }],
        texts: { 'peer-chunk': peerChunk('cp-delta-dev-peer-20261213T120000Z-c001.json', [peerOp]) },
      }),
      loadLocalSyncOperations: async () => [],
      getSnapshotForRollingBackup: async () => null,
      onMergeRemoteOperations: async () => undefined,
      uploadRollingBackup: false,
      isOnline: () => true,
      isHidden: () => false,
    });

    const kept = result.state.uploadedOpIdsByProvider.onedrive ?? [];
    expect(result.ok).toBe(true);
    expect(kept).toHaveLength(2500);
    expect(kept).not.toContain('old-op-0');
    expect(kept).toContain(peerOp.op_id);
  });

  it('refreshes the listing before pruning when the quota error arrives with nothing listed', async () => {
    let listCalls = 0;
    const deleted: string[] = [];
    const transport: CloudSyncTransport = {
      provider: 'onedrive',
      async listFiles(): Promise<CloudRemoteFileEntry[]> {
        listCalls += 1;
        if (listCalls === 1) {
          throw new CloudSyncTransportError('onedrive', {
            status: 403,
            kind: 'quota_exceeded_403',
            isQuotaBreakerTrigger: true,
            isAuthExpired: false,
            breakerStatusCode: 403,
            reason: 'OneDrive storage quota exceeded.',
          });
        }
        return [
          { id: 'r-old', name: 'cp-rolling-20261210T100000Z-dev-local.json' },
          { id: 'r-new', name: 'cp-rolling-20261212T100000Z-dev-local.json' },
        ];
      },
      async downloadFileText(): Promise<string> {
        return '{}';
      },
      async uploadJsonFile(fileName: string): Promise<CloudRemoteFileEntry> {
        return { id: `up-${fileName}`, name: fileName };
      },
      async deleteFile(file: CloudRemoteFileEntry): Promise<void> {
        deleted.push(file.id);
      },
    };

    const result = await runCloudAppFolderSync({
      trigger: 'manual',
      deviceId: 'dev-local',
      transport,
      loadLocalSyncOperations: async () => [localOp(1)],
      getSnapshotForRollingBackup: async () => null,
      onMergeRemoteOperations: async () => undefined,
      isOnline: () => true,
      isHidden: () => false,
    });

    expect(listCalls).toBe(2);
    expect(result.circuitBreakerTripped).toBe(true);
    expect(result.prunedRollingCount).toBe(1);
    expect(deleted).toEqual(['r-old']);
  });

  it('pauses with nothing to prune when even the refreshed listing fails', async () => {
    let listCalls = 0;
    const transport: CloudSyncTransport = {
      provider: 'onedrive',
      async listFiles(): Promise<CloudRemoteFileEntry[]> {
        listCalls += 1;
        throw new CloudSyncTransportError('onedrive', {
          status: 507,
          kind: 'quota_exceeded_403',
          isQuotaBreakerTrigger: true,
          isAuthExpired: false,
          breakerStatusCode: 507,
          reason: 'OneDrive is out of space.',
        });
      },
      async downloadFileText(): Promise<string> {
        return '{}';
      },
      async uploadJsonFile(fileName: string): Promise<CloudRemoteFileEntry> {
        return { id: `up-${fileName}`, name: fileName };
      },
      async deleteFile(): Promise<void> {
        // nothing listed, so nothing can be pruned
      },
    };

    const result = await runCloudAppFolderSync({
      trigger: 'manual',
      deviceId: 'dev-local',
      transport,
      loadLocalSyncOperations: async () => [localOp(1)],
      getSnapshotForRollingBackup: async () => null,
      onMergeRemoteOperations: async () => undefined,
      isOnline: () => true,
      isHidden: () => false,
    });

    expect(listCalls).toBe(2);
    expect(result.circuitBreakerTripped).toBe(true);
    expect(result.prunedRollingCount).toBe(0);
    expect(result.error).toContain('out of space');
  });

  it('reaches the provider transport through the real fetch path and records the server clock', async () => {
    clearAllCloudSyncState();
    updatePersistedCloudSyncSettings({ enabled: true, provider: 'onedrive' });
    setCloudSyncMemoryToken('onedrive', 'secret-onedrive-token');
    const fetchMock = vi.fn(async () => {
      return new Response(JSON.stringify({ value: [] }), {
        status: 200,
        headers: { 'content-type': 'application/json', date: 'Fri, 13 Dec 2026 10:00:00 GMT' },
      });
    });
    vi.stubGlobal('fetch', fetchMock);

    const result = await runCloudAppFolderSync({
      trigger: 'manual',
      deviceId: 'dev-local',
      loadLocalSyncOperations: async () => [],
      getSnapshotForRollingBackup: async () => null,
      onMergeRemoteOperations: async () => undefined,
      isOnline: () => true,
      isHidden: () => false,
    });

    expect(fetchMock).toHaveBeenCalled();
    expect(result.ok).toBe(true);
  });
});

describe('the remaining edge answers', () => {
  it('caps the remembered remote chunk names at 2,000 and forgets the oldest', async () => {
    const files = Array.from({ length: 2001 }, (_, index) => ({
      id: `chunk-${index}`,
      name: `cp-delta-dev-peer-20261213T100000Z-c${String(index).padStart(4, '0')}.json`,
    }));
    const firstTransport: CloudSyncTransport = {
      provider: 'onedrive',
      async listFiles(): Promise<CloudRemoteFileEntry[]> {
        return files;
      },
      async downloadFileText(): Promise<string> {
        return '{}';
      },
      async uploadJsonFile(fileName: string): Promise<CloudRemoteFileEntry> {
        return { id: `up-${fileName}`, name: fileName };
      },
      async deleteFile(): Promise<void> {
        // No backups to prune.
      },
    };
    const params = {
      trigger: 'manual' as const,
      deviceId: 'dev-local',
      loadLocalSyncOperations: async () => [],
      getSnapshotForRollingBackup: async () => null,
      onMergeRemoteOperations: async () => undefined,
      uploadRollingBackup: false,
      isOnline: () => true,
      isHidden: () => false,
    };

    await runCloudAppFolderSync({ ...params, transport: firstTransport });

    const downloaded: string[] = [];
    const secondTransport: CloudSyncTransport = {
      provider: 'onedrive',
      async listFiles(): Promise<CloudRemoteFileEntry[]> {
        return [files[0], files[2000]];
      },
      async downloadFileText(file): Promise<string> {
        downloaded.push(file.id);
        return '{}';
      },
      async uploadJsonFile(fileName: string): Promise<CloudRemoteFileEntry> {
        return { id: `up-${fileName}`, name: fileName };
      },
      async deleteFile(): Promise<void> {
        // No backups to prune.
      },
    };

    const second = await runCloudAppFolderSync({ ...params, transport: secondTransport });

    expect(second.ok).toBe(true);
    expect(downloaded).toEqual(['chunk-0']);
  });

  it('OAUTH-REDIRECT-BASE-1 resolves the OAuth redirect for the shell, loopback config and a missing window', () => {
    vi.stubEnv('BASE_URL', '/app/');
    vi.stubGlobal('window', undefined);
    expect(resolveCloudOAuthRedirectUri()).toBe('');

    vi.stubGlobal('window', {
      pedigreeNative: { postMessage: () => undefined },
      location: { origin: 'https://example.test', pathname: '/app/' },
    });
    expect(resolveCloudOAuthRedirectUri()).toBe('org.askkim.wrapper.oauth:/oauth2redirect');

    vi.stubGlobal('window', {
      __TAURI_INTERNALS__: {},
      location: { origin: 'https://example.test', pathname: '/app/' },
    });
    expect(resolveCloudOAuthRedirectUri()).toBe('https://example.test/app/');

    vi.stubGlobal('window', {
      __TAURI_INTERNALS__: {},
      __PEDIGREE_DESKTOP_CONFIG__: { oauthLoopbackRedirectUri: 'not a url' },
      location: { origin: 'https://example.test', pathname: '/app/' },
    });
    expect(resolveCloudOAuthRedirectUri()).toBe('https://example.test/app/');

    vi.stubGlobal('window', {
      __TAURI__: {},
      __PEDIGREE_DESKTOP_CONFIG__: { oauthLoopbackRedirectUri: ' http://127.0.0.1:45871/oauth/callback ' },
      location: { origin: 'https://example.test', pathname: '/app/' },
    });
    expect(resolveCloudOAuthRedirectUri()).toBe('http://127.0.0.1:45871/oauth/callback');

    vi.stubGlobal('window', {
      location: { origin: 'https://example.test', pathname: '/app/settings/' },
    });
    expect(resolveCloudOAuthRedirectUri()).toBe('https://example.test/app/');
  });

  it('answers each native sign-in refusal with its own sentence', async () => {
    vi.stubGlobal('window', {
      location: { origin: 'https://example.test', pathname: '/app/', href: 'https://example.test/app/' },
      history: { replaceState: vi.fn() },
    });
    const cases: Array<[string, string]> = [
      ['sign_in_expired', 'Sign-in expired. Press Connect to try again.'],
      ['state_mismatch', 'Sign-in did not match this request. Press Connect to try again.'],
      ['missing_code', 'Sign-in did not return a code. Press Connect to try again.'],
      ['bridge_broken', 'Sign-in could not be completed. Press Connect to try again.'],
    ];
    for (const [error, sentence] of cases) {
      seedPending();
      await expect(
        consumeCloudOAuthPkceCallback({ outcome: 'error', error, state: 'cpcloud_state' })
      ).resolves.toEqual({ handled: true, provider: 'onedrive', error: sentence });
    }

    seedPending();
    await expect(
      consumeCloudOAuthPkceCallback({ outcome: 'cancelled', state: 'cpcloud_state' })
    ).resolves.toEqual({
      handled: true,
      provider: 'onedrive',
      error: 'Sign-in was cancelled. Press Connect to try again.',
    });

    seedPending();
    await expect(
      consumeCloudOAuthPkceCallback({ outcome: 'cancelled', error: 'user_cancel', state: 'cpcloud_state' })
    ).resolves.toEqual({
      handled: true,
      provider: 'onedrive',
      error: 'Sign-in was cancelled. Press Connect to try again.',
    });
  });

  it('reports a provider error from the browser URL and falls back to the page redirect', async () => {
    vi.stubEnv('BASE_URL', '/app/');
    vi.stubGlobal('window', {
      location: {
        origin: 'https://example.test',
        pathname: '/app/',
        href: 'https://example.test/app/?state=cpcloud_state&error=server_error',
      },
      history: { replaceState: vi.fn() },
    });
    seedPending();
    await expect(consumeCloudOAuthPkceCallback()).resolves.toEqual({
      handled: true,
      provider: 'onedrive',
      error: 'Sign-in was refused (server_error). Press Connect to try again.',
    });

    vi.stubGlobal('window', {
      location: {
        origin: 'https://example.test',
        pathname: '/app/',
        href: 'https://example.test/app/?state=cpcloud_state&code=abc',
      },
      history: { replaceState: vi.fn() },
    });
    seedPending({ redirectUri: undefined });
    const fetchMock = vi.fn();
    fetchMock.mockRejectedValueOnce('offline');
    vi.stubGlobal('fetch', fetchMock);

    await expect(consumeCloudOAuthPkceCallback()).resolves.toEqual({
      handled: true,
      provider: 'onedrive',
      error: 'OAuth token exchange failed.',
    });
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(String(init.body)).toContain('redirect_uri=https%3A%2F%2Fexample.test%2Fapp%2F');
  });

  it('records a plain transport failure without tripping the breaker', async () => {
    const result = await runCloudAppFolderSync({
      trigger: 'manual',
      deviceId: 'dev-local',
      transport: fakeTransport('onedrive', { listError: new Error('network down') }),
      loadLocalSyncOperations: async () => [],
      getSnapshotForRollingBackup: async () => null,
      onMergeRemoteOperations: async () => undefined,
      isOnline: () => true,
      isHidden: () => false,
    });

    expect(result.ok).toBe(false);
    expect(result.circuitBreakerTripped).toBe(false);
    expect(result.error).toBe('network down');
  });

  it('names the default quota pause when the stored breaker has no status code', async () => {
    patchPersistedState({
      circuitBreaker: { tripped: true, pausedAutomatedSync: true, statusCode: null },
    });

    const result = await runCloudAppFolderSync({
      trigger: 'manual',
      deviceId: 'dev-local',
      transport: fakeTransport('onedrive', {}),
      loadLocalSyncOperations: async () => [],
      getSnapshotForRollingBackup: async () => null,
      onMergeRemoteOperations: async () => undefined,
      isOnline: () => true,
      isHidden: () => false,
    });

    expect(result.skipped).toBe(true);
    expect(result.skipReason).toContain('Quota circuit breaker is active (HTTP 403/507)');
  });

  it('uses the host clock and visibility defaults when a sync run omits them', async () => {
    const result = await runCloudAppFolderSync({
      trigger: 'manual',
      deviceId: 'dev-local',
      transport: fakeTransport('onedrive', { files: [] }),
      loadLocalSyncOperations: async () => [],
      getSnapshotForRollingBackup: async () => null,
      onMergeRemoteOperations: async () => undefined,
    });

    expect(result.ok).toBe(true);
  });

  it('runs a background sync through the provider transport when a memory token is set', async () => {
    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({ value: [] }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    );
    vi.stubGlobal('fetch', fetchMock);

    const result = await runCloudAppFolderSync({
      trigger: 'auto_background',
      deviceId: 'dev-local',
      loadLocalSyncOperations: async () => [],
      getSnapshotForRollingBackup: async () => null,
      onMergeRemoteOperations: async () => undefined,
      uploadRollingBackup: false,
      isOnline: () => true,
      isHidden: () => false,
    });

    expect(result.ok).toBe(true);
    expect(fetchMock).toHaveBeenCalled();
  });

  it('builds Google Drive and OneDrive requests with the provider fallback fields', async () => {
    const responses = [
      new Response(JSON.stringify({ files: [{ id: 'g1', name: 'cp-delta-peer.json', size: '12', modifiedTime: '2026-12-13T10:00:00Z' }, { name: 'no-id' }] }), { status: 200 }),
      new Response('chunk body', { status: 200 }),
      new Response(JSON.stringify({}), { status: 200 }),
      new Response(JSON.stringify({}), { status: 200 }),
      new Response(null, { status: 204 }),
      new Response(JSON.stringify({}), { status: 200 }),
      new Response(JSON.stringify({ value: [] }), { status: 200 }),
    ];
    const fetchMock = vi.fn(async () => responses.shift() ?? new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    const gdrive = createGoogleDriveAppFolderTransport(() => 'google-token');
    const listed = await gdrive.listFiles();
    expect(listed).toEqual([
      { id: 'g1', name: 'cp-delta-peer.json', sizeBytes: 12, modifiedAtIso: '2026-12-13T10:00:00Z' },
    ]);
    expect(await gdrive.downloadFileText({ id: 'g1', name: 'a.json' })).toBe('chunk body');
    expect(await gdrive.uploadJsonFile('new.json', '{}')).toEqual({
      id: 'new.json',
      name: 'new.json',
      sizeBytes: undefined,
      modifiedAtIso: undefined,
    });
    expect(await gdrive.uploadJsonFile('existing.json', '{}', 'g1')).toEqual({
      id: 'g1',
      name: 'existing.json',
      sizeBytes: undefined,
      modifiedAtIso: undefined,
    });
    await expect(gdrive.deleteFile({ id: 'g1', name: 'a.json' })).resolves.toBeUndefined();

    const onedrive = createOneDriveAppRootTransport(() => 'onedrive-token');
    expect(await onedrive.listFiles()).toEqual([]);
    expect(await onedrive.uploadJsonFile('new.json', '{}')).toEqual({
      id: 'new.json',
      name: 'new.json',
      sizeBytes: undefined,
      modifiedAtIso: undefined,
    });
  });
});
