/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The month grid used by the breeding calendar and the Calendar screen — seven
 * weekdays, seven columns, moon phase and holiday markers, and each day's events shown as small chips.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `src/components/calendar/MonthGrid.tsx` — the month grid taken verbatim out of
 * `BreedingCalendarPanel`, so the panel keeps its own screen and the Calendar screen reuses the same
 * grid instead of copying it. One grid, one set of markers.
 *
 * Presentational only: the month model comes from `buildBreedingCalendarMonth` (the one date, moon,
 * holiday and event engine in `@domain/breedingCalendar`), and the selected day, the marker switches
 * and the temperature unit stay with the caller.
 *
 * A chip is a marker, never a button: it sits inside the day button, and a nested control would be
 * invalid markup. The caller opens a record from its own day-details list instead.
 */

import { formatTemperatureForUnit, type BreedingCalendarDayCell, type BreedingCalendarEvent } from '@domain/breedingCalendar';

const WEEKDAY_HEADERS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

/** Long, unambiguous date for a day cell's accessible name, never a bare day number. */
const DAY_LABEL = new Intl.DateTimeFormat('en-GB', {
  weekday: 'short',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

/**
 * What a screen reader hears for one day cell: the full date and how many events it holds.
 *
 * The visible cell shows a day number and two chips, which is enough beside the month heading and
 * useless on its own — a grid of buttons all named `12` tells a listener nothing. Noon avoids a
 * timezone edge flipping the date to the day before.
 */
export function monthGridDayLabel(cell: BreedingCalendarDayCell): string {
  const date = new Date(`${cell.dateIso}T12:00:00`);
  const count = cell.events.length;
  const events = count === 0 ? 'no events' : `${count} ${count === 1 ? 'event' : 'events'}`;
  const holidays = cell.holidays.map((h) => h.name);
  return [DAY_LABEL.format(date), ...holidays, events].join(', ');
}

/**
 * One word per event kind, at most eight characters: the short label helper's vocabulary. The grid
 * now shows the full title at every width, so this stays as the helper's documented fallback.
 */
const EVENT_SHORT_LABELS: Record<BreedingCalendarEvent['kind'], string> = {
  breeding_bred: 'Bred',
  breeding_due: 'Due',
  breeding_birth: 'Birth',
  breeding_wean: 'Wean',
  task: 'Task',
  show: 'Show',
  show_deadline: 'Entry',
};

/**
 * The word a chore is known by on a phone, found in its title. Ordered: `Place Nestbox` names the
 * box, `Pre-Kindling Health & Bedding Check` is a check before the birth and gets `Precheck`, a real
 * kindling keeps `Kindling`, and only a title with none of these falls back to its first word.
 */
const TASK_SHORT_LABELS: ReadonlyArray<readonly [RegExp, string]> = [
  [/nestbox/i, 'Nestbox'],
  [/pre-k/i, 'Precheck'],
  [/kindl/i, 'Kindling'],
  [/wean/i, 'Wean'],
  [/palp/i, 'Palp'],
  [/breed/i, 'Breed'],
  [/health|check/i, 'Health'],
];

/**
 * The label a phone cell shows instead of a clipped full title.
 *
 * A breeding event's kind is already the word a keeper needs (`Due`, `Birth`, `Wean`). A chore's own
 * title carries its name (`Palpation Check: …`, `Place Nestbox: …`), so the word is picked from it
 * rather than shown as the word `Task`.
 */
export function shortEventLabel(event: BreedingCalendarEvent): string {
  if (event.kind === 'task') {
    for (const [pattern, label] of TASK_SHORT_LABELS) {
      if (pattern.test(event.title)) return label;
    }
    return event.title.split(/[\s:(]/)[0] || EVENT_SHORT_LABELS.task;
  }
  return EVENT_SHORT_LABELS[event.kind];
}

interface MonthGridProps {
  /** One month's weeks, from `buildBreedingCalendarMonth`. */
  weeks: BreedingCalendarDayCell[][];
  /** The day the caller highlights, `YYYY-MM-DD`. */
  selectedDateIso: string;
  onSelectDate: (dateIso: string) => void;
  showMoonPhases: boolean;
  /** The temperature unit the grid's weather emoji tooltip is written in. */
  temperatureUnit: Parameters<typeof formatTemperatureForUnit>[1];
}

/** Chip styling per event tone, with a completed event dimmed and struck through. */
export function getEventToneClasses(
  tone: BreedingCalendarEvent['tone'],
  completed?: boolean
): string {
  if (completed) {
    return 'bg-[var(--workspace-subtle)] text-[var(--workspace-muted)] border-[var(--workspace-border)] line-through opacity-75';
  }
  switch (tone) {
    case 'terracotta':
      return 'bg-[var(--workspace-terracotta-tint)] text-[var(--workspace-terracotta)] border-[var(--workspace-terracotta)]/50';
    case 'sage':
      return 'bg-[var(--workspace-sage-tint)] text-[var(--workspace-sage)] border-[var(--workspace-sage)]/50';
    case 'amber':
      return 'bg-amber-500/10 text-amber-800 dark:text-amber-300 border-amber-500/40';
    case 'sky':
      return 'bg-sky-500/10 text-sky-800 dark:text-sky-300 border-sky-500/40';
    default:
      return 'bg-[var(--workspace-canvas)] text-[var(--workspace-muted)] border-[var(--workspace-border)]';
  }
}

export function MonthGrid({
  weeks,
  selectedDateIso,
  onSelectDate,
  showMoonPhases,
  temperatureUnit,
}: MonthGridProps) {
  return (
    <div className="min-[40rem]:max-xl:min-w-0 min-w-[760px] max-[24rem]:min-w-[2200px] border border-[var(--workspace-border)] rounded-xl overflow-hidden bg-[var(--workspace-canvas)]">
      <div className="grid grid-cols-7 gap-1 sm:gap-2 border-b border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-base font-semibold uppercase tracking-normal sm:tracking-wide text-[var(--workspace-muted)]">
        {WEEKDAY_HEADERS.map((d) => (
          <div key={d} className="px-1 py-2 text-center">
            {d}
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-1 sm:gap-2">
        {weeks.map((week, wIdx) => (
          <div key={wIdx} className="grid grid-cols-7 gap-1 sm:gap-2">
            {week.map((cell) => {
              const isSelected = cell.dateIso === selectedDateIso;
              return (
                <button
                  key={cell.dateIso}
                  type="button"
                  onClick={() => onSelectDate(cell.dateIso)}
                  // The accessible name is the full date and its event count; the ISO date rides
                  // along in the description so a script or a test can still find one exact day.
                  aria-pressed={isSelected}
                  aria-label={monthGridDayLabel(cell)}
                  aria-description={cell.dateIso}
                  className={`min-h-[96px] min-w-[44px] p-1 sm:p-1.5 text-left flex flex-col justify-between gap-1 transition-colors focus:outline-none focus:ring-2 focus:ring-inset focus:ring-[var(--workspace-sage)] ${
                    isSelected
                      ? 'bg-[var(--workspace-sage-tint)]/75 ring-1 ring-inset ring-[var(--workspace-sage)]'
                      : cell.inCurrentMonth
                        ? 'bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)]/50'
                        : 'bg-[var(--workspace-canvas)]/70 opacity-60 hover:opacity-85'
                  }`}
                >
                  <div className="flex items-start justify-between gap-0.5 sm:gap-1">
                    <span
                      className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-base font-mono tabular-nums ${
                        cell.isToday
                          ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] font-bold'
                          : 'font-semibold text-[var(--workspace-ink)]'
                      }`}
                    >
                      {cell.dayOfMonth}
                    </span>
                    <div className="flex items-center gap-0.5 sm:gap-1 text-base">
                      {cell.weather && (
                        <span
                          title={`${cell.weather.label}: ${formatTemperatureForUnit(
                            cell.weather.tempMaxC,
                            temperatureUnit
                          )}`}
                          className="font-mono text-base text-[var(--workspace-muted)]"
                        >
                          {cell.weather.iconEmoji}
                        </span>
                      )}
                      {showMoonPhases && (
                        <span
                          title={`${cell.moonPhase.label} (${cell.moonPhase.illuminationPercent}%)`}
                          className={
                            cell.moonPhase.isPrimaryQuarterDay
                              ? 'px-1 rounded bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]'
                              : ''
                          }
                        >
                          {cell.moonPhase.emoji}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1 min-w-0">
                    {cell.holidays.slice(0, 1).map((h) => {
                      // Every label wraps inside its chip, so no word is cut off on a narrow day cell.
                      return (
                        <div
                          key={h.id}
                          title={h.name}
                          className="px-1 py-0.5 rounded text-base font-medium leading-snug break-words bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-[var(--workspace-muted)]"
                        >
                          {h.shortLabel}
                        </div>
                      );
                    })}
                    {cell.events.slice(0, 2).map((ev) => (
                      <div
                        key={ev.id}
                        title={`${ev.title} — ${ev.subtitle}`}
                        className={`px-1 py-0.5 rounded border text-base font-medium leading-snug break-words ${getEventToneClasses(
                          ev.tone,
                          ev.completed
                        )}`}
                      >
                        {ev.title}
                      </div>
                    ))}
                    {cell.events.length > 2 && (
                      <div className="text-base font-mono text-[var(--workspace-muted)] pl-0.5">
                        +{cell.events.length - 2} more
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
