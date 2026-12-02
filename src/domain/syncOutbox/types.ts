/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The audit row that records two devices writing the same field, kept in its
 * own module so both halves of the outbox can name it.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `SyncConflictEntry` used to be declared in `src/domain/syncOutbox.ts`, which then imports the
 * `syncOutbox/merge.ts` half. `merge.ts` needing the type meant importing the barrel back, and the
 * architecture suite counts that import edge as a cycle (`syncOutbox.ts -> merge.ts ->
 * syncOutbox.ts`) even though the type erases at compile time. Declaring it here breaks the edge at
 * the cause: the barrel re-exports it, so every existing import keeps working.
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
