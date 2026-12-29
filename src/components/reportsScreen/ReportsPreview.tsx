/** @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The right-hand report preview pane with header, export controls, search and the results table.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Renders the active report, empty state and export actions from the reports state.
 */
import { ArrowLeft, Download, Printer, Search, ShieldAlert } from 'lucide-react';
import { ReportTable } from './ReportTable';
import { EmptyReportRows } from './EmptyStates';
import type { ReportsState } from './useReportsScreen';

export function ReportsPreview({ state }: { state: ReportsState }) {

  return (
    <section
      aria-label={`${state.activeReport?.title} Preview`}
      className={`${
        state.mobileView === 'catalog' ? 'hidden lg:block' : 'block'
      } bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl overflow-hidden min-w-0`}
    >
      {/* Mobile Back-to-Catalog Bar */}
      <div className="rpt-b lg:hidden px-3.5 py-2.5 border-b border-[var(--workspace-border)] bg-[var(--workspace-canvas)]/70 flex items-center justify-between gap-2">
        <button
          ref={state.previewBackButtonRef}
          type="button"
          onClick={() => {
            state.reportToRefocusRef.current = state.selectedReportId;
            state.setMobileView('catalog');
          }}
          className="rpt-k min-h-[44px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-medium inline-flex items-center gap-1.5"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          All {state.selectedSpeciesProfile?.name} Reports
        </button>
        <span className="text-base font-mono tabular-nums text-[var(--workspace-muted)]">
          {state.displayedRows.length} rows
        </span>
      </div>

      {/* Active Report Header + Export Controls */}
      <div className="rpt-p p-4 border-b border-[var(--workspace-border)] flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="text-base text-[var(--workspace-muted)]">
            <span>{state.activeReport?.speciesName} Only</span>
            <span aria-hidden="true"> &middot; </span>
            <span>{state.activeReport?.category}</span>
            <span aria-hidden="true"> &middot; </span>
            <span>Sex &amp; Age: {state.activeReport?.audienceFilter}</span>
            {state.activeReport?.scopeNote && (
              <>
                <span aria-hidden="true"> &middot; </span>
                <span>{state.activeReport.scopeNote}</span>
              </>
            )}
            <span aria-hidden="true"> &middot; </span>
            <span className="font-mono tabular-nums">
              {state.displayedRows.length} row{state.displayedRows.length === 1 ? '' : 's'}
            </span>
          </div>
          <h2 className="font-display text-lg sm:text-xl font-semibold text-[var(--workspace-ink)] text-balance">
            {state.activeReport?.title}
          </h2>
          <p className="text-base text-[var(--workspace-muted)]">{state.activeReport?.description}</p>
        </div>

        <div className="rpt-x flex flex-wrap items-center gap-2 max-w-full">
          {state.openHerd && (
            <button
              type="button"
              onClick={state.openHerd}
              className="min-h-[44px] max-w-full px-3.5 py-2 rounded-xl border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
            >
              Open Herd
            </button>
          )}
          <button
            type="button"
            onClick={state.handleDownloadCsv}
            disabled={state.displayedRows.length === 0}
            aria-describedby={
              state.displayedRows.length === 0
                ? 'report-export-disabled-reason'
                : state.csvError
                ? 'report-csv-error'
                : undefined
            }
            className="min-h-[44px] max-w-full px-3.5 py-2 rounded-xl border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] text-xs font-medium inline-flex items-center gap-1.5 transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
          >
            <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Download CSV</span>
          </button>
          <button
            type="button"
            onClick={state.handleOpenPrintPreview}
            disabled={state.displayedRows.length === 0}
            aria-describedby={
              state.displayedRows.length === 0 ? 'report-export-disabled-reason' : undefined
            }
            className="min-h-[44px] max-w-full px-4 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] hover:opacity-95 text-xs font-semibold inline-flex items-center gap-1.5 transition-opacity disabled:opacity-45 disabled:cursor-not-allowed"
          >
            <Printer className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Print / Save PDF</span>
          </button>
          {state.displayedRows.length === 0 && (
            <p
              id="report-export-disabled-reason"
              className="text-xs text-[var(--workspace-muted)]"
            >
              Export is off because this report has no rows.
            </p>
          )}
        </div>
      </div>

      {/* Inline Summary Metrics Strip (Flat Hairline Dividers, Zero Nested Cards) */}
      {state.activeReport && state.activeReport.summaryMetrics.length > 0 && (
        <div className="px-4 py-3 border-b border-[var(--workspace-border)] bg-[var(--workspace-canvas)]/45 grid grid-cols-2 sm:flex sm:flex-wrap sm:items-center gap-x-6 gap-y-2">
          {state.activeReport.summaryMetrics.map((metric) => (
            <div key={metric.label} className="min-w-0">
              <div className="text-base text-[var(--workspace-muted)]">
                {metric.label}
              </div>
              <div
                className={`text-base font-semibold font-mono tabular-nums ${
                  metric.tone === 'danger'
                    ? 'text-red-700 dark:text-red-400'
                    : metric.tone === 'warning'
                    ? 'text-[var(--workspace-terracotta)]'
                    : metric.tone === 'positive'
                    ? 'text-[var(--workspace-sage)]'
                    : 'text-[var(--workspace-ink)]'
                }`}
              >
                {metric.tone === 'danger' && (
                  <>
                    <ShieldAlert
                      className="inline w-4 h-4 mr-1 align-[-2px]"
                      aria-hidden="true"
                    />
                    <span className="sr-only">Alert: </span>
                  </>
                )}
                {metric.value}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Report-Specific Controls (Breed With Subject Focus + In-Table Search) */}
      {state.activeReport && (state.activeReport.reportId === 'breed-with-report' || state.activeReport.rows.length > 0) && (
        <div className="rpt-c px-4 py-2.5 border-b border-[var(--workspace-border)] flex flex-wrap items-center justify-between gap-2.5">
          {state.activeReport.reportId === 'breed-with-report' ? (
            <div className="rpt-g flex items-center gap-2 min-w-[220px] flex-1 max-w-sm">
              <label
                htmlFor="breed-with-subject"
                className="text-base text-[var(--workspace-muted)]"
              >
                Focus Animal:
              </label>
              <select
                id="breed-with-subject"
                value={state.subjectAnimalId}
                onChange={(e) => state.setSubjectAnimalId(e.target.value)}
                className="flex-1 min-w-0 min-h-[44px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
              >
                <option value="">All Active Males &times; Females</option>
                {state.eligibleBreedWithSubjects.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                    {a.tattoo ? ` (${a.tattoo})` : ''} &middot; {a.sex}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <span className="text-base text-[var(--workspace-muted)]">
              Showing{' '}
              <span className="font-mono tabular-nums font-medium text-[var(--workspace-ink)]">
                {state.displayedRows.length}
              </span>{' '}
              of{' '}
              <span className="font-mono tabular-nums">{state.activeReport.rows.length}</span>{' '}
              entries
            </span>
          )}

          {state.activeReport.rows.length > 0 && (
            <div className="rpt-s relative w-full sm:w-64">
              <Search
                className="w-3.5 h-3.5 text-[var(--workspace-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={state.tableSearch}
                onChange={(e) => state.setTableSearch(e.target.value)}
                placeholder="Search rows in this report..."
                aria-label="Search report rows"
                className="w-full min-h-[44px] pl-8 pr-3 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs placeholder:text-[var(--workspace-muted)]"
              />
            </div>
          )}
        </div>
      )}

      {/* Interactive Tabular Output */}
      {state.displayedRows.length > 0 ? (
        <ReportTable state={state} />
      ) : (
        <EmptyReportRows state={state} />
      )}
    </section>
  );
}
