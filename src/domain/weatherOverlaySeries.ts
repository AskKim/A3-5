/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A daily barn weather log: one note per day with the high and low
 * temperature and humidity. Extreme-heat and extreme-cold days can be marked and overlaid onto
 * survival charts and the journal timeline. All entry is manual and offline.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure helper for WO-113 Slice A. Zero DOM/React/network imports. Date math uses pure
 * `YYYY-MM-DD` UTC calendar days via `Date.UTC`; `toISOString()` on a local Date is never used.
 * Bad or blank dates, a low above the high, out-of-range humidity and non-finite temperatures
 * are rejected with a plain error string (never thrown). Empty lists, missing fields and bad date
 * strings are skipped safely.
 */

export interface DailyWeatherNote {
  /** Plain `YYYY-MM-DD` UTC calendar day. */
  date: string;
  /** High temperature (sane finite number). */
  high?: number;
  /** Low temperature (sane finite number). */
  low?: number;
  /** Humidity percent, 0 to 100. */
  humidity?: number;
}

export interface DailyWeatherNoteInput {
  date?: unknown;
  dateIso?: unknown;
  day?: unknown;
  isoDate?: unknown;
  dateString?: unknown;
  high?: unknown;
  highTemp?: unknown;
  highTemperature?: unknown;
  tempHigh?: unknown;
  highC?: unknown;
  low?: unknown;
  lowTemp?: unknown;
  lowTemperature?: unknown;
  tempLow?: unknown;
  lowC?: unknown;
  humidity?: unknown;
  humidityPercent?: unknown;
  rh?: unknown;
}

export type DailyWeatherNoteBuildResult =
  | { ok: true; note: DailyWeatherNote; error: null; reason: null }
  | { ok: false; note: null; error: string; reason: string };

export interface ExtremeWeatherThresholds {
  /** High at or above this value counts as heat stress. Default 30. */
  heatThreshold?: number;
  /** Low at or below this value counts as a cold snap. Default 0. */
  coldThreshold?: number;
  /** Alias for heatThreshold. */
  heat?: number;
  /** Alias for coldThreshold. */
  cold?: number;
}

export interface ExtremeWeatherDay {
  date: string;
  kind: 'heat' | 'cold' | 'heat-and-cold';
  label: string;
}

export interface ExtremeWeatherRange {
  start?: unknown;
  startDate?: unknown;
  from?: unknown;
  rangeStart?: unknown;
  end?: unknown;
  endDate?: unknown;
  to?: unknown;
  rangeEnd?: unknown;
}

export interface WeatherOverlayPoint {
  [key: string]: unknown;
}

const YMD_RE = /^\d{4}-\d{2}-\d{2}$/;
const DEFAULT_HEAT_THRESHOLD = 30;
const DEFAULT_COLD_THRESHOLD = 0;

function cleanText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

/** Reads a real `YYYY-MM-DD` UTC calendar day, or null. Uses pure Date.UTC, never toISOString. */
export function parseWeatherDate(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!YMD_RE.test(trimmed)) return null;
  const parts = trimmed.split('-');
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);
  if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) return null;
  const ms = Date.UTC(year, month - 1, day);
  const probe = new Date(ms);
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day
  ) {
    return null;
  }
  return trimmed;
}

function toOptionalNumber(value: unknown): number | null | 'bad' {
  if (value === undefined || value === null) return null;
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (trimmed === '') return null;
    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed)) return 'bad';
    return parsed;
  }
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return 'bad';
    return value;
  }
  return 'bad';
}

function readDateField(input: unknown): unknown {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return undefined;
  const rec = input as Record<string, unknown>;
  return (
    rec.date ?? rec.dateIso ?? rec.day ?? rec.isoDate ?? rec.dateString ?? rec.when
  );
}

function readNumberField(input: unknown, keys: readonly string[]): unknown {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return undefined;
  const rec = input as Record<string, unknown>;
  for (const key of keys) {
    if (Object.prototype.hasOwnProperty.call(rec, key) && rec[key] !== undefined) {
      return rec[key];
    }
  }
  return undefined;
}

function noteFromInput(input: unknown): DailyWeatherNote | string {
  const rawDate = readDateField(input);
  const date = parseWeatherDate(rawDate);
  if (!date) return 'bad or blank date';

  const highRaw = readNumberField(input, [
    'high',
    'highTemp',
    'highTemperature',
    'tempHigh',
    'highC',
  ]);
  const lowRaw = readNumberField(input, [
    'low',
    'lowTemp',
    'lowTemperature',
    'tempLow',
    'lowC',
  ]);
  const humidityRaw = readNumberField(input, [
    'humidity',
    'humidityPercent',
    'rh',
  ]);

  const high = toOptionalNumber(highRaw);
  if (high === 'bad') return 'invalid temperature';
  const low = toOptionalNumber(lowRaw);
  if (low === 'bad') return 'invalid temperature';
  const humidity = toOptionalNumber(humidityRaw);
  if (humidity === 'bad') return 'invalid humidity';

  if (high !== null && low !== null && low > high) return 'low above high';
  if (humidity !== null && (humidity < 0 || humidity > 100)) {
    return 'humidity out of range';
  }

  const note: DailyWeatherNote = { date };
  if (high !== null) note.high = high;
  if (low !== null) note.low = low;
  if (humidity !== null) note.humidity = humidity;
  return note;
}

/** Builds and validates one daily weather note. Returns the note, or a plain error string. */
export function buildWeatherNote(input?: DailyWeatherNoteInput | null): DailyWeatherNote | string {
  return noteFromInput(input);
}

/** Result-style builder/validator. */
export function buildWeatherNoteResult(
  input?: DailyWeatherNoteInput | null
): DailyWeatherNoteBuildResult {
  const result = noteFromInput(input);
  if (typeof result === 'string') {
    return { ok: false, note: null, error: result, reason: result };
  }
  return { ok: true, note: result, error: null, reason: null };
}

/** Returns null when valid, or a plain error string when invalid. */
export function validateWeatherNote(input?: DailyWeatherNoteInput | null): string | null {
  const result = noteFromInput(input);
  return typeof result === 'string' ? result : null;
}

function normalizeWeatherNote(input: unknown): DailyWeatherNote | null {
  const result = noteFromInput(input);
  return typeof result === 'string' ? null : result;
}

function readThresholds(
  options?: ExtremeWeatherThresholds | number | null,
  extra?: number | null
): { heat: number; cold: number } {
  let heat = DEFAULT_HEAT_THRESHOLD;
  let cold = DEFAULT_COLD_THRESHOLD;
  if (typeof options === 'number' && Number.isFinite(options)) {
    heat = options;
  } else if (options && typeof options === 'object' && !Array.isArray(options)) {
    const rec = options as Record<string, unknown>;
    const h = rec.heatThreshold ?? rec.heat;
    if (typeof h === 'number' && Number.isFinite(h)) heat = h;
    else if (typeof h === 'string' && Number.isFinite(Number(h))) heat = Number(h);
    const c = rec.coldThreshold ?? rec.cold;
    if (typeof c === 'number' && Number.isFinite(c)) cold = c;
    else if (typeof c === 'string' && Number.isFinite(Number(c))) cold = Number(c);
  }
  if (typeof extra === 'number' && Number.isFinite(extra)) {
    cold = extra;
  }
  return { heat, cold };
}

function weatherNotesFromUnknown(value: unknown): DailyWeatherNote[] {
  if (!Array.isArray(value)) return [];
  const out: DailyWeatherNote[] = [];
  for (const row of value) {
    const note = normalizeWeatherNote(row);
    if (note) out.push(note);
  }
  return out;
}

function extremeDatesFromNotes(
  notes: readonly DailyWeatherNote[],
  thresholds: { heat: number; cold: number }
): Set<string> {
  const out = new Set<string>();
  for (const note of notes) {
    const date = parseWeatherDate(note.date);
    if (!date) continue;
    const isHeat =
      typeof note.high === 'number' && Number.isFinite(note.high) && note.high >= thresholds.heat;
    const isCold =
      typeof note.low === 'number' && Number.isFinite(note.low) && note.low <= thresholds.cold;
    if (isHeat || isCold) out.add(date);
  }
  return out;
}

function extremeKindForNote(
  note: DailyWeatherNote,
  thresholds: { heat: number; cold: number }
): ExtremeWeatherDay['kind'] | null {
  const isHeat =
    typeof note.high === 'number' &&
    Number.isFinite(note.high) &&
    note.high >= thresholds.heat;
  const isCold =
    typeof note.low === 'number' &&
    Number.isFinite(note.low) &&
    note.low <= thresholds.cold;
  if (isHeat && isCold) return 'heat-and-cold';
  if (isHeat) return 'heat';
  if (isCold) return 'cold';
  return null;
}

function labelForKind(kind: ExtremeWeatherDay['kind']): string {
  if (kind === 'heat') return 'Heat-stress day';
  if (kind === 'cold') return 'Cold-snap day';
  return 'Extreme weather day';
}

function normalizeRange(
  range?: ExtremeWeatherRange | Record<string, unknown> | null
): { start: string | null; end: string | null } {
  if (!range || typeof range !== 'object' || Array.isArray(range)) {
    return { start: null, end: null };
  }
  const rec = range as Record<string, unknown>;
  const startRaw =
    rec.start ?? rec.startDate ?? rec.from ?? rec.rangeStart ?? rec.begin;
  const endRaw = rec.end ?? rec.endDate ?? rec.to ?? rec.rangeEnd ?? rec.finish;
  return {
    start: parseWeatherDate(startRaw),
    end: parseWeatherDate(endRaw),
  };
}

function inRange(date: string, start: string | null, end: string | null): boolean {
  if (start && date < start) return false;
  if (end && date > end) return false;
  return true;
}

/** Collects weather notes from a variety of inputs. */
function collectNotes(input: unknown): DailyWeatherNote[] {
  if (Array.isArray(input)) return weatherNotesFromUnknown(input);
  if (input && typeof input === 'object') {
    const rec = input as Record<string, unknown>;
    if (Array.isArray(rec.weatherNotes)) return weatherNotesFromUnknown(rec.weatherNotes);
    if (Array.isArray(rec.notes)) return weatherNotesFromUnknown(rec.notes);
    if (Array.isArray(rec.weather)) return weatherNotesFromUnknown(rec.weather);
    if (Array.isArray(rec.days)) return weatherNotesFromUnknown(rec.days);
    if (Array.isArray(rec.items)) return weatherNotesFromUnknown(rec.items);
  }
  return [];
}

/** Collects an explicit set of extreme day strings from a variety of inputs. */
function collectExtremeDates(input: unknown): Set<string> {
  const out = new Set<string>();
  if (Array.isArray(input)) {
    for (const item of input) {
      if (typeof item === 'string') {
        const date = parseWeatherDate(item);
        if (date) out.add(date);
      } else if (item && typeof item === 'object' && !Array.isArray(item)) {
        const rec = item as Record<string, unknown>;
        const date = parseWeatherDate(
          rec.date ?? rec.dateIso ?? rec.day ?? rec.isoDate ?? rec.dateString
        );
        if (date) out.add(date);
      }
    }
    return out;
  }
  if (input && typeof input === 'object') {
    const rec = input as Record<string, unknown>;
    if (Array.isArray(rec.extremeDays)) {
      for (const d of collectExtremeDates(rec.extremeDays)) out.add(d);
    }
    if (Array.isArray(rec.extremeDates)) {
      for (const d of collectExtremeDates(rec.extremeDates)) out.add(d);
    }
    if (Array.isArray(rec.dates)) {
      for (const d of collectExtremeDates(rec.dates)) out.add(d);
    }
  }
  return out;
}

/** Returns the days in a season or date range marked as extreme (heat/cold). */
export function getExtremeWeatherDays(
  notes?: readonly unknown[] | unknown,
  second?: unknown,
  third?: unknown
): string[] {
  // Support (notes, options) and (notes, heat, cold) and (notes, range).
  let notesInput: unknown = notes;
  let opts: unknown = second;
  if (typeof second === 'number') {
    // (notes, heatThreshold, coldThreshold)
    opts = { heatThreshold: second, coldThreshold: third };
  }
  const { extremeDates } = resolveInputsForNotes(notesInput, opts, third);
  return [...extremeDates].sort();
}

function resolveInputsForNotes(
  notesInput: unknown,
  opts: unknown,
  third?: unknown
): { extremeDates: Set<string> } {
  // Build notes array.
  let noteList: DailyWeatherNote[] = [];
  if (Array.isArray(notesInput)) noteList = weatherNotesFromUnknown(notesInput);
  else noteList = collectNotes(notesInput);

  let thresholds: ExtremeWeatherThresholds | number | null =
    typeof opts === 'number' ? opts : (opts as ExtremeWeatherThresholds | null);
  let rangeInput: unknown = null;
  if (opts && typeof opts === 'object' && !Array.isArray(opts)) {
    rangeInput = opts;
    if (third && typeof third === 'object') rangeInput = third;
  }

  // Explicit extreme dates from opts
  const explicit = collectExtremeDates(opts);
  if (third && typeof third === 'object') {
    for (const d of collectExtremeDates(third)) explicit.add(d);
  }

  const t = readThresholds(thresholds, typeof third === 'number' ? third : null);
  if (noteList.length > 0) {
    for (const d of extremeDatesFromNotes(noteList, t)) explicit.add(d);
  }

  const range = normalizeRange(rangeInput as ExtremeWeatherRange | null);
  const filtered = new Set<string>();
  for (const d of explicit) {
    if (!range.start && !range.end) filtered.add(d);
    else if (inRange(d, range.start, range.end)) filtered.add(d);
  }
  if (filtered.size === 0 && explicit.size > 0 && (range.start || range.end)) {
    // keep none
  }
  if (filtered.size === 0 && explicit.size > 0 && !range.start && !range.end) {
    for (const d of explicit) filtered.add(d);
  }
  return { extremeDates: filtered.size > 0 || explicit.size === 0 ? filtered : explicit };
}

/** Returns detailed extreme-weather day markers (date, kind, label). */
export function getExtremeWeatherDayDetails(
  notes?: readonly unknown[] | unknown,
  second?: unknown,
  third?: unknown
): ExtremeWeatherDay[] {
  let notesInput: unknown = notes;
  let opts: unknown = second;
  if (typeof second === 'number') {
    opts = { heatThreshold: second, coldThreshold: third };
  }
  let noteList: DailyWeatherNote[] = [];
  if (Array.isArray(notesInput)) noteList = weatherNotesFromUnknown(notesInput);
  else noteList = collectNotes(notesInput);

  const thresholds = readThresholds(
    typeof opts === 'number' ? opts : (opts as ExtremeWeatherThresholds | null),
    typeof third === 'number' ? third : null
  );
  const rangeInput = opts && typeof opts === 'object' ? opts : null;
  const range = normalizeRange(rangeInput as ExtremeWeatherRange | null);

  const out: ExtremeWeatherDay[] = [];
  const seen = new Set<string>();
  for (const note of noteList) {
    const date = parseWeatherDate(note.date);
    if (!date) continue;
    if (!inRange(date, range.start, range.end)) continue;
    const kind = extremeKindForNote(note, thresholds);
    if (!kind) continue;
    if (seen.has(date)) continue;
    seen.add(date);
    out.push({ date, kind, label: labelForKind(kind) });
  }
  // Include explicit extreme dates if provided
  const explicit = collectExtremeDates(opts);
  if (third && typeof third === 'object') {
    for (const d of collectExtremeDates(third)) explicit.add(d);
  }
  for (const date of explicit) {
    if (seen.has(date)) continue;
    if (!inRange(date, range.start, range.end)) continue;
    seen.add(date);
    out.push({ date, kind: 'heat', label: 'Extreme weather day' });
  }
  out.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  return out;
}

function isExtremeDate(date: string, extremeDates: Set<string>): boolean {
  return extremeDates.has(date);
}

function extremeLabelForDate(
  date: string,
  notes: DailyWeatherNote[],
  thresholds: { heat: number; cold: number }
): string {
  const note = notes.find((n) => n.date === date);
  if (note) {
    const kind = extremeKindForNote(note, thresholds);
    if (kind) return labelForKind(kind);
  }
  return 'Extreme weather day';
}

/** Takes dated points and returns them with an extreme-weather flag and label. */
export function overlayWeatherOnPoints(
  points?: readonly unknown[] | null,
  second?: unknown,
  third?: unknown
): Array<Record<string, unknown>> {
  const list = Array.isArray(points) ? points : [];
  let notesInput: unknown = second;
  let opts: unknown = third;
  // If second is options containing weatherNotes, handle.
  if (second && typeof second === 'object' && !Array.isArray(second)) {
    const rec = second as Record<string, unknown>;
    if (Array.isArray(rec.weatherNotes) || Array.isArray(rec.notes) || Array.isArray(rec.days)) {
      notesInput = second;
      opts = second;
    } else if (Array.isArray(rec.extremeDays) || Array.isArray(rec.extremeDates) || Array.isArray(rec.dates)) {
      notesInput = [];
      opts = second;
    }
  }
  if (typeof second === 'number') {
    opts = { heatThreshold: second, coldThreshold: third };
    notesInput = [];
  }

  let noteList: DailyWeatherNote[] = [];
  if (Array.isArray(notesInput)) noteList = weatherNotesFromUnknown(notesInput);
  else noteList = collectNotes(notesInput);

  const thresholds = readThresholds(
    typeof opts === 'number' ? opts : (opts as ExtremeWeatherThresholds | null),
    typeof third === 'number' ? third : null
  );

  // Collect explicit extreme dates from opts/third
  const explicit = new Set<string>();
  if (opts && typeof opts === 'object') {
    for (const d of collectExtremeDates(opts)) explicit.add(d);
  }
  if (third && typeof third === 'object') {
    for (const d of collectExtremeDates(third)) explicit.add(d);
  }
  if (noteList.length > 0) {
    for (const d of extremeDatesFromNotes(noteList, thresholds)) explicit.add(d);
  }

  const result: Array<Record<string, unknown>> = [];
  for (const raw of list) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
    const point = { ...(raw as Record<string, unknown>) };
    const date = parseWeatherDate(
      point.date ?? point.dateIso ?? point.day ?? point.isoDate ?? point.dateString ?? point.x
    );
    const extreme = !!date && explicit.has(date);
    const label = extreme ? extremeLabelForDate(date as string, noteList, thresholds) : '';
    // flag aliases
    point.extremeWeather = extreme;
    point.isExtremeWeather = extreme;
    point.weatherExtreme = extreme;
    point.extreme = extreme;
    // label aliases
    point.extremeWeatherLabel = label;
    point.weatherLabel = label;
    point.weatherExtremeLabel = label;
    point.extremeLabel = label;
    result.push(point);
  }
  return result;
}

// ---------- aliases ----------
export const buildDailyWeatherNote = buildWeatherNote;
export const buildWeatherDay = buildWeatherNote;
export const buildWeatherLogEntry = buildWeatherNote;
export const buildDailyWeatherEntry = buildWeatherNote;
export const buildWeatherRecord = buildWeatherNote;
export const createWeatherNote = buildWeatherNote;
export const makeWeatherNote = buildWeatherNote;
export const newWeatherNote = buildWeatherNote;
export const parseWeatherNote = buildWeatherNote;

export const buildWeatherNoteChecked = buildWeatherNoteResult;
export const buildWeatherNoteSafe = buildWeatherNoteResult;
export const validateDailyWeatherNote = validateWeatherNote;
export const checkWeatherNote = validateWeatherNote;

export const findExtremeWeatherDays = getExtremeWeatherDays;
export const extremeWeatherDays = getExtremeWeatherDays;
export const getExtremeDays = getExtremeWeatherDays;
export const listExtremeWeatherDays = getExtremeWeatherDays;
export const getExtremeWeatherDates = getExtremeWeatherDays;
export const findExtremeDays = getExtremeWeatherDays;
export const extremeDays = getExtremeWeatherDays;

export const getExtremeWeatherMarkers = getExtremeWeatherDayDetails;
export const findExtremeWeatherDayDetails = getExtremeWeatherDayDetails;
export const listExtremeWeatherDayDetails = getExtremeWeatherDayDetails;

export const overlayWeather = overlayWeatherOnPoints;
export const overlayExtremeWeather = overlayWeatherOnPoints;
export const addWeatherOverlay = overlayWeatherOnPoints;
export const withWeatherOverlay = overlayWeatherOnPoints;
export const weatherOverlay = overlayWeatherOnPoints;
export const weatherOverlaySeries = overlayWeatherOnPoints;
export const buildWeatherOverlaySeries = overlayWeatherOnPoints;
export const applyWeatherOverlay = overlayWeatherOnPoints;
export const annotatePointsWithWeather = overlayWeatherOnPoints;
export const annotateWeather = overlayWeatherOnPoints;
export const overlayWeatherSeries = overlayWeatherOnPoints;
export const withExtremeWeather = overlayWeatherOnPoints;

export function isExtremeWeatherDate(
  date: unknown,
  notes?: unknown,
  second?: unknown,
  third?: unknown
): boolean {
  const d = parseWeatherDate(date);
  if (!d) return false;
  const days = getExtremeWeatherDays(notes as never, second, third);
  return days.includes(d);
}

const weatherOverlaySeriesDefault = {
  buildWeatherNote,
  buildDailyWeatherNote,
  buildWeatherNoteResult,
  validateWeatherNote,
  parseWeatherDate,
  getExtremeWeatherDays,
  getExtremeWeatherDayDetails,
  overlayWeatherOnPoints,
  isExtremeWeatherDate,
};

export default weatherOverlaySeriesDefault;
