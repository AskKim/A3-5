/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Mileage & Tax panel inside the ledger: toolbar, summary cards, purpose breakdown, trip ledger and the entry modal.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Composes the `mileageTax/` parts over `useMileageTaxPanel` and opens `PrintPreviewModal` for the annual report.
 */
import { SLUG_NON_ALNUM_PATTERN } from '../domain/inputSanitization';
import { PrintPreviewModal } from './PrintPreviewModal';
import { useMileageTaxPanel } from './mileageTax/useMileageTaxPanel';
import { MileageToolbar } from './mileageTax/MileageToolbar';
import { MileageKpiCards } from './mileageTax/MileageKpiCards';
import { MileagePurposeBreakdown } from './mileageTax/MileagePurposeBreakdown';
import { MileageTripList } from './mileageTax/MileageTripList';
import { MileageEntryModal } from './mileageTax/MileageEntryModal';
import type { MileageTaxPanelProps } from './mileageTax/shared';
export function MileageTaxPanel(props: MileageTaxPanelProps) {
  const ctx = useMileageTaxPanel(props);
  return (
    <div className="space-y-6">
      <MileageToolbar ctx={ctx} />
      <MileageKpiCards ctx={ctx} />
      <MileagePurposeBreakdown ctx={ctx} />
      <MileageTripList ctx={ctx} />
      {ctx.modalOpen && <MileageEntryModal ctx={ctx} />}
      {ctx.printOpen && (
        <PrintPreviewModal
          title={`${ctx.speciesProfile.name} Annual Mileage & Tax Report (${
            ctx.yearFilter === 'all' ? 'All Years' : ctx.yearFilter
          })`}
          htmlContent={ctx.reportHtml}
          filename={`${ctx.speciesProfile.name
            .toLowerCase()
            .replace(SLUG_NON_ALNUM_PATTERN, '-')}-mileage-tax-${ctx.yearFilter}.html`}
          onClose={() => ctx.setPrintOpen(false)}
        />
      )}
    </div>
  );
}
