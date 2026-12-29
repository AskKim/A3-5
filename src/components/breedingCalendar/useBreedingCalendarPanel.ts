/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The breeding calendar state hook: month, selected day, moon phases, holidays, weather cache and events.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Composes the calendar model and weather actions and returns `BreedingCalendarPanelState`.
 */
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { FormEvent } from 'react';
import {
  BreedingCalendarDayCell,
  buildBreedingCalendarMonth,
  formatTemperatureForUnit,
  shiftMonthKey,
  summarizeCalendarMonth,
  WeatherForecastBundle,
} from '../../domain/breedingCalendar';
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
} from '../../domain/models';
import { isAppRouteEnabled } from '@app/ModuleHider';
import { useConnectivityStatus } from '../../app/ports/storageProtection';
import {
  fetchWeeklyWeatherForecast,
  isWeatherCacheFresh,
  readCachedWeatherForecast,
  searchWeatherLocations,
  WeatherLocationSearchResult,
} from '../../app/ports/weatherForecast';
import { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import type { BreedingCalendarPanelProps } from './shared';

export function useBreedingCalendarPanel({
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

  const showsVisible = isAppRouteEnabled('shows');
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

  const weatherPromptPending = !weatherConfig.enabled && !weatherConfig.promptAnswered;
  const answerWeatherPrompt = async () => {
    await persistWeatherConfig({ promptAnswered: true }, true);
  };

  const handleLocationSearch = async (e: FormEvent) => {
    e.preventDefault();
    setLocationError(null);
    setWeatherMessage(null);
    const res = await locationSearchLock.runLocked(() => searchWeatherLocations(locationQuery));
    if (res.skipped || !res.value || !mountedRef.current) return;
    if (res.value.error) {
      setLocationError(res.value.error);
    }
    setLocationResults(res.value.results);
    if (!res.value.error && !res.value.results.length) {
      setWeatherMessage('No place matched; set coordinates.');
    }
  };

  const handleSelectLocation = async (item: WeatherLocationSearchResult) => {
    setLocationResults([]);
    setLocationError(null);
    setWeatherMessage(null);
    setWeatherFailed(false);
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

  return {
    speciesProfile,
    showHeading,
    todayIso,
    baseId,
    isOnline,
    weatherConfig,
    monthKey,
    setMonthKey,
    selectedDateIso,
    setSelectedDateIso,
    showMoonPhases,
    setShowMoonPhases,
    showHolidays,
    setShowHolidays,
    weatherDrawerOpen,
    setWeatherDrawerOpen,
    weatherBundle,
    weatherMessage,
    weatherFailed,
    locationQuery,
    setLocationQuery,
    locationResults,
    locationError,
    manualLat,
    setManualLat,
    manualLon,
    setManualLon,
    manualLabel,
    setManualLabel,
    locationSearchLock,
    manualSaveLock,
    forecastFetchLock,
    showsVisible,
    showsOnCalendar,
    calendarModel,
    counts,
    selectedCell,
    persistWeatherConfig,
    handleToggleWeatherEnabled,
    handleTemperatureUnitChange,
    weatherPromptPending,
    answerWeatherPrompt,
    handleLocationSearch,
    handleSelectLocation,
    handleSaveManualCoordinates,
    handleRefreshForecast,
    formatTemperatureForUnit,
    formatReadableDate,
  };
}

export type BreedingCalendarPanelState = ReturnType<typeof useBreedingCalendarPanel>;
