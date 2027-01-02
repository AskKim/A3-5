/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Imports banner with its title, refusal alert, feedback line and backup notice.
 * PART 2 — FOR AI / DEVELOPERS: Extracted verbatim from HubImportsPanel.tsx (spaghetti audit HIGH).
 * Renders the banner card and wraps the native restore section passed as children.
 */
import { Upload } from 'lucide-react';
import type { ReactNode, RefObject } from 'react';
import { SaveFailureNotice } from '../SaveFailureNotice';
import { isStorageFullRestoreSentence } from './backupSentences';
import { CLASSES } from './hubClasses';
import { HUB_CLASS_10, HUB_CLASS_7 } from './hubImportsClasses';

export interface HubImportsHeaderProps {
  baseId: string;
  importError: string | null;
  importAlertRef: RefObject<HTMLDivElement | null>;
  importFeedback: string | null;
  onOpenBackupSection?: (() => void) | undefined;
  children?: ReactNode;
}

export function HubImportsHeader({
  baseId,
  importError,
  importAlertRef,
  importFeedback,
  onOpenBackupSection,
  children,
}: HubImportsHeaderProps) {
  return (
    <div className={`bg-[var(--workspace-surface)] ${CLASSES.a} rounded-2xl p-5 sm:p-6 space-y-5`}>
      <div className="flex items-start justify-between gap-3 border-b border-[var(--workspace-border)] pb-4">
        <div className="min-w-0 flex-1 space-y-1">
          <div className={HUB_CLASS_7}>
            Section 02 · Native First, Then External Formats
          </div>
          <h2 id={`${baseId}-imports-heading`} className="font-display text-xl sm:text-2xl font-semibold leading-tight">
            Imports
          </h2>
          <p className={HUB_CLASS_10}>
            Restore or merge native Pedigree backup files first, or import records
            from the external platforms below.
          </p>
        </div>
        <Upload className={`w-5 h-5 mt-1 ${CLASSES.n}`} aria-hidden="true" />
      </div>

      {importError && (
        <div className="space-y-2">
          <div
            ref={importAlertRef}
            role="alert"
            tabIndex={-1}
            className={`p-3 rounded-xl ${CLASSES.c} ${CLASSES.x} font-medium`}
          >
            {importError}
          </div>
          {isStorageFullRestoreSentence(importError) && (
            <button
              type="button"
              onClick={() => onOpenBackupSection?.()}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-lg ${CLASSES.r} text-xs font-semibold hover:opacity-95`}
            >
              Open Recovery &amp; Backups
            </button>
          )}
        </div>
      )}

      {importFeedback && !importError && (
        <div
          role="status"
          aria-live="polite"
          className={`p-3 rounded-xl ${CLASSES.k} text-xs whitespace-pre-line`}
        >
          {importFeedback}
        </div>
      )}

      <SaveFailureNotice scope="import" />
      {children}
    </div>
  );
}
