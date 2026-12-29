/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The mileage breakdown by trip purpose.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Renders per-purpose trip counts and deductible amounts from the panel hook.
 */
import type { MileageTaxPanelHandle } from './useMileageTaxPanel';
export function MileagePurposeBreakdown({ ctx }: { ctx: MileageTaxPanelHandle }) {
  const { summary, currencyCode } = ctx;
  if (summary.byPurpose.length === 0) return null;
  return (
    <section className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 sm:p-5 space-y-3">
      <h2 className="text-sm font-bold text-[var(--workspace-ink)]">
        Deduction Breakdown by Business Purpose ({summary.yearLabel})
      </h2>
      <div
        role="region"
        tabIndex={0}
        aria-label="Deduction breakdown by business purpose table"
        className="overflow-x-auto"
      >
        <table aria-label="Deduction breakdown by business purpose" className="w-full text-xs border-collapse">
          <thead>
            <tr className="border-b border-[var(--workspace-border)] text-left text-[11px] uppercase text-[var(--workspace-muted)]">
              <th scope="col" className="py-2 pr-3">Purpose</th>
              <th scope="col" className="py-2 px-2 text-right">Trips</th>
              <th scope="col" className="py-2 px-2 text-right">Deductible Miles</th>
              <th scope="col" className="py-2 pl-2 text-right">Estimated Deduction</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--workspace-border)]">
            {summary.byPurpose.map((row) => (
              <tr key={row.purpose}>
                <td className="py-2 pr-3 font-medium">{row.purpose}</td>
                <td className="py-2 px-2 text-right font-mono tabular-nums">{row.tripCount}</td>
                <td className="py-2 px-2 text-right font-mono tabular-nums">{row.deductibleMiles.toFixed(1)} mi</td>
                <td className="py-2 pl-2 text-right font-mono font-bold tabular-nums text-[var(--workspace-sage)]">
                  <span className="privacy-sensitive">{ctx.formatCurrencyCents(row.deductibleCents, currencyCode)}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
