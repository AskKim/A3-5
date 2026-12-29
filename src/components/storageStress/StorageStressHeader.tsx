/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Storage Stress header: title, plain description and the Back to Admin control.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `src/components/StorageStressPage.tsx` (R10(a)).
 */

import { AlertTriangle, ArrowLeft } from 'lucide-react';
import { CARD_CLASS, CLASSES, CLS_11 } from './classNames';

export function StorageStressHeader({ onBackToAdmin }: { readonly onBackToAdmin: () => void }) {
  return (
    <header className={`${CARD_CLASS} flex flex-wrap items-start justify-between gap-3`}>
      <div className="min-w-0 space-y-1">
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 shrink-0 text-[var(--workspace-terracotta)]" aria-hidden="true" />
          <h1
            id="storage-stress-title"
            className="font-display text-xl font-bold text-[var(--workspace-ink)]"
          >
            Storage Stress
          </h1>
        </div>
        <p className="max-w-2xl text-xs leading-relaxed text-[var(--workspace-muted)]">
          Writes fake herd records into their own species so you can see where this device breaks.
          One owner keeps the database under <code className="font-mono">/db</code> in the browser
          file system, or in IndexedDB on an older browser. Every save waits until it is written
          and read back the same, and every screen sees the rows the moment they change.
        </p>
      </div>
      <button type="button" onClick={onBackToAdmin} className={CLASSES.BUTTON}>
        <ArrowLeft className={CLS_11} aria-hidden="true" />
        <span>Back to Admin</span>
      </button>
    </header>
  );
}
