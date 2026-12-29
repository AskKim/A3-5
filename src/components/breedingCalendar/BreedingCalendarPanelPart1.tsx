/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The breeding calendar header: month controls, title, event counts and view toggles.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Renders the top controls of the breeding calendar from `BreedingCalendarPanelState`.
 */
import { CalendarDays, ChevronLeft, ChevronRight, CloudSun, Moon, Sparkles } from 'lucide-react';
import { shiftMonthKey } from '../../domain/breedingCalendar';
import { SHARED_CLASS_10, SHARED_CLASS_13, SHARED_CLASS_4, SHARED_CLASS_5, SHARED_CLASS_6 } from './shared';
import type { BreedingCalendarPanelState } from './useBreedingCalendarPanel';

export function BreedingCalendarPanelPart1({ state }: { state: BreedingCalendarPanelState }) {
  return (
    <>
      {/* Header Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className={SHARED_CLASS_10}>
            <CalendarDays className="w-5 h-5 text-[var(--workspace-sage)]" aria-hidden="true" />
            {state.showHeading ? (
              <h2 className={SHARED_CLASS_6}>
                {state.speciesProfile.name} Breeding &amp; Moon Calendar
              </h2>
            ) : (
              <span className={SHARED_CLASS_6}>
                {state.speciesProfile.name} Breeding &amp; Moon Calendar
              </span>
            )}
          </div>
          <p className={SHARED_CLASS_13}>
            Track bred dates, due dates, {state.speciesProfile.birthEventLabel.toLowerCase()}s, weaning
            targets, tasks, shows, offline moon phases &amp; seasonal holidays.
          </p>
        </div>

        <div className={SHARED_CLASS_10}>
          <div
            role="group"
            aria-label="Calendar month navigation"
            className="inline-flex items-center rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-0.5"
          >
            <button
              type="button"
              onClick={() => state.setMonthKey((prev) => shiftMonthKey(prev, -1))}
              aria-label="Previous month"
              className="min-h-[34px] min-w-[34px] rounded-lg hover:bg-[var(--workspace-subtle)] flex items-center justify-center"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>
            <span className="px-3 text-xs font-semibold font-display min-w-[122px] text-center">
              {state.calendarModel.monthLabel}
            </span>
            <button
              type="button"
              onClick={() => state.setMonthKey((prev) => shiftMonthKey(prev, 1))}
              aria-label="Next month"
              className="min-h-[34px] min-w-[34px] rounded-lg hover:bg-[var(--workspace-subtle)] flex items-center justify-center"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              state.setMonthKey(state.todayIso.slice(0, 7));
              state.setSelectedDateIso(state.todayIso);
            }}
            className="min-h-[36px] px-3 py-1 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-medium"
          >
            Today
          </button>

          <button
            type="button"
            aria-pressed={state.showMoonPhases}
            onClick={() => state.setShowMoonPhases((v) => !v)}
            className={`min-h-[36px] px-3 py-1 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
              state.showMoonPhases
                ? SHARED_CLASS_5
                : SHARED_CLASS_4
            }`}
          >
            <Moon className="w-3.5 h-3.5" aria-hidden="true" />
            Moon Phases
          </button>

          <button
            type="button"
            aria-pressed={state.showHolidays}
            onClick={() => state.setShowHolidays((v) => !v)}
            className={`min-h-[36px] px-3 py-1 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
              state.showHolidays
                ? SHARED_CLASS_5
                : SHARED_CLASS_4
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            Holidays
          </button>

          <button
            type="button"
            aria-expanded={state.weatherDrawerOpen}
            onClick={() => state.setWeatherDrawerOpen((v) => !v)}
            className={`min-h-[36px] px-3 py-1 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
              state.weatherConfig.enabled
                ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] border-transparent'
                : 'border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)]'
            }`}
          >
            <CloudSun className="w-3.5 h-3.5" aria-hidden="true" />
            Weather {state.weatherConfig.enabled ? 'On' : 'Opt-In'}
          </button>
        </div>
      </div>
    </>
  );
}
