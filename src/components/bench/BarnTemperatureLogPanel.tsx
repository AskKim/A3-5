/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Clipboard panel where you keep a barn temperature log and set your own alert levels.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Presentational panel docked in the Clipboard (bench) screen. It reads and writes the
 * `barnTemperatureLogs` and `barnTemperatureAlertThresholds` settings through callbacks owned by
 * the host. It never invents a threshold: absent or empty levels never alert.
 */

import { useState } from 'react';
import {
  evaluateBarnTemperatureAlerts,
  normalizeBarnTemperatureLogs,
} from '../../domain/barnClimate';
import type {
  BarnTemperatureAlertThresholds,
  BarnTemperatureLog,
  BarnTemperatureUnit,
} from '../../domain/models/barnClimate';

export interface BarnTemperatureLogPanelProps {
  logs: BarnTemperatureLog[];
  thresholds?: BarnTemperatureAlertThresholds;
  todayIso: string;
  onSaveLogs: (logs: BarnTemperatureLog[]) => void | Promise<unknown>;
  onSaveThresholds: (thresholds: BarnTemperatureAlertThresholds | undefined) => void | Promise<unknown>;
}

function parseTemp(raw: string): number | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const value = Number(trimmed);
  return Number.isFinite(value) ? value : undefined;
}

function formatTemp(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

function formatReading(log: BarnTemperatureLog): string {
  if (log.minTemp !== undefined && log.maxTemp !== undefined) {
    return `${formatTemp(log.minTemp)} to ${formatTemp(log.maxTemp)} ${log.unit}`;
  }
  if (log.maxTemp !== undefined) return `${formatTemp(log.maxTemp)} ${log.unit}`;
  if (log.minTemp !== undefined) return `${formatTemp(log.minTemp)} ${log.unit}`;
  return `No reading (${log.unit})`;
}

export function BarnTemperatureLogPanel({
  logs,
  thresholds,
  todayIso,
  onSaveLogs,
  onSaveThresholds,
}: BarnTemperatureLogPanelProps) {
  const safeLogs = normalizeBarnTemperatureLogs(logs);
  const [date, setDate] = useState(todayIso);
  const [minInput, setMinInput] = useState('');
  const [maxInput, setMaxInput] = useState('');
  const [note, setNote] = useState('');
  const [unit, setUnit] = useState<BarnTemperatureUnit>(thresholds?.unit ?? '°F');
  const [message, setMessage] = useState('');
  const [highInput, setHighInput] = useState(
    thresholds?.highTemp !== undefined ? formatTemp(thresholds.highTemp) : ''
  );
  const [lowInput, setLowInput] = useState(
    thresholds?.lowTemp !== undefined ? formatTemp(thresholds.lowTemp) : ''
  );
  const [thresholdUnit, setThresholdUnit] = useState<BarnTemperatureUnit>(
    thresholds?.unit ?? '°F'
  );
  const [thresholdMessage, setThresholdMessage] = useState('');

  const sortedLogs = [...safeLogs].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

  const addReading = async () => {
    setMessage('');
    if (!date.trim()) {
      setMessage('Choose a date for the reading.');
      return;
    }
    const minTemp = parseTemp(minInput);
    const maxTemp = parseTemp(maxInput);
    if (minTemp === undefined && maxTemp === undefined) {
      setMessage('Enter a low or high temperature.');
      return;
    }
    const entry: BarnTemperatureLog = {
      date: date.trim(),
      ...(minTemp !== undefined ? { minTemp } : {}),
      ...(maxTemp !== undefined ? { maxTemp } : {}),
      unit,
      note: note.trim().slice(0, 500),
    };
    const next = safeLogs.filter((log) => !(log.date === entry.date && log.unit === entry.unit));
    next.push(entry);
    await onSaveLogs(normalizeBarnTemperatureLogs(next));
    setMinInput('');
    setMaxInput('');
    setNote('');
    setMessage('Temperature saved.');
  };

  const deleteReading = async (target: BarnTemperatureLog) => {
    const next = safeLogs.filter((log) => !(log.date === target.date && log.unit === target.unit));
    await onSaveLogs(next);
    setMessage('Temperature removed.');
  };

  const saveThresholds = async () => {
    setThresholdMessage('');
    const highTemp = parseTemp(highInput);
    const lowTemp = parseTemp(lowInput);
    if (highTemp === undefined && lowTemp === undefined) {
      setThresholdMessage('Enter a high or low alert level, or clear both.');
      return;
    }
    await onSaveThresholds({
      unit: thresholdUnit,
      ...(highTemp !== undefined ? { highTemp } : {}),
      ...(lowTemp !== undefined ? { lowTemp } : {}),
    });
    setThresholdMessage('Alert levels saved.');
  };

  const clearThresholds = async () => {
    setHighInput('');
    setLowInput('');
    await onSaveThresholds(undefined);
    setThresholdMessage('Alert levels cleared.');
  };

  return (
    <section
      aria-labelledby="barn-temperature-heading"
      className="space-y-3 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-3"
    >
      <div className="space-y-1">
        <h2
          id="barn-temperature-heading"
          className="text-sm font-semibold text-[var(--workspace-text)]"
        >
          Barn temperature log
        </h2>
        <p className="text-xs text-[var(--workspace-muted)]">
          Keep the day's low and high for the barn. Alert levels are yours to set. The app has no
          built-in numbers.
        </p>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        <label className="block text-xs font-medium text-[var(--workspace-muted)]">
          Date
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="mt-1 w-full min-h-11 px-3 py-2 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-sm"
          />
        </label>
        <label className="block text-xs font-medium text-[var(--workspace-muted)]">
          Unit
          <select
            value={unit}
            onChange={(e) => setUnit(e.target.value === '°C' ? '°C' : '°F')}
            className="mt-1 w-full min-h-11 px-3 py-2 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-sm"
          >
            <option value="°F">°F</option>
            <option value="°C">°C</option>
          </select>
        </label>
        <label className="block text-xs font-medium text-[var(--workspace-muted)]">
          Low temperature
          <input
            type="text"
            inputMode="decimal"
            value={minInput}
            onChange={(e) => setMinInput(e.target.value)}
            className="mt-1 w-full min-h-11 px-3 py-2 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-sm"
          />
        </label>
        <label className="block text-xs font-medium text-[var(--workspace-muted)]">
          High temperature
          <input
            type="text"
            inputMode="decimal"
            value={maxInput}
            onChange={(e) => setMaxInput(e.target.value)}
            className="mt-1 w-full min-h-11 px-3 py-2 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-sm"
          />
        </label>
      </div>
      <label className="block text-xs font-medium text-[var(--workspace-muted)]">
        Note
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="mt-1 w-full min-h-11 px-3 py-2 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-sm"
        />
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={addReading}
          className="min-h-11 px-3 py-1.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold"
        >
          Save temperature
        </button>
        <p role="status" aria-live="polite" className="text-xs text-[var(--workspace-muted)]">
          {message}
        </p>
      </div>

      <div className="space-y-2 border-t border-[var(--workspace-border)] pt-3">
        <h3 className="text-xs font-semibold text-[var(--workspace-text)]">Alert levels</h3>
        <div className="grid gap-2 sm:grid-cols-3">
          <label className="block text-xs font-medium text-[var(--workspace-muted)]">
            Alert at or above
            <input
              type="text"
              inputMode="decimal"
              value={highInput}
              onChange={(e) => setHighInput(e.target.value)}
              className="mt-1 w-full min-h-11 px-3 py-2 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-sm"
            />
          </label>
          <label className="block text-xs font-medium text-[var(--workspace-muted)]">
            Alert at or below
            <input
              type="text"
              inputMode="decimal"
              value={lowInput}
              onChange={(e) => setLowInput(e.target.value)}
              className="mt-1 w-full min-h-11 px-3 py-2 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-sm"
            />
          </label>
          <label className="block text-xs font-medium text-[var(--workspace-muted)]">
            Unit
            <select
              value={thresholdUnit}
              onChange={(e) => setThresholdUnit(e.target.value === '°C' ? '°C' : '°F')}
              className="mt-1 w-full min-h-11 px-3 py-2 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-sm"
            >
              <option value="°F">°F</option>
              <option value="°C">°C</option>
            </select>
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={saveThresholds}
            className="min-h-11 px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-semibold"
          >
            Save alert levels
          </button>
          <button
            type="button"
            onClick={clearThresholds}
            className="min-h-11 px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-semibold"
          >
            Clear alert levels
          </button>
          <p role="status" aria-live="polite" className="text-xs text-[var(--workspace-muted)]">
            {thresholdMessage}
          </p>
        </div>
      </div>

      {sortedLogs.length > 0 && (
        <ul className="space-y-2 border-t border-[var(--workspace-border)] pt-3">
          {sortedLogs.map((log) => {
            const alerts = evaluateBarnTemperatureAlerts(log, thresholds);
            return (
              <li
                key={`${log.date}-${log.unit}`}
                className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-2"
              >
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-[var(--workspace-text)]">
                    {log.date}: {formatReading(log)}
                  </p>
                  {log.note && (
                    <p className="text-xs text-[var(--workspace-muted)]">{log.note}</p>
                  )}
                  {alerts.high && (
                    <p className="text-xs font-semibold text-[var(--workspace-text)]">
                      High temperature alert
                    </p>
                  )}
                  {alerts.low && (
                    <p className="text-xs font-semibold text-[var(--workspace-text)]">
                      Low temperature alert
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => deleteReading(log)}
                  className="min-h-11 px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-xs font-semibold"
                >
                  Remove
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
