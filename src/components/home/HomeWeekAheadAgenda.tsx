/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The landing screen's Week Ahead agenda card: the next 7, 14 or 31 days of tasks and expected births, with the horizon switch, species filter and calendar export buttons.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Presentational agenda card of `HomeSpeciesScreen`. The screen keeps the open flag, horizon and species filter state and the guard that mounts the card; the memos and JSX here are the block cut out of the screen unchanged.
 */

import { Baby, CalendarDays, ChevronDown, ChevronUp, Download } from 'lucide-react';
import React, { useMemo } from 'react';
import { isAppRouteEnabled } from '../../app/ModuleHider';
import { buildMultiSpeciesAgenda } from '@askkim/pedigree-calendar/calendarExport';
import { formatReadableDate, type WorkspaceSnapshot } from '../../domain/models';
import type { WorkspaceStore } from '../../hooks/workspaceStore/storeFacades';
import type { HomeSpeciesScreenProps } from './homeScreenProps';
import { BackupReminderTaskRow } from '../tasks/BackupReminderTaskRow';
import { AGENDA_SAGE, AGENDA_SURFACE, ICON_MUTED, ICON_SAGE, ROW_GAP } from './homeClasses';

const AGENDA_EXPORT_BUTTON_CLASS =
  'min-h-[44px] px-2 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-[11px] font-semibold inline-flex items-center gap-1.5 disabled:opacity-45 whitespace-nowrap';

type HomeWeekAheadAgendaProps = readonly [
  snapshot: WorkspaceSnapshot,
  store: WorkspaceStore | undefined,
  breedingEnabled: boolean,
  dashboardEnabled: boolean,
  today: string,
  agendaOpen: boolean,
  setAgendaOpen: React.Dispatch<React.SetStateAction<boolean>>,
  agendaHorizonDays: 7 | 14 | 31,
  setAgendaHorizonDays: React.Dispatch<React.SetStateAction<7 | 14 | 31>>,
  agendaSpeciesFilter: string,
  setAgendaSpeciesFilter: React.Dispatch<React.SetStateAction<string>>,
  onOpenSpecies: HomeSpeciesScreenProps['onOpenSpecies'],
  onToggleTaskCompleted: HomeSpeciesScreenProps['onToggleTaskCompleted'] | undefined,
  onExportTasksToCalendar: HomeSpeciesScreenProps['onExportTasksToCalendar'] | undefined,
  backupStatus?: HomeSpeciesScreenProps['backupStatus'],
  onSnoozeBackupReminder?: HomeSpeciesScreenProps['onSnoozeBackupReminder'],
  onOpenImportExportHub?: HomeSpeciesScreenProps['onOpenImportExportHub'],
];

export function HomeWeekAheadAgenda({ v }: { v: HomeWeekAheadAgendaProps }): React.ReactElement {
  const [
    snapshot,
    store,
    breedingEnabled,
    dashboardEnabled,
    today,
    agendaOpen,
    setAgendaOpen,
    agendaHorizonDays,
    setAgendaHorizonDays,
    agendaSpeciesFilter,
    setAgendaSpeciesFilter,
    onOpenSpecies,
    onToggleTaskCompleted,
    onExportTasksToCalendar,
    backupStatus,
    onSnoozeBackupReminder,
    onOpenImportExportHub,
  ] = v;
  const resolvedBackupStatus = backupStatus ?? store?.backupStatus ?? null;
  const backupSnoozed = (snapshot.settings?.backupReminderSnoozedUntilMs ?? 0) > Date.now();
  const backupReminderDue = Boolean(
    resolvedBackupStatus?.hasRealData && resolvedBackupStatus.needsReminder && !backupSnoozed
  );
  const agendaTasks = useMemo(
    () =>
      breedingEnabled
        ? snapshot.tasks
        : snapshot.tasks.filter((task) => !task.linkedBreedingId),
    [snapshot.tasks, breedingEnabled]
  );

  const agenda = useMemo(
    () =>
      buildMultiSpeciesAgenda({
        tasks: agendaTasks,
        animals: snapshot.animals,
        // Breeding items, breeding-linked tasks and their counts belong to the breeding module;
        // with it hidden the agenda must not advertise a due date or a door into the hidden screen.
        breedings: breedingEnabled ? snapshot.breedings : [],
        speciesProfiles: snapshot.speciesProfiles,
        calendarSync: snapshot.settings.calendarSync,
        todayIso: today,
        horizonDays: agendaHorizonDays,
        speciesFilter: agendaSpeciesFilter || undefined,
      }),
    [
      agendaTasks,
      snapshot.animals,
      snapshot.breedings,
      snapshot.speciesProfiles,
      snapshot.settings.calendarSync,
      today,
      agendaHorizonDays,
      agendaSpeciesFilter,
      breedingEnabled,
    ]
  );

  const exportableTasks = agenda.exportableTasks;
  const exportableCount = exportableTasks.length;
  const agendaFilenameHint = agendaSpeciesFilter
    ? `${agendaSpeciesFilter}-next-${agendaHorizonDays}d-agenda`
    : `workspace-all-species-next-${agendaHorizonDays}d-agenda`;

  return (
        <section
          aria-label="Week Ahead — Next 7 Days"
          className={`w-full bg-[var(--workspace-surface)] border border-[var(--workspace-border)] overflow-hidden ${
            agendaOpen ? 'rounded-2xl' : 'rounded-xl'
          }`}
        >
          <div className={agendaOpen ? 'px-4 py-2.5' : 'px-2.5 sm:px-3 py-1'}>
            <button
              type="button"
              onClick={() => setAgendaOpen((prev) => !prev)}
              aria-expanded={agendaOpen}
              aria-label={`Week Ahead — Next ${agendaHorizonDays} Days`}
              className="w-full flex items-center gap-2 text-left min-w-0 min-h-11"
            >
              <CalendarDays
                className={agendaOpen ? ICON_SAGE : 'w-4 h-4 text-[var(--workspace-sage)] shrink-0'}
                aria-hidden="true"
              />
              {agendaOpen ? (
                <span className="flex flex-1 min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span className="text-xs sm:text-sm font-semibold text-[var(--workspace-ink)] whitespace-nowrap">
                    Week Ahead<span className="hidden sm:inline"> &mdash; Next {agendaHorizonDays} Days</span>
                  </span>
                  <span className="text-[11px] font-mono tabular-nums text-[var(--workspace-ink)]">
                    {agenda.items.length === 0
                      ? backupReminderDue
                        ? 'Backup due'
                        : 'Clear'
                      : `${agenda.overdueCount > 0 ? `${agenda.overdueCount} overdue · ` : ''}${agenda.todayCount} today · ${agenda.upcomingCount} upcoming${backupReminderDue ? ' · backup due' : ''}`}
                  </span>
                </span>
              ) : (
                <span className="flex flex-1 min-w-0 items-center justify-between gap-2">
                  <span className="text-[11px] sm:text-xs font-semibold text-[var(--workspace-ink)] whitespace-nowrap shrink-0">
                    Week Ahead<span className="hidden sm:inline"> &mdash; Next {agendaHorizonDays} Days</span>
                  </span>
                  <span className="text-[11px] font-mono tabular-nums text-[var(--workspace-muted)] truncate min-w-0">
                    {agenda.items.length === 0
                      ? backupReminderDue
                        ? 'Backup due'
                        : 'Clear'
                      : `${agenda.overdueCount > 0 ? `${agenda.overdueCount} overdue · ` : ''}${agenda.todayCount} today · ${agenda.upcomingCount} upcoming${backupReminderDue ? ' · backup due' : ''}`}
                  </span>
                </span>
              )}
              {agendaOpen ? (
                <ChevronUp className={ICON_MUTED} aria-hidden="true" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[var(--workspace-muted)] shrink-0" aria-hidden="true" />
              )}
            </button>
          </div>

          {agendaOpen && (
            <div className="px-4 pb-4 pt-2 border-t border-[var(--workspace-border)] space-y-3 bg-[var(--workspace-canvas)]/45">
              {isAppRouteEnabled('ics-calendar') && (onExportTasksToCalendar || store) && (
                <div className="flex items-center gap-2">
                  {onExportTasksToCalendar && (
                    <button
                      disabled={!exportableCount}
                      onClick={() => onExportTasksToCalendar(exportableTasks, agendaFilenameHint)}
                      aria-label="Export calendar (.ICS)"
                      className={AGENDA_EXPORT_BUTTON_CLASS}
                    >
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      Export .ICS ({exportableCount})
                    </button>
                  )}
                  {store && (
                    <button
                      disabled={!exportableCount}
                      onClick={() =>
                        store.setPendingCalendarSync({
                          tasks: exportableTasks,
                          filenameHint: agendaFilenameHint,
                        })
                      }
                      className={AGENDA_EXPORT_BUTTON_CLASS}
                    >
                      <CalendarDays className="w-3.5 h-3.5" aria-hidden="true" />
                      Send to Google Calendar ({exportableCount})
                    </button>
                  )}
                </div>
              )}
              <div className={ROW_GAP}>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setAgendaHorizonDays(7)}
                    aria-pressed={agendaHorizonDays === 7}
                    className={`min-h-[44px] px-2.5 py-1 rounded-lg text-[11px] font-medium border ${
                      agendaHorizonDays === 7
                        ? AGENDA_SAGE
                        : AGENDA_SURFACE
                    }`}
                  >
                    Next 7 Days
                  </button>
                  <button
                    type="button"
                    onClick={() => setAgendaHorizonDays(14)}
                    aria-pressed={agendaHorizonDays === 14}
                    className={`min-h-[44px] px-2.5 py-1 rounded-lg text-[11px] font-medium border ${
                      agendaHorizonDays === 14
                        ? AGENDA_SAGE
                        : AGENDA_SURFACE
                    }`}
                  >
                    Next 14 Days
                  </button>
                  <button
                    type="button"
                    onClick={() => setAgendaHorizonDays(31)}
                    aria-pressed={agendaHorizonDays === 31}
                    className={`min-h-[44px] px-2.5 py-1 rounded-lg text-[11px] font-medium border ${
                      agendaHorizonDays === 31
                        ? AGENDA_SAGE
                        : AGENDA_SURFACE
                    }`}
                  >
                    Next 31 Days
                  </button>
                </div>

                {snapshot.speciesProfiles.length > 1 && (
                  <select
                    aria-label="Filter agenda by added species"
                    value={agendaSpeciesFilter}
                    onChange={(e) => setAgendaSpeciesFilter(e.target.value)}
                    className="min-h-[44px] px-2.5 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs"
                  >
                    <option value="">All Added Species ({snapshot.speciesProfiles.length})</option>
                    {snapshot.speciesProfiles.map((sp) => (
                      <option key={sp.id} value={sp.name}>
                        {sp.name} Only
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] overflow-hidden divide-y divide-[var(--workspace-border)]/70">
                <BackupReminderTaskRow
                  snapshot={snapshot}
                  backupStatus={resolvedBackupStatus}
                  hydrateSnapshotForExport={store?.hydrateSnapshotForExport}
                  recordBackupExport={store?.recordBackupExport}
                  onSnoozeBackupReminder={onSnoozeBackupReminder}
                  dense
                  hideOpenBackupsButton
                />
                {agenda.items.length === 0 ? (
                  <div className="px-3 py-4 text-center text-xs text-[var(--workspace-muted)]">
                    {agendaHorizonDays === 31
                      ? 'No other tasks or expected births scheduled within the next 31 days. Add a task in Tasks to see it here.'
                      : `No other tasks or expected births scheduled within the next ${agendaHorizonDays} days. Switch to a longer horizon above, or add a task in Tasks.`}
                  </div>
                ) : (
                  <ul className="divide-y divide-[var(--workspace-border)]/70">
                  {agenda.items.map((item) => {
                    const targetRoute =
                      item.kind === 'birth'
                        ? 'breeding'
                        : dashboardEnabled
                          ? 'dashboard'
                          : 'tasks';
                    return (
                      <li
                        key={item.id}
                        className="px-2 py-1.5 flex items-start gap-1 text-xs"
                      >
                        {item.kind === 'task' && item.task && onToggleTaskCompleted ? (
                          <button
                            type="button"
                            onClick={() => {
                              if (item.task) onToggleTaskCompleted(item.task);
                            }}
                            aria-label={`Complete task ${item.title}`}
                            title="Mark task completed"
                            className="min-h-11 min-w-11 -ml-1 flex items-center justify-center shrink-0 rounded-lg hover:bg-[var(--workspace-subtle)]"
                          >
                            <span
                              aria-hidden="true"
                              className="w-5 h-5 rounded border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] block"
                            />
                          </button>
                        ) : (
                          <span className="min-h-11 min-w-11 -ml-1 flex items-center justify-center shrink-0">
                            <Baby
                              className={ICON_SAGE}
                              aria-hidden="true"
                            />
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => onOpenSpecies(item.species, targetRoute)}
                          aria-label={`Open ${item.species}: ${item.title}`}
                          className="flex-1 min-w-0 py-1.5 pr-1 text-left rounded-lg hover:bg-[var(--workspace-subtle)]/60 transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--workspace-sage)]"
                        >
                          <div className="font-semibold text-[var(--workspace-ink)] break-words whitespace-normal">
                            {item.title}
                          </div>
                          <div className="text-[11px] text-[var(--workspace-ink)]">
                            <span
                              className={`font-mono font-medium ${
                                item.isOverdue
                                  ? 'text-[var(--workspace-danger)]'
                                  : item.isDueToday
                                    ? 'text-[var(--workspace-terracotta)]'
                                    : 'text-[var(--workspace-ink)]'
                              }`}
                            >
                              {formatReadableDate(item.dueDateIso)}
                              {item.isOverdue
                                ? ' (Overdue)'
                                : item.isDueToday
                                  ? ' (Today)'
                                  : ''}
                            </span>
                            {' '}&middot; {item.subtitle}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          onOpenSpecies(
                            item.species,
                            item.kind === 'birth'
                              ? 'breeding'
                              : dashboardEnabled
                                ? 'dashboard'
                                : 'tasks'
                          )
                        }
                        className="self-start sm:self-center min-h-[44px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-[11px] font-medium whitespace-nowrap shrink-0"
                      >
                        Open {item.species}
                      </button>
                    </li>
                  ))}
                </ul>
                )}
              </div>
            </div>
          )}
        </section>
  );
}
