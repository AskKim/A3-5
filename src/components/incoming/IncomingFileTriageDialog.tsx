/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: When another app hands Pedigree a file, this drawer asks what to do with it
 * before anything is read into the herd.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Zero-overwrite incoming triage drawer (`IncomingFileTriageDialog`).
 *
 * The incoming-file port used to route a launched file straight into a restore path. A keeper who
 * tapped a file in a browser or a share sheet never chose that, so this drawer stands in front of
 * every handoff: it names the file in plain words and offers three calm choices. Nothing is read,
 * written or replaced until one of them is picked, and Escape or Dismiss leaves storage untouched.
 *
 * It carries no state of its own beyond focus: the call site owns the pending file and the actions.
 */

import { useId } from 'react';
import { useAccessibleDialog } from '@utils/useAccessibleDialog';
import { DialogShell } from '../DialogShell';

/** What the file is, in the three shapes the hub can act on. */
export type IncomingTriageKind = 'backup' | 'sqlite' | 'table';

export interface IncomingFileTriageDialogProps {
  open: boolean;
  /** The file name as the keeper sees it. Never lowercased: ear tags in a name are case-sensitive. */
  fileName: string;
  kind: IncomingTriageKind;
  sizeBytes: number;
  /** Opens the file's own preview screen and commits nothing. */
  onPreviewOnly: () => void;
  /** Sends the file to the import doors that read tables and pedigrees. */
  onConvert: () => void;
  /** Runs the app's own restore or import path for this file. */
  onRestoreOrImport: () => void;
  onClose: () => void;
}

const KIND_SENTENCE: Record<IncomingTriageKind, string> = {
  backup: 'This looks like a Backup Copy from this app.',
  sqlite: 'This looks like a full backup database from this app.',
  table: 'This looks like a table or pedigree file from another program.',
};

const KIND_CHOICE_HINT: Record<IncomingTriageKind, string> = {
  backup: 'Restoring it changes your records.',
  sqlite: 'Restoring it changes your records.',
  table: 'Importing it adds records to your herd.',
};

function formatSize(sizeBytes: number): string {
  if (sizeBytes < 1024) return `${sizeBytes} B`;
  if (sizeBytes < 1024 * 1024) return `${Math.round(sizeBytes / 1024)} KB`;
  return `${(sizeBytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function IncomingFileTriageDialog({
  open,
  fileName,
  kind,
  sizeBytes,
  onPreviewOnly,
  onConvert,
  onRestoreOrImport,
  onClose,
}: IncomingFileTriageDialogProps) {
  const headingId = useId();
  const dialogRef = useAccessibleDialog<HTMLDivElement>({ isOpen: open, onClose });
  if (!open) return null;

  return (
    <DialogShell
      dialogRef={dialogRef}
      ariaLabelledBy={headingId}
      onBackdropDismiss={onClose}
      className="fixed inset-0 z-(--z-modal) m-auto w-[min(34rem,calc(100vw-1.5rem))] max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-4 shadow-xl"
    >
      <h2 id={headingId} className="text-lg font-semibold text-[var(--workspace-ink)]">
        File handed to Pedigree
      </h2>
      <p className="mt-2 text-base text-[var(--workspace-ink)] break-words">
        <strong>{fileName}</strong> ({formatSize(sizeBytes)})
      </p>
      <p className="mt-1 text-base text-[var(--workspace-muted)]">
        {KIND_SENTENCE[kind]} Nothing has been read into your herd yet.
      </p>

      <div className="mt-4 space-y-2">
        <button
          type="button"
          onClick={onPreviewOnly}
          className="min-h-11 w-full rounded-xl border border-[var(--workspace-border)] px-3 text-left text-base text-[var(--workspace-ink)]"
        >
          <strong>Inspect / Preview Only</strong>
          <span className="block text-[var(--workspace-muted)]">
            See what the file holds. Your records stay as they are.
          </span>
        </button>
        <button
          type="button"
          onClick={onConvert}
          className="min-h-11 w-full rounded-xl border border-[var(--workspace-border)] px-3 text-left text-base text-[var(--workspace-ink)]"
        >
          <strong>Convert to Another Format</strong>
          <span className="block text-[var(--workspace-muted)]">
            Turn the file into a table or a sheet without touching your herd.
          </span>
        </button>
        <button
          type="button"
          onClick={onRestoreOrImport}
          className="min-h-11 w-full rounded-xl border border-[var(--workspace-border)] px-3 text-left text-base text-[var(--workspace-ink)]"
        >
          <strong>Restore or Import…</strong>
          <span className="block text-[var(--workspace-muted)]">
            {KIND_CHOICE_HINT[kind]} You still confirm before anything changes.
          </span>
        </button>
      </div>

      <button
        type="button"
        onClick={onClose}
        className="mt-3 min-h-11 w-full rounded-xl px-3 text-base text-[var(--workspace-muted)]"
      >
        Dismiss
      </button>
    </DialogShell>
  );
}
