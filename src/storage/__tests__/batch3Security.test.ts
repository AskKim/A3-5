// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Batch 3 security regressions: a bad HTML entity must not crash PDF export,
 * cloud listing must see past 200 files, an auth/rate-limit 403 must not delete cloud backups,
 * a failed merge must not mark peer chunks seen, and unresolved conflicts are never evicted.
 * PART 2 — FOR AI / DEVELOPERS: Helium 1.2, 6.2, 6.3.
 */
import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { classifyCloudHttpResponse, MAX_PERSISTED_UPLOADED_OP_IDS } from '../../domain/cloudAppFolderSync';
import { extractHtmlDocumentTextLines } from '../../domain/pdf/htmlDocumentPdf';
import { createOutboxOperation, type SyncConflictEntry } from '../../domain/syncOutbox';
import {
  clearAllCloudSyncState,
  CloudSyncTransportError,
  createGoogleDriveAppFolderTransport,
  createOneDriveAppRootTransport,
  runCloudAppFolderSync,
  setCloudSyncMemoryToken,
  updatePersistedCloudSyncSettings,
  type CloudSyncTransport,
} from '../cloudAppFolderSync';
import { appendSyncConflictsToIdb, clearAllSyncStateInIdb, loadAllSyncConflictsFromIdb } from '../localSyncChannels';

describe('batch 3 security', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    clearAllCloudSyncState();
    await clearAllSyncStateInIdb();
  });

  it('1.2 out-of-range entities do not crash PDF text extraction', () => {
    expect(extractHtmlDocumentTextLines('<p>Doe &#x110000; &#99999999; &#xD800; ok</p>').join(' ')).toContain('ok');
  });

  it('6.2 only explicit storage-quota 403s trip the breaker', () => {
    for (const bodyText of ['', 'rateLimitExceeded', 'dailyLimitExceeded', 'userRateLimitExceeded', 'insufficientPermissions']) {
      const r = classifyCloudHttpResponse({ status: 403, bodyText, isWriteOperation: true });
      expect(r.isQuotaBreakerTrigger, bodyText).toBe(false);
    }
    expect(classifyCloudHttpResponse({ status: 403, bodyText: 'storageQuotaExceeded', isWriteOperation: true }).isQuotaBreakerTrigger).toBe(true);
    expect(MAX_PERSISTED_UPLOADED_OP_IDS).toBeGreaterThanOrEqual(5000);
  });

  it('6.2 Drive and OneDrive listing follow pagination past 200', async () => {
    setCloudSyncMemoryToken('google_drive', 'tok');
    const driveFetch = vi.fn(async (url: string) =>
      url.includes('pageToken=next')
        ? new Response(JSON.stringify({ files: [{ id: '2', name: 'b.json' }] }), { status: 200 })
        : new Response(JSON.stringify({ files: [{ id: '1', name: 'a.json' }], nextPageToken: 'next' }), { status: 200 })
    );
    vi.stubGlobal('fetch', driveFetch);
    expect((await createGoogleDriveAppFolderTransport().listFiles()).map((f) => f.id)).toEqual(['1', '2']);

    setCloudSyncMemoryToken('onedrive', 'tok');
    const next = 'https://graph.microsoft.com/v1.0/me/drive/special/approot/children?$skiptoken=x';
    vi.stubGlobal('fetch', vi.fn(async (url: string) =>
      url === next
        ? new Response(JSON.stringify({ value: [{ id: '2', name: 'b.json' }] }), { status: 200 })
        : new Response(JSON.stringify({ value: [{ id: '1', name: 'a.json' }], '@odata.nextLink': next }), { status: 200 })
    ));
    expect((await createOneDriveAppRootTransport().listFiles()).map((f) => f.id)).toEqual(['1', '2']);
    vi.unstubAllGlobals();
  });

  it('6.2 quota prune keeps the last rolling backup; peer prefix chunk is not own; failed merge retries', async () => {
    updatePersistedCloudSyncSettings({ enabled: true, provider: 'onedrive' });
    const peerOp = createOutboxOperation({ entityType: 'animal', entityUuid: 'a1', deviceId: 'dev-10', logicalCounter: 1, fieldName: 'name', newValue: 'Peer' });
    const deleted: string[] = [];
    let mergeCalls = 0;
    const transport: CloudSyncTransport = {
      provider: 'onedrive',
      listFiles: async () => [
        { id: 'peer', name: 'cp-delta-dev-10-20261123T110000Z-c001.json' },
        { id: 'r1', name: 'cp-rolling-20261120T100000Z-dev-1.json' },
      ],
      downloadFileText: async () => JSON.stringify({ format: 'pedigree-cloud-delta-chunk-v1', deviceId: 'dev-10', chunkIndex: 1, totalChunks: 1, createdAtIso: '2026-11-23T11:00:00.000Z', strategy: 'normal', operations: [peerOp] }),
      uploadJsonFile: async () => {
        throw new CloudSyncTransportError('onedrive', { status: 507, kind: 'insufficient_storage_507', isQuotaBreakerTrigger: true, isAuthExpired: false, breakerStatusCode: 507, reason: 'full' });
      },
      deleteFile: async (f) => { deleted.push(f.id); },
    };
    const localOp = createOutboxOperation({ entityType: 'animal', entityUuid: 'a2', deviceId: 'dev-1', logicalCounter: 1, fieldName: 'name', newValue: 'Local' });
    const run = () => runCloudAppFolderSync({
      trigger: 'manual', deviceId: 'dev-1', transport, uploadRollingBackup: false,
      loadLocalSyncOperations: async () => [localOp],
      getSnapshotForRollingBackup: async () => null,
      onMergeRemoteOperations: async () => { mergeCalls += 1; if (mergeCalls === 1) throw new Error('merge failed'); },
      isOnline: () => true, isHidden: () => false, nowIso: () => '2026-11-23T12:00:00.000Z',
    });
    await run();
    expect(mergeCalls).toBe(1); // dev-10 chunk not skipped as own dev-1 chunk
    await run();
    expect(mergeCalls).toBe(2); // not marked seen before the failed merge
    expect(deleted).toEqual([]); // last rolling backup survives quota prune
  });

  it('6.3 unresolved conflicts are never evicted by append or load caps', async () => {
    const mk = (i: number, resolved: boolean): SyncConflictEntry => ({
      conflict_id: `c-${i}`, entity_type: 'animal', entity_uuid: 'a1', entity_label: 'Maple',
      field_name: 'weightGrams', winning_value: i, winning_device_id: 'a', winning_timestamp: '2026-11-30T00:00:00.000Z',
      losing_value: i - 1, losing_device_id: 'b', losing_timestamp: '2026-11-30T00:00:00.000Z',
      detected_at: new Date(Date.UTC(2026, 10, 30, 0, 0, i)).toISOString(), resolved,
    });
    await appendSyncConflictsToIdb([mk(1, false), mk(2, false), mk(3, true), mk(4, true)], { maxEntries: 2 });
    const loaded = await loadAllSyncConflictsFromIdb();
    expect(loaded.filter((c) => !c.resolved).map((c) => c.conflict_id).sort()).toEqual(['c-1', 'c-2']);
    expect(loaded.length).toBeLessThanOrEqual(3);
  });
});
