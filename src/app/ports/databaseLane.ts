/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Tells the device card which storage lane the database is on, without the card reaching into the database store.
 * PART 2 — FOR AI / DEVELOPERS:
 * Database lane capability port.
 *
 * The database store stays in `src/storage/databaseStore.ts`; the app layer owns that edge, so UI
 * components depend on this contract instead of importing a storage singleton directly.
 */
import { getDatabaseLane } from '../../storage/databaseStore';

/**
 * The one line a device card shows for the database lane the app is on, in plain words.
 *
 * The card may not import the storage layer itself (`verify:layers`), so it asks this port, which is
 * the same door it already uses for the rest of the device facts.
 */
export function describeDatabaseLaneForDevice(): string {
  const lane = getDatabaseLane();
  if (lane === 'opfs') return "saved in this browser's private file store (/db)";
  if (lane === 'indexeddb') return "saved in this browser's built-in database (IndexedDB)";
  return 'not opened yet';
}
