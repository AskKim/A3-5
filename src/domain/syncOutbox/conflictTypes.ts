/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The shape of one recorded collision between two devices.
 * PART 2 — FOR AI / DEVELOPERS: Lives apart from `syncOutbox.ts` so `merge.ts` can name the
 * type without importing the barrel that re-exports it — that import was the outbox cycle.
 */
import type { SyncEntityType } from '../inputSanitization';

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
