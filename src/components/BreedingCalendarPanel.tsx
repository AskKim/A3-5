/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A month calendar of breeding dates with moon phases, holidays and seasonal markers - all offline - plus an optional short weather strip when you allow it.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Interactive Monthly Breeding Calendar with Offline Moon Phases,
 * Holidays, Seasonal Markers & Opt-In 7-Day Online Weather Strip (`src/components/BreedingCalendarPanel.tsx`).
 */

import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CloudSun,
  MapPin,
  Moon,
  RefreshCw,
  Search,
  Sparkles,
  WifiOff,
} from 'lucide-react';
import { FormEvent, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  BreedingCalendarDayCell,
  buildBreedingCalendarMonth,
  formatTemperatureForUnit,
  shiftMonthKey,
  summarizeCalendarMonth,
  WeatherForecastBundle,
} from '../domain/breedingCalendar';
import {
  Animal,
  WorkspaceSettings,
  WorkspaceTask,
  BreedingRecord,
  DEFAULT_WEATHER_FORECAST_SETTINGS,
  formatReadableDate,
  normalizeWeatherForecastSettings,
  ShowEvent,
  SpeciesProfile,
  TemperatureUnit,
  todayDateIso,
  WeatherForecastSettings,
} from '../domain/models';
import { isAppRouteEnabled } from '@app/ModuleHider';
import { useConnectivityStatus } from '../app/ports/storageProtection';
import {
  fetchWeeklyWeatherForecast,
  isWeatherCacheFresh,
  readCachedWeatherForecast,
  searchWeatherLocations,
  WeatherLocationSearchResult,
} from '../app/ports/weatherForecast';
import { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import { getEventToneClasses, MonthGrid } from './calendar/MonthGrid';

export interface BreedingCalendarPanelProps {
  speciesProfile: SpeciesProfile;
  breedings: BreedingRecord[];
  tasks: WorkspaceTask[];
  shows: ShowEvent[];
  animals: Animal[];
  settings?: WorkspaceSettings;
  onUpdateSettings?: (
    patch: Partial<WorkspaceSettings>,
    options?: { silent?: boolean }
  ) => Promise<void> | void;
  /**
   * Whether the panel draws its own `<h2>`. The modal that hosts it already names the view, and two
   * headings with the same words made the month view announce itself twice; the words stay visible
   * as a plain line there. Defaults to true for a standalone panel.
   */
  showHeading?: boolean;
}

export function BreedingCalendarPanel({
  speciesProfile,
  breedings,
  tasks,
  shows,
  animals,
  settings,
  onUpdateSettings,
  showHeading = true,
}: BreedingCalendarPanelProps) {
  const todayIso = todayDateIso();
  const baseId = useId();
  const connectivity = useConnectivityStatus();
  const isOnline = connectivity.isEffectivelyOnline;
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const weatherConfig = useMemo(
    () => normalizeWeatherForecastSettings(settings?.weatherForecast),
    [settings?.weatherForecast]
  );

  const [monthKey, setMonthKey] = useState<string>(() => todayIso.slice(0, 7));
  const [selectedDateIso, setSelectedDateIso] = useState<string>(() => todayIso);
  const [showMoonPhases, setShowMoonPhases] = useState<boolean>(true);
  const [showHolidays, setShowHolidays] = useState<boolean>(true);
  const [weatherDrawerOpen, setWeatherDrawerOpen] = useState<boolean>(
    () => weatherConfig.enabled
  );

  const [weatherBundle, setWeatherBundle] = useState<WeatherForecastBundle | null>(() =>
    weatherConfig.latitude !== null && weatherConfig.longitude !== null
      ? readCachedWeatherForecast(weatherConfig.latitude, weatherConfig.longitude)
      : null
  );
  const [weatherMessage, setWeatherMessage] = useState<string | null>(null);
  const [weatherFailed, setWeatherFailed] = useState(false);
  const [locationQuery, setLocationQuery] = useState<string>('');
  const [locationResults, setLocationResults] = useState<WeatherLocationSearchResult[]>([]);
  const [locationSearched, setLocationSearched] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [manualLat, setManualLat] = useState<string>(() =>
    weatherConfig.latitude !== null ? String(weatherConfig.latitude) : ''
  );
  const [manualLon, setManualLon] = useState<string>(() =>
    weatherConfig.longitude !== null ? String(weatherConfig.longitude) : ''
  );
  const [manualLabel, setManualLabel] = useState<string>(() => weatherConfig.locationLabel);

  const locationSearchLock = useAsyncSubmitLock({ postSettleCooldownMs: 200 });
  const manualSaveLock = useAsyncSubmitLock({ postSettleCooldownMs: 200 });
  const forecastFetchLock = useAsyncSubmitLock({ postSettleCooldownMs: 250 });

  useEffect(() => {
    setManualLat(weatherConfig.latitude !== null ? String(weatherConfig.latitude) : '');
    setManualLon(weatherConfig.longitude !== null ? String(weatherConfig.longitude) : '');
    setManualLabel(weatherConfig.locationLabel);
  }, [weatherConfig.latitude, weatherConfig.longitude, weatherConfig.locationLabel]);

  // Synchronize cached or fresh forecast when weather is explicitly enabled
  useEffect(() => {
    const lat = weatherConfig.latitude;
    const lon = weatherConfig.longitude;
    if (!weatherConfig.enabled || lat === null || lon === null) {
      return;
    }
    const cached = readCachedWeatherForecast(lat, lon);
    if (cached) {
      setWeatherBundle(cached);
    }
    if (!isOnline) {
      return;
    }
    if (cached && isWeatherCacheFresh(cached)) {
      setWeatherFailed(false);
      setWeatherMessage((prev) => (prev && prev !== '7-day forecast updated.' ? null : prev));
      return;
    }
    let cancelled = false;
    void fetchWeeklyWeatherForecast({
      latitude: lat,
      longitude: lon,
      locationLabel: weatherConfig.locationLabel,
    }).then((res) => {
      if (cancelled || !mountedRef.current) return;
      if (res.bundle) setWeatherBundle(res.bundle);
      setWeatherFailed(res.source !== 'live');
      if (res.source !== 'live' || res.message) {
        setWeatherMessage(res.message);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [
    weatherConfig.enabled,
    weatherConfig.latitude,
    weatherConfig.longitude,
    weatherConfig.locationLabel,
    isOnline,
  ]);

  // A display gate, not a data gate: with the Shows workspace off the calendar draws no show or
  // entry-deadline events and counts none, while the stored shows stay untouched for the Shows
  // screen and the export builders.
  const showsVisible = isAppRouteEnabled('shows');
  // A pill that can only ever say zero is noise: with the module off, or with no show stored in
  // this workspace, the calendar has no shows to offer and says nothing about them.
  const showsOnCalendar = showsVisible && shows.length > 0;

  const calendarModel = useMemo(
    () =>
      buildBreedingCalendarMonth({
        monthKey,
        speciesProfile,
        breedings,
        tasks,
        shows,
        animals,
        weatherDays: weatherConfig.enabled ? weatherBundle?.days ?? [] : [],
        showMoonPhases,
        showHolidays,
        todayIso,
        showsVisible,
      }),
    [
      monthKey,
      speciesProfile,
      breedings,
      tasks,
      shows,
      animals,
      weatherConfig.enabled,
      weatherBundle?.days,
      showMoonPhases,
      showHolidays,
      todayIso,
      showsVisible,
    ]
  );

  // The pill numbers are counted from the very array `MonthGrid` renders, not from a parallel
  // query, so a chip on the grid and its pill cannot disagree.
  const counts = useMemo(() => summarizeCalendarMonth(calendarModel.weeks), [calendarModel.weeks]);

  const selectedCell: BreedingCalendarDayCell | null = useMemo(() => {
    for (const week of calendarModel.weeks) {
      for (const cell of week) {
        if (cell.dateIso === selectedDateIso) return cell;
      }
    }
    for (const week of calendarModel.weeks) {
      const current = week.find((c) => c.inCurrentMonth);
      if (current) return current;
    }
    return calendarModel.weeks[0]?.[0] ?? null;
  }, [calendarModel.weeks, selectedDateIso]);

  const persistWeatherConfig = async (
    nextPatch: Partial<WeatherForecastSettings>,
    silent = true
  ) => {
    const merged: WeatherForecastSettings = {
      ...DEFAULT_WEATHER_FORECAST_SETTINGS,
      ...weatherConfig,
      ...nextPatch,
    };
    await onUpdateSettings?.({ weatherForecast: merged }, { silent });
  };

  const handleToggleWeatherEnabled = async () => {
    const nextEnabled = !weatherConfig.enabled;
    setWeatherDrawerOpen(nextEnabled || weatherDrawerOpen);
    setWeatherMessage(null);
    setWeatherFailed(false);
    await persistWeatherConfig({ enabled: nextEnabled }, false);
  };

  const handleTemperatureUnitChange = async (temperatureUnit: TemperatureUnit) => {
    await persistWeatherConfig({ temperatureUnit }, true);
  };

  /**
   * The one question about weather. It is offered only until it is answered, and a decline is an
   * answer: the choice is written to the workspace, so a reload cannot ask again. Turning weather
   * on later stays a separate, explicit act through the Weather button.
   */
  const weatherPromptPending = !weatherConfig.enabled && !weatherConfig.promptAnswered;
  const answerWeatherPrompt = async () => {
    await persistWeatherConfig({ promptAnswered: true }, true);
  };

  const handleLocationSearch = async (e: FormEvent) => {
    e.preventDefault();
    setLocationError(null);
    setLocationSearched(false);
    const res = await locationSearchLock.runLocked(() => searchWeatherLocations(locationQuery));
    if (res.skipped || !res.value || !mountedRef.current) return;
    if (res.value.error) {
      setLocationError(res.value.error);
    }
    setLocationResults(res.value.results);
    setLocationSearched(!res.value.error && res.value.results.length === 0);
  };

  const handleSelectLocation = async (item: WeatherLocationSearchResult) => {
    setLocationResults([]);
    setLocationSearched(false);
    setLocationError(null);
    setWeatherMessage(null);
    setWeatherFailed(false);
    // NETWORK-GAIN-LOSS-1-U: the settings-change effect is the one forecast fetch. Fetching here
    // too made two concurrent Open-Meteo requests for the same new coordinates.
    await persistWeatherConfig(
      {
        enabled: true,
        locationLabel: item.label,
        latitude: item.latitude,
        longitude: item.longitude,
      },
      false
    );
  };

  const handleSaveManualCoordinates = async (e: FormEvent) => {
    e.preventDefault();
    const lat = Number.parseFloat(manualLat);
    const lon = Number.parseFloat(manualLon);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
      setLocationError('Enter a valid latitude between -90 and 90.');
      return;
    }
    if (!Number.isFinite(lon) || lon < -180 || lon > 180) {
      setLocationError('Enter a valid longitude between -180 and 180.');
      return;
    }
    setLocationError(null);
    setWeatherMessage(null);
    setWeatherFailed(false);
    const label = manualLabel.trim() || `${lat.toFixed(2)}, ${lon.toFixed(2)}`;
    // NETWORK-GAIN-LOSS-1-U: the settings-change effect is the one forecast fetch. Fetching here
    // too made two concurrent Open-Meteo requests for the same new coordinates, and this handler
    // never set `weatherFailed` when that fetch failed.
    await manualSaveLock.runLocked(() =>
      persistWeatherConfig(
        {
          enabled: true,
          locationLabel: label,
          latitude: Number(lat.toFixed(4)),
          longitude: Number(lon.toFixed(4)),
        },
        false
      )
    );
  };

  const handleRefreshForecast = async () => {
    const { latitude, longitude } = weatherConfig;
    if (latitude === null || longitude === null) {
      setWeatherMessage('Set a forecast location first.');
      return;
    }
    const res = await forecastFetchLock.runLocked(() =>
      fetchWeeklyWeatherForecast({
        latitude,
        longitude,
        locationLabel: weatherConfig.locationLabel,
        forceRefresh: true,
      })
    );
    if (!res.skipped && res.value && mountedRef.current) {
      if (res.value.bundle) setWeatherBundle(res.value.bundle);
      setWeatherFailed(res.value.source !== 'live');
      setWeatherMessage(res.value.message);
    }
  };

  return (
    <section
      aria-label={`${speciesProfile.name} Breeding Calendar`}
      className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl max-sm:px-0.5 max-sm:py-1 sm:p-6 space-y-5"
    >
      {/* Header Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <CalendarDays className="w-5 h-5 text-[var(--workspace-sage)]" aria-hidden="true" />
            {showHeading ? (
              <h2 className="font-display text-lg sm:text-xl font-semibold text-[var(--workspace-ink)]">
                {speciesProfile.name} Breeding &amp; Moon Calendar
              </h2>
            ) : (
              // Inside the modal the dialog title already names this view; a second heading with
              // the same words made the month view announce its name twice.
              <span className="font-display text-lg sm:text-xl font-semibold text-[var(--workspace-ink)]">
                {speciesProfile.name} Breeding &amp; Moon Calendar
              </span>
            )}
          </div>
          <p className="text-xs text-[var(--workspace-muted)]">
            Track bred dates, due dates, {speciesProfile.birthEventLabel.toLowerCase()}s, weaning
            targets, tasks, shows, offline moon phases &amp; seasonal holidays.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Month Navigation */}
          <div
            role="group"
            aria-label="Calendar month navigation"
            className="inline-flex items-center rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-0.5"
          >
            <button
              type="button"
              onClick={() => setMonthKey((prev) => shiftMonthKey(prev, -1))}
              aria-label="Previous month"
              className="min-h-[34px] min-w-[34px] rounded-lg hover:bg-[var(--workspace-subtle)] flex items-center justify-center"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>
            <span className="px-3 text-xs font-semibold font-display min-w-[122px] text-center">
              {calendarModel.monthLabel}
            </span>
            <button
              type="button"
              onClick={() => setMonthKey((prev) => shiftMonthKey(prev, 1))}
              aria-label="Next month"
              className="min-h-[34px] min-w-[34px] rounded-lg hover:bg-[var(--workspace-subtle)] flex items-center justify-center"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setMonthKey(todayIso.slice(0, 7));
              setSelectedDateIso(todayIso);
            }}
            className="min-h-[36px] px-3 py-1 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-medium"
          >
            Today
          </button>

          <button
            type="button"
            aria-pressed={showMoonPhases}
            onClick={() => setShowMoonPhases((v) => !v)}
            className={`min-h-[36px] px-3 py-1 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
              showMoonPhases
                ? 'bg-[var(--workspace-sage-tint)] border-[var(--workspace-sage)] text-[var(--workspace-ink)]'
                : 'border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-[var(--workspace-muted)]'
            }`}
          >
            <Moon className="w-3.5 h-3.5" aria-hidden="true" />
            Moon Phases
          </button>

          <button
            type="button"
            aria-pressed={showHolidays}
            onClick={() => setShowHolidays((v) => !v)}
            className={`min-h-[36px] px-3 py-1 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
              showHolidays
                ? 'bg-[var(--workspace-sage-tint)] border-[var(--workspace-sage)] text-[var(--workspace-ink)]'
                : 'border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-[var(--workspace-muted)]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            Holidays
          </button>

          <button
            type="button"
            aria-expanded={weatherDrawerOpen}
            onClick={() => setWeatherDrawerOpen((v) => !v)}
            className={`min-h-[36px] px-3 py-1 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
              weatherConfig.enabled
                ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] border-transparent'
                : 'border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)]'
            }`}
          >
            <CloudSun className="w-3.5 h-3.5" aria-hidden="true" />
            Weather {weatherConfig.enabled ? 'On' : 'Opt-In'}
          </button>
        </div>
      </div>

      {/* Asked once. A keeper who says no is never asked again; the Weather button is the only way
          back in, and it is an explicit act. */}
      {weatherPromptPending && (
        <p
          role="note"
          className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--workspace-muted)]"
        >
          Add a 7-day forecast? Optional, asked once; the Weather button turns it on.{' '}
          <button
            type="button"
            onClick={() => void answerWeatherPrompt()}
            className="min-h-[32px] px-2.5 rounded-lg border border-[var(--workspace-border)] text-[11px] font-semibold text-[var(--workspace-ink)]"
          >
            No thanks
          </button>
        </p>
      )}

      {/* Month KPI Strip */}
      <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono tabular-nums">
        <span className="px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]">
          Month Events: <strong>{counts.eventCount}</strong>
        </span>
        <span className="px-2.5 py-1 rounded-lg bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)]/40 text-[var(--workspace-terracotta)]">
          Due: <strong>{counts.dueCount}</strong>
        </span>
        <span className="px-2.5 py-1 rounded-lg bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)]/40 text-[var(--workspace-sage)]">
          {speciesProfile.birthEventLabel}s: <strong>{counts.birthCount}</strong>
        </span>
        <span className="px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]">
          Tasks: <strong>{counts.taskCount}</strong>
        </span>
        <span className="px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]">
          Wean targets: <strong>{counts.weanCount}</strong>
        </span>
        <span className="px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]">
          Bred: <strong>{counts.bredCount}</strong>
        </span>
        {showsOnCalendar && (
          <span className="px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]">
            Shows: <strong>{counts.showCount}</strong>
          </span>
        )}
        {showsOnCalendar && (
          <span className="px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-[var(--workspace-muted)]">
            Entry deadlines: <strong>{counts.deadlineCount}</strong>
          </span>
        )}
      </div>

      {/* Optional Online 7-Day Weather Forecast Drawer */}
      {weatherDrawerOpen && (
        <div className="rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-3.5 sm:p-4 space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-0.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[var(--workspace-ink)]">
                <CloudSun className="w-4 h-4 text-[var(--workspace-sage)]" aria-hidden="true" />
                <span>Optional Online 7-Day Weather Strip (Open-Meteo)</span>
                {!isOnline && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)]/40 text-[10px] text-[var(--workspace-sage)]">
                    <WifiOff className="w-3 h-3" aria-hidden="true" />
                    Offline
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[var(--workspace-muted)]">
                Strictly opt-in. Moon phases and holidays always work offline; enabling weather
                fetches your 7-day forecast from Open-Meteo only when online and caches locally.
              </p>
              {!isOnline && (
                <p role="status" className="text-[11px] text-[var(--workspace-muted)] pt-1">
                  No connection. Saved forecast stays on this device; reconnect and press Retry.
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div
                role="group"
                aria-label="Weather temperature unit"
                className="inline-flex rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-0.5"
              >
                {(['F', 'C'] as const).map((unit) => (
                  <button
                    key={unit}
                    type="button"
                    aria-pressed={weatherConfig.temperatureUnit === unit}
                    onClick={() => void handleTemperatureUnitChange(unit)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold ${
                      weatherConfig.temperatureUnit === unit
                        ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)]'
                        : 'text-[var(--workspace-muted)]'
                    }`}
                  >
                    °{unit}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => void handleToggleWeatherEnabled()}
                className={`min-h-[32px] px-3 py-1 rounded-lg text-xs font-semibold ${
                  weatherConfig.enabled
                    ? 'border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)]'
                    : 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)]'
                }`}
              >
                {weatherConfig.enabled ? 'Disable Weather' : 'Enable Weather'}
              </button>

              {weatherConfig.enabled && weatherConfig.latitude !== null && (
                <button
                  type="button"
                  disabled={!isOnline || forecastFetchLock.isSubmitting}
                  onClick={() => void handleRefreshForecast()}
                  className="min-h-[32px] px-3 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-xs font-medium inline-flex items-center gap-1 disabled:opacity-50"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${
                      forecastFetchLock.isSubmitting ? 'animate-spin' : ''
                    }`}
                    aria-hidden="true"
                  />
                  Refresh
                </button>
              )}
              {(!isOnline || weatherFailed) &&
                weatherConfig.enabled &&
                weatherConfig.latitude !== null && (
                <button
                  type="button"
                  disabled={forecastFetchLock.isSubmitting}
                  onClick={() => void handleRefreshForecast()}
                  className="min-h-[32px] px-3 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold disabled:opacity-50"
                >
                  Retry
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {/* Search City / Town */}
            <form onSubmit={(e) => void handleLocationSearch(e)} className="space-y-2">
              <label
                htmlFor={`${baseId}-weather-search`}
                className="block text-[11px] font-medium text-[var(--workspace-muted)]"
              >
                Look Up Farm City / Town (Online)
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search
                    className="w-3.5 h-3.5 text-[var(--workspace-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id={`${baseId}-weather-search`}
                    type="text"
                    value={locationQuery}
                    onChange={(e) => setLocationQuery(e.target.value)}
                    placeholder="e.g. Anytown, ST or Sampleton, ST"
                    className="w-full min-h-[36px] pl-8 pr-2.5 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs"
                  />
                </div>
                <button
                  type="submit"
                  disabled={!isOnline || locationSearchLock.isSubmitting}
                  className="min-h-[36px] px-3 py-1 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold disabled:opacity-50"
                >
                  {locationSearchLock.isSubmitting ? 'Searching...' : 'Search'}
                </button>
              </div>
              {locationResults.length > 0 && (
                <div className="divide-y divide-[var(--workspace-border)] rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] max-h-40 overflow-y-auto scrollbar-themed">
                  {locationResults.map((item, idx) => (
                    <button
                      key={`${item.latitude}-${item.longitude}-${idx}`}
                      type="button"
                      onClick={() => void handleSelectLocation(item)}
                      className="w-full px-3 py-2 text-left text-xs hover:bg-[var(--workspace-subtle)] flex items-center justify-between gap-2"
                    >
                      <span className="font-medium truncate">{item.label}</span>
                      <span className="font-mono text-[10px] text-[var(--workspace-muted)] shrink-0">
                        {item.latitude.toFixed(2)}, {item.longitude.toFixed(2)}
                      </span>
                    </button>
                  ))}
                </div>
              )}
              {locationSearched && !locationError && (
                <p className="text-[11px] text-[var(--workspace-muted)]">
                  No place matched that search, so check the spelling or enter the coordinates manually.
                </p>
              )}
            </form>

            {/* Manual Coordinates Fallback */}
            <form onSubmit={(e) => void handleSaveManualCoordinates(e)} className="space-y-2">
              <div className="text-[11px] font-medium text-[var(--workspace-muted)]">
                Or Set Coordinates Directly (Works Anytime)
              </div>
              <div className="grid grid-cols-12 gap-1.5">
                <input
                  type="text"
                  aria-label="Location label"
                  placeholder="Label"
                  value={manualLabel}
                  onChange={(e) => setManualLabel(e.target.value)}
                  className="col-span-5 min-h-[36px] px-2.5 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs"
                />
                <input
                  type="number"
                  step="0.0001"
                  aria-label="Latitude"
                  placeholder="Lat"
                  value={manualLat}
                  onChange={(e) => setManualLat(e.target.value)}
                  className="col-span-3 min-h-[36px] px-2 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] font-mono text-xs"
                />
                <input
                  type="number"
                  step="0.0001"
                  aria-label="Longitude"
                  placeholder="Lon"
                  value={manualLon}
                  onChange={(e) => setManualLon(e.target.value)}
                  className="col-span-2 min-h-[36px] px-2 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] font-mono text-xs"
                />
                <button
                  type="submit"
                  disabled={manualSaveLock.isSubmitting}
                  className="col-span-2 min-h-[36px] px-2 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold disabled:opacity-50"
                >
                  Save
                </button>
              </div>
            </form>
          </div>

          {locationError && (
            <p role="alert" className="text-[11px] text-[var(--workspace-danger)] font-medium">
              {locationError}
            </p>
          )}
          {weatherMessage && (
            <p className="text-[11px] text-[var(--workspace-muted)]">{weatherMessage}</p>
          )}

          {/* 7-Day Weather Strip */}
          {weatherConfig.enabled && weatherBundle && weatherBundle.days.length > 0 && (
            <div className="space-y-1.5 pt-1 border-t border-[var(--workspace-border)]/70">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--workspace-muted)]">
                <span className="inline-flex items-center gap-1 font-medium text-[var(--workspace-ink)]">
                  <MapPin className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
                  {weatherBundle.locationLabel}
                </span>
                {weatherBundle.fetchedAtIso && (
                  <span className="font-mono text-[10px]">
                    Updated {weatherBundle.fetchedAtIso.slice(0, 16).replace('T', ' ')} UTC
                  </span>
                )}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                {weatherBundle.days.map((day) => {
                  const selected = day.dateIso === selectedDateIso;
                  return (
                    <button
                      key={day.dateIso}
                      type="button"
                      onClick={() => {
                        setMonthKey(day.dateIso.slice(0, 7));
                        setSelectedDateIso(day.dateIso);
                      }}
                      className={`p-2 rounded-lg border text-left transition-colors ${
                        selected
                          ? 'border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)]'
                          : 'border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 text-[11px] font-mono">
                        <span>{day.dateIso.slice(5)}</span>
                        <span aria-hidden="true">{day.iconEmoji}</span>
                      </div>
                      <div className="text-xs font-bold font-mono tabular-nums mt-0.5">
                        {formatTemperatureForUnit(day.tempMaxC, weatherConfig.temperatureUnit)} /{' '}
                        <span className="font-normal text-[var(--workspace-muted)]">
                          {formatTemperatureForUnit(day.tempMinC, weatherConfig.temperatureUnit)}
                        </span>
                      </div>
                      <div className="text-[10px] text-[var(--workspace-muted)] truncate">
                        {day.label}
                        {day.precipitationProbabilityMax !== null
                          ? ` · ${day.precipitationProbabilityMax}%`
                          : ''}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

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
                <div className="p-2.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-lg leading-none" aria-hidden="true">
                      {selectedCell.moonPhase.emoji}
                    </span>
                    <div className="min-w-0">
                      <div className="font-semibold text-[var(--workspace-ink)]">
                        {selectedCell.moonPhase.label}
                        {selectedCell.moonPhase.isPrimaryQuarterDay && ' ★'}
                      </div>
                      <div className="text-[11px] text-[var(--workspace-muted)] font-mono tabular-nums">
                        {selectedCell.moonPhase.illuminationPercent}% lit · Day{' '}
                        {selectedCell.moonPhase.ageDays}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {selectedCell.weather && (
                <div className="p-2.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="text-lg leading-none" aria-hidden="true">
                      {selectedCell.weather.iconEmoji}
                    </span>
                    <div>
                      <div className="font-semibold text-[var(--workspace-ink)]">
                        {selectedCell.weather.label}
                      </div>
                      <div className="text-[11px] text-[var(--workspace-muted)] font-mono tabular-nums">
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
                  <div className="text-[11px] font-semibold text-[var(--workspace-muted)] uppercase">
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
                <div className="text-[11px] font-semibold text-[var(--workspace-muted)] uppercase">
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
            <p className="text-xs text-[var(--workspace-muted)]">Select a calendar day to inspect.</p>
          )}
        </aside>
      </div>
    </section>
  );
}
