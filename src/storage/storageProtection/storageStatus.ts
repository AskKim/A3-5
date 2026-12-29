/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Reports how much browser storage the app uses, whether the browser promised to keep it, and asks the browser for that promise.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Persistent-storage requests and quota status reads. Split unchanged out of `storageProtection.ts`,
 * which re-exports every public symbol.
 */

import { getSafeStorageManager } from '../storageProbes';
import { getAdjustedNowIsoUtc } from './connectivity';
import {
  NativeContainerInfo,
  isWrappedNativeContainer,
  queryNativeContainerInfo,
} from './platformBridge';

/** Current persistence, quota and backup state for diagnostics. */
export interface StorageProtectionStatus {
  supported: boolean;
  persisted: boolean;
  usageBytes: number;
  quotaBytes: number;
  percentUsed: number;
  checkedAtIso: string;
  isNativeWrapper: boolean;
  nativeContainerInfo: NativeContainerInfo | null;
}

async function readStorageStatus(requestPersistence: boolean): Promise<StorageProtectionStatus> {
  const checkedAtIso = getAdjustedNowIsoUtc();
  const isNativeWrapper = isWrappedNativeContainer();
  const nativeInfoPromise = isNativeWrapper
    ? queryNativeContainerInfo(400)
    : Promise.resolve(null);
  const storage = getSafeStorageManager();
  // Never spoof navigator.storage.persisted() — Android WebView returns false honestly.
  let persisted = false;
  let usageBytes = 0;
  let quotaBytes = 0;
  if (storage) {
    try {
      if (typeof storage.persisted === 'function') {
        persisted = await storage.persisted();
      }
      if (requestPersistence && !persisted && typeof storage.persist === 'function') {
        persisted = await storage.persist();
      }
    } catch {
      // Capability probe: navigator.storage.persist() unavailable or rejected.
      persisted = false;
    }
    try {
      if (typeof storage.estimate === 'function') {
        const est = await storage.estimate();
        usageBytes = Number(est.usage) || 0;
        quotaBytes = Number(est.quota) || 0;
      }
    } catch {
      // Ignore estimate failure
    }
  }
  const nativeContainerInfo = await nativeInfoPromise;
  const percentUsed =
    quotaBytes > 0 ? Math.min(100, Math.round((usageBytes / quotaBytes) * 1000) / 10) : 0;
  return {
    supported: Boolean(storage),
    persisted,
    usageBytes,
    quotaBytes,
    percentUsed,
    checkedAtIso,
    isNativeWrapper,
    nativeContainerInfo,
  };
}

/** Asks the browser for persistent storage, then reports the result. */
export function requestPersistentStorage(): Promise<StorageProtectionStatus> {
  return readStorageStatus(true);
}

/** Reads current persistence, usage, quota and rolling-backup state. */
export function checkStorageStatus(): Promise<StorageProtectionStatus> {
  return readStorageStatus(false);
}
