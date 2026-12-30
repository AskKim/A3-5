/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The feed burn-rate card: estimates how long feed batches last and the run-out forecast from allocations and animal count.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Presentational component module; state and handlers stay in its host or hook.
 */

import { useMemo } from 'react';
import { estimateFeedBurnRate } from '../../domain/feedBurnRate';
import {
  formatCurrencyCents,
  formatReadableDate,
} from '../../domain/models';
import type { FeedAllocation, FeedBatch } from '../../domain/models';

interface Props {
  batches: FeedBatch[];
  allocations: FeedAllocation[];
  animalCount?: number;
  todayIso?: string;
  currencyCode?: string;
}

export function FeedLedgerBurnRateCard({ batches, allocations, animalCount, todayIso, currencyCode }: Props) {
  const burn = useMemo(
    () =>
      estimateFeedBurnRate({
        batches,
        allocations,
        todayIso,
        animalCount,
      }),
    [batches, allocations, todayIso, animalCount]
  );

  return (
    <section
      aria-label="Feed burn rate and reorder estimate"
      className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 sm:p-5 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-base sm:text-lg font-semibold text-[var(--workspace-ink)]">
          Feed burn rate &amp; days of feed left
        </h2>
        {burn.reorderRecommended && (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[var(--workspace-terracotta-tint)] text-[var(--workspace-terracotta)] border border-[var(--workspace-terracotta)]/40 text-[11px] font-semibold">
            Reorder heads-up
          </span>
        )}
      </div>

      {!burn.hasUsageData ? (
        <div role="status" aria-live="polite" className="text-sm text-[var(--workspace-muted)]">
          Not enough usage data yet
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="space-y-0.5">
            <div className="text-[11px] uppercase tracking-wider text-[var(--workspace-muted)] font-medium">
              Estimated days remaining
            </div>
            <div className="font-mono text-lg font-semibold tabular-nums text-[var(--workspace-ink)]">
              {burn.daysRemaining ?? 0}
            </div>
          </div>
          <div className="space-y-0.5">
            <div className="text-[11px] uppercase tracking-wider text-[var(--workspace-muted)] font-medium">
              Projected run-out date
            </div>
            <div className="font-mono text-lg font-semibold tabular-nums text-[var(--workspace-ink)]">
              {burn.runOutDateIso ? formatReadableDate(burn.runOutDateIso) : '—'}
            </div>
          </div>
          <div className="space-y-0.5">
            <div className="text-[11px] uppercase tracking-wider text-[var(--workspace-muted)] font-medium">
              Cost per animal per day
            </div>
            <div className="font-mono text-lg font-semibold tabular-nums text-[var(--workspace-ink)]">
              {burn.costPerAnimalPerDay !== null
                ? formatCurrencyCents(Math.round((burn.costPerAnimalPerDay ?? 0) * 100), currencyCode || 'USD')
                : '—'}
            </div>
          </div>
        </div>
      )}

      {burn.reorderRecommended && burn.reorderHeadsUp && (
        <div role="status" aria-live="polite" className="text-xs text-[var(--workspace-terracotta)] font-medium">
          {burn.reorderHeadsUp}
        </div>
      )}
    </section>
  );
}
