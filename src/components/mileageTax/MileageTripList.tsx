/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The mileage trip ledger with search, edit, delete confirmation and the empty state.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Renders the filtered trips and row actions from the panel hook.
 */
import { Car, Edit3, Plus, Search, Trash2, X } from 'lucide-react';
import { ConfirmDeletePrompt } from '../ConfirmDeletePrompt';
import { makeEmptyForm, logToFormState } from './shared';
import { computeMileageLogDeductionCents } from '../../domain/mileageTaxLog';
import type { MileageTaxPanelHandle } from './useMileageTaxPanel';
export function MileageTripList({ ctx }: { ctx: MileageTaxPanelHandle }) {
  const {
    filteredLogs,
    mileageLogs,
    searchQuery,
    setSearchQuery,
    currencyCode,
    showById,
    clientById,
    deleteLock,
    confirmDeleteId,
    setConfirmDeleteId,
    setForm,
    setFormError,
    setModalOpen,
    formatCurrencyCents,
    formatReadableDate,
  } = ctx;
  return (
    <section className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-bold text-[var(--workspace-ink)]">
          Contemporaneous Trip Ledger ({filteredLogs.length})
        </h2>
        <div className="relative w-full sm:w-64">
          <Search
            className="w-3.5 h-3.5 text-[var(--workspace-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search destination, show, vehicle..."
            aria-label="Search mileage trips"
            className="w-full min-h-[36px] pl-8 pr-8 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[26px] min-w-[26px] flex items-center justify-center text-[var(--workspace-muted)]"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
      {filteredLogs.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--workspace-border)] p-6 text-center space-y-2">
          <Car className="w-6 h-6 text-[var(--workspace-muted)] mx-auto" aria-hidden="true" />
          <p className="text-xs text-[var(--workspace-muted)]">
            {mileageLogs.length === 0
              ? 'No mileage logs yet. Track show travel, vet runs, feed pickups, and deliveries for IRS Schedule F / C tax deduction documentation.'
              : 'No mileage logs match the current filter.'}
          </p>
          <button
            type="button"
            onClick={() => {
              setForm(makeEmptyForm());
              ctx.setFormError(null);
              ctx.setModalOpen(true);
            }}
            className="min-h-[36px] px-4 py-1.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            Log First Business Trip
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredLogs.map((log) => {
            const bd = computeMileageLogDeductionCents(log);
            const linkedShow = log.linkedShowId ? showById.get(log.linkedShowId) : undefined;
            const linkedClient = log.linkedClientId
              ? clientById.get(log.linkedClientId)
              : undefined;
            const deleting = deleteLock.isKeyLocked(`mile:${log.id}`);
            return (
              <div
                key={log.id}
                className="rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-[var(--workspace-ink)]">
                      {log.origin ? `${log.origin} → ${log.destination}` : log.destination}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-[var(--workspace-sage-tint)] text-[var(--workspace-sage)]">
                      {log.purpose}
                    </span>
                    {log.roundTrip && (
                      <span className="px-1.5 py-0.5 rounded text-[10px] border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[var(--workspace-muted)]">
                        Round Trip
                      </span>
                    )}
                    {!log.taxDeductible && (
                      <span className="px-1.5 py-0.5 rounded text-[10px] bg-[var(--workspace-terracotta-tint)] text-[var(--workspace-terracotta)] font-medium">
                        Non-Deductible
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-[var(--workspace-muted)] flex flex-wrap items-center gap-x-3 gap-y-0.5 font-mono tabular-nums">
                    <span>{formatReadableDate(log.dateIso)}</span>
                    <span className="privacy-sensitive">
                      {bd.miles.toFixed(1)} mi ×{' '}
                      {formatCurrencyCents(bd.rateCentsPerMile, currencyCode)}/mi
                    </span>
                    {bd.parkingAndTollsCents > 0 && (
                      <span className="privacy-sensitive">
                        +{formatCurrencyCents(bd.parkingAndTollsCents, currencyCode)} tolls/pkg
                      </span>
                    )}
                    {log.odometerStart !== undefined && log.odometerEnd !== undefined && (
                      <span>
                        Odo: {log.odometerStart} → {log.odometerEnd}
                      </span>
                    )}
                  </div>
                  {(log.vehicleLabel || linkedShow || linkedClient || log.notes) && (
                    <div className="text-[11px] text-[var(--workspace-muted)] flex flex-wrap items-center gap-x-3 gap-y-0.5">
                      {log.vehicleLabel && <span>Vehicle: {log.vehicleLabel}</span>}
                      {linkedShow && <span>Show: {linkedShow.name}</span>}
                      {linkedClient && <span className="privacy-sensitive">Client: {linkedClient.fullName}</span>}
                      {log.notes && <span className="break-words">{log.notes}</span>}
                    </div>
                  )}
                </div>
                <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2 shrink-0">
                  <span className="privacy-sensitive text-sm font-bold font-mono tabular-nums text-[var(--workspace-sage)]">
                    {formatCurrencyCents(bd.deductibleCents, currencyCode)}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setForm(logToFormState(log));
                      ctx.setFormError(null);
                      ctx.setModalOpen(true);
                    }}
                    aria-label={`Edit trip to ${log.destination}`}
                    className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] text-xs inline-flex items-center gap-1"
                  >
                    <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                    Edit
                  </button>
                  {confirmDeleteId === log.id ? (
                    <ConfirmDeletePrompt
                      message={`Delete the trip to ${log.destination} on ${formatReadableDate(log.dateIso)}? Only this trip is removed. This cannot be undone.`}
                      busy={deleting}
                      onConfirm={() =>
                        void deleteLock.runKeyLocked(`mile:${log.id}`, async () => {
                          await ctx.onDeleteMileageLog(log.id);
                          setConfirmDeleteId(null);
                        })
                      }
                      onCancel={() => setConfirmDeleteId(null)}
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(log.id)}
                      aria-label={`Delete trip to ${log.destination}`}
                      className="min-h-[34px] min-w-[34px] rounded-lg border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] text-[var(--workspace-terracotta)] flex items-center justify-center"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
