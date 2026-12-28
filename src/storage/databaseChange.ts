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

import { NEWER_DATABASE_RELOAD_SENTENCE } from '../domain/models';

export { NEWER_DATABASE_RELOAD_SENTENCE };

/** The live SQLite `user_version` the update gate compares with the schema this copy understands. */
let observedSchema: { readonly userVersion: number; readonly supportedVersion: number } | null = null;
let reloadRequired = false;
const reloadListeners = new Set<(required: boolean) => void>();
function notifyReload(required: boolean): void {
  for (const l of reloadListeners) { try { l(required); } catch { /* one listener must not hide another */ } }
}

/** Records the SQLite version just read; the update gate compares it with what code supports. */
export function reportObservedDatabaseUserVersion(
  userVersion: number,
  supportedVersion: number
): void {
  observedSchema = { userVersion, supportedVersion };
  if (userVersion <= supportedVersion && reloadRequired) {
    reloadRequired = false;
    notifyReload(false);
  }
}

/** Raises the reload notice when an already-open tab meets a database a newer build wrote. */
export function reportNewerDatabaseInOpenTab(
  userVersion: number,
  supportedVersion: number
): void {
  observedSchema = { userVersion, supportedVersion };
  if (userVersion <= supportedVersion || reloadRequired) return;
  reloadRequired = true;
  notifyReload(true);
}

export function getObservedDatabaseSchema(): {
  readonly userVersion: number;
  readonly supportedVersion: number;
} | null {
  return observedSchema;
}

export function isDatabaseReloadRequired(): boolean {
  return reloadRequired;
}

export function subscribeDatabaseReloadRequired(
  listener: (required: boolean) => void
): () => void {
  reloadListeners.add(listener);
  return () => { reloadListeners.delete(listener); };
}

const listeners = new Set<(event: DatabaseChangeEvent) => void>();
const writeStateListeners = new Set<(pending: boolean) => void>();
let pendingWrites = 0;

/** True while any database image write, clear or migration has started and not finished yet. */
export function isDatabaseWritePending(): boolean {
  return pendingWrites > 0;
}

/** Subscribes to pending-write changes. Returns the unsubscribe. */
export function subscribeDatabaseWriteState(
  listener: (pending: boolean) => void
): () => void {
  writeStateListeners.add(listener);
  return () => {
    writeStateListeners.delete(listener);
  };
}

function publishWriteState(): void {
  const pending = pendingWrites > 0;
  for (const listener of writeStateListeners) {
    try {
      listener(pending);
    } catch {
      // A broken listener must not stop a save or hide another listener's turn.
    }
  }
}

/**
 * Marks a database write as in flight until the returned function is called. Idempotent, so a
 * caller can finish from any exit path. The update manager waits on this before swapping workers.
 */
export function beginDatabaseWrite(): () => void {
  pendingWrites += 1;
  publishWriteState();
  let finished = false;
  return () => {
    if (finished) return;
    finished = true;
    pendingWrites = Math.max(0, pendingWrites - 1);
    publishWriteState();
  };
}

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
  observedSchema = null;
  reloadRequired = false;
  reloadListeners.clear();
}

/** Clears pending-write state and its listeners. Test seam, so one test cannot leak into the next. */
export function resetDatabaseWriteStateForTests(): void {
  pendingWrites = 0;
  writeStateListeners.clear();
}
