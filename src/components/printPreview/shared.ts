/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shared print-preview types and the plain-language file-action error formatter.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Re-exports the preview types and exports `formatPrintPreviewFileError`.
 */

import type { PrintPreviewController, PrintPreviewFileActionKind, PrintPreviewFileError, PrintPreviewModalProps } from '../print-preview/printPreviewTypes';
export type { PrintPreviewController, PrintPreviewFileActionKind, PrintPreviewFileError, PrintPreviewModalProps };

export function formatPrintPreviewFileError(
  action: PrintPreviewFileActionKind,
  filename: string,
  _err: unknown
): PrintPreviewFileError {
  const safeName = filename.trim() || (action === 'pdf' ? 'document.pdf' : 'document.htm');
  const title =
    action === 'share'
      ? 'Could Not Share This Page'
      : action === 'pdf'
      ? 'Could Not Save the PDF'
      : 'Could Not Download This Page';
  const detail =
    action === 'share'
      ? `"${safeName}" was not shared. Try Save HTML File or Print.`
      : action === 'pdf'
      ? `Could not save "${safeName}" as a PDF. Try Print or Save HTML File.`
      : `Could not download "${safeName}". Free device storage or try Save PDF.`;

  return { action, title, detail };
}
