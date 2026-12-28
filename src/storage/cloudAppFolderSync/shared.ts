/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shared re-exports for optional cloud app-folder sync: delta bundles, backup names, HTTP checks and persistence helpers.
 * PART 2 — FOR AI / DEVELOPERS: Re-export barrel for `cloudAppFolderSync/` shared helpers from domain and sibling modules.
 */

export {
  buildCloudRollingBackupEnvelope,
  buildRollingCloudBackupFileName,
  classifyCloudHttpResponse,
  type CloudDeltaChunkBundle,
  type CloudHttpClassification,
  type CloudQuotaCircuitBreakerState,
  type CloudRemoteFileEntry,
  type CloudSyncPersistedState,
  type CloudSyncProvider,
  isCloudDeltaChunkFileName,
  isRollingCloudBackupFileName,
  MAX_PERSISTED_UPLOADED_OP_IDS,
  planIncrementalCloudDeltaChunks,
  selectRollingCloudBackupsToPrune,
  shouldRunAutomatedCloudSync,
  tripCloudQuotaCircuitBreaker,
} from '../../domain/cloudAppFolderSync';
export type { NativeOAuthRedirectResult } from '@engine/bridge/nativeOAuth';

/** Android wrapper redirect URI `'org.askkim.wrapper.oauth:/oauth2redirect'` lives in ../cloudAppFolderSyncClientState.ts. */
export type { DeviceCapabilityTierNumber } from '../../domain/deviceCapability';
export { isValidSyncOperation, MAX_DELTA_JSON_BYTES } from '../../domain/inputSanitization';
export type { WorkspaceSnapshot } from '../../domain/models';
export { nowEpochMs } from '../../domain/models/helpers';
export type { SyncOperation } from '../../domain/syncOutbox';
export { isDocumentHidden } from '../backgroundFreezeCoordinator';
export { emitAsyncErrorToast, logDiagnosticEvent } from '../crashLogger';
export { detectCurrentDeviceCapability } from '../deviceCapabilityDetector';
export { utf8ByteLength, withCrossTabLock } from '../localSyncChannels';
export { getSafeSessionStorage } from '../storageProbes';
export { scopeStorageKey } from '../storageNamespace';
export {
  checkStorageStatus,
  getAdjustedNowIsoUtc,
  getEffectiveOnlineStatus,
  recordAcceptedResponseDateSkew,
  type StorageProtectionStatus,
} from '../storageProtection';
export {
  CLOUD_OAUTH_STATE_PREFIX,
  CLOUD_PKCE_PENDING_SS_KEY,
  clearCloudSyncMemoryToken,
  getCloudSyncClientState,
  getCloudSyncMemoryToken,
  hasCloudSyncMemoryToken,
  readPersistedCloudSyncState,
  rememberSeenRemoteChunkName,
  resolveCloudOAuthRedirectUri,
  seenRemoteChunkNamesByProvider,
  setCloudSyncMemoryToken,
  updatePersistedCloudSyncSettings,
  writePersistedCloudSyncState,
  type CloudSyncClientState,
} from '../cloudAppFolderSyncClientState';
