/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The optional online 7-day weather forecast drawer for the breeding calendar.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Handles location search, manual coordinates, unit choice and forecast refresh from the panel state.
 */
import { CloudSun, MapPin, RefreshCw, Search, WifiOff } from 'lucide-react';
import { SHARED_CLASS_9, SHARED_CLASS_10, SHARED_CLASS_11 } from './shared';
import type { BreedingCalendarPanelState } from './useBreedingCalendarPanel';

export function BreedingCalendarPanelPart3({ state }: { state: BreedingCalendarPanelState }) {
  const {
    weatherConfig, isOnline, weatherDrawerOpen, baseId, locationQuery, setLocationQuery,
    locationSearchLock, locationResults, handleSelectLocation, handleLocationSearch,
    handleTemperatureUnitChange, handleToggleWeatherEnabled,
    locationError, manualLabel, setManualLabel, manualLat, setManualLat, manualLon, setManualLon,
    manualSaveLock, handleSaveManualCoordinates, weatherFailed, forecastFetchLock, handleRefreshForecast,
    weatherBundle, selectedDateIso, setSelectedDateIso, setMonthKey, weatherMessage,
    formatTemperatureForUnit,
  } = state;
  return (
    <>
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
              <p className={SHARED_CLASS_11}>
                Strictly opt-in. Moon phases and holidays always work offline; enabling weather
                fetches your 7-day forecast from Open-Meteo only when online and caches locally.
              </p>
              {!isOnline && (
                <p role="status" className="text-[11px] text-[var(--workspace-muted)] pt-1">
                  No connection. Saved forecast stays on this device; reconnect and press Retry.
                </p>
              )}
            </div>

            <div className={SHARED_CLASS_10}>
              <div
                role="group"
                aria-label="Weather temperature unit"
                className="inline-flex gap-0.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-0.5"
              >
                {(['F', 'C'] as const).map((unit) => (
                  <button
                    key={unit}
                    type="button"
                    aria-pressed={weatherConfig.temperatureUnit === unit}
                    onClick={() => void handleTemperatureUnitChange(unit)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold ${
                      weatherConfig.temperatureUnit === unit
                        ? SHARED_CLASS_9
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
                    : SHARED_CLASS_9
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
                  className="col-span-2 min-h-11 min-w-11 px-2 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold disabled:opacity-50 sm:min-h-[36px] sm:min-w-0"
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
            <p className={SHARED_CLASS_11}>{weatherMessage}</p>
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

    </>
  );
}
