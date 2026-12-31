/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Unit tests for `src/domain/weatherOverlaySeries.ts` (WO-113 Slice A).
 */
import { describe, expect, it } from 'vitest';
import {
  buildWeatherNote,
  getExtremeWeatherDays,
  overlayWeatherOnPoints,
} from '../weatherOverlaySeries';

describe('weatherOverlaySeries (WO-113)', () => {
  it('a normal day', () => {
    const note = buildWeatherNote({ date: '2026-01-01', high: 20, low: 10, humidity: 50 });
    expect(typeof note).not.toBe('string');
    if (typeof note !== 'string') {
      expect(note.date).toBe('2026-01-01');
      expect(note.high).toBe(20);
      expect(note.low).toBe(10);
      expect(note.humidity).toBe(50);
    }
  });

  it('a heat day on the threshold', () => {
    const note = buildWeatherNote({ date: '2026-07-01', high: 30, low: 20, humidity: 60 });
    expect(typeof note).not.toBe('string');
    const days = getExtremeWeatherDays([note], { heatThreshold: 30, coldThreshold: 0 });
    expect(days).toContain('2026-07-01');
  });

  it('a cold day on the threshold', () => {
    const note = buildWeatherNote({ date: '2026-01-15', high: 5, low: 0, humidity: 70 });
    expect(typeof note).not.toBe('string');
    const days = getExtremeWeatherDays([note], { heatThreshold: 30, coldThreshold: 0 });
    expect(days).toContain('2026-01-15');
  });

  it('a day that is neither', () => {
    const note = buildWeatherNote({ date: '2026-04-01', high: 20, low: 10, humidity: 50 });
    const days = getExtremeWeatherDays([note], { heatThreshold: 30, coldThreshold: 0 });
    expect(days).not.toContain('2026-04-01');
  });

  it('a record with a bad date', () => {
    const result = buildWeatherNote({ date: '2026-13-40', high: 20, low: 10, humidity: 50 });
    expect(typeof result).toBe('string');
  });

  it('a record with low above high', () => {
    const result = buildWeatherNote({ date: '2026-01-01', high: 10, low: 20, humidity: 50 });
    expect(typeof result).toBe('string');
  });

  it('humidity out of range', () => {
    const result = buildWeatherNote({ date: '2026-01-01', high: 20, low: 10, humidity: 150 });
    expect(typeof result).toBe('string');
  });

  it('empty list', () => {
    const points = [{ date: '2026-01-01', value: 5 }];
    const out = overlayWeatherOnPoints(points, [], { heatThreshold: 30, coldThreshold: 0 });
    expect(out).toHaveLength(1);
    expect(out[0].extremeWeather).toBe(false);
    expect(out[0].extremeWeatherLabel).toBe('');
    // bad date strings skipped safely
    const empty = getExtremeWeatherDays([{ date: 'bad', high: 20 } as never], { heatThreshold: 30 });
    expect(empty).toEqual([]);
  });
});
