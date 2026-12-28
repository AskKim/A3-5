/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The full-storage warning and the iPhone bridge-warning marker: their messages, saved markers, and the hooks that show and clear them.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Storage full-state markers, write-failure handlers and the iOS missing-bridge warning marker.
 * Split unchanged out of `storageProtection.ts`, which re-exports every public symbol.
 */

import { setFormDraftStorageFullHandler } from '../../domain/models/helpers';
import { isQuotaExceededError } from '@engine/storage/browserProbes';
import { scopeStorageKey } from '../storageNamespace';
import { readStored, writeStored } from './shared';

/**
 * No safety Backup Copy landed before a destructive action, so the action must stop. The message
 * is keeper copy: what happened, that nothing changed, and the two ways out.
 */
export class SafetyBackupFailedError extends Error {
  constructor() {
    super(
      'No safety copy saved; nothing changed. Free space or download a backup.'
    );
  }
}

/** The banner sentence shown when the app has seen a storage refusal and no save has succeeded since. */
export const STORAGE_FULL_BANNER_MESSAGE =
  "This app's storage in this browser is full. Free some space, or export a backup first.";
/** Scoped marker that lets the known full state survive a reload without ever throwing. */
export const STORAGE_FULL_MARKER_KEY = scopeStorageKey('sf');
const STORAGE_FULL_DISMISSED_KEY = scopeStorageKey('sf-d');

type PersistenceFailureReporter = (
  actionLabel: string,
  err: unknown,
  options?: { partial?: boolean }
) => void;

let persistenceFailureReporter: PersistenceFailureReporter | null = null;
let storageFullClearedHandler: (() => void) | null = null;

/** Registers the one store path that shows failure sentences and clears the live full banner. */
export function setStorageWriteHandlers(
  reporter: PersistenceFailureReporter | null,
  clearer: (() => void) | null
): void {
  persistenceFailureReporter = reporter;
  storageFullClearedHandler = clearer;
}

/** Sends a storage write failure through the existing `reportPersistenceFailure` path. */
export function reportStorageWriteFailure(actionLabel: string, err: unknown): void {
  if (persistenceFailureReporter) persistenceFailureReporter(actionLabel, err);
  else if (isQuotaExceededError(err)) writeStorageFullKnown();
}

/** Reads the persisted full-storage marker; blocked storage reads false and never throws. */
export function readStorageFullKnown(): boolean {
  return readStored(STORAGE_FULL_MARKER_KEY) === '1';
}

/** True when the keeper dismissed this full-storage event; the marker stays written. */
export function isStorageFullBannerDismissed(): boolean {
  return readStorageFullKnown() && readStored(STORAGE_FULL_DISMISSED_KEY) === '1';
}

/** Hides the full banner for the current full-store event across reloads. */
export function dismissStorageFullBanner(): void {
  writeStored(STORAGE_FULL_DISMISSED_KEY, '1');
}

/** Persists the full-storage marker for a new full-store event; blocked writes are swallowed. */
export function writeStorageFullKnown(): void {
  writeStored(STORAGE_FULL_MARKER_KEY, '1');
  writeStored(STORAGE_FULL_DISMISSED_KEY);
}

// Form drafts live in the domain layer; register their quota and success bridges when storage loads.
setFormDraftStorageFullHandler((err) =>
  err === null ? clearStorageFullKnown() : reportStorageWriteFailure('save draft', err)
);

/** Clears the persisted full-storage marker after any successful write or commit. */
export function clearStorageFullKnown(): void {
  writeStored(STORAGE_FULL_MARKER_KEY);
  writeStored(STORAGE_FULL_DISMISSED_KEY);
  storageFullClearedHandler?.();
}

/**
 * Keeper-facing warning for an iPhone shell with no native storage port: the browser store is the
 * only durable-ish copy and iOS may erase it. Plain words so the keeper understands the risk.
 */
export const IOS_STORAGE_BRIDGE_MISSING_MESSAGE =
  'Saved data on this iPhone can be erased by iOS at any time. Keep an export or a backup copy.';

/** Scoped marker so the iOS missing-bridge warning survives a reload without throwing. */
const IOS_STORAGE_BRIDGE_MISSING_MARKER_KEY = scopeStorageKey('ios_storage_bridge_missing');

/** Reads the persisted iOS missing-bridge marker; blocked storage reads false and never throws. */
export function readIosStorageBridgeMissingKnown(): boolean {
  return readStored(IOS_STORAGE_BRIDGE_MISSING_MARKER_KEY) === '1';
}

/** Persists the iOS missing-bridge marker; blocked storage writes are swallowed. */
export function writeIosStorageBridgeMissingKnown(): void {
  writeStored(IOS_STORAGE_BRIDGE_MISSING_MARKER_KEY, '1');
}

/** Clears the persisted iOS missing-bridge marker. */
function clearIosStorageBridgeMissingKnown(): void {
  writeStored(IOS_STORAGE_BRIDGE_MISSING_MARKER_KEY);
}

/** Resets the in-memory and persisted iOS missing-bridge state for tests. */
export function resetIosStorageBridgeMissingForTests(): void {
  clearIosStorageBridgeMissingKnown();
}
