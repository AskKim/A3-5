/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Pure formatting helpers for the Storage Stress page: bytes, durations, counts, preset totals and failure titles.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `src/components/StorageStressPage.tsx` (R10(a)); the page, its hook and its panels import them.
 */

import { UI_YIELD_MS } from '@utils/timingConstants';
import {
  findStorageStressPreset,
  formatStorageStressBytes,
  type StorageStressCounts,
  type StorageStressFailureKind,
  type StorageStressPresetId,
} from '@domain/storageStress';

/** Refusal when this browser has no local backup store for the pre-run backup. */
export const NO_LOCAL_BACKUP_STORE_MESSAGE =
  'This browser has no local backup store, so a pre-run backup cannot be taken.';

/** Lets the browser paint between chunks, so a long run never looks like a hang. */
export function yieldToUi(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, UI_YIELD_MS);
  });
}

export function formatStressBytes(bytes: number | null): string {
  if (bytes === null || !Number.isFinite(bytes)) return 'not reported';
  return formatStorageStressBytes(bytes);
}

/** Counts with the page's one en-US grouping. */
export const formatCount = (count: number): string => count.toLocaleString('en-US');

/**
 * The browser's whole-site storage estimate change across a Clear, in words. Signed on purpose: the
 * figure is `usageAfter - usageBefore`, so a rise is not hidden as zero, and it is never called
 * space the rows returned because deleting rows does not shrink the SQLite image file.
 */
export function describeEstimateChange(bytes: number | null): string {
  if (bytes === null || !Number.isFinite(bytes)) {
    return 'not reported by this browser before and after';
  }
  if (bytes === 0) return 'no change in the browser estimate';
  return `${formatStressBytes(Math.abs(bytes))} ${bytes > 0 ? 'up' : 'down'} in the browser estimate`;
}

export function formatDuration(ms: number): string {
  if (ms < 1000) return `${Math.max(0, Math.round(ms))} ms`;
  const seconds = ms / 1000;
  if (seconds < 60) return `${seconds.toFixed(1)} s`;
  const minutes = Math.floor(seconds / 60);
  return `${minutes} min ${Math.round(seconds - minutes * 60)} s`;
}

/** The figure the finished panel leads with: one decimal, so two phones compare honestly. */
export function formatSeconds(ms: number): string {
  return `${(Math.max(0, ms) / 1000).toFixed(1)} seconds`;
}

/** Rows divided by the run's seconds, rounded. */
export function rowsPerSecond(rows: number, elapsedMs: number): number {
  if (elapsedMs <= 0) return 0;
  return Math.round(rows / (elapsedMs / 1000));
}

/** The decoded image bytes a preset promises, or `null` for an id this build does not carry. */
export function presetPhotoBytes(presetId: StorageStressPresetId): number | null {
  const preset = findStorageStressPreset(presetId);
  return preset ? preset.counts.photos * preset.counts.photoBytes : null;
}

/** The base64 text plus thumbnails one preset stores for its photos, counted the way the estimator does. */
function storedPhotoTextBytes(counts: StorageStressCounts): number {
  return counts.photos * (Math.ceil(counts.photoBytes / 3) * 4 + 2048);
}

/** The stored photo text a preset writes, or `null` for an id this build does not carry. */
export function presetPhotoTextBytes(presetId: StorageStressPresetId): number | null {
  const preset = findStorageStressPreset(presetId);
  return preset ? storedPhotoTextBytes(preset.counts) : null;
}

/** What one button writes, as the button prints it. */
export function describeCounts(counts: StorageStressCounts): string {
  const animals = formatCount(counts.animals);
  const breedings = formatCount(counts.breedings);
  const weighIns = formatCount(counts.weighIns);
  const photos = formatCount(counts.photos);
  return `${animals} animal${counts.animals === 1 ? '' : 's'} · ${breedings} litter${
    counts.breedings === 1 ? '' : 's'
  } · ${weighIns} weigh-in${counts.weighIns === 1 ? '' : 's'} · ${photos} photo${
    counts.photos === 1 ? '' : 's'
  } (${formatStressBytes(counts.photos * counts.photoBytes)} decoded · ${formatStressBytes(
    storedPhotoTextBytes(counts)
  )} stored as text)`;
}

export function presetTotalRows(presetId: StorageStressPresetId): number {
  const preset = findStorageStressPreset(presetId);
  if (!preset) return 0;
  // One row per animal, breeding and photo, plus the species profile. Weigh-ins live inside their
  // breeding row, so they are not rows of their own (see `countStorageStressRows`).
  return preset.counts.animals + preset.counts.breedings + preset.counts.photos + 1;
}

export const failureTitle = (kind: StorageStressFailureKind): string => {
  if (kind === 'quota') return 'Quota exceeded';
  if (kind === 'contiguous') return 'Storage engine refused one contiguous block';
  return 'The write was refused';
};
