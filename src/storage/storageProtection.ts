/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Guards against running out of storage, keeps rolling local backups, and tracks the install state.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Browser Storage Protection, Quota Guardrails, Rolling Local Backups, & PWA Install State.
 *
 * Re-export barrel. The storage full-state markers, platform bridge slot, connectivity and clock
 * skew, storage status, rolling backups and PWA install code live under `./storageProtection/` by
 * concern; every existing public export stays at this path so all importers are unchanged.
 */

export { isQuotaExceededError } from '@engine/storage/browserProbes';

export {
  SafetyBackupFailedError,
  STORAGE_FULL_BANNER_MESSAGE,
  STORAGE_FULL_MARKER_KEY,
  setStorageWriteHandlers,
  reportStorageWriteFailure,
  readStorageFullKnown,
  isStorageFullBannerDismissed,
  dismissStorageFullBanner,
  writeStorageFullKnown,
  clearStorageFullKnown,
  IOS_STORAGE_BRIDGE_MISSING_MESSAGE,
  readIosStorageBridgeMissingKnown,
  writeIosStorageBridgeMissingKnown,
  resetIosStorageBridgeMissingForTests,
} from './storageProtection/fullState';

export type { NativeContainerInfo } from './storageProtection/platformBridge';
export {
  configureStorageProtectionBridge,
  configureCapturedIdeasBackingStore,
  capturedIdeasBackingStore,
} from './storageProtection/platformBridge';

export {
  CLOCK_DRIFT_WARNING_THRESHOLD_MS,
  CLOCK_WRONG_WARNING_THRESHOLD_MS,
  getRecordedClockSkewMs,
  getAdjustedNowMs,
  getAdjustedNowIsoUtc,
  formatClockSkewHuman,
  recordServerDateHeaderSkew,
  recordAcceptedResponseDateSkew,
  getConnectivitySnapshot,
  MANUAL_OFFLINE_LINK_MESSAGE,
  GOOGLE_CALENDAR_OFFLINE_MESSAGE,
  MANUAL_OFFLINE_OCR_MESSAGE,
  getEffectiveOnlineStatus,
  isOfflineNow,
  getBrowserOnlineStatus,
  markNetworkUnreachable,
  setManualOfflineMode,
  resetConnectivityStateForTests,
  probeNetworkConnectivity,
  useConnectivityStatus,
  useOnlineStatus,
} from './storageProtection/connectivity';
export type { ConnectivityStatusSnapshot } from './storageProtection/connectivity';

export {
  requestPersistentStorage,
  checkStorageStatus,
} from './storageProtection/storageStatus';
export type { StorageProtectionStatus } from './storageProtection/storageStatus';

export {
  saveRollingSnapshotBackup,
  listRollingSnapshotBackups,
  loadRollingSnapshotBackup,
  deleteRollingSnapshotBackup,
} from './storageProtection/rollingBackups';
export type { RollingBackupMeta } from './storageProtection/rollingBackups';

export {
  isIosBrowser,
  isAndroidBrowser,
  shouldShowInstallReminder,
  isStandalonePwa,
  usePWAInstall,
} from './storageProtection/pwaInstall';
