/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The per-animal and per-litter profit margin tables in the economics ledger.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Renders animal and litter margins from `LedgerTabProps`.
 */

import type { LedgerTabProps } from './shared';
import { formatCurrencyCents } from '../../../domain/models';

export function LedgerMargins(props: LedgerTabProps) {
  const {
    marginSubTab,
    setMarginSubTab,
    litterMargins,
    animalMargins,
    speciesProfile,
    currencyCode,
    onOpenAnimal,
  } = props;

  return (
    <section className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-[var(--workspace-ink)]">
            Automated Net Profit &amp; Loss Margins
          </h2>
          <p className="text-[11px] text-[var(--workspace-muted)]">
            Combines animal sales, stock purchases, stud fees, allocated feed lot costs,
            processing yields/costs, and linked ledger items automatically.
          </p>
        </div>
        <div className="inline-flex rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-0.5">
          <button
            type="button"
            onClick={() => setMarginSubTab('litters')}
            className={`min-h-[32px] px-3 py-1 rounded-lg text-xs font-semibold ${
              marginSubTab === 'litters'
                ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)]'
                : 'text-[var(--workspace-muted)]'
            }`}
          >
            Per Litter ({litterMargins.length})
          </button>
          <button
            type="button"
            onClick={() => setMarginSubTab('animals')}
            className={`min-h-[32px] px-3 py-1 rounded-lg text-xs font-semibold ${
              marginSubTab === 'animals'
                ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)]'
                : 'text-[var(--workspace-muted)]'
            }`}
          >
            Per Animal ({animalMargins.length})
          </button>
        </div>
      </div>

      {marginSubTab === 'litters' ? (
        litterMargins.length === 0 ? (
          <p className="text-xs text-[var(--workspace-muted)]">
            No breeding or litter records in this date window yet. Log a breeding in Breeding Record
            to see its margin.
          </p>
        ) : (
          <div
            role="region"
            tabIndex={0}
            aria-label="Litter margin breakdown table"
            className="overflow-x-auto"
          >
            <table aria-label="Litter margin breakdown" className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-[var(--workspace-border)] text-left text-[11px] uppercase text-[var(--workspace-muted)]">
                  <th scope="col" className="py-2 pr-3">Litter / Pairing</th>
                  <th scope="col" className="py-2 px-2 text-right">Revenue</th>
                  <th scope="col" className="py-2 px-2 text-right">Allocated Feed</th>
                  <th scope="col" className="py-2 px-2 text-right">Total Cost</th>
                  <th scope="col" className="py-2 px-2 text-right">Cost / Weaned</th>
                  <th scope="col" className="py-2 pl-2 text-right">Net P&amp;L</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--workspace-border)]">
                {litterMargins.map((row) => (
                  <tr key={row.breeding.id}>
                    <td className="py-2.5 pr-3 font-medium">
                      <div>{row.label}</div>
                      <div className="text-[11px] text-[var(--workspace-muted)]">
                        {row.offspringMatchedCount} matched {speciesProfile.offspringLabel.toLowerCase()}
                        (s)
                      </div>
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                      <span className="privacy-sensitive">{formatCurrencyCents(row.totalRevenueCents, currencyCode)}</span>
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                      <span className="privacy-sensitive">{formatCurrencyCents(row.allocatedFeedCostCents, currencyCode)}</span>
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                      <span className="privacy-sensitive">{formatCurrencyCents(row.totalCostCents, currencyCode)}</span>
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                      {row.costPerWeanedCents !== null
                        ? <span className="privacy-sensitive">{formatCurrencyCents(row.costPerWeanedCents, currencyCode)}</span>
                        : '—'}
                    </td>
                    <td
                      className={`py-2.5 pl-2 text-right font-mono font-bold tabular-nums ${
                        row.netProfitCents >= 0
                          ? 'text-[var(--workspace-sage)]'
                          : 'text-[var(--workspace-terracotta)]'
                      }`}
                    >
                      <span className="privacy-sensitive">{formatCurrencyCents(row.netProfitCents, currencyCode)}</span>
                      {row.marginPercent !== null ? ` (${row.marginPercent.toFixed(0)}%)` : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : animalMargins.length === 0 ? (
        <p className="text-xs text-[var(--workspace-muted)]">
          No animal has revenue or expenses in this window yet. Link a ledger entry to an animal or
          record a sale or purchase in Herd to see its margin.
        </p>
      ) : (
        <div
          role="region"
          tabIndex={0}
          aria-label="Animal margin breakdown table"
          className="overflow-x-auto"
        >
          <table aria-label="Animal margin breakdown" className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b border-[var(--workspace-border)] text-left text-[11px] uppercase text-[var(--workspace-muted)]">
                <th scope="col" className="py-2 pr-3">Animal</th>
                <th scope="col" className="py-2 px-2 text-right">Sales + Stud</th>
                <th scope="col" className="py-2 px-2 text-right">Harvest / Ledger</th>
                <th scope="col" className="py-2 px-2 text-right">Purchase + Feed + Costs</th>
                <th scope="col" className="py-2 pl-2 text-right">Net P&amp;L</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--workspace-border)]">
              {animalMargins.map((row) => (
                <tr key={row.animal.id}>
                  <td className="py-2.5 pr-3">
                    <button
                      type="button"
                      onClick={() => onOpenAnimal(row.animal.id)}
                      className="font-semibold text-[var(--workspace-sage)] underline inline-flex items-center gap-1"
                    >
                      {row.animal.name}
                      {row.animal.tattoo ? ` (${row.animal.tattoo})` : ''}
                    </button>
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                    <span className="privacy-sensitive">
                      {formatCurrencyCents(
                        row.directSaleCents + row.studFeesEarnedCents,
                        currencyCode
                      )}
                    </span>
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                    <span className="privacy-sensitive">
                      {formatCurrencyCents(
                        row.processingRevenueCents + row.ledgerIncomeCents,
                        currencyCode
                      )}
                    </span>
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                    <span className="privacy-sensitive">{formatCurrencyCents(row.totalCostCents, currencyCode)}</span>
                  </td>
                  <td
                    className={`py-2.5 pl-2 text-right font-mono font-bold tabular-nums ${
                      row.netProfitCents >= 0
                        ? 'text-[var(--workspace-sage)]'
                        : 'text-[var(--workspace-terracotta)]'
                    }`}
                  >
                    <span className="privacy-sensitive">{formatCurrencyCents(row.netProfitCents, currencyCode)}</span>
                    {row.marginPercent !== null ? ` (${row.marginPercent.toFixed(0)}%)` : ''}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
