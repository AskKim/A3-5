/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Empty states for ReportsScreen: no species added, and a report with no rows.
 *
 * PART 1 — FOR HUMANS: The empty states for ReportsScreen: no species added, and a report with no rows.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Exports `NoSpeciesReports` and `EmptyReportRows`, including the reset-filters action.
 */

import { RotateCcw } from 'lucide-react';
import type { ReportsState } from './useReportsScreen';

export function NoSpeciesReports() {
  return (
    <section className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-6 text-center text-base text-[var(--workspace-muted)]">
      No species have been added yet. Add a species in Settings to view and export its
      per-species reports.
    </section>
  );
}

export function EmptyReportRows({ state }: { state: ReportsState }) {

  return (
    <div className="p-8 text-center space-y-3">
      <p className="text-base text-[var(--workspace-muted)]">
        {state.tableSearch.trim()
          ? 'No rows' + ` in ${state.activeReport?.title} matched "${state.tableSearch}".`
          : state.activeReport?.emptyMessage}
      </p>
      {state.hasActiveFilters && (
        <button
          type="button"
          onClick={state.handleResetFilters}
          className="min-h-[44px] px-4 py-1.5 rounded-xl border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] text-xs font-medium inline-flex items-center gap-1.5"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          Reset Filters
        </button>
      )}
    </div>
  );
}
