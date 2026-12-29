/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The selected-day panel beside the month grid, listing that day's events and add actions.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Shows the date, moon phase, holidays and event rows from the calendar state.
 */
import { Plus } from 'lucide-react';
import { formatReadableDate } from '../../domain/models';
import { getEventToneClasses } from '../calendar/MonthGrid';
import type { CalendarScreenState } from './useCalendarScreen';

export function CalendarDayPanel({ state }: { state: CalendarScreenState }) {
  const { selectedCell, showMoonPhases, speciesProfile, allCategoriesOff, showAllCategories, openTask, openShow, openBreeding, renderEventName, tasksOpen, onAddTaskForDate, dayPanelRef } = state;
  return (
    <aside ref={dayPanelRef} aria-label="Selected day" className="xl:col-span-4 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-4 space-y-3">
      {selectedCell ? (
        <>
          <div className="border-b border-[var(--workspace-border)] pb-2">
            <div className="text-base uppercase tracking-wide text-[var(--workspace-muted)] font-semibold">
              Selected date
            </div>
            <h2 className="font-display text-base font-semibold">
              {formatReadableDate(selectedCell.dateIso)}
            </h2>
          </div>
          {showMoonPhases && (
            <div className="text-base text-[var(--workspace-muted)]">
              {selectedCell.moonPhase.emoji} {selectedCell.moonPhase.label}
              {selectedCell.moonPhase.isPrimaryQuarterDay ? ' ★' : ''}
            </div>
          )}
          {selectedCell.holidays.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {selectedCell.holidays.map((holiday) => (
                <span
                  key={holiday.id}
                  className="px-2 py-1 rounded-md bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-base"
                >
                  {holiday.name}
                </span>
              ))}
            </div>
          )}
          {selectedCell.events.length === 0 ? (
            <div className="space-y-2">
              <p className="text-base text-[var(--workspace-muted)] italic">
                {allCategoriesOff
                  ? 'All calendar event filters are turned off.'
                  : `Nothing dated for ${speciesProfile.name} on this day. Add a show, task, or breeding to put it on the calendar.`}
              </p>
              {allCategoriesOff && (
                <button type="button" onClick={showAllCategories} className="min-h-11 px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--workspace-sage)]">Show all</button>
              )}
              {!allCategoriesOff && (
                <div className="flex flex-wrap items-center gap-2">
                  {openTask && (
                    <button type="button" onClick={() => openTask()} className="min-h-[34px] px-3 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold text-[var(--workspace-ink)] inline-flex items-center gap-1.5">Add Task</button>
                  )}
                  {openShow && (
                    <button type="button" onClick={() => openShow()} className="min-h-[34px] px-3 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold text-[var(--workspace-ink)] inline-flex items-center gap-1.5">Add Show</button>
                  )}
                  {openBreeding && (
                    <button type="button" onClick={() => openBreeding()} className="min-h-[34px] px-3 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold text-[var(--workspace-ink)] inline-flex items-center gap-1.5">Add Breeding</button>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-1.5">
              {selectedCell.events.map((event) => (
                <div
                  key={event.id}
                  className={`p-2.5 rounded-lg border text-base space-y-0.5 break-words ${getEventToneClasses(
                    event.tone,
                    event.completed
                  )}`}
                >
                  <div>{renderEventName(event)}</div>
                  <div className="text-base opacity-85">{event.subtitle}</div>
                </div>
              ))}
            </div>
          )}
          {tasksOpen && onAddTaskForDate && (
            <button type="button" onClick={() => onAddTaskForDate(selectedCell.dateIso)} aria-label={`Add task for ${formatReadableDate(selectedCell.dateIso)}`} className="w-full min-h-11 px-3.5 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-sm font-semibold inline-flex items-center justify-center gap-1.5 hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--workspace-sage)]">
              <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Add Task for {formatReadableDate(selectedCell.dateIso)}</span>
            </button>
          )}
        </>
      ) : (
        <p className="text-base text-[var(--workspace-muted)]">
          No day selected. Pick a day on the calendar to see its events.
        </p>
      )}
    </aside>
  );
}
