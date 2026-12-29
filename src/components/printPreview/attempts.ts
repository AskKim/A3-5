/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Guards and runs print-preview file actions, including the share-sheet timeout.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Exports `PRINT_STAGE_SELECTOR`, `SHARE_ANSWER_TIMEOUT_MS`, `guardShareAttempt` and `runPrintPreviewFileAction`.
 */

import { isPrintPreviewAbortError } from '@features/document-export';
import { getDiagnosticsPort } from '../../app/ports/diagnostics';
import { formatPrintPreviewFileError, type PrintPreviewFileActionKind, type PrintPreviewFileError } from './shared';

/** The domain-branded stage element the scoped CSS is rewritten to target. */
export const PRINT_STAGE_SELECTOR = '#workspace-print-stage';

function formatShareWait(timeoutMs: number): string {
  const seconds = Math.round(timeoutMs / 1000);
  if (seconds < 60) return `${seconds} seconds`;
  const minutes = Math.round(seconds / 60);
  return `${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`;
}

/**
 * How long the dialog waits on a share that has not answered. A browser can offer a share sheet and
 * leave `navigator.share()` pending for ever — no sheet, no error, no event — and the dialog then sat
 * on `Sharing...` with both downloads shut for the rest of the session (F10-2). On iOS the sheet can
 * stay open while the keeper chooses an app, so the wait is two minutes: long enough for a person to
 * pick a target, and still short enough that a share that never answers gives the dialog back
 * (SHARE-TIMEOUT-1).
 */
export const SHARE_ANSWER_TIMEOUT_MS = 2 * 60_000;

/**
 * Ends an attempt that never settles. The returned promise settles with the attempt, or fails with a
 * plain sentence once `timeoutMs` passes with no answer; a late answer to an attempt already given up
 * on is ignored, so the dialog cannot be told twice.
 */
export function guardShareAttempt<T>(attempt: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      reject(
        new Error(
          `the share sheet did not answer within ${formatShareWait(timeoutMs)}`
        )
      );
    }, timeoutMs);
    attempt.then(
      (value) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        reject(error);
      }
    );
  });
}

export async function runPrintPreviewFileAction(params: {
  action: PrintPreviewFileActionKind;
  filename: string;
  task: () => Promise<unknown>;
  isMounted: () => boolean;
  onBeforeStart: () => void;
  onError: (err: PrintPreviewFileError, toastId: string | null) => void;
  onFinish: () => void;
}): Promise<boolean> {
  params.onBeforeStart();
  try {
    await params.task();
    return true;
  } catch (err: unknown) {
    // User-canceled print/share returns false; other errors surface in UI.
    if (isPrintPreviewAbortError(err)) {
      return false;
    }
    const formatted = formatPrintPreviewFileError(params.action, params.filename, err);
    const memoryLike = getDiagnosticsPort().isMemoryLikeError(err);
    getDiagnosticsPort().logDiagnosticEvent({
      level: 'error',
      category: memoryLike ? 'memory' : 'storage',
      message: `${formatted.title}: ${formatted.detail}`,
      error: err,
      details: { action: params.action, filename: params.filename },
    });
    const toast = getDiagnosticsPort().emitAsyncErrorToast({
      title: formatted.title,
      detail: formatted.detail,
      severity: 'error',
      sticky: true,
      category: memoryLike ? 'memory' : 'storage',
      canOpenDiagnostics: true,
    });
    if (params.isMounted()) {
      params.onError(formatted, toast?.id ?? null);
    }
    return false;
  } finally {
    params.onFinish();
  }
}
