/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The four Personal Journal summary stat cards.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Summary stats section moved verbatim from `JournalScreen.tsx`.
 */
import type { summarizeJournalStats } from '@askkim/pedigree-journal/journal';

interface JournalSummaryStatsProps {
  stats: ReturnType<typeof summarizeJournalStats>;
}

export function JournalSummaryStats({ stats }: JournalSummaryStatsProps) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 space-y-1">
        <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--workspace-muted)]">
          Journal Entries
        </div>
        <div className="text-xl font-bold font-mono tabular-nums">{stats.totalEntries}</div>
        <div className="text-[11px] text-[var(--workspace-muted)]">
          {stats.monthKeys.length} active month{stats.monthKeys.length === 1 ? '' : 's'}
        </div>
      </div>
      <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 space-y-1">
        <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--workspace-muted)]">
          Pinned Entries
        </div>
        <div className="text-xl font-bold font-mono tabular-nums">{stats.pinnedCount}</div>
        <div className="text-[11px] text-[var(--workspace-muted)]">Quick top-of-journal access</div>
      </div>
      <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 space-y-1">
        <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--workspace-muted)]">
          Average Rating
        </div>
        <div className="text-xl font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400">
          {stats.ratedCount > 0 ? `${stats.averageRating} ★` : '—'}
        </div>
        <div className="text-[11px] text-[var(--workspace-muted)]">
          {stats.ratedCount} rated entries
        </div>
      </div>
      <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 space-y-1">
        <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--workspace-muted)]">
          5-Star Highlights
        </div>
        <div className="text-xl font-bold font-mono tabular-nums text-[var(--workspace-sage)]">
          {stats.fiveStarCount}
        </div>
        <div className="text-[11px] text-[var(--workspace-muted)]">Top milestones</div>
      </div>
    </div>
  );
}
