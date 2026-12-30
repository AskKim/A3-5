/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Personal Journal search box, rating/pin filters, color categories and month jump.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Search and filter toolbar moved verbatim from `JournalScreen.tsx`.
 */
import { Pin, Search, X } from 'lucide-react';
import type { Dispatch, SetStateAction } from 'react';
import { formatJournalMonthLabel, type summarizeJournalStats } from '@askkim/pedigree-journal/journal';
import {
  JOURNAL_COLOR_CATEGORIES,
  type JournalColorCategory,
  type JournalEntry,
  type JournalStarRating,
} from '../../domain/models';

interface JournalSearchFilterSectionProps {
  query: string;
  setQuery: Dispatch<SetStateAction<string>>;
  categoryFilter: 'all' | JournalColorCategory;
  setCategoryFilter: Dispatch<SetStateAction<'all' | JournalColorCategory>>;
  minStarsFilter: JournalStarRating;
  setMinStarsFilter: Dispatch<SetStateAction<JournalStarRating>>;
  pinnedOnly: boolean;
  setPinnedOnly: Dispatch<SetStateAction<boolean>>;
  activeMonthFilter: string;
  setActiveMonthFilter: Dispatch<SetStateAction<string>>;
  journalEntries: JournalEntry[];
  stats: ReturnType<typeof summarizeJournalStats>;
}

export function JournalSearchFilterSection({
  query,
  setQuery,
  categoryFilter,
  setCategoryFilter,
  minStarsFilter,
  setMinStarsFilter,
  pinnedOnly,
  setPinnedOnly,
  activeMonthFilter,
  setActiveMonthFilter,
  journalEntries,
  stats,
}: JournalSearchFilterSectionProps) {
  return (
    <section className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 space-y-3">
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 text-[var(--workspace-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Full-text search across titles, notes, #tags, category, dates & linked animals..."
            aria-label="Full-text search journal entries"
            className="w-full min-h-[40px] pl-9 pr-9 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs sm:text-sm"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear journal search"
              className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[28px] min-w-[28px] flex items-center justify-center text-[var(--workspace-muted)]"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Minimum star rating filter"
            value={minStarsFilter}
            onChange={(e) => setMinStarsFilter(Number(e.target.value) as JournalStarRating)}
            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs font-medium"
          >
            <option value={0}>All Ratings</option>
            <option value={1}>1★ &amp; Up</option>
            <option value={2}>2★ &amp; Up</option>
            <option value={3}>3★ &amp; Up</option>
            <option value={4}>4★ &amp; Up</option>
            <option value={5}>5★ Only</option>
          </select>

          <button
            type="button"
            aria-pressed={pinnedOnly}
            onClick={() => setPinnedOnly((v) => !v)}
            className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 ${
              pinnedOnly
                ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] border-transparent'
                : 'bg-[var(--workspace-canvas)] border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)]'
            }`}
          >
            <Pin className="w-3.5 h-3.5" aria-hidden="true" />
            Pinned Only
          </button>
        </div>
      </div>

      {/* Color Categories & Month Jump */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            aria-pressed={categoryFilter === 'all'}
            onClick={() => setCategoryFilter('all')}
            className={`min-h-[30px] px-2.5 py-1 rounded-lg border text-[11px] font-semibold ${
              categoryFilter === 'all'
                ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] border-transparent'
                : 'border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-[var(--workspace-muted)]'
            }`}
          >
            All Categories ({journalEntries.length})
          </button>
          {JOURNAL_COLOR_CATEGORIES.map((cat) => {
            const active = categoryFilter === cat.id;
            const count = stats.byCategory[cat.id] || 0;
            return (
              <button
                key={cat.id}
                type="button"
                aria-pressed={active}
                onClick={() => setCategoryFilter(active ? 'all' : cat.id)}
                className={`min-h-[30px] px-2.5 py-1 rounded-lg border text-[11px] font-medium inline-flex items-center gap-1.5 ${
                  active
                    ? 'border-[var(--workspace-ink)] bg-[var(--workspace-subtle)] font-semibold'
                    : 'border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)]'
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: cat.hexAccent }}
                  aria-hidden="true"
                />
                <span>{cat.label}</span>
                <span className="font-mono text-[10px] text-[var(--workspace-muted)]">({count})</span>
              </button>
            );
          })}
        </div>

        {stats.monthKeys.length > 0 && (
          <select
            aria-label="Filter by month"
            value={activeMonthFilter}
            onChange={(e) => setActiveMonthFilter(e.target.value)}
            className="min-h-[32px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-[11px] font-medium"
          >
            <option value="all">All Months</option>
            {stats.monthKeys.map((mk) => (
              <option key={mk} value={mk}>
                {formatJournalMonthLabel(mk)}
              </option>
            ))}
          </select>
        )}
      </div>
    </section>
  );
}
