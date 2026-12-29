/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Samples memory and storage use, spots memory-like errors and limits how often pressure warnings are logged.
 * PART 2 — FOR AI / DEVELOPERS: Memory and storage sampling, memory-like error detection and pressure log policy.
 */

import type { MemorySample } from './shared';
import { PRESSURE_LOG_COOLDOWN_MS } from './shared';
import { getSafeStorageManager } from '../storageProbes';

/** Samples JS heap and storage estimates when the browser exposes them. */
export function captureMemorySample(): MemorySample {
  const perfMem =
    typeof performance !== 'undefined'
      ? (performance as Performance & {
          memory?: {
            usedJSHeapSize?: number;
            totalJSHeapSize?: number;
            jsHeapSizeLimit?: number;
          };
        }).memory
      : undefined;

  const usedHeapBytes =
    perfMem && typeof perfMem.usedJSHeapSize === 'number' ? perfMem.usedJSHeapSize : null;
  const totalHeapBytes =
    perfMem && typeof perfMem.totalJSHeapSize === 'number' ? perfMem.totalJSHeapSize : null;
  const heapLimitBytes =
    perfMem && typeof perfMem.jsHeapSizeLimit === 'number' ? perfMem.jsHeapSizeLimit : null;
  const heapPercent =
    usedHeapBytes !== null && heapLimitBytes && heapLimitBytes > 0
      ? Math.round((usedHeapBytes / heapLimitBytes) * 1000) / 10
      : null;

  const nav =
    typeof navigator !== 'undefined'
      ? (navigator as Navigator & { deviceMemory?: number })
      : undefined;
  const deviceMemoryGb = nav && typeof nav.deviceMemory === 'number' ? nav.deviceMemory : null;

  return {
    usedHeapBytes,
    totalHeapBytes,
    heapLimitBytes,
    heapPercent,
    deviceMemoryGb,
  };
}

/** Memory sample plus origin storage usage and quota. */
export async function captureMemoryAndStorageSample(): Promise<MemorySample> {
  const base = captureMemorySample();
  const storage = getSafeStorageManager();
  if (storage && typeof storage.estimate === 'function') {
    try {
      const est = await storage.estimate();
      base.storageUsageBytes = Number(est.usage) || 0;
      base.storageQuotaBytes = Number(est.quota) || 0;
    } catch {
      // Ignore storage estimate failures
    }
  }
  return base;
}

/** True for quota, allocation and out-of-memory failures. */
export function isMemoryLikeError(errOrMessage: unknown): boolean {
  const text =
    errOrMessage instanceof Error
      ? `${errOrMessage.name} ${errOrMessage.message}`
      : String(errOrMessage ?? '');
  // OOM/allocation-specific only: bare "memory" and every RangeError mislabelled ordinary bugs.
  return /out of memory|\boom\b|allocation failed|array buffer allocation|cannot allocate|insufficient memory|low memory|memory limit|quotaexceeded|ns_error_dom_quota/i.test(
    text
  );
}

type MemoryPressureBand = 'none' | 'heap-high' | 'heap-critical' | 'heap-spike' | 'storage-high';
let lastPressureBand: MemoryPressureBand = 'none';
let lastPressureLoggedMs = 0;

export function getLastPressureBand(): MemoryPressureBand {
  return lastPressureBand;
}

/**
 * Decides whether one memory/storage pressure sample is worth a log entry. A band change always is
 * (an escalation is the signal); a repeat waits for the cooldown so a device parked at 76% heap
 * logs twice an hour instead of twice a minute.
 */
export function shouldLogPressureSample(band: MemoryPressureBand, nowMs: number): boolean {
  const changedBand = band !== lastPressureBand;
  const cooledDown = nowMs - lastPressureLoggedMs >= PRESSURE_LOG_COOLDOWN_MS;
  lastPressureBand = band;
  if (!changedBand && !cooledDown) return false;
  lastPressureLoggedMs = nowMs;
  return true;
}
