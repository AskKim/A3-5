/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The shape of one "two devices wrote the same field" row.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lives beside `merge.ts` rather than in `../syncOutbox`, because the merge half needs the row it
 * writes and the barrel re-exports the merge half: importing the type from the barrel closed a
 * `syncOutbox -> merge -> syncOutbox` cycle. The barrel re-exports this module, so callers keep
 * importing the type from `../syncOutbox`.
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
