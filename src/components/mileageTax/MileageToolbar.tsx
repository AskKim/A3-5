/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The mileage panel toolbar: add trip, year and purpose filters, print and export actions.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Renders the filters and actions from the mileage panel hook.
 */
import { useState } from 'react';
import { Download, Plus, Printer } from 'lucide-react';
import { makeEmptyForm } from './shared';
import type { MileageTaxPanelHandle } from './useMileageTaxPanel';
import { MileageTripPurpose } from '../../domain/models';
export function MileageToolbar({ ctx }: { ctx: MileageTaxPanelHandle }) {
  // The export's own failure, shown beside the button that failed.
  const [exportError, setExportError] = useState<string | null>(null);
  return (
    <section className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor={`${ctx.baseId}-year`} className="text-xs font-medium text-[var(--workspace-muted)]">
          Tax Year:
        </label>
        <select
          id={`${ctx.baseId}-year`}
          value={ctx.yearFilter}
          onChange={(e) => ctx.setYearFilter(e.target.value)}
          className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs font-semibold font-mono"
        >
          <option value="all">All Years</option>
          {ctx.yearOptions.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by trip purpose"
          value={ctx.purposeFilter}
          onChange={(e) => ctx.setPurposeFilter(e.target.value as 'all' | MileageTripPurpose)}
          className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
        >
          <option value="all">All Purposes</option>
          {ctx.MILEAGE_TRIP_PURPOSES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            void ctx.downloadMileageTaxCsv().then((problem) => setExportError(problem));
          }}
          className="min-h-[44px] px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] text-xs font-medium inline-flex items-center gap-1.5"
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          Export Tax CSV
        </button>
        <button
          type="button"
          onClick={() => ctx.setPrintOpen(true)}
          className="min-h-[38px] px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] text-xs font-medium inline-flex items-center gap-1.5"
        >
          <Printer className="w-3.5 h-3.5" aria-hidden="true" />
          Annual Tax Report
        </button>
        <button
          type="button"
          onClick={() => {
            ctx.setForm(makeEmptyForm());
            ctx.setFormError(null);
            ctx.setModalOpen(true);
          }}
          className="min-h-[38px] px-4 py-1.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold hover:opacity-95 inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          Log Business Trip
        </button>
      </div>
      {exportError && (
        <p role="alert" className="text-xs text-[var(--workspace-danger)] md:basis-full">
          {exportError}
        </p>
      )}
    </section>
  );
}
