/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Remembers how new the open database is, and tells an already-open window when
 * the app is behind the database and needs a reload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The live SQLite `user_version` this build last saw, for the update gate, plus one tiny subscription
 * that lifts the reload notice when another tab has migrated the shared database past the schema this
 * copy understands. A same-schema shell never raises the notice.
 */
import { NEWER_DATABASE_RELOAD_SENTENCE } from '../domain/upgradeGate';

export { NEWER_DATABASE_RELOAD_SENTENCE };

export interface ObservedDatabaseSchema {
  readonly userVersion: number;
  readonly supportedVersion: number;
}

let observed: ObservedDatabaseSchema | null = null;
let reloadRequired = false;
const reloadListeners = new Set<(required: boolean) => void>();

function setReloadRequired(next: boolean): void {
  if (reloadRequired === next) return;
  reloadRequired = next;
  for (const listener of reloadListeners) {
    try {
      listener(next);
    } catch {
      // One broken listener must not stop another screen from hearing the notice.
    }
  }
}

/** Records the SQLite version the app just read; the update gate compares it with what code supports. */
export function reportObservedDatabaseUserVersion(
  userVersion: number,
  supportedVersion: number
): void {
  observed = { userVersion, supportedVersion };
}

/** Raises the reload notice when an already-open tab meets a database a newer build wrote. */
export function reportNewerDatabaseInOpenTab(
  userVersion: number,
  supportedVersion: number
): void {
  observed = { userVersion, supportedVersion };
  if (userVersion <= supportedVersion) return;
  setReloadRequired(true);
}

export function clearNewerDatabaseNotice(): void {
  setReloadRequired(false);
}

export function getObservedDatabaseSchema(): ObservedDatabaseSchema | null {
  return observed;
}

export function isDatabaseReloadRequired(): boolean {
  return reloadRequired;
}

export function subscribeDatabaseReloadRequired(
  listener: (required: boolean) => void
): () => void {
  reloadListeners.add(listener);
  return () => {
    reloadListeners.delete(listener);
  };
}

export function resetDatabaseSchemaStatusForTests(): void {
  observed = null;
  reloadRequired = false;
  reloadListeners.clear();
}
