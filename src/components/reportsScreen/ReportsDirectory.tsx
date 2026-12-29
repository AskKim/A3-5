/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Left column: searchable report directory and its no-match state.
 *
 * PART 1 — FOR HUMANS: The searchable report directory column and its no-match state.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Renders the report template categories and entries from the reports state.
 */

import { ChevronRight, ClipboardList, Search } from 'lucide-react';
import { REPORT_ICON_MAP } from './shared';
import type { ReportsState } from './useReportsScreen';

export function ReportsDirectory({ state }: { state: ReportsState }) {

  return (
    <section
      aria-label={`${state.selectedSpeciesProfile?.name} Reports Directory`}
      className={`${
        state.mobileView === 'preview' ? 'hidden lg:block' : 'block'
      } bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl overflow-hidden`}
    >
      <div className="p-3 border-b border-[var(--workspace-border)] bg-[var(--workspace-canvas)]/50">
        <div className="relative">
          <Search
            className="w-3.5 h-3.5 text-[var(--workspace-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={state.catalogSearch}
            onChange={(e) => state.setCatalogSearch(e.target.value)}
            placeholder={`Filter ${state.selectedSpeciesProfile?.name} reports...`}
            aria-label="Filter report templates"
            className="w-full min-h-[44px] pl-8 pr-3 py-1.5 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs placeholder:text-[var(--workspace-muted)]"
          />
        </div>
      </div>

      {state.filteredCatalogEntries.length > 0 ? (
        <ul className="divide-y divide-[var(--workspace-border)]/70 lg:max-h-[68vh] lg:overflow-y-auto scrollbar-themed">
          {state.filteredCatalogEntries.map((entry) => {
            const Icon = REPORT_ICON_MAP[entry.iconKey] || ClipboardList;
            const isActive = entry.id === state.selectedReportId;
            return (
              <li key={entry.id}>
                <button
                  id={`report-option-${entry.id}`}
                  type="button"
                  onClick={() => state.handleSelectReport(entry.id)}
                  aria-current={isActive ? 'true' : undefined}
                  className={`text-left px-2 py-3 flex flex-wrap items-center justify-between gap-3 transition-colors focus-visible:outline-offset-[-2px] ${
                    isActive
                      ? 'bg-[var(--workspace-sage-tint)] text-[var(--workspace-ink)]'
                      : 'hover:bg-[var(--workspace-canvas)]/70'
                  }`}
                >
                  <span className="flex flex-wrap items-start gap-2.5 flex-1 min-w-[44px]">
                    <span
                      className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 ${
                        isActive
                          ? 'border-[var(--workspace-sage)] bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)]'
                          : 'border-[var(--workspace-border)]/80 bg-[var(--workspace-canvas)] text-[var(--workspace-slate)]'
                      }`}
                      aria-hidden="true"
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <div className="rpt-w flex-1 min-w-[44px]">
                      <div className="text-base font-semibold text-[var(--workspace-ink)]">
                        {entry.title}
                      </div>
                      <div className="text-base text-[var(--workspace-muted)]">
                        {entry.category} &middot; {entry.description}
                      </div>
                    </div>
                  </span>
                  <ChevronRight
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-[var(--workspace-sage)]' : 'text-[var(--workspace-muted)]'
                    }`}
                    aria-hidden="true"
                  />
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="p-6 text-center text-base text-[var(--workspace-muted)] space-y-2">
          <p>No report templates matched &ldquo;{state.catalogSearch}&rdquo;.</p>
          <button
            type="button"
            onClick={() => {
              state.setCatalogSearch('');
              state.setSelectedCategory('All');
            }}
            className="min-h-[44px] inline-flex items-center px-2 text-xs font-medium underline text-[var(--workspace-ink)]"
          >
            Show all {state.catalogEntries.length} reports
          </button>
        </div>
      )}
    </section>
  );
}
