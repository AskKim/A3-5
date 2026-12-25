/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Holds the one question a PDF download asks before it builds: "these
 * characters cannot print — go back, or print anyway?" The download waits for the answer.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The two PDF actions live in `@app` and cannot render, so they call `requestPdfPrintConfirmation`
 * and await it. The shell mounts `PdfPrintWarningDialog`, which subscribes here and answers with
 * `resolvePdfPrintWarning`. With no dialog mounted (a unit test, a headless export) the request
 * answers `false`: a document never loses a character without someone saying yes.
 */
import type { PdfPrintIssue } from '../domain/pdfPrintability';

interface PendingPdfPrintWarning {
  issues: PdfPrintIssue[];
}

let pending: PendingPdfPrintWarning | null = null;
let pendingResolve: ((proceed: boolean) => void) | null = null;
const listeners = new Set<() => void>();

function notifyPdfPrintWarningSubscribers(): void {
  for (const listener of listeners) listener();
}

export function subscribePdfPrintWarning(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getPendingPdfPrintWarning(): PendingPdfPrintWarning | null {
  return pending;
}

/** A stable snapshot for `useSyncExternalStore`: the same object until the request changes. */
export function getPendingPdfPrintWarningSnapshot(): PendingPdfPrintWarning | null {
  return pending;
}

/**
 * Asks the breeder before a PDF is built. Resolves `true` for "print anyway" and `false` for "go
 * back" — and also `false` when no dialog is mounted, so an unprintable character is never dropped
 * in silence.
 */
export function requestPdfPrintConfirmation(issues: PdfPrintIssue[]): Promise<boolean> {
  if (issues.length === 0) return Promise.resolve(true);
  if (listeners.size === 0) return Promise.resolve(false);
  if (pendingResolve) {
    // A second download while the question is open: cancel the older one so no await is stranded.
    pendingResolve(false);
  }
  pending = { issues };
  notifyPdfPrintWarningSubscribers();
  return new Promise<boolean>((resolve) => {
    pendingResolve = resolve;
  });
}

export function resolvePdfPrintWarning(proceed: boolean): void {
  const resolve = pendingResolve;
  pending = null;
  pendingResolve = null;
  notifyPdfPrintWarningSubscribers();
  resolve?.(proceed);
}
