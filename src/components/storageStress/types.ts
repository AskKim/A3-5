/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Types, run phases and the printed size labels of the Storage Stress page.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `src/components/StorageStressPage.tsx` (R10(a)); the page, its hook and its panels import them.
 */

import type {
  StorageStressFailureKind,
  StorageStressGrowthBatch,
  StorageStressGrowthCapReason,
  StorageStressPresetId,
} from '@domain/storageStress';
import type { AdminStorageStressServices } from '../../domain/adminPluginTypes';
import type { WorkspaceSnapshot } from '../../domain/models';

/** The live workspace snapshot this page reads; the host supplies it. */
export interface StorageStressStorePort {
  readonly snapshot: WorkspaceSnapshot | null;
}

export interface StorageStressPageProps {
  /** Closes the page and returns to the Admin room. */
  onBackToAdmin: () => void;
  /** Passed from the Admin screen; absent only in a bare render test. */
  store: StorageStressStorePort;
  /** Host storage port, adapter handle, run helpers and outside-tools content. */
  services: AdminStorageStressServices;
}

export type RunPhase =
  | 'idle'
  | 'backup'
  | 'building'
  | 'writing'
  | 'removing'
  | 'estimate'
  | 'done'
  | 'failed';

/** The plain word each size prints, on its button and in every report. */
export const PRESET_LABELS: Record<StorageStressPresetId, string> = {
  small: 'Small',
  medium: 'Medium',
  large: 'Large',
  detonate: 'Detonate',
};

/** A run is one of the four fixed sizes, or the growing run that finds where the device stops. */
export type RunLabel = StorageStressPresetId | 'edge';

/** The plain word each run prints in the Last run panel and its record. */
export const RUN_LABELS: Record<RunLabel, string> = {
  ...PRESET_LABELS,
  edge: 'Find the edge',
};

/** One plain sentence per size, shown on the button before it runs. */
export const PRESET_NOTES: Record<StorageStressPresetId, string> = {
  small: 'Quick check. Safe on any device, and the right place to start.',
  medium: 'A mid-range phone will pause while it writes.',
  large: 'A modern phone may stall. Clear it afterwards.',
  detonate: 'The largest set, in one go. It may stall or fail on a tight phone; that is the measurement.',
};

export interface RunReport {
  readonly presetId: StorageStressPresetId;
  readonly rows: number;
  readonly elapsedMs: number;
  readonly bytesOnDisk: number | null;
  readonly estimateUnsupported: boolean;
  /** Bytes the database wrote during this run, counted at the adapter's one persistence seam. */
  readonly bytesWritten: number;
  /** Rows of this set that were already on disk when the run started. */
  readonly rowsAlreadyOnDisk: number;
}

export interface FailureReport {
  readonly kind: StorageStressFailureKind;
  readonly message: string;
  readonly rows: number;
  /** The run that failed: a named size, the growing run, or Clear itself. */
  readonly presetId: RunLabel | 'clear';
  /** The time this failed operation took, captured at failure so a later run cannot change it. */
  readonly elapsedMs: number;
}

/**
 * What a "find the edge" run found. The two figures that answer the question are the rows on disk
 * when the write was refused and the bytes the run had written at that moment; `refusalKind` is
 * `null` when every batch fitted and the plan stopped first.
 */
export interface EdgeReport {
  readonly rows: number;
  readonly bytesWritten: number;
  readonly bytesOnDisk: number | null;
  readonly elapsedMs: number;
  readonly batchesDone: number;
  readonly refusedBatch: StorageStressGrowthBatch | null;
  readonly refusalKind: StorageStressFailureKind | null;
  readonly refusalMessage: string | null;
  /** Which cap stopped the run, or `null` when no cap was reached. */
  readonly capReason: StorageStressGrowthCapReason;
}

/** What a Clear removed, how long it took and the signed browser estimate change. */
export interface ClearedReport {
  rows: number;
  elapsedMs: number;
  /** Signed change in the browser's whole-site estimate (`usageAfter - usageBefore`), or `null`. */
  estimateChangeBytes: number | null;
}

/** The record a hard crash must not take with it. */
export interface LastRunRecord {
  readonly schema: 1;
  /** The capability-card line, so a report from a borrowed phone carries its tier. */
  readonly deviceLine: string;
  readonly presetId: RunLabel;
  readonly startedAtIso: string;
  /** When the record was last refreshed; the close of the last heartbeat. */
  readonly heartbeatAtIso: string;
  readonly rowsWritten: number;
  readonly elapsedMs: number;
  /** `null` while the run is open: this is what marks a run the page never closed. */
  readonly endedAtIso: string | null;
  readonly endedAs: 'finished' | 'failed' | null;
}
