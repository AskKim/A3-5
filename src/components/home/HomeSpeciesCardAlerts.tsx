/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The alert boxes on a Home species card: medication withdrawal holds, babies due soon, records that need attention, over-capacity cages, due tasks and the memo reminder.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Presentational alert block of `HomeSpeciesCard`: the screen still computes every alert row, and the JSX here is cut out of the card unchanged.
 */

import { AlertCircle, AlertTriangle, Baby, ShieldAlert, X } from 'lucide-react';
import React from 'react';
import { isAppRouteEnabled } from '../../app/ModuleHider';
import { formatSystemTaskTitle } from '@askkim/pedigree-calendar/calendarExport';
import { formatReadableDate, linkedAnimalStatusLabel, pluralizeSpeciesLabel, type SpeciesProfile, type WorkspaceSnapshot, type WorkspaceTask } from '../../domain/models';
import { evaluateSpeciesArrivingBabiesAlert, evaluateSpeciesActiveWithdrawalsAlert, evaluateSpeciesCagesOccupancy, evaluateSpeciesDueTasksAlert, evaluateSpeciesMemoReminderAlert, evaluateSpeciesNeedsAttentionAlert } from '../../domain/alerts';
import type { HomeSpeciesScreenProps } from './homeScreenProps';
import { ALERT_BOX, ALERT_HEAD, ALERT_ICON, ALERT_NAME, ALERT_ROW, ALERT_TEXT, ALERT_TITLE } from './homeClasses';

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
export function HomeSpeciesCardAlerts(
  row: HomeSpeciesAlertRow,
  damWord: string,
  snapshot: WorkspaceSnapshot,
  dashboardEnabled: boolean,
  breedingEnabled: boolean,
  herdEnabled: boolean,
  onOpenSpecies: HomeSpeciesScreenProps['onOpenSpecies'],
  onClearTaskAlertGroup: HomeSpeciesScreenProps['onClearTaskAlertGroup'],
  onIgnoreTaskAlerts: HomeSpeciesScreenProps['onIgnoreTaskAlerts'],
  onOpenWithdrawalHerd: HomeSpeciesScreenProps['onOpenWithdrawalHerd'] | undefined,
  onDismissWithdrawalAlert: HomeSpeciesScreenProps['onDismissWithdrawalAlert'] | undefined,
  _onDismissMemoAlert: HomeSpeciesScreenProps['onDismissMemoAlert'] | undefined,
): React.ReactElement {
  const {
    sp,
    dueAlert,
    dueTasks,
    dueTaskIds,
    showDueTaskAlert,
    arrivingAlert,
    attentionAlert,
    withdrawalAlert,

    cagesOccupancy,
  } = row;
  return (
    <>
                  {/* Active Medication Withdrawal Safety Alert (closable until app reload) */}
                  {withdrawalAlert.shouldShow && (
                    <div
                      role="status"
                      className={ALERT_BOX}
                    >
                      <div className={ALERT_HEAD}>
                        <div className={ALERT_ROW}>
                          <ShieldAlert
                            className={ALERT_ICON}
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <div className={ALERT_TITLE}>
                              {withdrawalAlert.items.length} Medication Withdrawal Hold
                              {withdrawalAlert.items.length === 1 ? '' : 's'}
                            </div>
                            <div className={ALERT_TEXT}>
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
                        <div className={ALERT_ROW}>
                          <Baby
                            className="w-4 h-4 text-[var(--workspace-sage)] mt-0.5 shrink-0"
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <div className={ALERT_NAME}>
                              {arrivingAlert.items.length}{' '}
                              {arrivingAlert.items.length === 1
                                ? damWord
                                : pluralizeSpeciesLabel(damWord)}{' '}
                              Due Soon
                            </div>
                            <ul className="mt-1 space-y-1 border-l-2 border-[var(--workspace-sage)]/60 pl-2 text-[11px] text-[var(--workspace-muted)]">
                              {arrivingAlert.items.slice(0, 2).map((item) => (
                                <li
                                  key={item.breeding.id}
                                  className="flex flex-col min-w-0"
                                  title={`${item.breeding.damName} — ${item.timingLabel}`}
                                >
                                  <span className="font-semibold text-[var(--workspace-ink)] truncate">
                                    {item.breeding.damName}
                                  </span>
                                  <span className="text-[var(--workspace-muted)] break-words">
                                    {item.timingLabel}
                                  </span>
                                </li>
                              ))}
                              {arrivingAlert.items.length > 2 ? <li>+{arrivingAlert.items.length - 2} more</li> : null}
                            </ul>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenSpecies(sp.name, 'breeding')}
                          className="min-h-[32px] px-2.5 py-1 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-[11px] font-semibold whitespace-nowrap shrink-0"
                        >
                          View Breeding
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Needs Attention Animals Notice (e.g., quick-added unlisted parents) */}
                  {attentionAlert.shouldShow && (
                    <div className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)]/80 space-y-2 text-xs">
                      <div className={ALERT_HEAD}>
                        <div className={ALERT_ROW}>
                          <AlertCircle
                            className={ALERT_ICON}
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <div className={ALERT_NAME}>
                              {attentionAlert.animals.length}{' '}
                              {attentionAlert.animals.length === 1 ? 'Record' : 'Records'} Need
                              Attention
                            </div>
                            <div className={ALERT_TEXT}>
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
                      <div className={ALERT_HEAD}>
                        <div className={ALERT_ROW}>
                          <AlertTriangle
                            className="w-4 h-4 text-[var(--workspace-danger)] mt-0.5 shrink-0"
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <div className={ALERT_TITLE}>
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
                    <div className={ALERT_BOX}>
                      <div className="hs-alert flex items-start justify-between gap-2">
                        <div className={ALERT_ROW}>
                          <AlertTriangle
                            className={ALERT_ICON}
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <div className={`${ALERT_TITLE} min-w-0 truncate`}>
                              {dueTasks.length} Due / Overdue Task
                              {dueTasks.length === 1 ? '' : 's'}
                            </div>
                          {/* One line per task on mobile: the animal matters most, so it leads
                              and never truncates first; the (possibly keeper-written, wildly
                              long) task title takes the ellipsis. Animal shows by ear number
                              when the keeper's calendar setting says so, else by name. */}
                          <div className="mt-1 space-y-1.5 border-l-2 border-[var(--workspace-terracotta)]/70 pl-2 text-[11px] text-[var(--workspace-muted)]">
                            {dueTasks.slice(0, 2).map((t) => {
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
                              const cal = snapshot.settings.calendarSync;
                              const ear = (linkedAnimal?.tattoo || '').trim();
                              let animalToken =
                                cal?.includeAnimalName === false && ear
                                  ? ear
                                  : (linkedAnimal?.name || t.linkedAnimalName || '').trim();
                              const prefix = (sp.defaultAnimalPrefix || '').trim();
                              if (
                                animalToken &&
                                cal?.includeAnimalPrefix === false &&
                                prefix &&
                                animalToken.toLowerCase().startsWith(prefix.toLowerCase())
                              ) {
                                animalToken = animalToken.slice(prefix.length).trim();
                              }
                              let shortTitle = label;
                              for (const raw of [linkedAnimal?.name, t.linkedAnimalName, ear]) {
                                if (raw?.trim()) {
                                  shortTitle = shortTitle.split(raw.trim()).join(' ');
                                }
                              }
                              shortTitle = shortTitle
                                .replace(/\s+/g, ' ')
                                .replace(/^[\s:·—-]+|[\s:·—-]+$/g, '')
                                .trim();
                              const full = status ? `${label} (${status})` : label;
                              return (
                                <div
                                  key={t.id}
                                  title={full}
                                  className="flex flex-col min-w-0"
                                >
                                  {animalToken ? (
                                    <>
                                      <span className="font-semibold text-[var(--workspace-ink)] truncate">
                                        {animalToken}
                                        {status ? ` (${status})` : ''}
                                      </span>
                                      {shortTitle && (
                                        <span className="text-[var(--workspace-muted)] break-words">
                                          {shortTitle}
                                        </span>
                                      )}
                                    </>
                                  ) : (
                                    <span className="text-[var(--workspace-muted)] break-words">
                                      {shortTitle || label}
                                    </span>
                                  )}
                                </div>
                              );
                            })}
                            {dueTasks.length > 2 ? (
                              <div>+{dueTasks.length - 2} more</div>
                            ) : null}
                          </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenSpecies(sp.name, 'tasks')}
                          aria-label={`Go to ${sp.name} tasks`}
                          className="min-h-[32px] px-2.5 py-1 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-[11px] font-bold whitespace-nowrap shrink-0"
                        >
                          Tasks →
                        </button>
                      </div>
                    </div>
                  )}
    </>
  );
}
