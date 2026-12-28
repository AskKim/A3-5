/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Holds the queue of changes waiting to reach another device, and settles them field by field when two edits collide.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure Field-Level Multi-Worker Sync & Conflict Resolution Engine (`src/domain/syncOutbox.ts`).
 *
 * CROSS-PLATFORM MIGRATION GUARDRAIL:
 * 100% pure TypeScript with zero browser DOM (`window`, `document`) calls.
 *
 * Implements:
 * - Immutable append-only operation outbox (`SyncOperation` entries keyed by `op_id`)
 * - Additive set-union semantics for grow-only workspace logs (breedings, weights/care logs, shows)
 * - Field-level merging so Worker A editing weight + Worker B editing cage location merge cleanly
 * - Deterministic `timestamp + logical_counter + device_id` tie-breaking with non-destructive
 *   audit entries in `sync_conflicts` whenever two devices collide on the exact same field.
 */

import type { SyncEntityType, SyncOperation } from './inputSanitization';
export type { SyncEntityType, SyncOperation };

export type { SyncConflictEntry } from './syncOutbox/conflictTypes';

/** Keeper notice when a save is refused because sync or another tab changed the row first. */
export const STALE_RECORD_SAVE_NOTICE =
  'Not saved: this record changed in another tab. Reload and try again.';

/** The stored row fields a revision guard compares. */
export interface RevisionGuardRecord {
  _rev?: number;
  updatedAt?: string;
}

/** The base revision or timestamp an edit started from. */
export interface RevisionGuardBase {
  rev?: number;
  updatedAt?: string;
}

/** True when the stored row is missing or newer than the base the edit carried. */
export function isStaleRecord(
  stored: RevisionGuardRecord | null | undefined,
  base: RevisionGuardBase
): boolean {
  if (base.rev === undefined && base.updatedAt === undefined) return false;
  if (!stored) return true;
  if (base.rev !== undefined) return stored._rev !== base.rev;
  return stored.updatedAt !== base.updatedAt;
}

/** Reads the base revision or timestamp carried on a save draft. */
export function draftRevisionBase(draft: {
  _rev?: number;
  _baseRev?: number;
  _baseUpdatedAt?: string;
}): RevisionGuardBase {
  return {
    rev: draft._baseRev !== undefined ? draft._baseRev : draft._rev,
    updatedAt: draft._baseUpdatedAt,
  };
}

/** Delta file exchanged between devices. */
export interface DeltaExportFile {
  format: 'pedigree-delta-v1';
  device_id: string;
  exported_at: string;
  operations: SyncOperation[];
}

export {
  buildDiffEnvelope,
  bumpRecordRevision,
  compareSameEntitySyncOperations,
  createOutboxOperation,
  diffEntityFieldsToOperations,
  diffSnapshotsToSyncOperations,
  stripPhotoBlobsForSync,
} from './syncOutbox/diffing';
export { buildTaskDeleteOperations } from './syncOutbox/taskDeleteOperations';
export { mergeDeltaOperations } from './syncOutbox/merge';
