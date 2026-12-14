/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The one message that says the saved rows changed. The database owner sends it
 * after every good save and every clear, and every open screen listens, so no screen shows older
 * rows than another.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The one `storage` change event (`src/storage/databaseChange.ts`). It lives apart from
 * `databaseStore.ts` on purpose: a reader that only listens must not pull the file-system and
 * IndexedDB code into the boot chunk, and the boot chunk is measured against a ceiling.
 */

/** Where the one database image lives for this session. */
export type DatabaseLane = 'opfs' | 'indexeddb';

/** The one change event: the same shape for every reader, and for a clear as for a save. */
export interface DatabaseChangeEvent {
  readonly kind: 'write' | 'clear';
  readonly lane: DatabaseLane;
  readonly bytes: number;
  /** Increases on every committed write; a reader can drop an event it already applied. */
  readonly epoch: number;
  readonly reason: string;
  readonly atIso: string;
}

const listeners = new Set<(event: DatabaseChangeEvent) => void>();

/** Adds one change listener. Returns the unsubscribe. One event, every reader. */
export function subscribeDatabaseChange(
  listener: (event: DatabaseChangeEvent) => void
): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Sends one event. The database owner is the only caller.
 *
 * A listener that throws is dropped for that event, so one broken screen cannot stop the others
 * hearing the same write; the owner's own save still succeeds and still reports.
 */
export function publishDatabaseChange(event: DatabaseChangeEvent): void {
  for (const listener of listeners) {
    try {
      listener(event);
    } catch {
      // Deliberately silent: the save itself already succeeded, and this catch is one listener's
      // bug, not a storage failure the keeper needs to read. The others still receive the event.
    }
  }
}

/** Drops every listener. Test seam, so one test cannot leak into the next. */
export function resetDatabaseChangeForTests(): void {
  listeners.clear();
}
