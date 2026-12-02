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

/** Audit row recording two devices writing the same field. */
export interface SyncConflictEntry {
  conflict_id: string;
  entity_type: SyncEntityType;
  entity_uuid: string;
  entity_label: string;
  field_name: string;
  winning_value: unknown;
  winning_device_id: string;
  winning_timestamp: string;
  losing_value: unknown;
  losing_device_id: string;
  losing_timestamp: string;
  detected_at: string;
  resolved: boolean;
  /** When the owner resolved it. Absent on rows resolved before this field existed. */
  resolved_at?: string;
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
export { mergeDeltaOperations } from './syncOutbox/merge';
