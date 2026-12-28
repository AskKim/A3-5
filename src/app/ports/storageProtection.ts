/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Asks the browser to keep the app data, notices when you go offline, and tracks whether the app is installed.
 * PART 2 — FOR AI / DEVELOPERS:
 * Persistent-storage, connectivity and PWA install capability port.
 *
 * The browser implementation stays in `src/storage/storageProtection.ts`; the app layer owns that edge, so UI
 * components depend on this contract instead of importing a storage singleton directly. A host
 * shell or a test can substitute its own implementation at the composition layer without touching
 * the components.
 */
export * from '../../storage/storageProtection';

import type { DiagnosticQuotaOperationKind, StorageQuotaEvaluationResult } from '../../domain/developmentGuardrails';
import { isOpfsSupported } from '@engine/storage/opfsStream';
import { logDiagnosticEvent } from '../../storage/crashLogger';
import {
  getDatabaseLane,
  getDatabaseWriteEpoch,
  readDatabaseBytes,
} from '../../storage/databaseStore';
import {
  checkStorageStatus,
  type StorageProtectionStatus,
} from '../../storage/storageProtection';

/** Quota preflight result with the operation label and verdict. */
export interface DiagnosticQuotaPreflightResult extends StorageQuotaEvaluationResult {
  statusSnapshot: StorageProtectionStatus;
}

/**
 * Checks OPFS availability and IndexedDB/StorageManager quota headroom before running
 * heavy diagnostic ZIP dumps, photo re-optimization, or cache clearing / DB rebuilds.
 */
/** Read-only lane and epoch summary for the Rescue Bundle manifest. */
export interface RescueDatabaseLaneSummary {
  readonly lane: 'opfs' | 'indexeddb' | 'unknown';
  readonly laneLabel: string;
  readonly writeEpoch: number;
}

/** Lane name, plain label and session write epoch, with no storage write. */
export function readRescueDatabaseLaneSummary(): RescueDatabaseLaneSummary {
  const lane = getDatabaseLane();
  return {
    lane: lane ?? 'unknown',
    laneLabel:
      lane === 'opfs'
        ? 'OPFS /db'
        : lane === 'indexeddb'
          ? 'IndexedDB'
          : 'Not opened yet',
    writeEpoch: getDatabaseWriteEpoch(),
  };
}

/**
 * Reads the current database image bytes for the Rescue Bundle, read-only.
 *
 * If the store has not resolved its lane yet, this returns null instead of opening or reconciling
 * the lanes, because reconciliation can migrate or stamp files. A resolved lane is a plain read.
 */
export async function readRescueDatabaseImageBytes(): Promise<Uint8Array | null> {
  if (getDatabaseLane() === null) return null;
  const bytes = await readDatabaseBytes();
  return bytes && bytes.byteLength > 0 ? bytes : null;
}

export async function verifyStorageQuotaForDiagnosticAction(options: {
  operation: DiagnosticQuotaOperationKind;
  operationLabel: string;
  estimatedRequiredBytes: number;
  requiresOpfsPreferred?: boolean;
}): Promise<DiagnosticQuotaPreflightResult> {
  const [{ evaluateStorageQuotaForOperation }, statusSnapshot] = await Promise.all([
    import('../../domain/developmentGuardrails'),
    checkStorageStatus(),
  ]);
  const opfsSupported = isOpfsSupported();
  const evalResult = evaluateStorageQuotaForOperation({
    operation: options.operation,
    operationLabel: options.operationLabel,
    estimatedRequiredBytes: options.estimatedRequiredBytes,
    storageStatus: statusSnapshot,
    opfsSupported,
    requiresOpfsPreferred: options.requiresOpfsPreferred,
  });

  if (evalResult.level !== 'ok') {
    logDiagnosticEvent({
      level: evalResult.level === 'blocked' ? 'error' : 'warn',
      category: 'storage',
      message: `${evalResult.headline}: ${evalResult.detail}`,
    });
  }

  return {
    ...evalResult,
    statusSnapshot,
  };
}
