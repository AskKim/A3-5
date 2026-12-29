/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The synchronous last-run record: fixed storage key, heartbeat and stall constants, write and read.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `src/components/StorageStressPage.tsx` (R10(a)); the run hook and the last-run panel read it.
 */

import { findStorageStressPreset } from '@domain/storageStress';
import type { LastRunRecord, RunLabel } from './types';

/** One fixed key: the synchronous record of a run, so a hard crash cannot take it with it. */
export const LAST_RUN_KEY = 'pedigree.storageStress.lastRun.v1';

/** How often the record is refreshed while a run goes. At most a second apart. */
export const HEARTBEAT_MS = 900;

/**
 * A run that makes no progress for this long is stopped and named. Detonate measured 56 seconds on a
 * phone; five minutes of silence is a device that has stopped answering, not a slow write. Without
 * this the page sat with the bar full and Detonate greyed out, with no message and no way back.
 */
export const RUN_STALL_MS = 5 * 60_000;

/**
 * Writes the record synchronously, so nothing is queued behind the database write that is about to
 * die. Returns false when the browser will not take it: a full or blocked localStorage.
 */
export function writeLastRunRecord(
  record: LastRunRecord,
  getLocalStorage: () => Storage | null
): boolean {
  try {
    const ls = getLocalStorage();
    if (!ls) return false;
    ls.setItem(LAST_RUN_KEY, JSON.stringify(record));
    return true;
  } catch {
    // The caller turns false into the "no room for the run record" refusal on screen.
    return false;
  }
}

/** Reads the record, or `null` when there is none or it cannot be trusted. */
export function readLastRunRecord(getLocalStorage: () => Storage | null): LastRunRecord | null {
  try {
    const ls = getLocalStorage();
    if (!ls) return null;
    const raw = ls.getItem(LAST_RUN_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    const record = parsed as Record<string, unknown>;
    if (typeof record.deviceLine !== 'string') return null;
    if (typeof record.presetId !== 'string') return null;
    if (!findStorageStressPreset(record.presetId) && record.presetId !== 'edge') return null;
    if (typeof record.startedAtIso !== 'string') return null;
    if (typeof record.heartbeatAtIso !== 'string') return null;
    const rowsWritten = Number(record.rowsWritten);
    const elapsedMs = Number(record.elapsedMs);
    if (!Number.isFinite(rowsWritten) || !Number.isFinite(elapsedMs)) return null;
    const endedAtIso = typeof record.endedAtIso === 'string' ? record.endedAtIso : null;
    const endedAs =
      record.endedAs === 'finished' || record.endedAs === 'failed' ? record.endedAs : null;
    return {
      schema: 1,
      deviceLine: record.deviceLine,
      presetId: record.presetId as RunLabel,
      startedAtIso: record.startedAtIso,
      heartbeatAtIso: record.heartbeatAtIso,
      rowsWritten,
      elapsedMs,
      endedAtIso,
      endedAs,
    };
  } catch {
    // A corrupt record only costs the last-run panel.
    return null;
  }
}
