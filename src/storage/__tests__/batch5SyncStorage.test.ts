// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Batch 5 storage/hooks: Helium 6.5 (re-check inside lock), 6.7 (exported only
 * after the write lands), 6.9 (double-resolve, retained ops, batched saves),
 * 6.12 (remote cap, poisoned chunk, boundary, UTF-8 bytes, filename sanitize).
 */
import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createOutboxOperation, type SyncConflictEntry, type SyncOperation } from '../../domain/syncOutbox';
import {
  clearAllCloudSyncState,
  CloudSyncTransportError,
  createGoogleDriveAppFolderTransport,
  runCloudAppFolderSync,
  setCloudSyncMemoryToken,
  updatePersistedCloudSyncSettings,
  type CloudSyncTransport,
} from '../cloudAppFolderSync';
import {
  buildDeltaFilePayload,
  clearAllSyncStateInIdb,
  getExportedSyncCounter,
  parseDeltaFileJson,
  syncWithPickedDirectory,
} from '../localSyncChannels';
import {
  resolveAllSyncConflictsAction,
  resolveSyncConflictAction,
  type SyncConflictResolutionDeps,
} from '../../hooks/workspaceStore/useSyncConflictResolution';
import type { WorkspaceSnapshot } from '../../domain/models';

const localOp = (counter: number, deviceId = 'dev-1') =>
  createOutboxOperation({ entityType: 'animal', entityUuid: 'a1', deviceId, logicalCounter: counter, fieldName: 'name', newValue: 'Local' });

describe('batch 5 sync storage', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    clearAllCloudSyncState();
    await clearAllSyncStateInIdb();
  });

  it('6.7 building a delta payload does not mark ops exported', () => {
    const payload = buildDeltaFilePayload('dev-1', [localOp(1), localOp(2)]);
    expect(payload.operations).toHaveLength(2);
    expect(getExportedSyncCounter('dev-1')).toBe(0);
  });

  it('6.7 folder sync marks exported only after the delta write succeeds; filename is sanitized', async () => {
    const written: string[] = [];
    const dirHandle = {
      name: 'Sync',
      entries: async function* () { /* no peers */ },
      getFileHandle: async (name: string) => {
        written.push(name);
        return {
          createWritable: async () => ({ write: async () => undefined, close: async () => undefined }),
        };
      },
    };
    await syncWithPickedDirectory({
      deviceId: '../evil device',
      localOperations: [localOp(3, '../evil device')],
      masterBackupJson: '{}',
      dirHandleOverride: dirHandle as never,
    });
    expect(written[0]).toMatch(/^delta_[A-Za-z0-9_-]+\.json$/);
    expect(written[0]).not.toContain('..');
    expect(getExportedSyncCounter('../evil device')).toBe(3);
  });

  it('6.7 a failed folder write leaves ops unexported', async () => {
    const dirHandle = {
      name: 'Sync',
      entries: async function* () { /* no peers */ },
      getFileHandle: async () => ({
        createWritable: async () => ({
          write: async () => { throw new Error('disk full'); },
          close: async () => undefined,
        }),
      }),
    };
    await expect(syncWithPickedDirectory({
      deviceId: 'dev-9',
      localOperations: [localOp(4, 'dev-9')],
      masterBackupJson: '{}',
      dirHandleOverride: dirHandle as never,
    })).rejects.toThrow();
    expect(getExportedSyncCounter('dev-9')).toBe(0);
  });

  it('6.12 delta size check counts UTF-8 bytes, not UTF-16 units', () => {
    // 18M euro signs: 18M UTF-16 units but 54MB of UTF-8, past the 50MB cap.
    const text = '€'.repeat(18_000_000);
    expect(() => parseDeltaFileJson(text)).toThrow(/too large|exceeds|limit/i);
  });

  it('6.5 a queued sync re-checks the breaker inside the lock and skips', async () => {
    updatePersistedCloudSyncSettings({ enabled: true, provider: 'onedrive' });
    let releaseList!: () => void;
    const gate = new Promise<void>((r) => { releaseList = r; });
    const quotaTransport: CloudSyncTransport = {
      provider: 'onedrive',
      listFiles: async () => { await gate; return []; },
      downloadFileText: async () => '{}',
      uploadJsonFile: async () => {
        throw new CloudSyncTransportError('onedrive', { status: 507, kind: 'insufficient_storage_507', isQuotaBreakerTrigger: true, isAuthExpired: false, breakerStatusCode: 507, reason: 'full' });
      },
      deleteFile: async () => undefined,
    };
    const secondList = vi.fn(async () => []);
    const secondTransport: CloudSyncTransport = { ...quotaTransport, listFiles: secondList };
    const params = (transport: CloudSyncTransport) => ({
      trigger: 'manual' as const, deviceId: 'dev-1', transport, uploadRollingBackup: false,
      loadLocalSyncOperations: async () => [localOp(1)],
      getSnapshotForRollingBackup: async () => null,
      onMergeRemoteOperations: async () => undefined,
      isOnline: () => true, isHidden: () => false, nowIso: () => '2026-11-23T12:00:00.000Z',
    });
    const first = runCloudAppFolderSync(params(quotaTransport));
    const second = runCloudAppFolderSync(params(secondTransport));
    releaseList();
    const [, secondResult] = await Promise.all([first, second]);
    expect(secondList).not.toHaveBeenCalled();
    expect(secondResult.skipped).toBe(true);
    expect(secondResult.circuitBreakerTripped).toBe(true);
  });

  it('6.12 oversized remote chunks are not downloaded and poisoned chunks are not retried forever', async () => {
    updatePersistedCloudSyncSettings({ enabled: true, provider: 'onedrive' });
    const download = vi.fn(async (_file: { id: string }) => 'not json{{{');
    const transport: CloudSyncTransport = {
      provider: 'onedrive',
      listFiles: async () => [
        { id: 'big', name: 'cp-delta-dev-2-20261123T110000Z-c001.json', sizeBytes: 60 * 1024 * 1024 },
        { id: 'bad', name: 'cp-delta-dev-2-20261123T110001Z-c001.json', sizeBytes: 10 },
      ],
      downloadFileText: download,
      uploadJsonFile: async (name) => ({ id: name, name }),
      deleteFile: async () => undefined,
    };
    const run = () => runCloudAppFolderSync({
      trigger: 'manual', deviceId: 'dev-1', transport, uploadRollingBackup: false,
      loadLocalSyncOperations: async () => [],
      getSnapshotForRollingBackup: async () => null,
      onMergeRemoteOperations: async () => undefined,
      isOnline: () => true, isHidden: () => false, nowIso: () => '2026-11-23T12:00:00.000Z',
    });
    await run();
    await run();
    // Only the poisoned chunk was ever downloaded, and only once.
    expect(download).toHaveBeenCalledTimes(1);
    expect(download.mock.calls[0]?.[0].id).toBe('bad');
  });

  it('6.12 Drive multipart boundary carries a random suffix', async () => {
    setCloudSyncMemoryToken('google_drive', 'tok');
    let body = '';
    vi.stubGlobal('fetch', vi.fn(async (_url: string, init: { body: string }) => {
      body = init.body;
      return new Response(JSON.stringify({ id: '1', name: 'x.json' }), { status: 200 });
    }));
    await createGoogleDriveAppFolderTransport().uploadJsonFile('x.json', '{"a":1}');
    vi.unstubAllGlobals();
    expect(body).toMatch(/--cp_drive_boundary_[a-z0-9]+_[a-z0-9]{8,}--/);
  });
});

describe('6.9 conflict resolution', () => {
  const conflict = (over: Partial<SyncConflictEntry> = {}): SyncConflictEntry => ({
    conflict_id: 'c1', entity_type: 'animal', entity_uuid: 'u1', entity_label: 'Doe',
    field_name: 'weightGrams', winning_value: 4200, losing_value: 3900,
    winning_device_id: 'a', winning_timestamp: '2026-01-01T00:00:00.000Z',
    losing_device_id: 'b', losing_timestamp: '2026-01-01T00:00:00.000Z',
    detected_at: '2026-01-01T00:00:00.000Z', resolved: false, ...over,
  });
  const opStub = (id: string) => ({ op_id: id } as unknown as SyncOperation);

  function makeDeps(over: Partial<SyncConflictResolutionDeps> = {}) {
    const retained = [opStub('kept')];
    const deps: SyncConflictResolutionDeps = {
      enqueueStoreMutation: (async (task: () => Promise<unknown>) => task()) as never,
      snapshotRef: { current: { animals: [] } as unknown as WorkspaceSnapshot },
      syncConflicts: [conflict()],
      setSyncConflicts: vi.fn() as never,
      syncOperationsRef: { current: [] },
      syncOperationsHydratedRef: { current: true },
      setSyncOperations: vi.fn() as never,
      deviceId: 'dev-1',
      allocateNextLogicalCounter: () => 41,
      nextEntityRev: () => 7,
      nowIsoUtc: () => '2026-01-02T00:00:00.000Z',
      loadSyncOperations: async () => [],
      replaceSnapshot: vi.fn(async () => undefined),
      replaceSyncOperations: vi.fn(async () => retained),
      rebuildMaxRevIndex: vi.fn(),
      saveConflict: vi.fn(async () => undefined),
      reloadFromAdapter: vi.fn(async () => undefined),
      notify: vi.fn(),
      reportPersistenceFailure: vi.fn(),
      engine: {
        createOperation: vi.fn(() => opStub('new')) as never,
        mergeOperations: vi.fn(() => ({
          nextSnapshot: { animals: [] },
          mergedOperations: [opStub('m1'), opStub('m2')],
          newConflicts: [],
          appliedOpCount: 1,
        })) as never,
      },
      ...over,
    };
    return { deps, retained };
  }

  it('an already-resolved conflict is never re-applied', async () => {
    const { deps } = makeDeps({ syncConflicts: [conflict({ resolved: true })] });
    await resolveSyncConflictAction(deps, 'c1', 'losing');
    expect(deps.replaceSnapshot).not.toHaveBeenCalled();
    expect(deps.saveConflict).not.toHaveBeenCalled();
  });

  it('in-memory ops match the retained set persistence kept', async () => {
    const { deps, retained } = makeDeps();
    await resolveSyncConflictAction(deps, 'c1', 'winning');
    expect(deps.syncOperationsRef.current).toEqual(retained);
    expect(deps.setSyncOperations).toHaveBeenCalledWith(retained);
    expect(deps.rebuildMaxRevIndex).toHaveBeenCalledWith(retained);
  });

  it('resolve-all saves resolved conflicts in one batch when a batch saver exists', async () => {
    const saveConflicts = vi.fn(async (_rows: SyncConflictEntry[]) => undefined);
    const { deps } = makeDeps({
      syncConflicts: [conflict(), conflict({ conflict_id: 'c2' })],
      saveConflicts,
    } as Partial<SyncConflictResolutionDeps>);
    const count = await resolveAllSyncConflictsAction(deps, 'winning');
    expect(count).toBe(2);
    expect(saveConflicts).toHaveBeenCalledTimes(1);
    expect(saveConflicts.mock.calls[0][0]).toHaveLength(2);
    expect(deps.saveConflict).not.toHaveBeenCalled();
  });
});
