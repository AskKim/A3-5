/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The economics overlay stack — ledger editor, receipt lightbox, harvest editor, project editor and the completion report preview.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Section extracted verbatim from `EconomicsLedgerScreen.tsx` on 2026-12-02 (IMP-568), now split
 * into parts under `src/components/economics/economicsModals/`. The screen owns every handler,
 * lock and piece of state; this module renders the same element tree in the same order and keeps
 * the same guards and formatting.
 */
import { PrintPreviewModal } from '../PrintPreviewModal';
import { LedgerEntryModal } from './economicsModals/LedgerEntryModal';
import { ProcessingModal } from './economicsModals/ProcessingModal';
import { ProjectBookModal } from './economicsModals/ProjectBookModal';
import { ReceiptLightboxModal } from './economicsModals/ReceiptLightboxModal';
import { useEconomicsModals } from './economicsModals/useEconomicsModals';
import type { EconomicsModalsProps } from './economicsModals/shared';

export function EconomicsModals(props: EconomicsModalsProps) {
  const model = useEconomicsModals(props);
  return (
    <>
{/* MODAL 1: ADD / EDIT LEDGER ENTRY */}
{model.ledgerModalOpen && <LedgerEntryModal model={model} />}

{/* MODAL 2: RECEIPT LIGHTBOX */}
{model.lightboxEntry && <ReceiptLightboxModal model={model} entry={model.lightboxEntry} />}

{/* MODAL 3: ADD / EDIT PROCESSING LOG */}
{model.procModalOpen && <ProcessingModal model={model} />}

{/* MODAL 4: ADD / EDIT YOUTH PROJECT RECORD BOOK */}
{model.projectModalOpen && <ProjectBookModal model={model} />}

{/* PRINTABLE / PDF 4-H / FFA COMPLETION REPORT MODAL */}
{model.reportPreview && (
  <PrintPreviewModal
    title={model.reportPreview.title}
    filename={model.reportPreview.filename}
    htmlContent={model.reportPreview.htmlContent}
    onClose={model.closeReport}
  />
)}
    </>
  );
}
