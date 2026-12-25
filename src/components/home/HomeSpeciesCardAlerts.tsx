/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The alert boxes on a Home species card: medication withdrawal holds, babies due soon, records that need attention, over-capacity cages, due tasks and the memo reminder.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Presentational alert block of `HomeSpeciesCard`: the screen still computes every alert row, and the JSX here is cut out of the card unchanged.
 */

import { AlertCircle, AlertTriangle, Baby, ShieldAlert, StickyNote, X } from 'lucide-react';
import React from 'react';
import { isAppRouteEnabled } from '../../app/ModuleHider';
import { formatSystemTaskTitle } from '../../domain/calendarExport';
import { formatReadableDate, linkedAnimalStatusLabel, pluralizeSpeciesLabel, type SpeciesProfile, type WorkspaceSnapshot, type WorkspaceTask } from '../../domain/models';
import { evaluateSpeciesArrivingBabiesAlert, evaluateSpeciesActiveWithdrawalsAlert, evaluateSpeciesCagesOccupancy, evaluateSpeciesDueTasksAlert, evaluateSpeciesMemoReminderAlert, evaluateSpeciesNeedsAttentionAlert } from '../../domain/alerts';
import type { HomeSpeciesScreenProps } from '../HomeSpeciesScreen';

export interface HomeSpeciesAlertRow {
  sp: SpeciesProfile;
  dueAlert: ReturnType<typeof evaluateSpeciesDueTasksAlert>;
  dueTasks: WorkspaceTask[];
  dueTaskIds: string[];
  showDueTaskAlert: boolean;
  arrivingAlert: ReturnType<typeof evaluateSpeciesArrivingBabiesAlert>;
  attentionAlert: ReturnType<typeof evaluateSpeciesNeedsAttentionAlert>;
  withdrawalAlert: ReturnType<typeof evaluateSpeciesActiveWithdrawalsAlert>;
  memoAlert: ReturnType<typeof evaluateSpeciesMemoReminderAlert>;
  cagesOccupancy: ReturnType<typeof evaluateSpeciesCagesOccupancy>;
}
export interface HomeSpeciesCardAlertsProps {
  row: HomeSpeciesAlertRow;
  damWord: string;
  snapshot: WorkspaceSnapshot;
  dashboardEnabled: boolean;
  breedingEnabled: boolean;
  herdEnabled: boolean;
  onOpenSpecies: HomeSpeciesScreenProps['onOpenSpecies'];
  onClearTaskAlertGroup: HomeSpeciesScreenProps['onClearTaskAlertGroup'];
  onIgnoreTaskAlerts: HomeSpeciesScreenProps['onIgnoreTaskAlerts'];
  onOpenWithdrawalHerd?: HomeSpeciesScreenProps['onOpenWithdrawalHerd'];
  onDismissWithdrawalAlert?: HomeSpeciesScreenProps['onDismissWithdrawalAlert'];
  onDismissMemoAlert?: HomeSpeciesScreenProps['onDismissMemoAlert'];
}

export function HomeSpeciesCardAlerts({ row, damWord, snapshot, dashboardEnabled, breedingEnabled, herdEnabled, onOpenSpecies, onClearTaskAlertGroup, onIgnoreTaskAlerts, onOpenWithdrawalHerd, onDismissWithdrawalAlert, onDismissMemoAlert }: HomeSpeciesCardAlertsProps): React.ReactElement {
  const {
    sp,
    dueAlert,
    dueTasks,
    dueTaskIds,
    showDueTaskAlert,
    arrivingAlert,
    attentionAlert,
    withdrawalAlert,
    memoAlert,
    cagesOccupancy,
  } = row;
  return (
    <>
                  {/* Active Medication Withdrawal Safety Alert (closable until app reload) */}
                  {withdrawalAlert.shouldShow && (
                    <div
                      role="status"
                      className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] space-y-2 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2 min-w-0">
                          <ShieldAlert
                            className="w-4 h-4 text-[var(--workspace-terracotta)] mt-0.5 shrink-0"
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <div className="font-semibold text-[var(--workspace-ink)] font-mono tabular-nums">
                              {withdrawalAlert.items.length} Medication Withdrawal Hold
                              {withdrawalAlert.items.length === 1 ? '' : 's'}
                            </div>
                            <div className="text-[11px] text-[var(--workspace-muted)] break-words whitespace-normal">
                              {withdrawalAlert.items
                                .slice(0, 2)
                                .map(
                                  (item) =>
                                    `${item.animal.name} (${item.evaluation.shortCountdownLabel} · clears ${formatReadableDate(item.evaluation.clearDateIso)})`
                                )
                                .join(' · ')}
                              {withdrawalAlert.items.length > 2
                                ? ` +${withdrawalAlert.items.length - 2} more`
                                : ''}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {herdEnabled && (
                            <button
                              type="button"
                              onClick={() =>
                                onOpenWithdrawalHerd
                                  ? onOpenWithdrawalHerd(sp.name)
                                  : onOpenSpecies(sp.name, 'herd')
                              }
                              className="min-h-[32px] px-2.5 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-terracotta)]/50 text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)] text-[11px] font-semibold whitespace-nowrap"
                            >
                              View Herd
                            </button>
                          )}
                          {onDismissWithdrawalAlert && (
                            <button
                              type="button"
                              onClick={() => onDismissWithdrawalAlert(sp.name)}
                              title="Close withdrawal alert until reload"
                              aria-label={`Close ${sp.name} withdrawal alert`}
                              className="min-h-[32px] min-w-[32px] rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)] inline-flex items-center justify-center"
                            >
                              <X className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Babies About to Arrive Alert (gestation nearly complete) */}
                  {breedingEnabled && arrivingAlert.shouldShow && (
                    <div className="hs-box p-3 rounded-xl bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)] space-y-2 text-xs">
                      <div className="hs-alert flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2 min-w-0">
                          <Baby
                            className="w-4 h-4 text-[var(--workspace-sage)] mt-0.5 shrink-0"
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <div className="font-semibold text-[var(--workspace-ink)]">
                              {arrivingAlert.items.length}{' '}
                              {arrivingAlert.items.length === 1
                                ? damWord
                                : pluralizeSpeciesLabel(damWord)}{' '}
                              Due Soon
                            </div>
                            <div className="text-[11px] text-[var(--workspace-muted)] break-words whitespace-normal">
                              {arrivingAlert.items
                                .slice(0, 2)
                                .map((item) => `${item.breeding.damName} (${item.timingLabel})`)
                                .join(' · ')}
                              {arrivingAlert.items.length > 2
                                ? ` +${arrivingAlert.items.length - 2} more`
                                : ''}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenSpecies(sp.name, 'breeding')}
                          className="min-h-[32px] px-2.5 py-1 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-[11px] font-semibold whitespace-nowrap shrink-0"
                        >
                          View Breeding Record
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Needs Attention Animals Notice (e.g., quick-added unlisted parents) */}
                  {attentionAlert.shouldShow && (
                    <div className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)]/80 space-y-2 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2 min-w-0">
                          <AlertCircle
                            className="w-4 h-4 text-[var(--workspace-terracotta)] mt-0.5 shrink-0"
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <div className="font-semibold text-[var(--workspace-ink)]">
                              {attentionAlert.animals.length}{' '}
                              {attentionAlert.animals.length === 1 ? 'Record' : 'Records'} Need
                              Attention
                            </div>
                            <div className="text-[11px] text-[var(--workspace-muted)] break-words whitespace-normal">
                              {attentionAlert.animals
                                .slice(0, 2)
                                .map((a) => a.name)
                                .join(' · ')}
                              {attentionAlert.animals.length > 2
                                ? ` +${attentionAlert.animals.length - 2} more`
                                : ''}
                            </div>
                          </div>
                        </div>
                        {herdEnabled && (
                          <button
                            type="button"
                            onClick={() => onOpenSpecies(sp.name, 'herd')}
                            className="min-h-[32px] px-2.5 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-terracotta)]/50 text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)] text-[11px] font-semibold whitespace-nowrap shrink-0"
                          >
                            Review
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Over-Capacity Housing Welfare Alert (owned by the Cages module) */}
                  {isAppRouteEnabled('cages') && cagesOccupancy.shouldShowOverCapacityAlert &&
                    (dashboardEnabled || herdEnabled) && (
                    <div
                      role="status"
                      className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-danger)] space-y-2 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2 min-w-0">
                          <AlertTriangle
                            className="w-4 h-4 text-[var(--workspace-danger)] mt-0.5 shrink-0"
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <div className="font-semibold text-[var(--workspace-ink)] font-mono tabular-nums">
                              {cagesOccupancy.totalOverCapacityCount}{' '}
                              {cagesOccupancy.totalOverCapacityCount === 1
                                ? 'Cage Over Capacity'
                                : 'Cages Over Capacity'}
                            </div>
                            <div className="text-[11px] text-[var(--workspace-muted)] break-words whitespace-normal font-mono tabular-nums">
                              {cagesOccupancy.overCapacityCages
                                .slice(0, 2)
                                .map((ev) => `${ev.cage.label} (${ev.ratioLabel})`)
                                .join(' · ')}
                              {cagesOccupancy.overCapacityCages.length > 2
                                ? ` +${cagesOccupancy.overCapacityCages.length - 2} more`
                                : ''}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            onOpenSpecies(sp.name, dashboardEnabled ? 'dashboard' : 'herd')
                          }
                          className="min-h-[32px] px-2.5 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-danger)]/50 text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)] text-[11px] font-semibold whitespace-nowrap shrink-0"
                        >
                          Inspect Cages
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Due / Overdue Tasks Alert (only shown when non-ignored tasks are due/overdue) */}
                  {showDueTaskAlert && (
                    <div className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] space-y-2 text-xs">
                      <div className="flex items-start gap-2">
                        <AlertTriangle
                          className="w-4 h-4 text-[var(--workspace-terracotta)] mt-0.5 shrink-0"
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <div className="font-semibold text-[var(--workspace-ink)] font-mono tabular-nums">
                            {dueTasks.length} Due / Overdue Task
                            {dueTasks.length === 1 ? '' : 's'}
                          </div>
                          <div className="text-[11px] text-[var(--workspace-muted)] break-words whitespace-normal">
                            {dueTasks
                              .slice(0, 2)
                              .map((t) => {
                                const linkedAnimal = t.linkedAnimalId
                                  ? snapshot.animals.find((a) => a.id === t.linkedAnimalId)
                                  : undefined;
                                const status = linkedAnimalStatusLabel(linkedAnimal);
                                const label = formatSystemTaskTitle(
                                  t,
                                  snapshot.settings.calendarSync,
                                  {
                                    animals: snapshot.animals,
                                    breedings: snapshot.breedings,
                                    speciesProfiles: snapshot.speciesProfiles,
                                  }
                                );
                                return status ? `${label} (${status})` : label;
                              })
                              .join(' · ')}
                            {dueTasks.length > 2 ? ` +${dueTasks.length - 2} more` : ''}
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onOpenSpecies(sp.name, 'tasks')}
                          className="min-h-[32px] px-2.5 py-1 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-[11px] font-semibold whitespace-nowrap"
                        >
                          Do Tasks
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onClearTaskAlertGroup(sp.name, dueAlert.groupSignature)
                          }
                          className="min-h-[32px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[11px] font-medium hover:bg-[var(--workspace-subtle)] whitespace-nowrap"
                        >
                          Clear Alert
                        </button>
                        <button
                          type="button"
                          onClick={() => onIgnoreTaskAlerts(dueTaskIds)}
                          className="min-h-[32px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[11px] text-[var(--workspace-muted)] hover:text-[var(--workspace-danger)] whitespace-nowrap"
                        >
                          Ignore Permanently
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Subtle Memo Pad Notes Reminder (closable; returns automatically when memo text is edited) */}
                  {memoAlert.shouldShow && (
                    <div className="hs-box p-2.5 rounded-xl bg-[var(--workspace-canvas)]/70 border border-[var(--workspace-border)] text-xs">
                      <div className="hs-memo flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2 min-w-0">
                          <StickyNote
                            className="w-3.5 h-3.5 text-[var(--workspace-muted)] mt-0.5 shrink-0"
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <div className="font-medium text-[var(--workspace-ink)]">
                              Memo Pad
                            </div>
                            <div className="text-[11px] text-[var(--workspace-muted)] break-words whitespace-normal">
                              {memoAlert.previewText}
                            </div>
                          </div>
                        </div>
                        <div className="hs-memo-actions flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => onOpenSpecies(sp.name, 'memo')}
                            className="min-h-[28px] px-2 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[11px] font-medium text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)] whitespace-nowrap"
                          >
                            Open Memo Pad
                          </button>
                          <button
                            type="button"
                            onClick={() => onDismissMemoAlert?.(sp.name, memoAlert.signature)}
                            title="Close memo reminder (reappears if memo pad is edited)"
                            aria-label={`Close ${sp.name} memo reminder`}
                            className="min-h-[28px] min-w-[28px] rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)] inline-flex items-center justify-center"
                          >
                            <X className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
    </>
  );
}
