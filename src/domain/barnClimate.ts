/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Normalizes barn temperature logs and checks readings against thresholds the user set.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure domain helpers (zero DOM/React imports). Deliberately contains no default temperature, humidity
 * or heat-sterility numbers.
 */
import type {
  BarnTemperatureAlertThresholds,
  BarnTemperatureLog,
  BarnTemperatureUnit,
} from './models/barnClimate';

const YMD = /^(\d{4})-(\d{2})-(\d{2})$/;

function validDate(value: string): boolean {
  const match = YMD.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function finiteOrUndefined(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

/** Keeps valid log records only, with strict `YYYY-MM-DD` dates and `°F`/`°C` units. */
export function normalizeBarnTemperatureLogs(raw: unknown): BarnTemperatureLog[] {
  if (!Array.isArray(raw)) return [];
  const logs: BarnTemperatureLog[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
    const obj = entry as Record<string, unknown>;
    const date = typeof obj.date === 'string' ? obj.date.trim() : '';
    if (!validDate(date)) continue;
    const unit: BarnTemperatureUnit | null =
      obj.unit === '°F' || obj.unit === '°C' ? obj.unit : null;
    if (!unit) continue;
    const minTemp = finiteOrUndefined(obj.minTemp);
    const maxTemp = finiteOrUndefined(obj.maxTemp);
    const note = typeof obj.note === 'string' ? obj.note.trim().slice(0, 500) : '';
    logs.push({
      date,
      ...(minTemp !== undefined ? { minTemp } : {}),
      ...(maxTemp !== undefined ? { maxTemp } : {}),
      unit,
      note,
    });
  }
  return logs;
}

/** Normalizes user-set thresholds; returns undefined when the user set neither level. */
export function normalizeBarnTemperatureAlertThresholds(
  raw: unknown
): BarnTemperatureAlertThresholds | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const obj = raw as Record<string, unknown>;
  const highTemp = finiteOrUndefined(obj.highTemp);
  const lowTemp = finiteOrUndefined(obj.lowTemp);
  if (highTemp === undefined && lowTemp === undefined) return undefined;
  const unit: BarnTemperatureUnit = obj.unit === '°C' ? '°C' : '°F';
  return {
    unit,
    ...(highTemp !== undefined ? { highTemp } : {}),
    ...(lowTemp !== undefined ? { lowTemp } : {}),
  };
}

/** Converts a temperature between °F and °C. */
export function convertBarnTemperature(
  value: number,
  from: BarnTemperatureUnit,
  to: BarnTemperatureUnit
): number {
  if (from === to) return value;
  return from === '°F' ? ((value - 32) * 5) / 9 : (value * 9) / 5 + 32;
}

/** Checks the user's thresholds against a reading. Missing levels or values never alert. */
export function evaluateBarnTemperatureAlerts(
  reading: Pick<BarnTemperatureLog, 'minTemp' | 'maxTemp' | 'unit'>,
  thresholds: BarnTemperatureAlertThresholds | null | undefined
): { high: boolean; low: boolean } {
  if (!thresholds) return { high: false, low: false };
  const highTemp = finiteOrUndefined(thresholds.highTemp);
  const lowTemp = finiteOrUndefined(thresholds.lowTemp);
  const maxTemp =
    typeof reading.maxTemp === 'number' && Number.isFinite(reading.maxTemp)
      ? convertBarnTemperature(reading.maxTemp, reading.unit, thresholds.unit)
      : undefined;
  const minTemp =
    typeof reading.minTemp === 'number' && Number.isFinite(reading.minTemp)
      ? convertBarnTemperature(reading.minTemp, reading.unit, thresholds.unit)
      : undefined;
  return {
    high: highTemp !== undefined && maxTemp !== undefined && maxTemp >= highTemp,
    low: lowTemp !== undefined && minTemp !== undefined && minTemp <= lowTemp,
  };
}
