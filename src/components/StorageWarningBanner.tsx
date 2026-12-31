/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A red strip when storage refused a save or lost a database, saying to export a backup.
 * PART 2 — FOR AI / DEVELOPERS: Reads `storageWatch` through `useSyncExternalStore`; mounted once by `AppShellModals`.
 */

import { AlertTriangle, X } from 'lucide-react';
import { useSyncExternalStore } from 'react';
import {
  STORAGE_WARNING_TEXT,
  clearStorageWarning,
  getStorageWarning,
  reportStorageWarning,
  subscribeStorageWarning,
  type StorageWarningKind,
} from '@engine/storage/storageWatch';

if (import.meta.env.DEV && typeof window !== 'undefined') {
  // Dev only: `window.pedDemoStorageWarning('write-refused')` shows the strip. Folded out of a release build.
  (window as unknown as { pedDemoStorageWarning?: (kind: StorageWarningKind) => void })
    .pedDemoStorageWarning = (kind) =>
    reportStorageWarning(kind, STORAGE_WARNING_TEXT[kind]);
}

const FOLLOWER_ACTION_LINE =
  'Close the other tab, or wait for it to finish, then reload this tab.';

export function StorageWarningBanner({
  onOpenRecoveryBackups,
}: {
  onOpenRecoveryBackups?: () => void;
}) {
  const warning = useSyncExternalStore(
    subscribeStorageWarning,
    getStorageWarning,
    getStorageWarning
  );
  const quiet = warning?.kind === 'follower';
  return warning ? (
    <div
      role={quiet ? 'status' : 'alert'}
      className={`fixed top-[calc(3.5rem_+_env(safe-area-inset-top,0px))] sw-banner ${quiet ? 'sw-follower' : 'sw-alert'}`}
    >
      {!quiet && (
        <AlertTriangle
          className="mt-0.5 h-4 w-4 shrink-0 text-(--workspace-terracotta)"
          aria-hidden="true"
        />
      )}
      <p className="min-w-0 flex-1 leading-relaxed">
        {quiet ? `${warning.message} ${FOLLOWER_ACTION_LINE}` : warning.message}
      </p>
      {!quiet && onOpenRecoveryBackups && (
        <button
          type="button"
          onClick={onOpenRecoveryBackups}
          className="min-h-11 sm:min-h-[30px] max-w-full shrink-0 px-2.5 py-1 rounded-lg bg-(--workspace-sage) text-(--workspace-on-sage) text-[11px] font-semibold"
        >
          Open Recovery &amp; Backups
        </button>
      )}
      {!quiet && (
        <button
          type="button"
          onClick={clearStorageWarning}
          aria-label="Dismiss the storage warning"
          className="min-h-11 min-w-11 shrink-0 rounded-lg inline-flex items-center justify-center sm:min-h-7 sm:min-w-7"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      )}
    </div>
  ) : null;
}
