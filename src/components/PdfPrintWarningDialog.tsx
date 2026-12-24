/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The question that stands between a printed pedigree or certificate and a
 * name the PDF font cannot print: which field, which name, which characters, and two ways forward.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Mounted once by the shell (`ShellModals`), never by a screen, so every download path — the herd
 * preview, the linked-parent dialog and the certificate preview — asks the same question. It reads
 * `pdfPrintWarningStore` and resolves the awaited request; nothing is built until the breeder
 * answers. "Go back" is the default and the Escape action, because the safe answer is to fix the
 * name first.
 */
import { AlertTriangle, ArrowLeft, Printer } from 'lucide-react';
import { useSyncExternalStore } from 'react';
import {
  describePdfPrintCharacters,
  describePdfPrintLoss,
  type PdfPrintIssue,
} from '../domain/pdfPrintability';
import { useAccessibleDialog } from '@utils/useAccessibleDialog';
import { DialogShell } from './DialogShell';
import {
  getPendingPdfPrintWarning,
  resolvePdfPrintWarning,
  subscribePdfPrintWarning,
} from '../app/pdfPrintWarningStore';

function issueSentence(issue: PdfPrintIssue): string {
  return `${issue.field} “${issue.value}”: ${describePdfPrintCharacters(issue.characters)} — ${describePdfPrintLoss(issue.kind)}.`;
}

export function PdfPrintWarningDialog() {
  const pending = useSyncExternalStore(subscribePdfPrintWarning, getPendingPdfPrintWarning);
  const isOpen = pending !== null;
  const dialogRef = useAccessibleDialog({ isOpen, onClose: () => resolvePdfPrintWarning(false) });

  if (!pending) return null;
  const issues = pending.issues;
  const fields = new Set(issues.map((issue) => issue.field)).size;

  return (
    <div className="fixed inset-0 kb-overlay z-(--z-critical) bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
      <DialogShell
        dialogRef={dialogRef}
        ariaLabelledBy="pdf-print-warning-title"
        className="w-full max-w-lg rounded-2xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] shadow-2xl p-5 sm:p-6 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 mt-0.5 shrink-0 text-[var(--workspace-terracotta)]" aria-hidden="true" />
          <div>
            <h2
              id="pdf-print-warning-title"
              className="text-base font-semibold text-[var(--workspace-ink)]"
            >
              Some characters in this file cannot print
            </h2>
            <p className="mt-1 text-xs text-[var(--workspace-muted)]">
              The PDF uses the built-in Helvetica font. It prints letters like é, ñ and ü, but not the
              characters below. If you print now, each one shows on the page as a mark, so a reader
              can see something was lost.
            </p>
          </div>
        </div>

        <ul className="mt-4 space-y-2">
          {issues.map((issue, index) => (
            <li
              key={`${issue.field}-${issue.kind}-${index}`}
              className="rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-subtle)] px-3 py-2 text-xs text-[var(--workspace-ink)]"
            >
              {issueSentence(issue)}
            </li>
          ))}
        </ul>

        <p className="mt-3 text-[11px] text-[var(--workspace-muted)]">
          {fields === 1 ? '1 field needs a change' : `${fields} fields need a change`} before this file
          prints clean. Fix the name in Herd, or print anyway and keep the marks.
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => resolvePdfPrintWarning(false)}
            className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[var(--workspace-terracotta-button)] text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Go back and fix the name
          </button>
          <button
            type="button"
            onClick={() => resolvePdfPrintWarning(true)}
            className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] text-xs font-medium inline-flex items-center gap-1.5 hover:bg-[var(--workspace-subtle)]"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            Print anyway with “?” marks
          </button>
        </div>
      </DialogShell>
    </div>
  );
}
