/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Calendar screen's month grid wrapper around the shared MonthGrid component.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Passes the filtered weeks, selected date and temperature unit from `useCalendarScreen`.
 */
import { normalizeWeatherForecastSettings } from '../../domain/models';
import { MonthGrid } from '../calendar/MonthGrid';
import type { CalendarScreenState } from './useCalendarScreen';

export function CalendarMonthGrid({ state }: { state: CalendarScreenState }) {
  return (
    <div className="xl:col-span-8 overflow-x-auto">
      <MonthGrid weeks={state.filteredWeeks} selectedDateIso={state.selectedDateIso} onSelectDate={state.selectDay} showMoonPhases={state.showMoonPhases} temperatureUnit={normalizeWeatherForecastSettings(state.settings.weatherForecast).temperatureUnit} />
    </div>
  );
}
