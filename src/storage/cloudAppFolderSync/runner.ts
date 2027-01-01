/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Runs one optional cloud app-folder sync cycle and finishes the OAuth sign-in callback, keeping local data safe when the cloud fails or the account is over quota.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `runCloudAppFolderSync` executes an AppFolder/AppRoot sync cycle inside a cross-tab lock with delta chunks, rolling backups and a quota circuit breaker; `consumeCloudOAuthPkceCallback` finishes the OAuth PKCE redirect from the browser URL or the Android wrapper's `OAUTH_RESULT`.
 */

import {
  CloudDeltaChunkBundle,
  CloudQuotaCircuitBreakerState,
  CloudRemoteFileEntry,
  CloudSyncClientState,
  DeviceCapabilityTierNumber,
  MAX_DELTA_JSON_BYTES,
  StorageProtectionStatus,
  SyncOperation,
  WorkspaceSnapshot,
  buildCloudRollingBackupEnvelope,
  buildRollingCloudBackupFileName,
  checkStorageStatus,
  clearCloudSyncMemoryToken,
  CLOUD_OAUTH_STATE_PREFIX,
  CLOUD_PKCE_PENDING_SS_KEY,
  CloudSyncProvider,
  NativeOAuthRedirectResult,
  getSafeSessionStorage,
  recordAcceptedResponseDateSkew,
  resolveCloudOAuthRedirectUri,
  setCloudSyncMemoryToken,
  updatePersistedCloudSyncSettings,
  detectCurrentDeviceCapability,
  emitAsyncErrorToast,
  getAdjustedNowIsoUtc,
  getCloudSyncClientState,
  getEffectiveOnlineStatus,
  hasCloudSyncMemoryToken,
  isCloudDeltaChunkFileName,
  isDocumentHidden,
  isRollingCloudBackupFileName,
  isValidSyncOperation,
  logDiagnosticEvent,
  planIncrementalCloudDeltaChunks,
  readPersistedCloudSyncState,
  rememberSeenRemoteChunkName,
  seenRemoteChunkNamesByProvider,
  selectRollingCloudBackupsToPrune,
  shouldRunAutomatedCloudSync,
  tripCloudQuotaCircuitBreaker,
  utf8ByteLength,
  withCrossTabLock,
  writePersistedCloudSyncState,
} from './shared';
import { scopeStorageKey } from './shared';
import {
  appendUploadedOpIds,
  CLOUD_REQUEST_TIMEOUT_MS,
  CloudSyncDownloadTooLargeError,
  fetchWithTimeout,
} from './httpHelpers';
import { createCloudSyncTransport } from './transports';
import { CloudSyncTransportError } from './httpHelpers';
import type { CloudSyncTransport } from './httpHelpers';

const CLOUD_SYNC_CROSS_TAB_LOCK = scopeStorageKey('pedigree_cloud_appfolder_sync_v1');

function fnv1a32(input: string, seed: number): number {
  let hash = seed >>> 0;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

/**
 * Chunk file name keyed on the ordered operation ids in the chunk, so a retry of
 * the same pending chunk writes the same far-side file instead of a second copy.
 */
function buildRetryStableChunkFileName(deviceSlug: string, bundle: CloudDeltaChunkBundle): string {
  const key = bundle.operations.map((op) => op.op_id).join('|');
  const high = fnv1a32(key, 0x811c9dc5);
  const low = fnv1a32(key, 0x9e3779b9);
  const combined = high * 0x10000 + (low & 0xffff);
  const digits = String(combined % 100000000000000).padStart(14, '0');
  const idx = String(Math.max(1, bundle.chunkIndex)).padStart(3, '0');
  return `cp-delta-${deviceSlug}-${digits.slice(0, 8)}T${digits.slice(8)}Z-c${idx}.json`;
}

interface RunCloudAppFolderSyncParams {
  trigger: 'auto_background' | 'manual';
  deviceId: string;
  loadLocalSyncOperations: () => Promise<SyncOperation[]>;
  getSnapshotForRollingBackup: () => Promise<WorkspaceSnapshot | null>;
  onMergeRemoteOperations: (ops: SyncOperation[]) => Promise<void>;
  uploadRollingBackup?: boolean;
  transport?: CloudSyncTransport;
  getStorageStatus?: () => Promise<StorageProtectionStatus>;
  getDeviceTier?: () => DeviceCapabilityTierNumber;
  isOnline?: () => boolean;
  isHidden?: () => boolean;
  nowIso?: () => string;
}

export interface RunCloudAppFolderSyncResult {
  ok: boolean;
  skipped: boolean;
  skipReason?: string;
  circuitBreakerTripped: boolean;
  prunedRollingCount: number;
  pulledOpsCount: number;
  uploadedOpsCount: number;
  uploadedChunksCount: number;
  uploadedRollingBackupName: string | null;
  chunkStrategy: 'normal' | 'tight_storage_incremental';
  error?: string;
  state: CloudSyncClientState;
}

async function pruneOldestRollingBackupsBestEffort(
  transport: CloudSyncTransport,
  remoteFiles: CloudRemoteFileEntry[],
  keepCount: number
): Promise<number> {
  const toDelete = selectRollingCloudBackupsToPrune(remoteFiles, keepCount);
  let deleted = 0;
  for (const file of toDelete) {
    try {
      await transport.deleteFile(file);
      deleted += 1;
    } catch {
      // Best-effort pruning; continue trying remaining older backups
    }
  }
  return deleted;
}

/**
 * Executes an isolated AppFolder / AppRoot cloud sync cycle inside a cross-tab lock.
 * Always protects local IndexedDB state: cloud failures or HTTP 403/507 quota errors
 * immediately trip the circuit breaker and prune oldest rolling cloud backups without
 * blocking or rolling back local IndexedDB writes.
 */
export async function runCloudAppFolderSync(
  params: RunCloudAppFolderSyncParams
): Promise<RunCloudAppFolderSyncResult> {
  const initialState = readPersistedCloudSyncState();
  const provider = initialState.settings.provider;
  const nowFn = params.nowIso ?? getAdjustedNowIsoUtc;
  const isOnline = params.isOnline ?? getEffectiveOnlineStatus;
  const isHidden = params.isHidden ?? isDocumentHidden;

  if (params.trigger === 'auto_background') {
    if (isHidden()) {
      return {
        ok: false,
        skipped: true,
        skipReason: 'Document is hidden/backgrounded.',
        circuitBreakerTripped: initialState.circuitBreaker.tripped,
        prunedRollingCount: 0,
        pulledOpsCount: 0,
        uploadedOpsCount: 0,
        uploadedChunksCount: 0,
        uploadedRollingBackupName: null,
        chunkStrategy: initialState.status.lastChunkStrategy,
        state: getCloudSyncClientState(),
      };
    }
    const autoCheck = shouldRunAutomatedCloudSync({
      settings: initialState.settings,
      circuitBreaker: initialState.circuitBreaker,
      isOnline: isOnline(),
      hasToken: Boolean(params.transport) || hasCloudSyncMemoryToken(provider),
    });
    if (!autoCheck.allowed) {
      return {
        ok: false,
        skipped: true,
        skipReason: autoCheck.skipReason,
        circuitBreakerTripped: initialState.circuitBreaker.tripped,
        prunedRollingCount: 0,
        pulledOpsCount: 0,
        uploadedOpsCount: 0,
        uploadedChunksCount: 0,
        uploadedRollingBackupName: null,
        chunkStrategy: initialState.status.lastChunkStrategy,
        state: getCloudSyncClientState(),
      };
    }
  } else {
    // Manual sync check
    if (!initialState.settings.enabled) {
      return {
        ok: false,
        skipped: true,
        skipReason: 'Enable Optional Cloud App-Folder Sync first.',
        circuitBreakerTripped: initialState.circuitBreaker.tripped,
        prunedRollingCount: 0,
        pulledOpsCount: 0,
        uploadedOpsCount: 0,
        uploadedChunksCount: 0,
        uploadedRollingBackupName: null,
        chunkStrategy: initialState.status.lastChunkStrategy,
        state: getCloudSyncClientState(),
      };
    }
    if (initialState.circuitBreaker.tripped || initialState.circuitBreaker.pausedAutomatedSync) {
      return {
        ok: false,
        skipped: true,
        skipReason: `Quota circuit breaker is active (HTTP ${
          initialState.circuitBreaker.statusCode ?? '403/507'
        }). Reset the circuit breaker before retrying.`,
        circuitBreakerTripped: true,
        prunedRollingCount: 0,
        pulledOpsCount: 0,
        uploadedOpsCount: 0,
        uploadedChunksCount: 0,
        uploadedRollingBackupName: null,
        chunkStrategy: initialState.status.lastChunkStrategy,
        state: getCloudSyncClientState(),
      };
    }
    if (!isOnline()) {
      return {
        ok: false,
        skipped: true,
        skipReason: 'Device appears offline — local workspace edits remain safely queued.',
        circuitBreakerTripped: false,
        prunedRollingCount: 0,
        pulledOpsCount: 0,
        uploadedOpsCount: 0,
        uploadedChunksCount: 0,
        uploadedRollingBackupName: null,
        chunkStrategy: initialState.status.lastChunkStrategy,
        state: getCloudSyncClientState(),
      };
    }
    if (!params.transport && !hasCloudSyncMemoryToken(provider)) {
      return {
        ok: false,
        skipped: true,
        skipReason: 'Connect an in-memory cloud access token first.',
        circuitBreakerTripped: false,
        prunedRollingCount: 0,
        pulledOpsCount: 0,
        uploadedOpsCount: 0,
        uploadedChunksCount: 0,
        uploadedRollingBackupName: null,
        chunkStrategy: initialState.status.lastChunkStrategy,
        state: getCloudSyncClientState(),
      };
    }
  }

  try {
    return await withCrossTabLock(CLOUD_SYNC_CROSS_TAB_LOCK, async () => {
    let workingState = readPersistedCloudSyncState();
    // Re-check inside the lock (Helium 6.5): another tab may have disabled sync or
    // tripped the quota breaker while this run waited its turn.
    if (!workingState.settings.enabled || workingState.circuitBreaker.tripped || workingState.circuitBreaker.pausedAutomatedSync) {
      return {
        ok: false,
        skipped: true,
        skipReason: workingState.settings.enabled
          ? 'Quota circuit breaker is active. Reset the circuit breaker before retrying.'
          : 'Enable Optional Cloud App-Folder Sync first.',
        circuitBreakerTripped: workingState.circuitBreaker.tripped,
        prunedRollingCount: 0,
        pulledOpsCount: 0,
        uploadedOpsCount: 0,
        uploadedChunksCount: 0,
        uploadedRollingBackupName: null,
        chunkStrategy: workingState.status.lastChunkStrategy,
        state: getCloudSyncClientState(),
      };
    }
    const activeProvider = workingState.settings.provider;
    const transport = params.transport ?? createCloudSyncTransport(activeProvider);
    const attemptIso = nowFn();

    const getStorage = params.getStorageStatus ?? checkStorageStatus;
    const getTier: () => DeviceCapabilityTierNumber =
      params.getDeviceTier ?? (() => detectCurrentDeviceCapability().tier);

    let storagePercentUsed: number | null = null;
    try {
      const storageStatus = await getStorage();
      if (storageStatus.supported && storageStatus.quotaBytes > 0) {
        storagePercentUsed = storageStatus.percentUsed;
      }
    } catch {
      // Capability probe: navigator.storage.estimate failure leaves usage null.
      storagePercentUsed = null;
    }

    const deviceTier = getTier();
    let pulledOpsCount = 0;
    let uploadedOpsCount = 0;
    let uploadedChunksCount = 0;
    let uploadedRollingBackupName: string | null = null;
    let prunedRollingCount = 0;
    let lastStrategy: 'normal' | 'tight_storage_incremental' =
      workingState.status.lastChunkStrategy;
    let remoteFilesSnapshot: CloudRemoteFileEntry[] = [];

    try {
      // Phase 1: List remote app-folder files & pull unseen remote delta chunks
      remoteFilesSnapshot = await transport.listFiles();
      const localOps = await params.loadLocalSyncOperations();
      const localOpIds = new Set(localOps.map((op) => op.op_id));

      const seenNames = seenRemoteChunkNamesByProvider[activeProvider];
      const safeLocalDeviceSlug = params.deviceId
        .replace(/[^a-zA-Z0-9_-]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 40);

      const remoteDeltaFiles = remoteFilesSnapshot.filter((f) => isCloudDeltaChunkFileName(f.name));
      const collectedRemoteOps: SyncOperation[] = [];
      const collectedChunkNames: string[] = [];
      // Exact device segment + timestamp: dev-1 must not claim dev-10's chunks.
      const ownChunkPattern =
        safeLocalDeviceSlug.length > 0
          ? new RegExp(`^cp-delta-${safeLocalDeviceSlug}-\\d{8}T\\d{6}Z-c\\d+\\.json$`)
          : null;

      for (const file of remoteDeltaFiles) {
        const isOwnChunk = ownChunkPattern !== null && ownChunkPattern.test(file.name);
        if (isOwnChunk && localOps.length > 0) {
          continue;
        }
        if (seenNames.has(file.name) || collectedChunkNames.includes(file.name)) {
          continue;
        }
        if (typeof file.sizeBytes === 'number' && file.sizeBytes > MAX_DELTA_JSON_BYTES) {
          logDiagnosticEvent({ level: 'warn', category: 'storage', message: `Skipped oversized remote delta chunk ${file.name} (${file.sizeBytes} bytes).` });
          rememberSeenRemoteChunkName(activeProvider, file.name);
          continue;
        }
        let rawText: string;
        try {
          rawText = await transport.downloadFileText(file, MAX_DELTA_JSON_BYTES);
        } catch (err) {
          if (err instanceof CloudSyncDownloadTooLargeError) {
            logDiagnosticEvent({ level: 'warn', category: 'storage', message: `Skipped oversized remote delta chunk ${file.name} during download (cap ${MAX_DELTA_JSON_BYTES} bytes).` });
            rememberSeenRemoteChunkName(activeProvider, file.name);
            continue;
          }
          throw err;
        }
        if (utf8ByteLength(rawText) > MAX_DELTA_JSON_BYTES) {
          logDiagnosticEvent({ level: 'warn', category: 'storage', message: `Skipped oversized remote delta chunk ${file.name} after download.` });
          rememberSeenRemoteChunkName(activeProvider, file.name);
          continue;
        }
        try {
          const parsed = JSON.parse(rawText) as Partial<CloudDeltaChunkBundle>;
          if (Array.isArray(parsed.operations)) {
            for (const op of parsed.operations) {
              if (isValidSyncOperation(op) && !localOpIds.has(op.op_id)) {
                collectedRemoteOps.push(op);
              }
            }
          }
          collectedChunkNames.push(file.name); // seen only after merge succeeds
        } catch {
          // Poisoned chunk: log and mark seen so it is not re-downloaded every sync.
          logDiagnosticEvent({ level: 'warn', category: 'storage', message: `Skipped malformed remote delta chunk ${file.name}; it will not be retried this session.` });
          rememberSeenRemoteChunkName(activeProvider, file.name);
        }
      }

      if (collectedRemoteOps.length === 0) {
        collectedChunkNames.forEach((n) => rememberSeenRemoteChunkName(activeProvider, n));
      }
      if (collectedRemoteOps.length > 0) {
        pulledOpsCount = collectedRemoteOps.length;
        await params.onMergeRemoteOperations(collectedRemoteOps);
        collectedChunkNames.forEach((n) => rememberSeenRemoteChunkName(activeProvider, n));
        workingState = appendUploadedOpIds(
          workingState,
          activeProvider,
          collectedRemoteOps.map((op) => op.op_id)
        );
        writePersistedCloudSyncState(workingState);
      }

      // Phase 2: Plan & upload unseen incremental delta chunks (shrinks on tight storage)
      const latestOpsAfterMerge =
        collectedRemoteOps.length > 0 ? await params.loadLocalSyncOperations() : localOps;
      const chunkPlan = planIncrementalCloudDeltaChunks({
        deviceId: params.deviceId,
        operations: latestOpsAfterMerge,
        alreadyUploadedOpIds: workingState.uploadedOpIdsByProvider[activeProvider] ?? [],
        storagePercentUsed,
        storageTightThresholdPercent: workingState.settings.storageTightThresholdPercent,
        deviceTier,
        createdAtIso: attemptIso,
      });
      lastStrategy = chunkPlan.strategy;

      for (const item of chunkPlan.chunks) {
        const chunkFileName = buildRetryStableChunkFileName(
          safeLocalDeviceSlug || 'device',
          item.bundle
        );
        const existingChunk = remoteFilesSnapshot.find((f) => f.name === chunkFileName);
        const uploadedEntry = await transport.uploadJsonFile(
          chunkFileName,
          JSON.stringify(item.bundle),
          existingChunk?.id
        );
        remoteFilesSnapshot = existingChunk
          ? remoteFilesSnapshot.map((f) => (f.name === chunkFileName ? uploadedEntry : f))
          : [uploadedEntry, ...remoteFilesSnapshot];
        rememberSeenRemoteChunkName(activeProvider, uploadedEntry.name);
        uploadedChunksCount += 1;
        uploadedOpsCount += item.bundle.operations.length;

        // Checkpoint uploaded op_ids immediately after each chunk so tight storage / quota errors retain progress
        workingState = appendUploadedOpIds(
          workingState,
          activeProvider,
          item.bundle.operations.map((op) => op.op_id)
        );
        writePersistedCloudSyncState(workingState);
      }

      // Phase 3: Upload compact rolling cloud backup (if requested / snapshot present) and prune excess
      const shouldUploadRolling =
        params.uploadRollingBackup !== false &&
        (params.trigger === 'manual' ||
          uploadedChunksCount > 0 ||
          !remoteFilesSnapshot.some((f) => isRollingCloudBackupFileName(f.name)));

      if (shouldUploadRolling) {
        const snap = await params.getSnapshotForRollingBackup();
        if (snap) {
          const envelope = buildCloudRollingBackupEnvelope({
            snapshot: snap,
            deviceId: params.deviceId,
            createdAtIso: attemptIso,
          });
          const rollingName = buildRollingCloudBackupFileName({
            deviceId: params.deviceId,
            createdAtIso: attemptIso,
          });
          const uploadedRolling = await transport.uploadJsonFile(
            rollingName,
            JSON.stringify(envelope)
          );
          uploadedRollingBackupName = uploadedRolling.name;
          remoteFilesSnapshot = [uploadedRolling, ...remoteFilesSnapshot];
          prunedRollingCount = await pruneOldestRollingBackupsBestEffort(
            transport,
            remoteFilesSnapshot,
            workingState.settings.rollingBackupRetentionCount
          );
        }
      }

      const doneIso = nowFn();
      workingState = {
        ...workingState,
        status: {
          lastSyncAttemptAtIso: attemptIso,
          lastSuccessfulSyncAtIso: doneIso,
          lastChunkStrategy: lastStrategy,
          lastUploadedOpsCount: uploadedOpsCount,
          lastPulledOpsCount: pulledOpsCount,
          lastUploadedChunksCount: uploadedChunksCount,
          lastUploadedRollingBackupName:
            uploadedRollingBackupName ?? workingState.status.lastUploadedRollingBackupName,
          lastError: null,
        },
      };
      writePersistedCloudSyncState(workingState);

      return {
        ok: true,
        skipped: false,
        circuitBreakerTripped: workingState.circuitBreaker.tripped,
        prunedRollingCount,
        pulledOpsCount,
        uploadedOpsCount,
        uploadedChunksCount,
        uploadedRollingBackupName,
        chunkStrategy: lastStrategy,
        state: getCloudSyncClientState(),
      };
    } catch (err) {
      const transportErr = err instanceof CloudSyncTransportError ? err : null;

      if (transportErr?.classification.isAuthExpired) {
        clearCloudSyncMemoryToken(activeProvider);
      }

      if (transportErr?.classification.isQuotaBreakerTrigger && transportErr.classification.breakerStatusCode) {
        const statusCode = transportErr.classification.breakerStatusCode;
        // Refresh remote listing if needed so we prune stale rolling backups aggressively
        if (remoteFilesSnapshot.length === 0) {
          try {
            remoteFilesSnapshot = await transport.listFiles();
          } catch {
            // Best-effort only
          }
        }
        const keepAfterQuota = 1; // never prune the last cloud backup, whatever the error
        prunedRollingCount = await pruneOldestRollingBackupsBestEffort(
          transport,
          remoteFilesSnapshot,
          keepAfterQuota
        );

        const nextBreaker: CloudQuotaCircuitBreakerState = tripCloudQuotaCircuitBreaker(
          workingState.circuitBreaker,
          {
            provider: activeProvider,
            statusCode,
            reason: transportErr.classification.reason,
            nowIso: attemptIso,
            prunedCount: prunedRollingCount,
          }
        );

        workingState = {
          ...workingState,
          circuitBreaker: nextBreaker,
          status: {
            ...workingState.status,
            lastSyncAttemptAtIso: attemptIso,
            lastChunkStrategy: lastStrategy,
            lastError: nextBreaker.reason,
          },
        };
        writePersistedCloudSyncState(workingState);

        logDiagnosticEvent({
          level: 'error',
          category: 'storage',
          message: `Cloud sync HTTP ${statusCode} quota circuit breaker tripped (${activeProvider}, prunedRollingBackups=${prunedRollingCount})`,
          error: transportErr,
        });
        emitAsyncErrorToast({
          title: `Cloud Sync is paused because your storage is full. Free up space, then try again.`,
          detail: `Automated cloud sync paused${
            prunedRollingCount > 0
              ? ` and pruned ${prunedRollingCount} old cloud backup(s)`
              : ''
          }. Local IndexedDB saves continue uninterrupted.`,
          severity: 'error',
          sticky: true,
          category: 'storage',
        });

        return {
          ok: false,
          skipped: false,
          circuitBreakerTripped: true,
          prunedRollingCount,
          pulledOpsCount,
          uploadedOpsCount,
          uploadedChunksCount,
          uploadedRollingBackupName,
          chunkStrategy: lastStrategy,
          error: nextBreaker.reason ?? transportErr.message,
          state: getCloudSyncClientState(),
        };
      }

      const errorMessage = err instanceof Error ? err.message : 'Cloud sync failed.';
      workingState = {
        ...workingState,
        status: {
          ...workingState.status,
          lastSyncAttemptAtIso: attemptIso,
          lastChunkStrategy: lastStrategy,
          lastError: errorMessage,
        },
      };
      writePersistedCloudSyncState(workingState);

      logDiagnosticEvent({
        level: 'warn',
        category: 'runtime',
        message: `Optional cloud app-folder sync warning (${activeProvider}${
          transportErr ? `, HTTP ${transportErr.classification.status}` : ''
        }): ${errorMessage}`,
        error: err,
      });

      return {
        ok: false,
        skipped: false,
        circuitBreakerTripped: workingState.circuitBreaker.tripped,
        prunedRollingCount: 0,
        pulledOpsCount,
        uploadedOpsCount,
        uploadedChunksCount,
        uploadedRollingBackupName,
        chunkStrategy: lastStrategy,
        error: errorMessage,
        state: getCloudSyncClientState(),
      };
    }
  }, { timeoutMs: CLOUD_REQUEST_TIMEOUT_MS + 5_000 });
  } catch (err) {
    // Lock not granted in time: another tab is syncing. Skip, never run unlocked.
    if (err instanceof Error && err.name === 'CrossTabLockError') {
      const state = readPersistedCloudSyncState();
      return {
        ok: false,
        skipped: true,
        skipReason: 'Another tab is already syncing; this run was skipped.',
        circuitBreakerTripped: state.circuitBreaker.tripped,
        prunedRollingCount: 0,
        pulledOpsCount: 0,
        uploadedOpsCount: 0,
        uploadedChunksCount: 0,
        uploadedRollingBackupName: null,
        chunkStrategy: state.status.lastChunkStrategy,
        state: getCloudSyncClientState(),
      };
    }
    throw err;
  }
}

/**
 * Finishes the OAuth PKCE redirect from the browser URL or the Android wrapper's `OAUTH_RESULT`.
 * A canceled or mismatched state clears the pending record and explains what to do next.
 */
export async function consumeCloudOAuthPkceCallback(
  nativeResult?: NativeOAuthRedirectResult
): Promise<{
  handled: boolean;
  provider?: CloudSyncProvider;
  error?: string;
  offline?: boolean;
}> {
  // A result whose state carries another flow's prefix (for example `cpcal_`) belongs to that
  // consumer; ignore it and leave this flow's pending request untouched.
  if (
    typeof window === 'undefined' ||
    (nativeResult?.state && !nativeResult.state.startsWith(CLOUD_OAUTH_STATE_PREFIX))
  ) {
    return { handled: false };
  }
  const ss = getSafeSessionStorage();
  if (!ss) return { handled: false };
  let rawPending: string | null = null;
  try {
    rawPending = ss.getItem(CLOUD_PKCE_PENDING_SS_KEY);
  } catch {
    // Capability probe: blocked sessionStorage means no pending PKCE redirect.
    return { handled: false };
  }
  let state: string | null = (nativeResult && nativeResult.state) || null;
  if (state && !state.startsWith(CLOUD_OAUTH_STATE_PREFIX)) {
    return { handled: false };
  }
  if (!rawPending) {
    if (state) {
      return { handled: true, error: 'Sign-in expired or was already used. Press Connect to try again.' };
    }
    return { handled: false };
  }

  let code: string | null = null;
  let oauthError: string | null = null;
  let url: URL | null = null;
  if (nativeResult) {
    code = nativeResult.code || null;
    if (nativeResult.outcome === 'cancelled' || nativeResult.outcome === 'error') {
      oauthError = nativeResult.error || (nativeResult.outcome === 'cancelled' ? 'access_denied' : null);
    }
  } else {
    url = new URL(window.location.href);
    state = url.searchParams.get('state');
    code = url.searchParams.get('code');
    oauthError = url.searchParams.get('error');
    if (!state || !state.startsWith(CLOUD_OAUTH_STATE_PREFIX)) {
      return { handled: false };
    }
  }

  try {
    ss.removeItem(CLOUD_PKCE_PENDING_SS_KEY);
  } catch {
    // Ignore
  }

  // Clean URL immediately when the result came from the browser address bar.
  if (url) {
    try {
      url.searchParams.delete('code');
      url.searchParams.delete('state');
      url.searchParams.delete('scope');
      url.searchParams.delete('error');
      url.searchParams.delete('error_description');
      window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
    } catch {
      // Ignore history cleanup errors
    }
  }

  let parsed: {
    provider?: CloudSyncProvider;
    clientId?: string;
    codeVerifier?: string;
    state?: string;
    redirectUri?: string;
  } = {};
  try {
    parsed = JSON.parse(rawPending);
  } catch {
    // Returned error string surfaces corrupted PKCE state to caller.
    return { handled: true, error: 'The saved sign-in request could not be read. Press Connect to try again.' };
  }

  if (nativeResult && nativeResult.outcome === 'error') {
    if (nativeResult.error === 'sign_in_expired') {
      return { handled: true, provider: parsed.provider, error: 'Sign-in expired. Press Connect to try again.' };
    }
    if (nativeResult.error === 'state_mismatch') {
      return { handled: true, provider: parsed.provider, error: 'Sign-in did not match this request. Press Connect to try again.' };
    }
    if (nativeResult.error === 'missing_code') {
      return { handled: true, provider: parsed.provider, error: 'Sign-in did not return a code. Press Connect to try again.' };
    }
    return { handled: true, provider: parsed.provider, error: 'Sign-in could not be completed. Press Connect to try again.' };
  }

  if (parsed.state !== state || !parsed.provider || !parsed.clientId || !parsed.codeVerifier) {
    return { handled: true, error: 'Sign-in did not match this request. Press Connect to try again.' };
  }

  if ((nativeResult && nativeResult.outcome === 'cancelled') || oauthError === 'access_denied') {
    return { handled: true, provider: parsed.provider, error: 'Sign-in was canceled. Press Connect to try again.' };
  }
  if (oauthError) {
    return { handled: true, provider: parsed.provider, error: `Sign-in was refused (${oauthError}). Press Connect to try again.` };
  }
  if (!code) {
    return { handled: true, provider: parsed.provider, error: 'Sign-in did not return a code. Press Connect to try again.' };
  }
  if (!getEffectiveOnlineStatus()) {
    return {
      handled: true,
      provider: parsed.provider,
      offline: true,
      error:
        'Sign-in cannot finish while offline. Turn off Manual Offline Mode and reconnect, then press Connect to try again.',
    };
  }

  try {
    const tokenEndpoint =
      parsed.provider === 'onedrive'
        ? 'https://login.microsoftonline.com/common/oauth2/v2.0/token'
        : 'https://oauth2.googleapis.com/token';
    const body = new URLSearchParams({
      client_id: parsed.clientId,
      code,
      code_verifier: parsed.codeVerifier,
      redirect_uri: parsed.redirectUri || resolveCloudOAuthRedirectUri(),
      grant_type: 'authorization_code',
    });
    const res = await fetchWithTimeout(tokenEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    });
    if (!res.ok) {
      return {
        handled: true,
        provider: parsed.provider,
        error: `OAuth token exchange failed (HTTP ${res.status}).`,
      };
    }
    const tokenJson = (await res.json()) as { access_token?: string };
    if (!tokenJson.access_token) {
      return {
        handled: true,
        provider: parsed.provider,
        error: 'OAuth token exchange succeeded without access_token.',
      };
    }
    recordAcceptedResponseDateSkew(res);
    setCloudSyncMemoryToken(parsed.provider, tokenJson.access_token);
    updatePersistedCloudSyncSettings({ enabled: true, provider: parsed.provider });
    return { handled: true, provider: parsed.provider };
  } catch (err) {
    // Returned error string surfaces OAuth token exchange failure to caller.
    return {
      handled: true,
      provider: parsed.provider,
      error: err instanceof Error ? err.message : 'OAuth token exchange failed.',
    };
  }
}
