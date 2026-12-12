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
} from '../engine/storage/storageWatch';

if (import.meta.env.DEV && typeof window !== 'undefined') {
  // Dev only: `window.pedDemoStorageWarning('write-refused')` shows the strip. Folded out of a release build.
  (window as unknown as { pedDemoStorageWarning?: (kind: StorageWarningKind) => void })
    .pedDemoStorageWarning = (kind) =>
    reportStorageWarning(kind, STORAGE_WARNING_TEXT[kind]);
}

export function StorageWarningBanner() {
  const warning = useSyncExternalStore(
    subscribeStorageWarning,
    getStorageWarning,
    getStorageWarning
  );
  if (!warning) return null;
  return (
    <div
      role="alert"
      className="fixed inset-x-2 top-2 z-[60] mx-auto flex max-w-3xl items-start gap-2 rounded-xl border border-[var(--workspace-terracotta)] bg-[var(--workspace-terracotta-tint)] px-3 py-2.5 text-xs text-[var(--workspace-ink)] shadow-lg"
    >
      <AlertTriangle
        className="mt-0.5 h-4 w-4 shrink-0 text-[var(--workspace-terracotta)]"
        aria-hidden="true"
      />
      <p className="min-w-0 flex-1 leading-relaxed">{warning.message}</p>
      <button
        type="button"
        onClick={clearStorageWarning}
        aria-label="Dismiss the storage warning"
        className="min-h-[28px] min-w-[28px] shrink-0 rounded-lg inline-flex items-center justify-center hover:bg-[var(--workspace-subtle)]"
      >
        <X className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}
