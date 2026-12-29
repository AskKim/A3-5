/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Virtualized results table and its footer for ReportsScreen.
 *
 * PART 1 — FOR HUMANS: The virtualised results table and footer for ReportsScreen.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Renders the displayed report rows, alert markers and open-row action.
 */

import { ArrowUpRight, ShieldAlert } from 'lucide-react';
import type { ReportsState } from './useReportsScreen';

export function ReportTable({ state }: { state: ReportsState }) {

  return (
    <div>
      <div
        ref={state.reportVirtual.scrollContainerRef}
        role="region"
        tabIndex={0}
        aria-label={`${state.activeReport?.title} results table`}
        className="max-h-[65vh] overflow-auto scrollbar-themed"
      >
        <table
          aria-label="Report results"
          aria-rowcount={state.displayedRows.length + 1}
          className="w-full border-collapse text-base"
        >
          <thead className="sticky top-0 z-(--z-raised) bg-[var(--workspace-surface)] shadow-[0_1px_0_var(--workspace-border)]">
            <tr className="border-b border-[var(--workspace-border)] bg-[var(--workspace-canvas)]/90">
              {state.activeReport?.columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  className={`px-3 py-2.5 font-semibold text-[var(--workspace-muted)] whitespace-nowrap ${
                    col.align === 'right' ? 'text-right' : 'text-left'
                  }`}
                >
                  {col.label}
                </th>
              ))}
              {state.onOpenAnimal && (
                <th
                  scope="col"
                  className="px-3 py-2.5 font-semibold text-[var(--workspace-muted)] text-right whitespace-nowrap"
                >
                  Record
                </th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--workspace-border)]/70">
            {state.reportVirtual.windowRange.paddingTop > 0 && (
              <tr aria-hidden="true">
                <td
                  colSpan={state.reportTableColCount}
                  style={{
                    height: `${state.reportVirtual.windowRange.paddingTop}px`,
                    padding: 0,
                    border: 0,
                  }}
                />
              </tr>
            )}
            {state.windowedRows.map((row, localIdx) => {
              const rowIndex = state.reportVirtual.windowRange.startIndex + localIdx;
              const rowBg =
                row.highlightTone === 'danger'
                  ? 'bg-red-500/5 hover:bg-red-500/10'
                  : row.highlightTone === 'warning'
                  ? 'bg-[var(--workspace-terracotta-tint)]/35 hover:bg-[var(--workspace-terracotta-tint)]/55'
                  : row.highlightTone === 'success'
                  ? 'bg-[var(--workspace-sage-tint)]/25 hover:bg-[var(--workspace-sage-tint)]/45'
                  : 'hover:bg-[var(--workspace-canvas)]/60';
              return (
                <tr
                  key={row.id}
                  ref={state.reportVirtual.measureRowRef(rowIndex)}
                  aria-rowindex={rowIndex + 2}
                  className={`${rowBg} transition-colors`}
                >
                  {state.activeReport?.columns.map((col, colIdx) => {
                    const val = row.cells[col.key] ?? '';
                    return (
                      <td
                        key={col.key}
                        className={`px-3 py-2.5 align-top ${
                          col.align === 'right'
                            ? 'text-right font-mono tabular-nums whitespace-nowrap'
                            : 'text-left'
                        }`}
                      >
                        {colIdx === 0 && row.highlightTone === 'danger' && (
                          <>
                            <ShieldAlert
                              className="inline w-3.5 h-3.5 mr-1 text-red-700 dark:text-red-400 align-[-2px]"
                              aria-hidden="true"
                            />
                            <span className="sr-only">Alert: </span>
                          </>
                        )}
                        {String(val)}
                      </td>
                    );
                  })}
                  {state.onOpenAnimal && (
                    <td className="px-3 py-2.5 text-right whitespace-nowrap">
                      {row.animalId ? (
                        <button
                          type="button"
                          onClick={() => {
                            if (row.animalId) state.onOpenAnimal?.(row.animalId);
                          }}
                          className="rpt-open inline-flex items-center gap-0.5 text-[11px] font-medium text-[var(--workspace-sage)] hover:underline"
                        >
                          Open
                          <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                        </button>
                      ) : (
                        <span className="text-[var(--workspace-muted)]">&mdash;</span>
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
            {state.reportVirtual.windowRange.paddingBottom > 0 && (
              <tr aria-hidden="true">
                <td
                  colSpan={state.reportTableColCount}
                  style={{
                    height: `${state.reportVirtual.windowRange.paddingBottom}px`,
                    padding: 0,
                    border: 0,
                  }}
                />
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="px-4 py-2.5 border-t border-[var(--workspace-border)] bg-[var(--workspace-canvas)]/45 flex flex-wrap items-center justify-between gap-2 text-base">
        <span className="text-[var(--workspace-muted)]">
          Viewing{' '}
          <span className="font-mono tabular-nums font-medium">
            {state.reportVirtual.windowRange.startIndex + 1}–
            {state.reportVirtual.windowRange.endIndex + 1}
          </span>{' '}
          of{' '}
          <span className="font-mono tabular-nums font-medium">
            {state.displayedRows.length}
          </span>{' '}
          rows ({state.exportScopeNote})
        </span>
        {state.reportVirtual.windowRange.startIndex > 0 && (
          <button
            type="button"
            onClick={state.reportVirtual.scrollToTop}
            className="min-h-[44px] px-3 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] font-medium"
          >
            Back to Top
          </button>
        )}
      </div>
    </div>
  );
}
