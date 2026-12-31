/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Unit tests for `src/domain/weatherOverlaySeries.ts` (WO-113 Slice A).
 */
import { describe, expect, it } from 'vitest';
import weatherOverlayDefault, {
  buildWeatherNote,
  buildWeatherNoteResult,
  getExtremeWeatherDayDetails,
  getExtremeWeatherDays,
  isExtremeWeatherDate,
  overlayWeatherOnPoints,
  parseWeatherDate,
  validateWeatherNote,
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

  it('accepts only real YYYY-MM-DD UTC dates', () => {
    expect(parseWeatherDate(' 2026-02-28 ')).toBe('2026-02-28');
    expect(parseWeatherDate('2024-02-29')).toBe('2024-02-29');
    expect(parseWeatherDate('2025-02-29')).toBeNull();
    expect(parseWeatherDate('2026-13-40')).toBeNull();
    expect(parseWeatherDate('2026-1-1')).toBeNull();
    expect(parseWeatherDate(20260101)).toBeNull();
    expect(parseWeatherDate(null)).toBeNull();
  });

  it('reads date and number aliases, treats blanks as missing, and rejects bad values', () => {
    const aliased = buildWeatherNote({
      dateIso: '2026-03-01',
      highTemp: '31',
      lowC: ' 4 ',
      humidityPercent: '55',
    });
    expect(aliased).toEqual({ date: '2026-03-01', high: 31, low: 4, humidity: 55 });

    const blanks = buildWeatherNote({ day: '2026-03-02', high: '  ', low: null });
    expect(blanks).toEqual({ date: '2026-03-02' });

    expect(buildWeatherNote({ date: '2026-03-01', high: 'hot' })).toBe('invalid temperature');
    expect(buildWeatherNote({ date: '2026-03-01', low: Number.NaN })).toBe('invalid temperature');
    expect(buildWeatherNote({ date: '2026-03-01', humidity: 'wet' })).toBe('invalid humidity');
    expect(buildWeatherNote({ date: '', high: 20 })).toBe('bad or blank date');
    expect(buildWeatherNote(null)).toBe('bad or blank date');
    expect(buildWeatherNote({ date: '2026-03-01', high: 20, low: 20 })).toEqual({
      date: '2026-03-01',
      high: 20,
      low: 20,
    });
  });

  it('returns a result object and a plain validation answer', () => {
    const ok = buildWeatherNoteResult({ date: '2026-06-01', high: 25 });
    expect(ok).toEqual({
      ok: true,
      note: { date: '2026-06-01', high: 25 },
      error: null,
      reason: null,
    });
    const bad = buildWeatherNoteResult({ date: '2026-06-01', humidity: -1 });
    expect(bad).toEqual({
      ok: false,
      note: null,
      error: 'humidity out of range',
      reason: 'humidity out of range',
    });
    expect(validateWeatherNote({ date: '2026-06-01', high: 25 })).toBeNull();
    expect(validateWeatherNote({ date: '2026-06-01', low: 40, high: 10 })).toBe('low above high');
    expect(buildWeatherNote({ date: '2026-06-01', humidity: 100 })).toEqual({
      date: '2026-06-01',
      humidity: 100,
    });
    expect(buildWeatherNote({ date: '2026-06-01', humidity: 0 })).toEqual({
      date: '2026-06-01',
      humidity: 0,
    });
  });

  it('reads weather notes from object containers and numeric thresholds', () => {
    const notes = [
      { date: '2026-07-01', high: 32, low: 22 },
      { date: '2026-07-02', high: 25, low: -2 },
      { date: 'not-a-date', high: 99, low: -99 },
      { date: '2026-07-03', high: 31, low: 5 },
    ];
    expect(getExtremeWeatherDays({ weatherNotes: notes }, 30, 0)).toEqual([
      '2026-07-01',
      '2026-07-02',
      '2026-07-03',
    ]);
    expect(getExtremeWeatherDays({ notes }, { heatThreshold: '31', coldThreshold: 0 })).toEqual([
      '2026-07-01',
      '2026-07-02',
      '2026-07-03',
    ]);
    expect(getExtremeWeatherDays({ weather: notes }, { heat: 31, cold: -2 })).toEqual([
      '2026-07-01',
      '2026-07-02',
      '2026-07-03',
    ]);
    expect(getExtremeWeatherDays({ days: notes }, {})).toContain('2026-07-01');
    expect(getExtremeWeatherDays({ items: notes }, {})).toContain('2026-07-01');
    expect(getExtremeWeatherDays('bad input')).toEqual([]);
  });

  it('filters extreme days by a date range and accepts explicit extreme dates', () => {
    const notes = [
      { date: '2026-07-01', high: 34, low: 20 },
      { date: '2026-07-10', high: 35, low: 21 },
      { date: '2026-07-20', high: 36, low: 22 },
    ];
    expect(
      getExtremeWeatherDays(notes, { start: '2026-07-05', end: '2026-07-15' })
    ).toEqual(['2026-07-10']);
    expect(
      getExtremeWeatherDays(notes, { rangeStart: '2026-07-10', rangeEnd: '2026-07-10' })
    ).toEqual(['2026-07-10']);
    expect(
      getExtremeWeatherDays([], { extremeDays: ['2026-08-01', { dateIso: '2026-08-02' }, 'bad'] })
    ).toEqual(['2026-08-01', '2026-08-02']);
    expect(
      getExtremeWeatherDays(
        [],
        { extremeDates: ['2026-08-03'], dates: ['2026-08-04'] },
        { from: '2026-08-01', to: '2026-08-03' }
      )
    ).toEqual(['2026-08-03']);
  });

  it('lists detailed extreme day markers with heat, cold and both-day labels', () => {
    const notes = [
      { date: '2026-07-03', high: 32, low: 10 },
      { date: '2026-07-01', high: 35, low: 15 },
      { date: '2026-07-02', high: 20, low: -1 },
      { date: '2026-07-04', high: 36, low: -4 },
      { date: '2026-07-05', high: 20, low: 10 },
    ];
    const details = getExtremeWeatherDayDetails(notes, {
      heatThreshold: 30,
      coldThreshold: 0,
      extremeDays: ['2026-07-06'],
    });
    expect(details).toEqual([
      { date: '2026-07-01', kind: 'heat', label: 'Heat-stress day' },
      { date: '2026-07-02', kind: 'cold', label: 'Cold-snap day' },
      { date: '2026-07-03', kind: 'heat', label: 'Heat-stress day' },
      { date: '2026-07-04', kind: 'heat-and-cold', label: 'Extreme weather day' },
      { date: '2026-07-06', kind: 'heat', label: 'Extreme weather day' },
    ]);

    const ranged = getExtremeWeatherDayDetails(
      { weatherNotes: notes },
      { heat: 30, cold: 0, startDate: '2026-07-02', endDate: '2026-07-03' }
    );
    expect(ranged.map((day) => day.date)).toEqual(['2026-07-02', '2026-07-03']);
  });

  it('overlays weather flags and labels on dated points, skipping malformed points', () => {
    const notes = [
      { date: '2026-07-01', high: 35 },
      { date: '2026-07-02', low: -2 },
      { date: '2026-07-03', high: 20, low: 10 },
    ];
    const points = [
      { date: '2026-07-01', value: 1 },
      { dateIso: '2026-07-02', value: 2 },
      { day: '2026-07-03', value: 3 },
      { x: '2026-07-99', value: 4 },
      null,
      'bad',
    ];
    const out = overlayWeatherOnPoints(points, notes, { heatThreshold: 30, coldThreshold: 0 });
    expect(out).toHaveLength(4);
    expect(out[0]).toMatchObject({
      value: 1,
      extremeWeather: true,
      isExtremeWeather: true,
      weatherExtreme: true,
      extreme: true,
      extremeWeatherLabel: 'Heat-stress day',
      weatherLabel: 'Heat-stress day',
      weatherExtremeLabel: 'Heat-stress day',
      extremeLabel: 'Heat-stress day',
    });
    expect(out[1]).toMatchObject({ value: 2, extremeWeather: true, extremeWeatherLabel: 'Cold-snap day' });
    expect(out[2]).toMatchObject({ value: 3, extremeWeather: false, extremeWeatherLabel: '' });
    expect(out[3]).toMatchObject({ value: 4, extremeWeather: false });
  });

  it('overlays from an options object, explicit extreme days, or numeric thresholds', () => {
    const points = [
      { date: '2026-09-01', value: 1 },
      { date: '2026-09-02', value: 2 },
    ];
    const fromOpts = overlayWeatherOnPoints(points, {
      weatherNotes: [{ date: '2026-09-01', high: 31 }],
      heatThreshold: 30,
    });
    expect(fromOpts[0].extremeWeather).toBe(true);
    expect(fromOpts[1].extremeWeather).toBe(false);

    const fromExplicit = overlayWeatherOnPoints(points, { extremeDates: ['2026-09-02'] });
    expect(fromExplicit[1]).toMatchObject({
      extremeWeather: true,
      extremeWeatherLabel: 'Extreme weather day',
    });

    const fromNumeric = overlayWeatherOnPoints(points, 20, 0);
    expect(fromNumeric.every((p) => p.extremeWeather === false)).toBe(true);
    expect(overlayWeatherOnPoints(null, [{ date: '2026-09-01', high: 31 }])).toEqual([]);
  });

  it('answers whether one date is extreme and exposes the default export', () => {
    const notes = [{ date: '2026-07-01', high: 33 }];
    expect(isExtremeWeatherDate('2026-07-01', notes)).toBe(true);
    expect(isExtremeWeatherDate(' 2026-07-01 ', notes)).toBe(true);
    expect(isExtremeWeatherDate('2026-07-02', notes)).toBe(false);
    expect(isExtremeWeatherDate('bad', notes)).toBe(false);
    expect(weatherOverlayDefault.buildWeatherNote({ date: '2026-07-01' })).toEqual({
      date: '2026-07-01',
    });
    expect(weatherOverlayDefault.parseWeatherDate('2026-07-01')).toBe('2026-07-01');
  });
});
