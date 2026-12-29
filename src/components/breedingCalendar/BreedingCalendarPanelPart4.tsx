/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The breeding calendar month grid and selected-day details panel.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Renders the month grid, event rows and day inspector from `BreedingCalendarPanelState`.
 */
import { getEventToneClasses, MonthGrid } from '../calendar/MonthGrid';
import { SHARED_CLASS_12, SHARED_CLASS_13, SHARED_CLASS_2, SHARED_CLASS_7, SHARED_CLASS_8 } from './shared';
import type { BreedingCalendarPanelState } from './useBreedingCalendarPanel';

export function BreedingCalendarPanelPart4({ state }: { state: BreedingCalendarPanelState }) {
  const {
    weatherConfig, showsVisible, selectedCell, selectedDateIso, setSelectedDateIso,
    showMoonPhases, formatReadableDate, speciesProfile, calendarModel, formatTemperatureForUnit,
  } = state;
  return (
    <>
      {/* Calendar Month Grid + Selected Day Details */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        <div className="xl:col-span-8 overflow-x-auto">
          <MonthGrid
            weeks={calendarModel.weeks}
            selectedDateIso={selectedDateIso}
            onSelectDate={setSelectedDateIso}
            showMoonPhases={showMoonPhases}
            temperatureUnit={weatherConfig.temperatureUnit}
          />
        </div>

        {/* Selected Day Details Inspector */}
        <aside
          aria-label="Selected day details"
          className="xl:col-span-4 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-4 space-y-3"
        >
          {selectedCell ? (
            <>
              <div className="flex items-start justify-between gap-2 border-b border-[var(--workspace-border)] pb-2.5">
                <div>
                  <div className="text-[11px] uppercase tracking-wide text-[var(--workspace-muted)] font-semibold">
                    Selected Date
                  </div>
                  <h3 className="font-display text-base font-semibold text-[var(--workspace-ink)]">
                    {formatReadableDate(selectedCell.dateIso)}
                  </h3>
                </div>
                {selectedCell.isToday && (
                  <span className="px-2 py-0.5 rounded-md bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-[10px] font-semibold">
                    Today
                  </span>
                )}
              </div>

              {showMoonPhases && (
                <div className={SHARED_CLASS_2}>
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-lg leading-none" aria-hidden="true">
                      {selectedCell.moonPhase.emoji}
                    </span>
                    <div className="min-w-0">
                      <div className={SHARED_CLASS_12}>
                        {selectedCell.moonPhase.label}
                        {selectedCell.moonPhase.isPrimaryQuarterDay && ' ★'}
                      </div>
                      <div className={SHARED_CLASS_8}>
                        {selectedCell.moonPhase.illuminationPercent}% lit · Day{' '}
                        {selectedCell.moonPhase.ageDays}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {selectedCell.weather && (
                <div className={SHARED_CLASS_2}>
                  <div className="flex items-center gap-2">
                    <span className="text-lg leading-none" aria-hidden="true">
                      {selectedCell.weather.iconEmoji}
                    </span>
                    <div>
                      <div className={SHARED_CLASS_12}>
                        {selectedCell.weather.label}
                      </div>
                      <div className={SHARED_CLASS_8}>
                        High {formatTemperatureForUnit(selectedCell.weather.tempMaxC, weatherConfig.temperatureUnit)} · Low{' '}
                        {formatTemperatureForUnit(selectedCell.weather.tempMinC, weatherConfig.temperatureUnit)}
                        {selectedCell.weather.precipitationProbabilityMax !== null
                          ? ` · ${selectedCell.weather.precipitationProbabilityMax}% precip`
                          : ''}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {selectedCell.holidays.length > 0 && (
                <div className="space-y-1">
                  <div className={SHARED_CLASS_7}>
                    Calendar Markers
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedCell.holidays.map((h) => (
                      <span
                        key={h.id}
                        className="px-2 py-1 rounded-md bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs font-medium text-[var(--workspace-ink)]"
                      >
                        {h.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <div className={SHARED_CLASS_7}>
                  Farm Schedule ({selectedCell.events.length})
                </div>
                {selectedCell.events.length === 0 ? (
                  <p className="text-xs text-[var(--workspace-muted)] italic">
                    No {speciesProfile.name.toLowerCase()} breeding events
                    {showsVisible ? ', tasks, or shows' : ' or tasks'} are scheduled on this date.
                    Pick another date, or log a pairing or add a task with a date to fill the day.
                  </p>
                ) : (
                  <div
                    role="region"
                    tabIndex={0}
                    aria-label="Breeding events on the selected date"
                    className="space-y-1.5 max-h-64 overflow-y-auto pr-0.5 scrollbar-themed"
                  >
                    {selectedCell.events.map((ev) => (
                      <div
                        key={ev.id}
                        className={`p-2.5 rounded-lg border text-xs space-y-0.5 ${getEventToneClasses(
                          ev.tone,
                          ev.completed
                        )}`}
                      >
                        <div className="font-semibold">{ev.title}</div>
                        <div className="text-[11px] opacity-85">{ev.subtitle}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : (
            <p className={SHARED_CLASS_13}>Select a calendar day to inspect.</p>
          )}
        </aside>
      </div>
    </>
  );
}
