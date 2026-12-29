/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The four mileage summary cards: deductible trips, miles, parking and tolls, and deduction.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Renders the panel hook's annual summary figures.
 */
import type { MileageTaxPanelHandle } from './useMileageTaxPanel';
export function MileageKpiCards({ ctx }: { ctx: MileageTaxPanelHandle }) {
  const { summary, currencyCode } = ctx;
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 space-y-1">
        <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--workspace-muted)]">
          Deductible Trips
        </div>
        <div className="text-lg sm:text-xl font-bold font-mono tabular-nums">
          {summary.deductibleTrips} / {summary.totalTrips}
        </div>
        <div className="text-[11px] text-[var(--workspace-muted)]">{summary.yearLabel}</div>
      </div>
      <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 space-y-1">
        <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--workspace-muted)]">
          Deductible Miles
        </div>
        <div className="text-lg sm:text-xl font-bold font-mono tabular-nums">
          {summary.deductibleMiles.toFixed(1)} mi
        </div>
        <div className="text-[11px] text-[var(--workspace-muted)] font-mono">
          {summary.nonDeductibleMiles > 0
            ? `+${summary.nonDeductibleMiles.toFixed(1)} non-deductible`
            : '100% IRS logged'}
        </div>
      </div>
      <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 space-y-1">
        <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--workspace-muted)]">
          Parking &amp; Tolls
        </div>
        <div className="text-lg sm:text-xl font-bold font-mono tabular-nums">
          <span className="privacy-sensitive">{ctx.formatCurrencyCents(summary.parkingAndTollsCents, currencyCode)}</span>
        </div>
        <div className="text-[11px] text-[var(--workspace-muted)]">Added to mileage deduction</div>
      </div>
      <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 space-y-1">
        <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--workspace-muted)]">
          Total Tax Deduction
        </div>
        <div className="text-lg sm:text-xl font-bold font-mono tabular-nums text-[var(--workspace-sage)]">
          <span className="privacy-sensitive">{ctx.formatCurrencyCents(summary.totalDeductibleCents, currencyCode)}</span>
        </div>
        <div className="privacy-sensitive text-[11px] text-[var(--workspace-muted)]">
          Mileage: {ctx.formatCurrencyCents(summary.mileageDeductionCents, currencyCode)}
        </div>
      </div>
    </div>
  );
}
