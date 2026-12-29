/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { useSyncExternalStore } from 'react';
import { PdfPrintWarningDialog } from '../PdfPrintWarningDialog';
import { getPendingPdfPrintWarning, subscribePdfPrintWarning } from '../../app/pdfPrintWarningStore';

export function PdfPrintWarningHost() {
  const pending = useSyncExternalStore(subscribePdfPrintWarning, getPendingPdfPrintWarning);
  if (!pending) return null;
  return <PdfPrintWarningDialog />;
}
