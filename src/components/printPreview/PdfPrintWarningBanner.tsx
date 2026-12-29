/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Host for the PDF print warning dialog, mounted by the print preview.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Subscribes to `pdfPrintWarningStore` and renders `PdfPrintWarningDialog` when a warning is pending.
 */

import { useSyncExternalStore } from 'react';
import { PdfPrintWarningDialog } from '../PdfPrintWarningDialog';
import { getPendingPdfPrintWarning, subscribePdfPrintWarning } from '../../app/pdfPrintWarningStore';

export function PdfPrintWarningHost() {
  const pending = useSyncExternalStore(subscribePdfPrintWarning, getPendingPdfPrintWarning);
  if (!pending) return null;
  return <PdfPrintWarningDialog />;
}
