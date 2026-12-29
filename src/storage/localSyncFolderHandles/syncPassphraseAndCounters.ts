/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The encrypted-sync passphrase error and the counters for operations already written to delta files.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The encrypted-passphrase error and exported-sync counters moved verbatim out of
 * `src/storage/localSyncFolderHandles.ts` (R10(a)); the barrel re-exports the public names.
 */

import { SyncOperation } from '../../domain/syncOutbox';
import { getSafeLocalStorage } from '../storageProbes';
import { SYNC_EXPORTED_COUNTERS_LS_KEY, reportSyncWriteFailure } from './shared';

export class EncryptedSyncPassphraseError extends Error {
  readonly code: 'PASSPHRASE_REQUIRED' | 'PASSPHRASE_INCORRECT';

  constructor(code: 'PASSPHRASE_REQUIRED' | 'PASSPHRASE_INCORRECT', message: string) {
    super(message);
    this.name = 'EncryptedSyncPassphraseError';
    this.code = code;
  }
}

function readExportedSyncCounters(): Record<string, number> {
  const ls = getSafeLocalStorage();
  if (!ls) return {};
  try {
    const parsed = JSON.parse(ls.getItem(SYNC_EXPORTED_COUNTERS_LS_KEY) || '{}');
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const out: Record<string, number> = {};
    for (const [deviceId, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof deviceId === 'string' && typeof value === 'number' && Number.isFinite(value)) {
        out[deviceId] = value;
      }
    }
    return out;
  } catch {
    // Absence is the answer: unreadable peer cursor map returns empty.
    return {};
  }
}

/** Highest logical counter a written delta file already carried for one device. */
export function getExportedSyncCounter(deviceId: string): number {
  return readExportedSyncCounters()[deviceId] ?? 0;
}

/** Records what a written delta file carried, so the outbox can trim only proven work. */
export function recordExportedSyncOperations(ops: SyncOperation[]): void {
  const ls = getSafeLocalStorage();
  if (!ls || ops.length === 0) return;
  const counters = readExportedSyncCounters();
  let changed = false;
  for (const op of ops) {
    if (!op || typeof op.device_id !== 'string') continue;
    if (typeof op.logical_counter !== 'number' || !Number.isFinite(op.logical_counter)) continue;
    const previous = counters[op.device_id] ?? 0;
    if (op.logical_counter > previous) {
      counters[op.device_id] = op.logical_counter;
      changed = true;
    }
  }
  if (!changed) return;
  try {
    ls.setItem(SYNC_EXPORTED_COUNTERS_LS_KEY, JSON.stringify(counters));
  } catch (err) {
    reportSyncWriteFailure(err);
    // Non-fatal: the outbox simply keeps more than it needs to.
  }
}

/**
 * Local operations the outbox may drop without losing work: their logical counter is already inside
 * a written delta file for this device. Peer operations and anything newer are never candidates.
 */
export function selectExportedOperationsToTrim(params: {
  existing: SyncOperation[];
  overflow: number;
  localDeviceId: string;
  exportedUpTo: number;
}): SyncOperation[] {
  if (params.overflow <= 0) return [];
  return params.existing
    .filter(
      (op) =>
        op &&
        op.device_id === params.localDeviceId &&
        typeof op.logical_counter === 'number' &&
        Number.isFinite(op.logical_counter) &&
        op.logical_counter <= params.exportedUpTo
    )
    .sort((a, b) => a.logical_counter - b.logical_counter)
    .slice(0, params.overflow);
}
