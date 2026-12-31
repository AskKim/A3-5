/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Calendar — one month s.view of everything dated: shows and their entry
 * deadlines, open chores, and breedings (bred and due), on the same grid the breeding calendar uses.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `src/components/CalendarScreen.tsx`, mounted by `src/components/routes/calendar.tsx` as the
 * `calendar` route.
 *
 * READ-ONLY BY DESIGN (plan row `calendar-screen`): it owns no records and adds no storage table.
 * Every date comes from `buildBreedingCalendarMonth`, the one engine in `@domain/breedingCalendar`,
 * fed with `shows`, `tasks` and `breedings` the store already holds, through the same
 * `MonthGrid` (`src/components/calendar/MonthGrid.tsx`) the breeding panel now renders. The
 * calendar is a fourth surface that reads the others; it never becomes their owner.
 *
 * Two views over the same month s.model: Month (the grid) and Agenda (the month's events, in date
 * order). A show in either s.view opens the Shows & Events screen, which is a separate module; when
 * that module is hidden the show name is plain text, so a hidden screen is never linked to.
 */

import { CalendarDays, Check, ChevronLeft, ChevronRight, List } from 'lucide-react';
import { useMemo } from 'react';
import { getUpcomingShowClassTransitions } from '../domain/showClassTransitions';
import { HubPageHeader } from './HubPageHeader';
import { VIEWS, type CalendarScreenProps } from './calendarScreen/shared';
import { useCalendarScreen } from './calendarScreen/useCalendarScreen';
import { CalendarAgenda } from './calendarScreen/CalendarAgenda';
import { CalendarDayPanel } from './calendarScreen/CalendarDayPanel';
import { CalendarMonthGrid } from './calendarScreen/CalendarMonthGrid';

export function CalendarScreen(props: CalendarScreenProps) {
  const s = useCalendarScreen(props);

  const upcomingClassChanges = useMemo(
    () => getUpcomingShowClassTransitions(props.animals ?? [], props.today, 30),
    [props.animals, props.today]
  );

  return (
    <div className="space-y-5">
      <HubPageHeader
        icon={CalendarDays}
        title={`Calendar — ${s.speciesProfile.name}`}
        description="Shows and entry deadlines, open tasks, and breedings, on one month. Reading only — each record is changed on its own screen."
        onBack={s.onBackToHub}
        descriptionClassName="text-base text-[var(--workspace-muted)]"
        backTextClassName="text-base"
      />

      <div className="flex flex-wrap items-center gap-2">
        <div
          role="group"
          aria-label="Calendar month navigation"
          className="inline-flex items-center rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-0.5"
        >
          <button
            type="button"
            onClick={() => s.moveMonth(-1)}
            aria-label="Previous month"
            className="min-h-[34px] min-w-[34px] rounded-lg hover:bg-[var(--workspace-subtle)] flex items-center justify-center"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          </button>
          <span className="px-3 text-base font-semibold font-display min-w-[122px] text-center">
            {s.model.monthLabel}
          </span>
          <button
            type="button"
            onClick={() => s.moveMonth(1)}
            aria-label="Next month"
            className="min-h-[34px] min-w-[34px] rounded-lg hover:bg-[var(--workspace-subtle)] flex items-center justify-center"
          >
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            s.setMonthKey(s.today.slice(0, 7));
            s.setSelectedDateIso(s.today);
          }}
          className="min-h-[36px] px-3 py-1 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-base font-medium"
        >
          Today
        </button>

        <div
          role="group"
          aria-label="Calendar view"
          className="inline-flex gap-0.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-0.5"
        >
          {VIEWS.map((entry) => (
            <button
              key={entry.id}
              type="button"
              aria-pressed={s.view === entry.id}
              onClick={() => s.setView(entry.id)}
              className={`min-h-[32px] px-3 rounded-lg text-base font-semibold inline-flex items-center gap-1.5 ${
                s.view === entry.id
                  ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)]'
                  : 'text-[var(--workspace-muted)]'
              }`}
            >
              {entry.id === 'agenda' ? (
                <List className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <CalendarDays className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              {entry.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          aria-pressed={s.showMoonPhases}
          onClick={() => s.setShowMoonPhases((value) => !value)}
          className="min-h-[36px] px-3 py-1 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-base font-medium"
        >
          Moon Phases
        </button>
        <button
          type="button"
          aria-pressed={s.showHolidays}
          onClick={() => s.setShowHolidays((value) => !value)}
          className="min-h-[36px] px-3 py-1 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-base font-medium"
        >
          Holidays
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-base font-mono tabular-nums">
        <span className="px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]">
          Events: <strong>{s.visibleCounts.eventCount}</strong>
        </span>
        <span className="px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]">
          Shows: <strong>{s.visibleCounts.showCount}</strong>
        </span>
        <span className="px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]">
          Tasks: <strong>{s.visibleCounts.taskCount}</strong>
        </span>
        <span className="px-2.5 py-1 rounded-lg bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)]/40 text-[var(--workspace-terracotta)]">
          Due: <strong>{s.visibleCounts.dueCount}</strong>
        </span>
      </div>

      {s.enabledCategories.length > 0 && (
        <div
          role="group"
          aria-label="Filter calendar events"
          className="flex flex-wrap items-center gap-2"
        >
          {s.enabledCategories.map((cat) => {
            const isOn = s.activeCategories.has(cat.id);
            return (
              <button
                key={cat.id}
                type="button"
                aria-pressed={isOn}
                onClick={() => s.toggleCategory(cat.id)}
                className={`min-h-11 min-w-11 px-3 py-1.5 rounded-xl border text-sm font-semibold inline-flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--workspace-sage)] ${
                  isOn
                    ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] border-[var(--workspace-sage)]'
                    : 'bg-[var(--workspace-canvas)] text-[var(--workspace-muted)] border-[var(--workspace-border)] hover:text-[var(--workspace-ink)]'
                }`}
              >
                {isOn && <Check className="w-4 h-4 shrink-0" aria-hidden="true" />}
                <span>{cat.label}</span>
              </button>
            );
          })}
          {s.disabledCategories.size > 0 && s.enabledCategories.some((c) => s.disabledCategories.has(c.id)) && (
            <button
              type="button"
              onClick={s.showAllCategories}
              className="min-h-11 px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--workspace-sage)]"
            >
              Show all
            </button>
          )}
        </div>
      )}

      <section
        className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 space-y-2"
        role="status"
        aria-live="polite"
      >
        <h2 className="font-display text-base font-semibold">Show class changes</h2>
        {upcomingClassChanges.length === 0 ? (
          <p className="text-base text-[var(--workspace-muted)] break-words">
            No animals age out of a show class in the next 30 days.
          </p>
        ) : (
          <ul className="space-y-1.5">
            {upcomingClassChanges.map((transition, idx) => (
              <li
                key={`${transition.animalId}-${transition.date}-${idx}`}
                className="text-base text-[var(--workspace-ink)] break-words"
              >
                {transition.message}
              </li>
            ))}
          </ul>
        )}
      </section>

      {s.view === 'month' ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
          <CalendarMonthGrid state={s} />
          <CalendarDayPanel state={s} />
        </div>
      ) : (
        <CalendarAgenda state={s} />
      )}
    </div>
  );
}
