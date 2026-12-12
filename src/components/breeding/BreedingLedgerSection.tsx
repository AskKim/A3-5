/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The species breeding and litter history ledger with its search, status filter, virtual window and two-press delete.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `BreedingScreen`; it owns no state. Every hook, handler, lock and gate
 * stays in the screen's bindings hook, and this panel takes a `Pick<BreedingBindings, …>` slice.
 */

import { AlertTriangle, FileText, Loader2, Plus, RefreshCw, Search, Trash2, UserPlus, X } from 'lucide-react';
import { formatPairingLabel } from '../../domain/pairingLabel';
import {
  addDaysIso,
  Animal,
  applyAnimalNamePrefix,
  WorkspaceSettings,
  BiologicalSex,
  BREEDING_STATUSES,
  BreedingRecord,
  BreedingStatus,
  formatBreedingStatusForSpecies,
  formatCurrencyCents,
  formatReadableDate,
  formatSexForSpecies,
  formatWeight,
  formatWeightInputValue,
  getSpeciesIdentifierLabels,
  getWeightInputMeta,
  isAnimalArchived,
  LitterWeightMilestone,
  normalizeCurrencyCode,
  normalizeLitterWeightMilestones,
  normalizeServiceFeeDirection,
  normalizeUltrasoundResult,
  parseWeightInputToGrams,
  resolveSpeciesWeightUnit,
  ServiceFeeDirection,
  TargetWeightPoint,
  todayDateIso,
  ULTRASOUND_RESULTS,
  UltrasoundResult,
  createEmptyAnimal,
} from '../../domain/models';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';

import type { BreedingBindings } from './useBreedingBindings';

export type BreedingLedgerSectionProps = Pick<
  BreedingBindings,
  | 'bredDateIso'
  | 'breedingVirtual'
  | 'breedings'
  | 'filteredBreedings'
  | 'ledgerQuery'
  | 'ledgerStatusFilter'
  | 'notes'
  | 'onDeleteBreeding'
  | 'onRecalculatePostBirthTasks'
  | 'openOutcomeModal'
  | 'pendingDeleteBreedingId'
  | 'recalcTasksLock'
  | 'resolvedCurrency'
  | 'serviceFeeDirection'
  | 'setBreedingCertPreview'
  | 'setLedgerQuery'
  | 'setLedgerStatusFilter'
  | 'setPendingDeleteBreedingId'
  | 'speciesProfile'
  | 'stalePostBirthByBreedingId'
  | 'status'
  | 'windowedBreedings'
>;

export function BreedingLedgerSection(props: BreedingLedgerSectionProps) {
  const { bredDateIso, breedingVirtual, breedings, filteredBreedings, ledgerQuery, ledgerStatusFilter, notes, onDeleteBreeding, onRecalculatePostBirthTasks, openOutcomeModal, pendingDeleteBreedingId, recalcTasksLock, resolvedCurrency, serviceFeeDirection, setBreedingCertPreview, setLedgerQuery, setLedgerStatusFilter, setPendingDeleteBreedingId, speciesProfile, stalePostBirthByBreedingId, status, windowedBreedings } = props;
  return (
    <>
    {/* Species Breeding & Litter History Ledger */}
    <section className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h2 className="font-display text-lg font-semibold">
          {speciesProfile.name} Breeding &amp; {speciesProfile.birthEventLabel} Ledger (
          {filteredBreedings.length}
          {filteredBreedings.length !== breedings.length ? ` of ${breedings.length}` : ''})
        </h2>
        {breedings.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:w-56">
              <Search
                className="w-3.5 h-3.5 text-[var(--workspace-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={ledgerQuery}
                onChange={(e) => setLedgerQuery(e.target.value)}
                placeholder="Search parent, date, notes..."
                aria-label="Filter breeding ledger"
                className="w-full min-h-[38px] pl-8 pr-8 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
              />
              {ledgerQuery && (
                <button
                  type="button"
                  onClick={() => setLedgerQuery('')}
                  aria-label="Clear breeding search"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[28px] min-w-[28px] rounded-lg text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)] flex items-center justify-center"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
            <select
              aria-label="Filter breeding status"
              value={ledgerStatusFilter}
              onChange={(e) => setLedgerStatusFilter(e.target.value as 'all' | BreedingStatus)}
              className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs font-medium"
            >
              <option value="all">All Statuses</option>
              {BREEDING_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {formatBreedingStatusForSpecies(st, speciesProfile)}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {breedings.length === 0 ? (
        <p className="text-sm text-[var(--workspace-muted)]">
          No {speciesProfile.name.toLowerCase()} pairings recorded yet.
        </p>
      ) : filteredBreedings.length === 0 ? (
        <div className="py-6 text-center space-y-2">
          <p className="text-sm text-[var(--workspace-muted)]">
            No {speciesProfile.name.toLowerCase()} pairings matched your filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setLedgerQuery('');
              setLedgerStatusFilter('all');
            }}
            className="min-h-[36px] px-3 py-1 rounded-lg border border-[var(--workspace-border)] text-xs font-medium hover:bg-[var(--workspace-subtle)]"
          >
            Reset Ledger Filter
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          <div
            ref={breedingVirtual.scrollContainerRef}
            role="region"
            tabIndex={0}
            aria-label="Breeding ledger records"
            className="max-h-[70vh] overflow-y-auto pr-1 scrollbar-themed"
          >
            {breedingVirtual.windowRange.paddingTop > 0 && (
              <div
                aria-hidden="true"
                style={{ height: `${breedingVirtual.windowRange.paddingTop}px` }}
              />
            )}
            <div className="divide-y divide-[var(--workspace-border)]">
              {windowedBreedings.map((b, localIdx) => {
                const rowIndex = breedingVirtual.windowRange.startIndex + localIdx;
                return (
                  <div
                    key={b.id}
                    ref={breedingVirtual.measureRowRef(rowIndex)}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="text-sm font-semibold">
                        {formatPairingLabel(b.damName, b.sireName)}{' '}
                        <span className="text-xs font-normal text-[var(--workspace-muted)]">
                          · {formatBreedingStatusForSpecies(b.status, speciesProfile)} · COI{' '}
                          {b.projectedCoiPercent.toFixed(2)}%
                        </span>
                      </div>
                      <div className="text-xs text-[var(--workspace-muted)] font-mono tabular-nums">
                        Bred {formatReadableDate(b.bredDateIso)} · Due{' '}
                        {formatReadableDate(b.ultrasoundProjectedDueIso || b.expectedDueDateIso)}
                        {b.ultrasoundProjectedDueIso ? ' (US est.)' : ''}
                        {b.ultrasoundResult
                          ? ` · Scan: ${b.ultrasoundResult}${b.ultrasoundFetalCount ? ` (${b.ultrasoundFetalCount})` : ''}`
                          : ''}
                        {b.actualBirthDateIso
                          ? ` · ${speciesProfile.birthEventLabel}: ${formatReadableDate(b.actualBirthDateIso)}`
                          : ''}
                        {b.liveCount > 0 || b.stillbornCount > 0
                          ? ` · ${b.liveCount} live / ${b.stillbornCount} stillborn / ${b.weanedCount} weaned`
                          : ''}
                        {(b.serviceFeeCents ?? 0) > 0 &&
                        b.serviceFeeDirection &&
                        b.serviceFeeDirection !== 'none'
                          ? ` · Fee ${b.serviceFeeDirection}: ${formatCurrencyCents(b.serviceFeeCents, resolvedCurrency)}`
                          : ''}
                      </div>
                      {b.notes && <div className="text-xs text-[var(--workspace-muted)]">{b.notes}</div>}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 max-w-full">
                      {pendingDeleteBreedingId === b.id && (
                        <p
                          role="alert"
                          className="basis-full sm:basis-auto sm:max-w-[280px] text-[11px] text-[var(--workspace-danger)] font-medium leading-snug"
                        >
                          Delete the pairing of {b.damName} and {b.sireName} bred{' '}
                          {formatReadableDate(b.bredDateIso)}? Its linked post-birth chores are removed
                          too. This cannot be undone.
                        </p>
                      )}
                      {onRecalculatePostBirthTasks &&
                        (stalePostBirthByBreedingId.get(b.id) ?? 0) > 0 && (
                          <button
                            type="button"
                            disabled={recalcTasksLock.isKeyLocked(b.id)}
                            onClick={() =>
                              void recalcTasksLock.runKeyLocked(b.id, () =>
                                onRecalculatePostBirthTasks(b.id)
                              )
                            }
                            className="min-h-[44px] sm:min-h-[38px] max-w-full px-3 py-1.5 rounded-lg border border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)] text-xs font-semibold text-[var(--workspace-ink)] hover:brightness-95 inline-flex items-center gap-1.5 disabled:opacity-55"
                          >
                            {recalcTasksLock.isKeyLocked(b.id) ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                            ) : (
                              <RefreshCw className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
                            )}
                            Shift {stalePostBirthByBreedingId.get(b.id)} Post-Birth Chore
                            {stalePostBirthByBreedingId.get(b.id) === 1 ? '' : 's'}
                          </button>
                        )}
                      <button
                        type="button"
                        onClick={() => openOutcomeModal(b)}
                        className="min-h-[44px] sm:min-h-[38px] px-3.5 py-1.5 rounded-lg border border-[var(--workspace-border)] text-xs font-medium hover:bg-[var(--workspace-subtle)] whitespace-nowrap"
                      >
                        Log {speciesProfile.birthEventLabel} / Counts
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setBreedingCertPreview({ breeding: b, customNotes: '' })
                        }
                        title="Generate printable Breeding Certificate"
                        className="min-h-[44px] sm:min-h-[38px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] text-xs font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <FileText className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
                        Breeding Cert
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (pendingDeleteBreedingId === b.id) {
                            setPendingDeleteBreedingId(null);
                            onDeleteBreeding(b.id);
                            return;
                          }
                          setPendingDeleteBreedingId(b.id);
                        }}
                        aria-label={
                          pendingDeleteBreedingId === b.id
                            ? 'Confirm delete breeding record'
                            : 'Delete breeding record'
                        }
                        title={
                          pendingDeleteBreedingId === b.id
                            ? 'Press again to delete this breeding record'
                            : 'Delete breeding record'
                        }
                        className={`min-h-[44px] min-w-[44px] sm:min-h-[38px] sm:min-w-[38px] px-2 rounded-lg flex items-center justify-center ${
                          pendingDeleteBreedingId === b.id
                            ? 'text-[var(--workspace-danger)] bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-danger)] text-[10px] font-semibold'
                            : 'text-[var(--workspace-muted)] hover:text-[var(--workspace-danger)] hover:bg-[var(--workspace-subtle)]'
                        }`}
                      >
                        {pendingDeleteBreedingId === b.id ? 'Confirm' : <Trash2 className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
            {breedingVirtual.windowRange.paddingBottom > 0 && (
              <div
                aria-hidden="true"
                style={{ height: `${breedingVirtual.windowRange.paddingBottom}px` }}
              />
            )}
          </div>
          {filteredBreedings.length > 0 && (
            <div className="pt-2 border-t border-[var(--workspace-border)] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--workspace-muted)]">
              <span className="font-mono tabular-nums">
                Showing {breedingVirtual.windowRange.startIndex + 1}–
                {breedingVirtual.windowRange.endIndex + 1} of {filteredBreedings.length} pairings
              </span>
              {breedingVirtual.windowRange.startIndex > 0 && (
                <button
                  type="button"
                  onClick={breedingVirtual.scrollToTop}
                  className="min-h-[36px] px-3 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-xs font-medium hover:bg-[var(--workspace-subtle)]"
                >
                  Back to Top
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </section>

    </>
  );
}
