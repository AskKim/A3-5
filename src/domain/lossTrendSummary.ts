/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Groups exit and loss records by season, age group (kit / junior / senior),
 * and cage zone, with optional cause/loss tags, so recurring health patterns are visible.
 * Blank tags, ages or zones are grouped as "Unspecified"; nothing is guessed.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure helper (WO-90). Zero DOM/React imports. Deterministic grouping with pure YYYY-MM-DD UTC
 * date math. Accepts animal records or plain loss records.
 */

import { YMD_DATE, type Animal, type SpeciesProfile } from './models';
import { calendarMonthsBetweenIso } from './models/helpers/dates';
import { resolveMeteorologicalSeason } from '@askkim/pedigree-growth/growthAnalytics';

export const UNSPECIFIED_LOSS_TREND_LABEL = 'Unspecified';

export type LossTrendAgeGroup = 'Kit' | 'Junior' | 'Senior' | typeof UNSPECIFIED_LOSS_TREND_LABEL;

export interface LossTrendRecord {
  readonly id?: string;
  readonly tag?: string;
  readonly cause?: string;
  readonly deathCause?: string;
  readonly cullReason?: string;
  readonly exitReason?: string;
  readonly lossTag?: string;
  readonly lossCause?: string;
  readonly reason?: string;
  readonly dateIso?: string;
  readonly date?: string;
  readonly deceasedDateIso?: string;
  readonly cullDateIso?: string;
  readonly exitDateIso?: string;
  readonly soldDateIso?: string;
  readonly lossDateIso?: string;
  readonly birthDateIso?: string;
  readonly birthDate?: string;
  readonly status?: string;
  readonly culled?: boolean;
  readonly cageLocation?: string;
  readonly cageZone?: string;
  readonly zone?: string;
  readonly species?: string;
  readonly speciesProfile?: SpeciesProfile | null;
}

export interface LossTrendCount {
  readonly label: string;
  readonly count: number;
}

export interface LossTrendBucket {
  readonly season: string;
  readonly ageGroup: LossTrendAgeGroup;
  readonly cageZone: string;
  readonly tag: string;
  readonly count: number;
}

export interface LossTrendSummary {
  readonly totalCount: number;
  readonly buckets: readonly LossTrendBucket[];
  readonly byTag: readonly LossTrendCount[];
  readonly bySeason: readonly LossTrendCount[];
  readonly byAgeGroup: readonly LossTrendCount[];
  readonly byCageZone: readonly LossTrendCount[];
  readonly isEmpty: boolean;
}

type LossTrendInputRecord = LossTrendRecord | Animal;

interface LossTrendOptions {
  readonly speciesProfile?: SpeciesProfile | null;
  readonly speciesProfiles?: readonly SpeciesProfile[];
  readonly referenceDateIso?: string;
}

function trimmed(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function validYmd(raw: unknown): string {
  const value = trimmed(raw);
  if (!YMD_DATE.test(value)) return '';
  const ms = Date.parse(`${value}T00:00:00Z`);
  return Number.isFinite(ms) && new Date(ms).toISOString().slice(0, 10) === value ? value : '';
}

function resolveSpeciesProfile(
  record: LossTrendInputRecord,
  options: LossTrendOptions
): SpeciesProfile | null {
  const direct = (record as LossTrendRecord).speciesProfile;
  if (direct !== undefined) return direct ?? null;
  if (options.speciesProfile !== undefined) return options.speciesProfile ?? null;
  const species = trimmed((record as { species?: unknown }).species);
  const profiles = options.speciesProfiles;
  if (species && profiles && profiles.length > 0) {
    const found = profiles.find((profile) => profile.name.toLowerCase() === species.toLowerCase());
    if (found) return found;
  }
  return null;
}

export function normalizeLossTrendTag(value: unknown): string {
  const text = trimmed(value);
  return text || UNSPECIFIED_LOSS_TREND_LABEL;
}

export function lossTrendTagOf(record: LossTrendInputRecord): string {
  const candidates = [
    (record as LossTrendRecord).tag,
    (record as LossTrendRecord).cause,
    (record as LossTrendRecord).deathCause,
    (record as LossTrendRecord).cullReason,
    (record as LossTrendRecord).exitReason,
    (record as LossTrendRecord).lossTag,
    (record as LossTrendRecord).lossCause,
    (record as LossTrendRecord).reason,
    (record as Animal).deathCause,
    (record as Animal).cullReason,
  ];
  for (const candidate of candidates) {
    const text = trimmed(candidate);
    if (text) return text;
  }
  return UNSPECIFIED_LOSS_TREND_LABEL;
}

export function lossTrendDateOf(record: LossTrendInputRecord): string {
  const candidates = [
    (record as LossTrendRecord).dateIso,
    (record as LossTrendRecord).date,
    (record as LossTrendRecord).deceasedDateIso,
    (record as LossTrendRecord).cullDateIso,
    (record as LossTrendRecord).exitDateIso,
    (record as LossTrendRecord).soldDateIso,
    (record as LossTrendRecord).lossDateIso,
    (record as Animal).deceasedDateIso,
    (record as Animal).cullDateIso,
    (record as Animal).soldDateIso,
  ];
  for (const candidate of candidates) {
    const value = validYmd(candidate);
    if (value) return value;
  }
  return '';
}

export function lossTrendBirthDateOf(record: LossTrendInputRecord): string {
  const candidates = [
    (record as LossTrendRecord).birthDateIso,
    (record as LossTrendRecord).birthDate,
    (record as Animal).birthDateIso,
  ];
  for (const candidate of candidates) {
    const value = validYmd(candidate);
    if (value) return value;
  }
  return '';
}

export function lossTrendCageZoneOf(record: LossTrendInputRecord): string {
  const candidates = [
    (record as LossTrendRecord).cageZone,
    (record as LossTrendRecord).zone,
    (record as LossTrendRecord).cageLocation,
    (record as Animal).cageLocation,
  ];
  for (const candidate of candidates) {
    const text = trimmed(candidate);
    if (text) return text;
  }
  return UNSPECIFIED_LOSS_TREND_LABEL;
}

export function lossTrendSeasonOf(dateIso: string): string {
  const valid = validYmd(dateIso);
  if (!valid) return UNSPECIFIED_LOSS_TREND_LABEL;
  const season = resolveMeteorologicalSeason(valid);
  return season ? season.seasonKey : UNSPECIFIED_LOSS_TREND_LABEL;
}

export function lossTrendAgeGroupOf(
  record: LossTrendInputRecord,
  options: LossTrendOptions = {}
): LossTrendAgeGroup {
  const status = trimmed((record as { status?: unknown }).status);
  if (status === 'Kit') return 'Kit';
  if (status === 'Junior') return 'Junior';

  const birthDate = lossTrendBirthDateOf(record);
  const lossDate = lossTrendDateOf(record);
  if (!birthDate || !lossDate) {
    return UNSPECIFIED_LOSS_TREND_LABEL;
  }

  const profile = resolveSpeciesProfile(record, options);
  const months = calendarMonthsBetweenIso(birthDate, lossDate);
  if (months === null) return UNSPECIFIED_LOSS_TREND_LABEL;

  const juniorAgeMonths =
    profile && typeof profile.juniorAgeMonths === 'number' && profile.juniorAgeMonths > 0
      ? profile.juniorAgeMonths
      : 4;

  if (months < juniorAgeMonths) return 'Kit';

  // An animal past the junior age with a recorded adult/retired/sold/deceased/archived status
  // counts as senior. Without such a status we do not guess an age bracket.
  const adultStatuses = new Set(['Active', 'Retired', 'Archived', 'Sold', 'Deceased']);
  if (status && adultStatuses.has(status)) return 'Senior';
  if (!status) return 'Senior';

  return UNSPECIFIED_LOSS_TREND_LABEL;
}

function countBy(items: readonly string[]): LossTrendCount[] {
  const map = new Map<string, number>();
  for (const item of items) {
    map.set(item, (map.get(item) || 0) + 1);
  }
  return Array.from(map.entries())
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

function normalizeInput(
  input: unknown,
  rest: unknown[]
): { records: readonly LossTrendInputRecord[]; options: LossTrendOptions } {
  if (Array.isArray(input)) {
    const options: LossTrendOptions = {};
    if (rest[0] && typeof rest[0] === 'object' && !Array.isArray(rest[0])) {
      const candidate = rest[0] as { name?: string; juniorAgeMonths?: number };
      if ('juniorAgeMonths' in candidate || 'name' in candidate) {
        (options as { speciesProfile?: SpeciesProfile | null }).speciesProfile =
          rest[0] as SpeciesProfile;
      }
    }
    if (typeof rest[0] === 'string') {
      (options as { referenceDateIso?: string }).referenceDateIso = rest[0];
    }
    if (typeof rest[1] === 'string') {
      (options as { referenceDateIso?: string }).referenceDateIso = rest[1];
    }
    // Support (records, speciesProfile, referenceDateIso)
    if (rest[0] && typeof rest[0] === 'object' && !Array.isArray(rest[0]) && 'juniorAgeMonths' in (rest[0] as object)) {
      (options as { speciesProfile?: SpeciesProfile | null }).speciesProfile = rest[0] as SpeciesProfile;
    }
    if (typeof rest[1] === 'string') {
      (options as { referenceDateIso?: string }).referenceDateIso = rest[1];
    }
    return { records: input as readonly LossTrendInputRecord[], options };
  }

  if (input && typeof input === 'object') {
    const obj = input as {
      records?: unknown;
      animals?: unknown;
      speciesProfile?: SpeciesProfile | null;
      speciesProfiles?: readonly SpeciesProfile[];
      referenceDateIso?: string;
    };
    const records = Array.isArray(obj.records)
      ? obj.records
      : Array.isArray(obj.animals)
      ? obj.animals
      : [];
    return {
      records: records as readonly LossTrendInputRecord[],
      options: {
        speciesProfile: obj.speciesProfile,
        speciesProfiles: obj.speciesProfiles,
        referenceDateIso: obj.referenceDateIso,
      },
    };
  }

  return { records: [], options: {} };
}

export function buildLossTrendSummary(
  input: unknown,
  ...rest: unknown[]
): LossTrendSummary {
  const { records, options } = normalizeInput(input, rest);
  const safeRecords = Array.isArray(records) ? records : [];

  const bucketMap = new Map<string, LossTrendBucket>();
  const tags: string[] = [];
  const seasons: string[] = [];
  const ageGroups: string[] = [];
  const cageZones: string[] = [];
  const validRecords: LossTrendInputRecord[] = [];

  for (const record of safeRecords) {
    if (!record || typeof record !== 'object') continue;
    validRecords.push(record);
    const tag = lossTrendTagOf(record);
    const date = lossTrendDateOf(record);
    const season = lossTrendSeasonOf(date);
    const ageGroup = lossTrendAgeGroupOf(record, options);
    const cageZone = lossTrendCageZoneOf(record);

    tags.push(tag);
    seasons.push(season);
    ageGroups.push(ageGroup);
    cageZones.push(cageZone);

    const key = `${season}\u0001${ageGroup}\u0001${cageZone}\u0001${tag}`;
    const existing = bucketMap.get(key);
    if (existing) {
      bucketMap.set(key, { ...existing, count: existing.count + 1 });
    } else {
      bucketMap.set(key, { season, ageGroup, cageZone, tag, count: 1 });
    }
  }

  const buckets = Array.from(bucketMap.values()).sort((a, b) => {
    const seasonCmp = a.season.localeCompare(b.season);
    if (seasonCmp !== 0) return seasonCmp;
    const ageCmp = a.ageGroup.localeCompare(b.ageGroup);
    if (ageCmp !== 0) return ageCmp;
    const zoneCmp = a.cageZone.localeCompare(b.cageZone);
    if (zoneCmp !== 0) return zoneCmp;
    return a.tag.localeCompare(b.tag);
  });

  return {
    totalCount: validRecords.length,
    buckets,
    byTag: countBy(tags),
    bySeason: countBy(seasons),
    byAgeGroup: countBy(ageGroups),
    byCageZone: countBy(cageZones),
    isEmpty: validRecords.length === 0,
  };
}

export const summarizeLossTrends = buildLossTrendSummary;
export const summarizeLossTrend = buildLossTrendSummary;
