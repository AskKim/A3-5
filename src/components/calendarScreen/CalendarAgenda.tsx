/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Calendar screen's agenda view: the month's events as a dated list with add actions.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Renders the filtered agenda from `useCalendarScreen` state and wires open and add handlers.
 */
import { formatReadableDate } from '../../domain/models';
import { getEventToneClasses } from '../calendar/MonthGrid';
import type { CalendarScreenState } from './useCalendarScreen';

export function CalendarAgenda({ state }: { state: CalendarScreenState }) {
  const { agendaEvents, allCategoriesOff, model, speciesProfile, showAllCategories, openTask, openShow, openBreeding, renderEventName } = state;
  return (
    <section aria-label="Month agenda" className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl divide-y divide-[var(--workspace-border)]">
      {agendaEvents.length === 0 ? (
        <div className="p-5 space-y-3">
          <p className="text-base text-[var(--workspace-muted)]">
            {allCategoriesOff
              ? 'All calendar event filters are turned off. Turn a filter back on to see events.'
              : `Nothing dated in ${model.monthLabel} for ${speciesProfile.name}. Add a show, task, or breeding to put it on the calendar.`}
          </p>
          {allCategoriesOff && (
            <button type="button" onClick={showAllCategories} className="min-h-11 px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--workspace-sage)]">Show all</button>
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
        agendaEvents.map((event) => (
          <div key={event.id} className="p-3 sm:px-4 flex flex-wrap items-start gap-2.5">
            <span className="font-mono text-base text-[var(--workspace-muted)] tabular-nums min-w-[118px]">
              {formatReadableDate(event.dateIso)}
            </span>
            <div className="min-w-0 flex-1">
              <div
                className={`inline-flex max-w-full whitespace-normal break-words px-1.5 py-0.5 rounded border text-base ${getEventToneClasses(
                  event.tone,
                  event.completed
                )}`}
              >
                {renderEventName(event)}
              </div>
              <div className="text-base text-[var(--workspace-muted)] mt-0.5 break-words">
                {event.subtitle}
              </div>
            </div>
          </div>
        ))
      )}
    </section>
  );
}
