/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The app-layer switch for Read-Only Safe Mode. It blocks storage writes with
 * one clear message and lets the Developer page toggle or a `?safe=1` recovery link turn the
 * hidden feature on at runtime.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * App-layer gate around the layering:
 * - `withReadOnlySafeModeGuard` wraps the domain StorageAdapter so every save/delete/replace write
 *   rejects with `ReadOnlySafeModeError` while safe mode is active; reads and exports pass through.
 * - `ReadOnlySafeModeError` is recognised by `useWorkspaceStore.reportPersistenceFailure`, which
 *   surfaces the one keeper sentence and the short save-failure line.
 * - `enableReadOnlySafeMode` / `exitReadOnlySafeMode` are the explicit keeper actions; both also
 *   update the browser-local module override for the `read-only-safe-mode` module id, because the
 *   module ships hidden by default and the Developer page toggle and recovery link must turn it on
 *   without a rebuild.
 */
import {
  READ_ONLY_SAFE_MODE_MESSAGE,
  clearSafeMode,
  getSafeModeReason,
  isSafeModeActive,
  setSafeModeReason,
} from '../domain/readOnlySafeMode';
import {
  isModulePanelOn,
  setSandboxModuleOverride,
} from './moduleHiderIds';

export { READ_ONLY_SAFE_MODE_MESSAGE };

/** The feature's own module id; it ships `hidden` in `MODULE_STATUS`. */
export const READ_ONLY_SAFE_MODE_MODULE_ID = 'read-only-safe-mode' as const;

/** Thrown when a guarded write is refused because Read-Only Safe Mode is active. */
export class ReadOnlySafeModeError extends Error {
  constructor() {
    super(READ_ONLY_SAFE_MODE_MESSAGE);
    this.name = 'ReadOnlySafeModeError';
  }
}

/** True for the error the write guard throws. */
export function isReadOnlySafeModeError(err: unknown): boolean {
  return (
    err instanceof ReadOnlySafeModeError ||
    (err as { keeperMessage?: unknown } | null)?.keeperMessage === true
  );
}

/** True when a StorageAdapter method changes stored data. Reads and exports stay allowed. */
export function isStorageWriteMethod(name: string): boolean {
  return (
    name.startsWith('save') ||
    name.startsWith('delete') ||
    name.startsWith('replace') ||
    name === 'importRawSqliteBytes' ||
    name === 'rebuildCleanDatabase'
  );
}

/** Turns Read-Only Safe Mode on and activates its hidden module for this browser. */
export function enableReadOnlySafeMode(reason = 'keeper'): void {
  setSandboxModuleOverride(READ_ONLY_SAFE_MODE_MODULE_ID, 'active');
  setSafeModeReason(reason);
}

/** Explicit keeper exit: clears the flag, URL parameter and the browser-local module override. */
export function exitReadOnlySafeMode(): void {
  clearSafeMode();
  setSandboxModuleOverride(READ_ONLY_SAFE_MODE_MODULE_ID, null);
}

/** Makes a `?safe=1` recovery link persist and activates the hidden module while safe mode is on. */
export function syncReadOnlySafeModeModule(): void {
  if (getSafeModeReason() === 'url') setSafeModeReason('recovery-link');
  if (isSafeModeActive() && !isModulePanelOn(READ_ONLY_SAFE_MODE_MODULE_ID)) {
    setSandboxModuleOverride(READ_ONLY_SAFE_MODE_MODULE_ID, 'active');
  }
}

/** Whether the Read-Only Safe Mode module is on in this browser. */
export function isReadOnlySafeModeModuleOn(): boolean {
  return isModulePanelOn(READ_ONLY_SAFE_MODE_MODULE_ID);
}
