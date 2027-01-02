/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Draws the drag-and-drop barn timeline: the day grid, task lane rows and drag/resize bars.
 * PART 2 — FOR AI / DEVELOPERS: Chart render for the scheduler gantt; state and handlers stay in `SchedulerGanttImplementation`.
 */

import React from 'react';
import { formatSystemTaskTitle } from '@askkim/pedigree-calendar/calendarExport';
import { buildGanttTimeline } from '../../domain/scheduler';
import type { GanttWindowDays } from '../../domain/scheduler';
import type {
  Animal,
  BreedingRecord,
  WorkspaceSettings,
  WorkspaceTask,
  SpeciesProfile,
} from '../../domain/models';
import { getBarToneClasses, type ActiveDragState } from './shared';

interface SchedulerGanttChartProps {
  timeline: ReturnType<typeof buildGanttTimeline>;
  windowDays: GanttWindowDays;
  timelineGridRef: React.RefObject<HTMLDivElement | null>;
  dragState: ActiveDragState | null;
  selectedTaskId: string | null;
  setSelectedTaskId: (id: string | null) => void;
  handleNudgeTaskDays: (task: WorkspaceTask, deltaDays: number, mode: 'move' | 'resize-start') => Promise<void>;
  rescheduleBusyId: string | null;
  taskTitleContext: { animals: Animal[]; breedings: BreedingRecord[]; speciesProfiles: SpeciesProfile[] };
  settings: WorkspaceSettings;
  speciesProfile: SpeciesProfile;
  onOpenAnimal: (animalId: string) => void;
  startBarDrag: (e: React.PointerEvent<HTMLElement>, task: WorkspaceTask, mode: 'move' | 'resize-start') => void;
}

export function renderSchedulerGanttChart(p: SchedulerGanttChartProps): React.ReactNode {
  const {
    timeline,
    windowDays,
    timelineGridRef,
    dragState,
    selectedTaskId,
    setSelectedTaskId,
    handleNudgeTaskDays,
    rescheduleBusyId,
    taskTitleContext,
    settings,
    speciesProfile,
    onOpenAnimal,
    startBarDrag,
  } = p;

  return (
    <>
      {/* Interactive Gantt Chart Grid */}
      {timeline.lanes.length === 0 ? (
        <div className="p-6 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-center text-xs text-[var(--workspace-muted)]">
          No {speciesProfile.name.toLowerCase()} tasks to show on the timeline yet. Press Add Task above to add one.
        </div>
      ) : (
        <div className="border border-[var(--workspace-border)] rounded-xl bg-[var(--workspace-canvas)] overflow-x-auto">
          <div className="min-w-[720px]">
            {/* Header Row */}
            <div className="flex border-b border-[var(--workspace-border)] bg-[var(--workspace-subtle)]">
              <div className="w-44 shrink-0 px-3 py-2 text-[11px] font-semibold text-[var(--workspace-muted)] border-r border-[var(--workspace-border)]">
                Lane / Target
              </div>
              <div
                ref={timelineGridRef}
                className="flex-1 grid"
                style={{ gridTemplateColumns: `repeat(${windowDays}, minmax(0, 1fr))` }}
              >
                {timeline.days.map((day) => (
                  <div
                    key={day.dateIso}
                    title={day.dateIso}
                    className={`py-1.5 text-center border-r last:border-r-0 border-[var(--workspace-border)]/50 ${
                      day.isToday
                        ? 'bg-[var(--workspace-sage-tint)] font-bold text-[var(--workspace-ink)]'
                        : day.isWeekend
                        ? 'bg-[var(--workspace-subtle)]/70 text-[var(--workspace-muted)]'
                        : 'text-[var(--workspace-muted)]'
                    }`}
                  >
                    <div className="text-[11px] uppercase tracking-wider">{day.weekdayShort}</div>
                    <div className="font-mono text-[11px] tabular-nums">{day.dayOfMonth}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Lane Rows */}
            <div className="divide-y divide-[var(--workspace-border)]">
              {timeline.lanes.map((lane) => {
                const barsToShow = lane.bars.filter((b) => b.isInWindow);
                return (
                  <div key={lane.laneId} className="flex items-stretch">
                    <div className="w-44 shrink-0 px-3 py-2.5 border-r border-[var(--workspace-border)] flex flex-col justify-center min-w-0">
                      <div className="text-xs font-semibold text-[var(--workspace-ink)] truncate">
                        {lane.label}
                      </div>
                      <div className="text-[11px] text-[var(--workspace-muted)] truncate">
                        {lane.subtitle}
                      </div>
                      {lane.linkedAnimalId && (
                        <button
                          type="button"
                          onClick={() => {
                            if (lane.linkedAnimalId) onOpenAnimal(lane.linkedAnimalId);
                          }}
                          className="text-[11px] text-[var(--workspace-sage)] underline text-left mt-0.5 truncate"
                        >
                          Open animal
                        </button>
                      )}
                    </div>

                    <div className="flex-1 py-2 px-0.5 space-y-1.5 relative">
                      {/* Background Day Columns */}
                      <div
                        className="absolute inset-0 grid pointer-events-none"
                        style={{ gridTemplateColumns: `repeat(${windowDays}, minmax(0, 1fr))` }}
                      >
                        {timeline.days.map((day) => (
                          <div
                            key={day.dateIso}
                            className={`border-r last:border-r-0 border-[var(--workspace-border)]/35 ${
                              day.isToday
                                ? 'bg-[var(--workspace-sage-tint)]/45'
                                : day.isWeekend
                                ? 'bg-[var(--workspace-subtle)]/30'
                                : ''
                            }`}
                          />
                        ))}
                      </div>

                      {barsToShow.length === 0 ? (
                        <div className="relative z-(--z-raised) px-2 py-1 text-[11px] text-[var(--workspace-muted)] font-mono">
                          {lane.bars.length} task{lane.bars.length === 1 ? '' : 's'} outside current{' '}
                          {windowDays}d window ({lane.bars[0]?.effectiveDueIso})
                        </div>
                      ) : (
                        barsToShow.map((bar) => {
                          const isDraggingThis = dragState?.task.id === bar.task.id;
                          const deltaDays = isDraggingThis ? dragState.deltaDays : 0;
                          const rawStart =
                            isDraggingThis && dragState.mode === 'move'
                              ? bar.startColIndex + deltaDays
                              : isDraggingThis && dragState.mode === 'resize-start'
                              ? Math.min(
                                  bar.startColIndex + bar.spanCols - 1,
                                  bar.startColIndex + deltaDays
                                )
                              : bar.startColIndex;
                          const displayStart = Math.max(0, Math.min(windowDays - 1, rawStart));
                          const rawSpan =
                            isDraggingThis && dragState.mode === 'resize-start'
                              ? Math.max(1, bar.spanCols - deltaDays)
                              : bar.spanCols;
                          const displaySpan = Math.max(
                            1,
                            Math.min(windowDays - displayStart, rawSpan)
                          );

                          const leftPct = (displayStart / windowDays) * 100;
                          const widthPct = (displaySpan / windowDays) * 100;
                          const tailWidthPct =
                            !isDraggingThis && bar.overdueTailCols > 0
                              ? Math.min(
                                  ((windowDays - (displayStart + displaySpan)) / windowDays) * 100,
                                  (bar.overdueTailCols / windowDays) * 100
                                )
                              : 0;

                          const title = formatSystemTaskTitle(
                            bar.task,
                            settings.calendarSync,
                            taskTitleContext
                          );
                          const isSelected = selectedTaskId === bar.task.id;

                          return (
                            <div
                              key={bar.task.id}
                              className="relative h-8 flex items-center"
                            >
                              {tailWidthPct > 0 && (
                                <div
                                  aria-hidden="true"
                                  style={{
                                    left: `${leftPct + widthPct}%`,
                                    width: `${tailWidthPct}%`,
                                  }}
                                  className="absolute h-3 bg-[var(--workspace-danger)]/35 border-y border-r border-dashed border-[var(--workspace-danger)] rounded-r-md pointer-events-none"
                                />
                              )}

                              <div
                                role="button"
                                tabIndex={0}
                                aria-pressed={isSelected}
                                aria-label={`${title} (${bar.effectiveStartIso} to ${bar.effectiveDueIso}${
                                  bar.escalation.isEscalated ? `, Escalated: ${bar.escalation.reason}` : ''
                                })`}
                                onClick={() => setSelectedTaskId(bar.task.id)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    setSelectedTaskId(bar.task.id);
                                  } else if (e.key === 'ArrowLeft') {
                                    e.preventDefault();
                                    void handleNudgeTaskDays(bar.task, -1, 'move');
                                  } else if (e.key === 'ArrowRight') {
                                    e.preventDefault();
                                    void handleNudgeTaskDays(bar.task, 1, 'move');
                                  }
                                }}
                                onPointerDown={(e) => startBarDrag(e, bar.task, 'move')}
                                style={{
                                  left: `${leftPct}%`,
                                  width: `${widthPct}%`,
                                  touchAction: 'none',
                                }}
                                className={`absolute z-(--z-raised) h-7 rounded-lg border px-1.5 flex items-center gap-1 select-none cursor-grab active:cursor-grabbing text-[11px] font-medium shadow-xs transition-shadow ${getBarToneClasses(
                                  bar
                                )} ${
                                  isSelected ? 'ring-2 ring-[var(--workspace-ink)] ring-offset-1' : ''
                                } ${rescheduleBusyId === bar.task.id ? 'opacity-60' : ''}`}
                              >
                                <span
                                  role="separator"
                                  aria-label={`Resize start date for ${title}`}
                                  onPointerDown={(e) => startBarDrag(e, bar.task, 'resize-start')}
                                  className="w-2 h-5 -ml-1 rounded-sm cursor-ew-resize hover:bg-black/20 shrink-0"
                                  title="Drag left edge to adjust start date span"
                                />
                                <span className="truncate flex-1">{title}</span>
                                {bar.escalation.isEscalated && (
                                  <span className="font-mono text-[11px] font-bold uppercase shrink-0">
                                    !
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

    </>
  );
}

/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shared class strings and helpers for the Scheduler Gantt sections.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Shared Scheduler Gantt helpers (`src/components/schedulerGantt/shared.ts`).
 *
 * Moved verbatim from `src/components/SchedulerGantt.tsx`.
 */