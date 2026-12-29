/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The income, expense and net KPI cards for the economics ledger.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Renders the ledger summary cards from `LedgerTabProps` and formats amounts.
 */

import type { LedgerTabProps } from './shared';
import { TrendingUp, TrendingDown, Receipt } from 'lucide-react';
import { formatCurrencyCents } from '../../../domain/models';

export function LedgerKpiCards(props: LedgerTabProps) {
  const { econSummary, currencyCode } = props;
  return (
    <>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 space-y-1">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--workspace-muted)] flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
            Gross Revenue
          </div>
          <div className="text-lg sm:text-xl font-bold font-mono tabular-nums text-[var(--workspace-ink)]">
            <span className="privacy-sensitive">{formatCurrencyCents(econSummary.totalRevenueCents, currencyCode)}</span>
          </div>
          <div className="text-[11px] text-[var(--workspace-muted)]">
            Sales + stud fees + ledger + meat/pelts
          </div>
        </div>

        <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 space-y-1">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--workspace-muted)] flex items-center gap-1.5">
            <TrendingDown className="w-3.5 h-3.5 text-[var(--workspace-terracotta)]" aria-hidden="true" />
            Total Expenses
          </div>
          <div className="text-lg sm:text-xl font-bold font-mono tabular-nums text-[var(--workspace-ink)]">
            <span className="privacy-sensitive">{formatCurrencyCents(econSummary.totalExpenseCents, currencyCode)}</span>
          </div>
          <div className="text-[11px] text-[var(--workspace-muted)]">
            Feed, bedding, vet, gear &amp; stock buys
          </div>
        </div>

        <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 space-y-1">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--workspace-muted)]">
            Net Profit / Margin
          </div>
          <div
            className={`text-lg sm:text-xl font-bold font-mono tabular-nums ${
              econSummary.netProfitCents >= 0
                ? 'text-[var(--workspace-sage)]'
                : 'text-[var(--workspace-terracotta)]'
            }`}
          >
            <span className="privacy-sensitive">{formatCurrencyCents(econSummary.netProfitCents, currencyCode)}</span>
          </div>
          <div className="text-[11px] text-[var(--workspace-muted)] font-mono">
            Margin:{' '}
            {econSummary.marginPercent !== null
              ? `${econSummary.marginPercent.toFixed(1)}%`
              : 'N/A'}
          </div>
        </div>

        <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 space-y-1">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--workspace-muted)] flex items-center gap-1.5">
            <Receipt className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
            Receipt Photos
          </div>
          <div className="text-lg sm:text-xl font-bold font-mono tabular-nums text-[var(--workspace-ink)]">
            {econSummary.receiptAttachedCount}
          </div>
          <div className="text-[11px] text-[var(--workspace-muted)]">
            Compressed WebP/JPEG attachments
          </div>
        </div>
      </div>

      {econSummary.expenseBreakdown.length > 0 && (
        <section className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 sm:p-5 space-y-3">
          <h2 className="text-sm font-bold text-[var(--workspace-ink)]">
            Expense Breakdown by Category
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {econSummary.expenseBreakdown.map((item) => (
              <div key={item.categoryKey} className="space-y-1">
                <div className="flex items-center justify-between text-xs gap-2">
                  <span className="font-medium truncate">{item.label}</span>
                  <span className="font-mono tabular-nums whitespace-nowrap">
                    <span className="privacy-sensitive">{formatCurrencyCents(item.amountCents, currencyCode)}</span> (
                    {item.sharePercent.toFixed(1)}%)
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[var(--workspace-canvas)] overflow-hidden border border-[var(--workspace-border)]">
                  <div
                    className="h-full bg-[var(--workspace-sage)]"
                    style={{ width: `${Math.min(100, Math.max(2, item.sharePercent))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
