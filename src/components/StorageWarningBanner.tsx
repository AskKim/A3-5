/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A red strip at the top of every screen when storage refused a save or lost a
 * database, with the one thing the keeper should do: export a backup.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Reads `engine/storage/storageWatch` through `useSyncExternalStore` and renders nothing when there
 * is no warning, so it costs one mounted component and no screen change. It is mounted once by
 * `AppShellModals`, which every screen already carries.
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
  // Dev only: `window.pedDemoStorageWarning('write-refused')` shows the strip so a person can look
  // at it. Vite folds the whole block out of a release build.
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
