/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Pure domain helpers: IDs, dates, weights, species resolution, snapshots, and carrier traits.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure TypeScript domain helpers (zero DOM dependencies).
 */

import { ouncesFromGrams } from '@engine/primitives/weightUnits';
import { randomHexToken } from '@engine/primitives/randomToken';
import { localDateIsoFromDate } from '@engine/primitives/localDate';
import { isQuotaExceededError } from '@engine/storage/browserProbes';
import { SLUG_NON_ALNUM_PATTERN } from '../inputSanitization';
import {
  type AnimalStatus,
  type BiologicalSex,
  type BreedingStatus,
  type CareLogType,
  type ClearedCarrierProofType,
  type ClearedCarrierRecord,
  type CullKind,
  type TaskCategory,
  type TaskPriority,
  type WeightUnit,
  YMD_DATE,
  normalizeWeightUnit,
} from './primitives';
import {
  DEFAULT_CALENDAR_SYNC_SETTINGS,
  type SpeciesProfile,
  type WorkspaceSettings,
} from './settingsAndSpecies';
import type { Animal, CareLog, WorkspaceTask } from './herdRecords';
import type { WorkspaceSnapshot } from './ledgerAndModules';
import { PREDEFINED_SPECIES_PRESETS } from './speciesPresets';

export const ADAPTER_NOT_READY_MESSAGE = 'Workspace storage adapter is not ready.';

/** Builds a quick-added parent animal created during breeding entry. */
export function buildQuickParentAnimal(
  rawName: string,
  sex: 'Male' | 'Female',
  speciesName: string,
  ts: string
): Animal {
  return {
    ...createEmptyAnimal({
      id: generateUuid(),
      name: rawName.trim(),
      species: speciesName,
      sex,
      needsAttention: true,
      notes: 'Quick-added during breeding entry — review and complete record details.',
      _rev: 1,
      createdAt: ts,
      updatedAt: ts,
    }),
  };
}

/** The recent default (4 back, 3 ahead) and wider preset (12 back, 3 ahead). */
export function calendarDateWindowPreset(
  preset: 'recent' | 'wider',
  referenceIso: string = todayDateIso()
): { fromIso: string; toIso: string } {
  const monthsBack = preset === 'wider' ? 12 : 4;
  return {
    fromIso: shiftIsoDateByMonths(referenceIso, -monthsBack),
    toIso: shiftIsoDateByMonths(referenceIso, 3),
  };
}

/** Formats an ancestor for a printed pedigree sheet label. */
export function formatAncestorLabel(animal: Animal | null | undefined, roleFallback: string): string {
  if (!animal) return `${roleFallback} (Unknown)`;
  return animal.tattoo ? `${animal.name} (${animal.tattoo})` : animal.name;
}

export const ANIMAL_STATUSES: AnimalStatus[] = [
  'Kit',
  'Active',
  'Junior',
  'Retired',
  'Archived',
  'Sold',
  'Deceased',
];

/** All breeding statuses, in workflow order. */
export const BREEDING_STATUSES: BreedingStatus[] = [
  'Planned',
  'Bred',
  'Palpated Positive',
  'Born',
  'Weaned',
  'Missed',
];

/** All task categories. */
export const TASK_CATEGORIES: TaskCategory[] = [
  'Care',
  'Palpation',
  'Nestbox',
  'Birth Check',
  'Weaning',
  'Rebreed',
  'Health',
  'Show Prep',
  'Other',
];

/** Task priorities, highest first. */
export const TASK_PRIORITIES: TaskPriority[] = ['High', 'Normal', 'Low'];

/** All care log types. */
export const CARE_LOG_TYPES: CareLogType[] = [
  'Weight Check',
  'Show / Leg',
  'Palpation',
  'Ultrasound',
  'Health / Vet',
  'Health Score / BCS',
  'Grooming & Hoof',
  'Journal Note',
];

/** Sanctioning bodies offered on a show record. */
export const SHOW_SANCTIONS: string[] = [
  'ARBA',
  'ADGA / AGS',
  '4-H / FFA',
  'Specialty Club',
  'County / State Fair',
  'Other',
];

/**
 * Generates an RFC-4122 v4 UUID using pure JS fallback if `crypto.randomUUID` is unavailable.
 */
export function generateUuid(): string {
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }
  // The fallback is the CSPRNG token helper rather than `Math.random`: a record id is the value a
  // merge resolves a conflict by, so it must not be predictable from the id beside it.
  const hex = randomHexToken(16);
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-a${hex.slice(
    17,
    20
  )}-${hex.slice(20, 32)}`;
}

let coreClockSkewMs = 0;

/**
 * Sets the active device clock-skew offset (serverMs - localDeviceMs) so pure domain
 * timestamps (`nowEpochMs`, `nowIsoUtc`, `todayDateIso`) automatically compensate for
 * drifted or rewound device clocks without introducing upward `storage/` imports.
 */
export function setCoreClockSkewMs(skewMs: number | null | undefined): void {
  coreClockSkewMs =
    typeof skewMs === 'number' && Number.isFinite(skewMs) ? Math.round(skewMs) : 0;
}

/** Returns the recorded clock-skew offset in milliseconds. */
export function getCoreClockSkewMs(): number {
  return coreClockSkewMs;
}


/**
 * Returns the current UTC epoch milliseconds adjusted for any recorded server clock skew.
 */
export function nowEpochMs(): number {
  return Date.now() + coreClockSkewMs;
}

/**
 * Returns the current UTC timestamp in ISO-8601 format (`YYYY-MM-DDTHH:mm:ss.sssZ`),
 * adjusted for any recorded server clock skew.
 */
export function nowIsoUtc(): string {
  return new Date(nowEpochMs()).toISOString();
}

/**
 * Coerces the `_rev` / `createdAt` / `updatedAt` stamps every persisted record carries: a finite
 * non-negative revision is floored, and a missing timestamp falls back to `fallbackIso`. Spread
 * the result into a normalized record instead of copying these three lines into each normaliser.
 */
export function normalizeRecordStamps(
  obj: Record<string, unknown>,
  fallbackIso: string
): { _rev?: number; createdAt: string; updatedAt: string } {
  const rev = obj._rev;
  return {
    ...(typeof rev === 'number' && Number.isFinite(rev) && rev >= 0 ? { _rev: Math.floor(rev) } : {}),
    createdAt: typeof obj.createdAt === 'string' && obj.createdAt ? obj.createdAt : fallbackIso,
    updatedAt: typeof obj.updatedAt === 'string' && obj.updatedAt ? obj.updatedAt : fallbackIso,
  };
}

/**
 * Returns today's local calendar date as `YYYY-MM-DD` using the clock-skew-adjusted time.
 */
/**
 * Formats a `Date` as `YYYY-MM-DD` in UTC, shared by the two functions that answer from a UTC date.
 * The local-time `todayDateIso` below is deliberately not one of them: it asks for the keeper's own
 * calendar day, and reading its getters in UTC would answer yesterday before the UTC midnight.
 */
function utcDateIsoFromDate(dt: Date): string {
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Local calendar date of an ISO timestamp ('' when unreadable). */
export function localDateOfTimestamp(iso: string | undefined): string {
  if (!iso) return '';
  const dt = new Date(iso);
  return Number.isNaN(dt.getTime()) ? iso.slice(0, 10) : localDateIsoFromDate(dt);
}

export function todayDateIso(): string {
  return localDateIsoFromDate(new Date(nowEpochMs()));
}

/**
 * Returns the local calendar date (`YYYY-MM-DD`) of an ISO instant in the device's zone,
 * using the same local-date route as `todayDateIso()`.
 */
export function localDayIso(instantIso: string): string {
  return localDateIsoFromDate(new Date(instantIso));
}

/** The latest care date allowed: the keeper's own device day, or the adjusted today when later. */
export function recordDateUpperBoundIso(): string {
  const adjustedTodayIso = todayDateIso();
  const deviceTodayIso = localDateIsoFromDate(new Date());
  return deviceTodayIso > adjustedTodayIso ? deviceTodayIso : adjustedTodayIso;
}

/**
 * A care log or Bench entry cannot predate the animal or happen after today. Returns the plain
 * sentence to show beside the action, or null when the date is fine. Blank or malformed dates
 * fall back to today, matching the Bench plan's own date fallback. A date the keeper picked on
 * their own device calendar is never ahead of today from where they stand.
 */
export function recordDateRefusalMessage(
  recordDateIso: string | undefined,
  birthDateIso: string,
  todayIso?: string
): string | null {
  const boundTodayIso = todayIso ?? recordDateUpperBoundIso();
  const safeRecordDateIso = recordDateIso ?? '';
  const record = isValidYmdIso(safeRecordDateIso) ? safeRecordDateIso : boundTodayIso;
  if (isValidYmdIso(birthDateIso) && record < birthDateIso) {
    return `That date is before this animal's birth date of ${birthDateIso}. Pick a later date.`;
  }
  if (record > boundTodayIso) {
    return 'That date is after today. Pick today or earlier.';
  }
  return null;
}

/** The refusal sentence for a kindling dated before its dam or sire was born, or `null` when possible. */
/** Plain sentences for saved dates before a birth date; the rows stay as written. */
export function collectPreBirthDateWarnings(
  snapshot: Pick<WorkspaceSnapshot, 'animals' | 'breedings' | 'careLogs'>
): string[] {
  const out: string[] = [];
  const animals = snapshot.animals || [];
  const birth = (id?: string) => animals.find((a) => a.id === id)?.birthDateIso;
  const addDateOrderIssue = (label: string, early?: string, late?: string) => {
    if (early && late && early < late) out.push(`${label}${early} before birth ${late}.`);
  };
  for (const l of snapshot.careLogs || []) addDateOrderIssue('', l.dateIso, birth(l.animalId));
  for (const b of snapshot.breedings || [])
    for (const id of [b.damId, b.sireId]) addDateOrderIssue('Kindling ', b.actualBirthDateIso, birth(id));
  for (const a of animals) {
    for (const id of [a.damId, a.sireId])
      addDateOrderIssue(`${a.name || a.id} `, a.birthDateIso, birth(id));
    for (const [kind, date] of [
      ['deceased', a.deceasedDateIso],
      ['sold', a.soldDateIso],
      ['cull', a.cullDateIso],
      ['weaned', a.weanedDateIso],
    ] as const)
      addDateOrderIssue(`${a.name || a.id} ${kind} date `, date, a.birthDateIso);
  }
  return out;
}

export function kindlingBeforeParentBirthMessage(
  kindlingDateIso: string,
  animals: readonly { id: string; name?: string; birthDateIso?: string }[],
  breeding: { damId?: string; sireId?: string; damName?: string; sireName?: string }
): string | null {
  const kindling = kindlingDateIso.slice(0, 10);
  if (!isValidYmdIso(kindling)) return null;
  const late: string[] = [];
  for (const role of ['Dam', 'Sire'] as const) {
    const id = role === 'Dam' ? breeding.damId : breeding.sireId;
    const stored = role === 'Dam' ? breeding.damName : breeding.sireName;
    const a = animals.find((x) => x.id === id);
    const born = ((a && a.birthDateIso) || '').slice(0, 10);
    if (!isValidYmdIso(born) || kindling >= born) continue;
    const name = (stored || (a && a.name) || '').trim();
    late.push(`${role}${name ? ` ${name}` : ''} (born ${born})`);
  }
  return late.length
    ? `Kindling ${kindlingDateIso} before its ${late.join(' and ')}. Pick a later date.`
    : null;
}

/**
 * Adds a signed integer number of calendar days to an ISO `YYYY-MM-DD` date string.
 *
 * Returns `''` for a base date it cannot read and for an offset that is not a finite number: a
 * non-finite offset used to reach `Date.UTC(..., NaN)` and answer the literal `NaN-NaN-NaN`, which
 * callers stored as a real due date (IMP-588). The empty answer is what every caller already drops.
 */

export function addDaysIso(baseDateIso: string, daysOffset: number): string {
  // An impossible base date (2026-02-31) is refused, never rolled into March;
  // an offset that lands outside the representable calendar is refused too.
  if (!isValidYmdIso(baseDateIso)) return '';
  if (!Number.isFinite(daysOffset)) return '';
  const parts = baseDateIso.trim().split('-').map(Number);
  const utc = Date.UTC(parts[0], parts[1] - 1, parts[2] + Math.round(daysOffset));
  if (!Number.isFinite(utc)) return '';
  const result = utcDateIsoFromDate(new Date(utc));
  return isValidYmdIso(result) ? result : '';
}

/**
 * Parses a strict `YYYY-MM-DD` calendar date as UTC-midnight epoch milliseconds.
 *
 * Surrounding whitespace is ignored (the input shape the two analytics copies already accepted);
 * anything that is not one real calendar date — a wrong shape, a padded month, `2025-02-29` —
 * returns `null` instead of `NaN`, so callers can drop the record rather than compare against a
 * bogus timestamp. One copy lives here because growth analytics, pedigree analytics and the report
 * generators all already import this module; the three local copies had drifted (the report one
 * skipped `.trim()`).
 */
export function parseIsoUtcMs(iso: string | undefined): number | null {
  if (!iso) return null;
  const trimmed = iso.trim();
  if (!YMD_DATE.test(trimmed)) return null;
  const [yStr, mStr, dStr] = trimmed.split('-');
  const year = Number(yStr);
  const month = Number(mStr);
  const day = Number(dStr);
  const ms = Date.UTC(year, month - 1, day);
  const dt = new Date(ms);
  if (dt.getUTCFullYear() !== year || dt.getUTCMonth() !== month - 1 || dt.getUTCDate() !== day) {
    return null;
  }
  return Number.isFinite(ms) ? ms : null;
}

/**
 * Pure calendar day difference (`targetIso - baseIso`) using `Date.UTC` (zero DST/timezone drift).
 */
export function diffCalendarDaysIso(baseIso: string, targetIso: string): number | null {
  const base = parseIsoUtcMs(baseIso);
  const target = parseIsoUtcMs(targetIso);
  if (base === null || target === null) return null;
  return Math.round((target - base) / 86_400_000);
}

/** Splits a strict, real `YYYY-MM-DD` calendar day into `[year, month, day]`; else `null`. */
export function parseIsoDateParts(dateIso: string): [number, number, number] | null {
  if (!YMD_DATE.test(dateIso) || parseIsoUtcMs(dateIso) === null) return null;
  return dateIso.split('-').map(Number) as [number, number, number];
}

/** Moves an ISO calendar day by whole months, clamping the day to the target month. */
function shiftIsoDateByMonths(dateIso: string, months: number): string {
  const parts = parseIsoDateParts(dateIso);
  if (!parts) return '';
  const target = parts[0] * 12 + (parts[1] - 1) + months;
  const year = Math.floor(target / 12);
  const month = ((target % 12) + 12) % 12;
  const day = Math.min(parts[2], new Date(Date.UTC(year, month + 1, 0)).getUTCDate());
  return `${String(year).padStart(4, '0')}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}


/** Per-kind record counts for one species, used by the species dashboard and count helpers. */
export type SpeciesRecordBreakdown = {
  animals: number;
  breedings: number;
  chores: number;
  photos: number;
  cages: number;
  careLogs: number;
  shows: number;
  feedBatches: number;
  feedAllocations: number;
  ledgerEntries: number;
  processingLogs: number;
  youthProjectBooks: number;
  clientContacts: number;
  waitlistEntries: number;
  animalReservations: number;
  woolHarvests: number;
  mileageLogs: number;
  journalEntries: number;
  judgeClubs: number;
  judgeAssignments: number;
  judgeExpenses: number;
  total: number;
};

export type SpeciesRecordBreakdownMode = 'all' | 'testing' | 'non-testing';

function sumBreakdownCounts(counts: Omit<SpeciesRecordBreakdown, 'total'>): number {
  return Object.values(counts).reduce((sum, count) => sum + count, 0);
}

function buildSpeciesRecordBreakdowns(
  snapshot: WorkspaceSnapshot,
  speciesName: string
): { all: SpeciesRecordBreakdown; testing: SpeciesRecordBreakdown } {
  const sampleManagedIds = collectSampleManagedAnimalIds(snapshot.animals);
  const seedAnimalIds = new Set(
    snapshot.animals
      .filter((a) => isSameSpecies(a.species, speciesName) && sampleManagedIds.has(a.id))
      .map((a) => a.id)
  );
  const seedBreedingIds = new Set(
    snapshot.breedings
      .filter((b) => isSameSpecies(b.species, speciesName) && isSampleTestingId(b.id))
      .map((b) => b.id)
  );
  const seedFeedBatchIds = new Set(
    (snapshot.feedBatches ?? [])
      .filter((f) => isSameSpecies(f.species, speciesName) && isSampleTestingId(f.id))
      .map((f) => f.id)
  );
  const ofSpecies = (items?: readonly { species?: string }[]) =>
    (items ?? []).filter((item) => isSameSpecies(item.species, speciesName)).length;
  const ofTesting = (items?: readonly { id?: string; species?: string }[]) =>
    (items ?? []).filter(
      (item) => isSameSpecies(item.species, speciesName) && isSampleTestingId(item.id)
    ).length;

  const source = snapshot as unknown as Record<
    string,
    readonly { id?: string; species?: string }[] | undefined
  >;
  const allKeys = [
    'animals',
    'breedings',
    'chores',
    'photos',
    'cages',
    'careLogs',
    'shows',
    'feedBatches',
    'feedAllocations',
    'ledgerEntries',
    'processingLogs',
    'youthProjectBooks',
    'clientContacts',
    'waitlistEntries',
    'animalReservations',
    'woolHarvests',
    'mileageLogs',
    'journalEntries',
    'judgeClubs',
    'judgeAssignments',
    'judgeExpenses',
  ] as const;
  const allCounts = {} as Omit<SpeciesRecordBreakdown, 'total'>;
  for (const key of allKeys) {
    const field = key === 'chores' ? 'tasks' : key === 'photos' ? 'animalPhotos' : key;
    allCounts[key] = ofSpecies(source[field]);
  }

  const testingCounts = {
    // Only the sample animals the purge will actually remove: an animal the keeper has saved is
    // theirs, so it is not counted here and the "Remove N sample records" number stays true.
    animals: seedAnimalIds.size,
    breedings: seedBreedingIds.size,
    chores: snapshot.tasks.filter(
      (t) =>
        isSameSpecies(t.species, speciesName) &&
        (isSampleTestingId(t.id) ||
          seedAnimalIds.has(t.linkedAnimalId) ||
          seedBreedingIds.has(t.linkedBreedingId))
    ).length,
    photos: (snapshot.animalPhotos ?? []).filter(
      (p) =>
        isSameSpecies(p.species, speciesName) &&
        (isSampleTestingId(p.id) || seedAnimalIds.has(p.animalId))
    ).length,
    careLogs: (snapshot.careLogs ?? []).filter(
      (l) =>
        isSameSpecies(l.species, speciesName) &&
        (isSampleTestingId(l.id) || seedAnimalIds.has(l.animalId))
    ).length,
    feedBatches: seedFeedBatchIds.size,
    feedAllocations: (snapshot.feedAllocations ?? []).filter(
      (fa) =>
        isSameSpecies(fa.species, speciesName) &&
        (isSampleTestingId(fa.id) || seedFeedBatchIds.has(fa.feedBatchId))
    ).length,
  } as unknown as Omit<SpeciesRecordBreakdown, 'total'>;

  for (const key of [
    'cages',
    'shows',
    'ledgerEntries',
    'processingLogs',
    'youthProjectBooks',
    'clientContacts',
    'waitlistEntries',
    'animalReservations',
    'woolHarvests',
    'mileageLogs',
    'journalEntries',
    'judgeClubs',
    'judgeAssignments',
    'judgeExpenses',
  ] as const) {
    (testingCounts as Record<string, number>)[key] = ofTesting(source[key]);
  }

  return {
    all: { ...allCounts, total: sumBreakdownCounts(allCounts) },
    testing: { ...testingCounts, total: sumBreakdownCounts(testingCounts) },
  };
}

/**
 * Breaks down the records of one species by plain-word kind, for `all`, `testing` (sample) or
 * `non-testing` (keeper / imported) records. Non-testing counts are strictly complementary to the
 * sample counts, so the parts always add up to the total.
 */
export function countSpeciesRecordBreakdown(
  snapshot: WorkspaceSnapshot,
  speciesName: string,
  mode: SpeciesRecordBreakdownMode = 'all'
): SpeciesRecordBreakdown {
  const { all, testing } = buildSpeciesRecordBreakdowns(snapshot, speciesName);
  if (mode === 'all') return all;
  if (mode === 'testing') return testing;
  const nonTestingCounts = Object.fromEntries(
    (Object.keys(testing) as (keyof SpeciesRecordBreakdown)[])
      .filter((key) => key !== 'total')
      .map((key) => [key, Math.max(0, (all[key] as number) - (testing[key] as number))])
  ) as unknown as Omit<SpeciesRecordBreakdown, 'total'>;
  return { ...nonTestingCounts, total: sumBreakdownCounts(nonTestingCounts) };
}

/**
 * Counts how many seeded sample/testing records currently exist for `speciesName`
 * (including any photos, care logs, or chores attached to seeded animals/breedings).
 */
export function countSpeciesTestingRecords(
  snapshot: WorkspaceSnapshot,
  speciesName: string
): number {
  return countSpeciesRecordBreakdown(snapshot, speciesName, 'testing').total;
}

/**
 * Counts the sample animals for `speciesName` (edited ones included) — the animal part of
 * `countSpeciesTestingRecords`, so a sentence can say how many records are animals.
 */
export function countSpeciesTestingAnimals(
  snapshot: WorkspaceSnapshot,
  speciesName: string
): number {
  const sampleManagedIds = collectSampleManagedAnimalIds(snapshot.animals);
  return snapshot.animals.filter(
    (a) => isSameSpecies(a.species, speciesName) && sampleManagedIds.has(a.id)
  ).length;
}

/**
 * Counts all records scoped to `speciesName`.
 */
export function countAllSpeciesRecords(
  snapshot: WorkspaceSnapshot,
  speciesName: string
): number {
  return countSpeciesRecordBreakdown(snapshot, speciesName, 'all').total;
}

/**
 * Counts non-testing (real / imported / user-entered) records scoped to `speciesName`,
 * strictly complementary to `countSpeciesTestingRecords`.
 */
export function countSpeciesNonTestingRecords(
  snapshot: WorkspaceSnapshot,
  speciesName: string
): number {
  return countSpeciesRecordBreakdown(snapshot, speciesName, 'non-testing').total;
}

/**
 * Converts epoch milliseconds (from legacy v3/v4 JSON backups) to `YYYY-MM-DD`.
 */
export function millisToDateIso(millis: number): string {
  if (!millis || millis <= 0) return '';
  const dt = new Date(millis);
  if (Number.isNaN(dt.getTime())) return '';
  return utcDateIsoFromDate(dt);
}

/**
 * Normalizes species-specific sex strings (`Buck`, `Doe`, `Ram`, `Ewe`, `Boar`, `Sow`,
 * `Bull`, `Cow`, `Hob`, `Jill`, `Macho`, `Hembra`) into canonical `BiologicalSex`.
 */
export function normalizeBiologicalSex(rawSex: string): BiologicalSex {
  const s = (rawSex || '').trim().toLowerCase();
  if (
    [
      'male',
      'm',
      'buck',
      'ram',
      'boar',
      'bull',
      'hob',
      'macho',
      'sire',
      'stallion',
      'tom',
      'stud',
    ].includes(s)
  ) {
    return 'Male';
  }
  if (
    [
      'female',
      'f',
      'doe',
      'ewe',
      'sow',
      'cow',
      'jill',
      'hembra',
      'dam',
      'mare',
      'queen',
      'bitch',
    ].includes(s)
  ) {
    return 'Female';
  }
  return 'Unknown';
}

/**
 * Joins a breed and variety with one dash so they never read as a single breed (for example
 * `Californian — Red`). When either side is empty the separator is dropped, so a blank breed and
 * variety print nothing and a blank breed never leaves a stray dot in a Herd row.
 */
export function formatBreedVariety(
  breed?: string | null,
  variety?: string | null
): string {
  const cleanBreed = (breed ?? '').trim();
  const cleanVariety = (variety ?? '').trim();
  if (cleanBreed && cleanVariety) return `${cleanBreed} — ${cleanVariety}`;
  return cleanBreed || cleanVariety;
}

/**
 * Returns the species-appropriate sex label (`Buck` / `Doe`, `Ram` / `Ewe`, etc.).
 */
export function formatSexForSpecies(sex: BiologicalSex, speciesProfile?: SpeciesProfile): string {
  if (sex === 'Male') return speciesProfile?.maleLabel || 'Male';
  if (sex === 'Female') return speciesProfile?.femaleLabel || 'Female';
  return 'Unknown';
}

/**
 * Returns a species-appropriate breeding status label (e.g., `"Kindled"` for Rabbit, `"Kidded"` for Goat).
 */
export function formatBreedingStatusForSpecies(
  status: BreedingStatus,
  speciesProfile?: SpeciesProfile
): string {
  if (status !== 'Born') return status;
  const event = (speciesProfile?.birthEventLabel || 'Birth').toLowerCase();
  if (event === 'kindling') return 'Kindled';
  if (event === 'kidding') return 'Kidded';
  if (event === 'lambing') return 'Lambed';
  if (event === 'farrowing') return 'Farrowed';
  if (event === 'calving') return 'Calved';
  if (event === 'unpacking') return 'Unpacked';
  if (event === 'whelping') return 'Whelped';
  if (event === 'queening') return 'Queened';
  return 'Born';
}

/**
 * Case-insensitive species equality check used across all screens to guarantee strict species isolation.
 */
export function isSameSpecies(a: string | undefined, b: string | undefined): boolean {
  return (a || '').trim().toLowerCase() === (b || '').trim().toLowerCase();
}

/**
 * Returns true when an animal is archived (out of active herd tasks while kept for pedigree history).
 */
export function isAnimalArchived(
  animal: Partial<Pick<Animal, 'archived' | 'status'>> | undefined | null
): boolean {
  if (!animal) return false;
  if (
    animal.status === 'Archived' ||
    animal.status === 'Deceased' ||
    animal.status === 'Sold'
  ) {
    return true;
  }
  return Boolean(animal.archived);
}

/**
 * Formats a stored animal count with the Active/Archived split the Herd screen shows, so a restore
 * sentence never names the total row count as if it were the Active herd.
 */
export function formatAnimalCountsByHerd(
  animals: ReadonlyArray<Partial<Pick<Animal, 'archived' | 'status'>>>
): string {
  const archived = animals.filter((animal) => isAnimalArchived(animal)).length;
  const active = animals.length - archived;
  return `${animals.length} animal${animals.length === 1 ? '' : 's'} (${active} active, ${archived} archived)`;
}

/**
 * The short mark a chore shows beside a linked animal's name: `Sold` or `Archived` once the
 * animal has left the herd, and `''` while it is still active. Deleted-animal markers read
 * `Archived` because the stub keeps that status.
 */
export function linkedAnimalStatusLabel(
  animal: Partial<Pick<Animal, 'archived' | 'status'>> | undefined | null
): '' | 'Sold' | 'Archived' {
  if (!animal) return '';
  if (animal.status === 'Sold') return 'Sold';
  return isAnimalArchived(animal) ? 'Archived' : '';
}

/**
 * True for the marker that a delete leaves in place of an animal (DEF-DEL-INUSE). The record is gone;
 * the row stays so the pedigrees, breedings and offspring above and below it still read. A marker is
 * never treated as an incomplete record: no ARBA blocker and no missing-field warning.
 */
export function isDeletedAnimalStub(
  animal: Partial<Pick<Animal, 'deletedAtIso'>> | undefined | null
): boolean {
  return Boolean(animal?.deletedAtIso);
}

/**
 * Which cull a flagged animal carries. An older flagged record with no kind is a soft cull: the
 * copy that wrote it read "Cull / Breeding Removal", and a sale is the reversible reading.
 */
export function normalizeCullKind(raw?: string | null): CullKind {
  return (raw || '').trim().toLowerCase() === 'hard' ? 'Hard' : 'Soft';
}

/**
 * The cull an animal is marked for, or `null` when it is not flagged. The kind survives archiving,
 * so a finished hard cull still reads as a hard cull on its profile.
 */
export function getCullKind(
  animal: Partial<Pick<Animal, 'culled' | 'cullKind'>> | undefined | null
): CullKind | null {
  if (!animal?.culled) return null;
  return normalizeCullKind(animal.cullKind);
}

/**
 * Returns true while a culled animal is still in the working herd and waiting to leave it — a soft
 * cull waits to be sold, a hard cull waits to be finished. An archived animal is no longer pending.
 */
export function isAnimalCullPending(
  animal: Partial<Pick<Animal, 'culled' | 'cullKind' | 'archived' | 'status'>> | undefined | null
): boolean {
  if (!animal?.culled) return false;
  return !isAnimalArchived(animal);
}

/**
 * The one rule for "in the herd": the record has not been archived, sold or marked deceased.
 * A retired animal is still in the herd until its owner archives it. A cull flag alone never removes an animal, because a soft cull is still breeding stock
 * until it is sold and a hard cull is still there until it is finished. Every count and every
 * breeding list reads this; `isAnimalActive` is narrower on purpose and is only the Herd screen's
 * Active tab, which must not overlap the Cull tab beside it.
 */
export function isAnimalInHerd(
  animal: Partial<Pick<Animal, 'archived' | 'status'>> | undefined | null
): boolean {
  return !isAnimalArchived(animal);
}

/**
 * Returns true when an animal is considered active: in the working herd, not archived, sold,
 * deceased, or waiting on a cull. A retired animal is active until it is archived.
 */
export function isAnimalActive(
  animal:
    | Partial<Pick<Animal, 'archived' | 'status' | 'culled' | 'cullKind'>>
    | undefined
    | null
): boolean {
  if (!animal) return false;
  return !isAnimalArchived(animal) && !isAnimalCullPending(animal);
}

/**
 * Whether an archived record may come back to the herd. A finished sale can, because the record is
 * the animal's own history and a buyer may return it; a finished hard cull cannot, because the
 * animal was terminated and must never re-enter breeding stock.
 */
export function canRestoreToHerd(
  animal: Partial<Pick<Animal, 'culled' | 'cullKind'>> | undefined | null
): boolean {
  return getCullKind(animal) !== 'Hard';
}

/**
 * Returns true when an animal may be offered as a parent. Only a retired animal is out of breeding,
 * and only an archived one is out of the herd: a cull flag alone keeps the animal in the breeding
 * pool until the cull is actually done, because many breeders keep using an animal they have
 * flagged for sale. A per-user setting for whether cull-flagged animals are offered may come later.
 */
export function isAnimalAvailableForBreeding(
  animal:
    | Partial<Pick<Animal, 'archived' | 'status' | 'culled' | 'cullKind'>>
    | undefined
    | null
): boolean {
  if (!animal) return false;
  if (animal.status === 'Retired') return false;
  return !isAnimalArchived(animal);
}

/**
 * The pedigree subject a route opens on when no selection is stored: the first live animal in herd
 * order, and the first animal only when every animal is archived.
 *
 * One selector for both callers — the screen's `subject` and the store's COI map — so the drawn tree
 * and the Wright COI figure can never describe two different animals.
 */
export function selectDefaultPedigreeSubjectId(animals: readonly Animal[]): string | null {
  if (animals.length === 0) return null;
  const firstLive = animals.find((animal) => !isAnimalArchived(animal));
  return (firstLive ?? animals[0]).id;
}

/**
 * Returns true when an animal is actively listed For Sale and eligible for public showcase export
 * (excludes Sold, Deceased, Archived records and pedigree-only Reference stubs).
 */
export function isAnimalAvailableForSale(
  animal:
    | Partial<Pick<Animal, 'forSale' | 'archived' | 'status' | 'ownershipType'>>
    | undefined
    | null
): boolean {
  if (!animal || !animal.forSale) return false;
  if (
    animal.status === 'Sold' ||
    animal.status === 'Deceased' ||
    animal.status === 'Archived' ||
    animal.archived
  ) {
    return false;
  }
  if (animal.ownershipType === 'Reference') return false;
  return true;
}

/**
 * Normalizes imported or legacy livestock status strings and boolean flags into canonical `AnimalStatus`.
 */
export function normalizeAnimalStatus(
  rawStatus?: string,
  archivedFlag?: unknown,
  activeFlag?: unknown
): AnimalStatus {
  const s = (rawStatus || '').trim().toLowerCase();
  if (s) {
    if (/\b(?:dead|deceased|died|culled|cull|butchered|harvested|euthanized|lost)\b/.test(s)) {
      return 'Deceased';
    }
    if (/\b(?:sold|sale|transferred|marketed)\b/.test(s)) {
      return 'Sold';
    }
    // Only the explicit retired word is a Retired status. Reference, ancestor, pedigree,
    // historical and external describe where a record came from, not a keeper's status choice.
    if (/\bretired\b/.test(s)) {
      return 'Retired';
    }
    if (/\b(?:archived|inactive|not active|non-active|gone|pet)\b/.test(s)) {
      return 'Archived';
    }
    if (/\b(?:junior|weanling|nursing|jr)\b/.test(s)) {
      return 'Junior';
    }
    // `Kit` was never recognized here, so every kit read back from the database fell through to the
    // `Active` default and the Kits chip counted zero.
    if (/\bkit\b/.test(s)) {
      return 'Kit';
    }
    if (s === 'active') {
      return 'Active';
    }
  }

  if (archivedFlag === true || /^(?:1|true|yes|y)$/i.test(String(archivedFlag ?? '').trim())) {
    return 'Archived';
  }
  if (activeFlag === false || /^(?:0|false|no|n)$/i.test(String(activeFlag ?? '').trim())) {
    return 'Archived';
  }
  return 'Active';
}

/**
 * Pluralizes singular offspring/species labels cleanly (e.g., Puppy -> Puppies, Kit -> Kits, Calf -> Calves).
 */
export function pluralizeSpeciesLabel(label: string): string {
  const clean = (label || 'Baby').trim();
  if (!clean) return 'Babies';
  const lower = clean.toLowerCase();
  if (lower.endsWith('s') || lower.endsWith('x') || lower.endsWith('ch') || lower.endsWith('sh')) {
    return `${clean}es`;
  }
  if (lower.endsWith('calf')) {
    return `${clean.slice(0, -1)}ves`;
  }
  if (lower.endsWith('y') && !/[aeiou]y$/i.test(clean)) {
    return `${clean.slice(0, -1)}ies`;
  }
  return `${clean}s`;
}

/**
 * Prepends an optional species default prefix to a new animal name unless it already starts with it.
 * Honors delimiter-terminated prefixes such as `OR-` or `CC:` without inserting an unwanted space.
 */
export function applyAnimalNamePrefix(name: string, prefix?: string): string {
  const cleanName = (name || '').trim();
  const cleanPrefix = (prefix || '').trim();
  if (!cleanPrefix || !cleanName) return cleanName;
  if (cleanName.toLowerCase().startsWith(cleanPrefix.toLowerCase())) {
    return cleanName;
  }
  const endsWithPunct = /[-_:/#']$/.test(cleanPrefix);
  return endsWithPunct ? `${cleanPrefix}${cleanName}` : `${cleanPrefix} ${cleanName}`;
}

/**
 * Strips an optional species default prefix from an animal name for external calendar display.
 * Falls back to the original trimmed name if stripping would leave an empty string.
 */
export function stripAnimalNamePrefix(name: string, prefix?: string): string {
  const cleanName = (name || '').trim();
  const cleanPrefix = (prefix || '').trim();
  if (!cleanPrefix || !cleanName) return cleanName;
  if (!cleanName.toLowerCase().startsWith(cleanPrefix.toLowerCase())) {
    return cleanName;
  }
  const stripped = cleanName
    .slice(cleanPrefix.length)
    .replace(/^[\s\-_:/#']+/, '')
    .trim();
  return stripped || cleanName;
}

/** Alias of `applyAnimalNamePrefix`, kept for older callers. */
/**
 * Resolves the effective display/input weight unit for a given species, honoring any
 * per-species override before falling back to the workspace-wide default `settings.preferredUnit`.
 */
export function resolveSpeciesWeightUnit(
  speciesOrProfile: Pick<SpeciesProfile, 'preferredUnit'> | string | undefined,
  settings: Pick<WorkspaceSettings, 'preferredUnit'>,
  configuredProfiles?: SpeciesProfile[]
): WeightUnit {
  const workspaceFallback = normalizeWeightUnit(settings.preferredUnit, 'lbs_oz');
  if (!speciesOrProfile) return workspaceFallback;
  if (typeof speciesOrProfile === 'string') {
    const match = configuredProfiles?.find((sp) => isSameSpecies(sp.name, speciesOrProfile));
    return match?.preferredUnit ? normalizeWeightUnit(match.preferredUnit, workspaceFallback) : workspaceFallback;
  }
  return speciesOrProfile.preferredUnit
    ? normalizeWeightUnit(speciesOrProfile.preferredUnit, workspaceFallback)
    : workspaceFallback;
}

/**
 * Returns species-appropriate UI labels and placeholders for the `tattoo` identifier field
 * without altering the underlying `animal.tattoo` schema key.
 */
export function getSpeciesIdentifierLabels(speciesName?: string): {
  fieldLabel: string;
  shortLabel: string;
  placeholder: string;
} {
  const key = (speciesName || '').trim().toLowerCase();
  if (key === 'dog' || key === 'cat') {
    return {
      fieldLabel: 'ID',
      shortLabel: 'ID',
      placeholder: 'Microchip, tattoo, or collar tag',
    };
  }
  if (
    key === 'cattle' ||
    key === 'goat' ||
    key === 'sheep' ||
    key === 'swine / pig' ||
    key === 'alpaca'
  ) {
    return {
      fieldLabel: 'ID',
      shortLabel: 'ID',
      placeholder: 'Ear tag, tattoo, or notch',
    };
  }
  if (key === 'rabbit') {
    return {
      fieldLabel: 'Ear Number',
      shortLabel: 'Ear Number',
      placeholder: 'Ear Number, e.g. NZR-301',
    };
  }
  return {
    fieldLabel: 'ID',
    shortLabel: 'ID',
    placeholder: 'Tag, tattoo, microchip, or other ID',
  };
}

/**
 * Weight in grams of the most recent dated weigh-in for one animal, or 0 when none remains.
 */
export function latestWeighInWeightGrams(
  logs: readonly CareLog[],
  animalId: string,
  options: { includeLog?: CareLog; excludeLogId?: string } = {}
): number {
  const candidates = options.includeLog ? [...logs, options.includeLog] : logs;
  let latest: CareLog | null = null;
  for (const log of candidates) {
    if (log.animalId !== animalId || !Number.isFinite(log.weightGrams) || log.weightGrams <= 0) continue;
    if (options.excludeLogId && log.id === options.excludeLogId) continue;
    if (options.includeLog && log !== options.includeLog && log.id === options.includeLog.id) continue;
    if (!latest || (log.dateIso || '') >= (latest.dateIso || '')) latest = log;
  }
  return latest ? latest.weightGrams : 0;
}

/**
 * Formats weight in `lbs_oz`, decimal `lbs`, `kg`, or `grams`.
 */
export function formatWeight(weightGrams: number, unit: WeightUnit): string {
  if (!weightGrams || !Number.isFinite(weightGrams) || weightGrams <= 0) return 'Unweighed';
  if (unit === 'grams') {
    return `${Math.round(weightGrams).toLocaleString('en-US')} g`;
  }
  if (unit === 'kg') {
    return `${(weightGrams / 1000).toFixed(2)} kg`;
  }
  const totalOunces = ouncesFromGrams(weightGrams);
  if (unit === 'lbs') {
    return `${(totalOunces / 16).toFixed(1)} lbs`;
  }
  const lbs = Math.floor(totalOunces / 16);
  const oz = Math.round(totalOunces - lbs * 16);
  const normLbs = oz === 16 ? lbs + 1 : lbs;
  const normOz = oz === 16 ? 0 : oz;
  if (unit === 'lbs_oz_hash') {
    return `${normLbs}#${normOz}`;
  }
  return `${normLbs} lb ${normOz} oz`;
}

/**
 * Formats weight in traditional ARBA `lbs.oz` dot notation (e.g., `10.04` for 10 lb 4 oz).
 */
export function formatWeightArbaLbsOzDot(weightGrams: number): string {
  if (!weightGrams || !Number.isFinite(weightGrams) || weightGrams <= 0) {
    return 'Unweighed';
  }
  const totalOunces = ouncesFromGrams(weightGrams);
  const rawLbs = Math.floor(totalOunces / 16);
  const rawOz = Math.round(totalOunces - rawLbs * 16);
  const lbs = rawOz === 16 ? rawLbs + 1 : rawLbs;
  const oz = rawOz === 16 ? 0 : rawOz;
  return `${lbs}.${String(oz).padStart(2, '0')}`;
}

/**
 * Formats pedigree weights using either standard unit display or ARBA `lbs.oz` dot notation.
 */
export function formatPedigreeWeight(
  weightGrams: number,
  unit: WeightUnit,
  useArbaLbsOzDot = false
): string {
  if (!weightGrams || !Number.isFinite(weightGrams) || weightGrams <= 0) {
    return 'Unweighed';
  }
  return useArbaLbsOzDot ? formatWeightArbaLbsOzDot(weightGrams) : formatWeight(weightGrams, unit);
}

/**
 * Formats an ISO `YYYY-MM-DD` date into a readable label (`Nov 14, 2026`).
 */
export function formatReadableDate(dateIso: string): string {
  if (!dateIso) return 'Unset';
  const parts = dateIso.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateIso;
  const dt = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  if (
    dt.getUTCFullYear() !== parts[0] ||
    dt.getUTCMonth() !== parts[1] - 1 ||
    dt.getUTCDate() !== parts[2]
  ) {
    return dateIso;
  }
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

/**
 * Formats a stored ISO value for display without moving a calendar date across midnight.
 *
 * A strict `YYYY-MM-DD` is a calendar date, not an instant: it is rendered with `timeZone: 'UTC'`,
 * so `2026-02-03` reads as Feb 3 in every timezone instead of sliding to Feb 2 west of UTC. A
 * fuller ISO timestamp is a real instant and still renders in the device's zone. Empty or
 * unparseable values render as `''`.
 */
export function formatIsoDateForDisplay(
  value: string | null | undefined,
  timeZone?: string
): string {
  const calendarMs = parseIsoUtcMs(value ?? undefined);
  if (calendarMs !== null) {
    return new Date(calendarMs).toLocaleDateString('en-US', { timeZone: 'UTC' });
  }
  const trimmed = value?.trim() ?? '';
  if (!trimmed) return '';
  // A date-shaped value that failed the calendar check (e.g. `2026-02-30`) must not fall through
  // to `Date.parse`, which would roll it forward into March.
  if (YMD_DATE.test(trimmed)) return '';
  const instantMs = Date.parse(trimmed);
  return Number.isFinite(instantMs)
    ? new Date(instantMs).toLocaleDateString('en-US', timeZone ? { timeZone } : undefined)
    : '';
}

export function resolveSpeciesProfile(
  speciesName: string,
  configured: SpeciesProfile[]
): SpeciesProfile {
  const clean = (speciesName || 'Rabbit').trim() || 'Rabbit';
  const found = configured.find((sp) => isSameSpecies(sp.name, clean));
  if (found) return found;

  const preset = PREDEFINED_SPECIES_PRESETS.find((p) => isSameSpecies(p.name, clean));
  const ts = nowIsoUtc();
  if (preset) {
    return { ...preset, createdAt: ts, updatedAt: ts };
  }

  return {
    id: `species-${clean.toLowerCase().replace(SLUG_NON_ALNUM_PATTERN, '-')}`,
    name: clean,
    gestationDays: 30,
    rebreedDaysAfterBirth: 30,
    weanDaysAfterBirth: 42,
    birthEventLabel: 'Birth',
    maleLabel: 'Male',
    femaleLabel: 'Female',
    offspringLabel: 'Offspring',
    recordStillbornOffspring: false,
    exampleBreeds: [],
    milestones: [
      {
        label: 'Prepare Birthing Area',
        relativeTo: 'BEFORE_BIRTH',
        daysOffset: 3,
        category: 'Nestbox',
        priority: 'High',
      },
    ],
    createdAt: ts,
    updatedAt: ts,
  };
}

/**
 * Returns `true` when an animal record is flagged as needing follow-up attention
 * (for example, quick-added as an outside or unlisted parent during breeding).
 */
export function doesAnimalNeedAttention(animal: Animal | null | undefined): boolean {
  return Boolean(animal?.needsAttention);
}

/**
 * The age at which a newborn stops being a Kit and becomes a Junior, in months.
 *
 * ARBA show classes set the line by age: a rabbit is a Junior under 6 months (6–8 months is
 * Intermediate, 8 months and over is Senior), and a cavy is a Junior from birth to 4 months.
 * Source: ARBA show rules and the ARBA glossary of rabbit and cavy terms (arba.net), read
 * 2026-12-12. A breed or variety can move an animal up on weight, so a profile may set its own
 * figure; the default is 6 months for a rabbit and 4 for a cavy.
 */
export function juniorAgeMonthsForSpecies(
  profile?: Pick<SpeciesProfile, 'name' | 'juniorAgeMonths'> | null
): number {
  if (profile?.juniorAgeMonths && profile.juniorAgeMonths > 0) return profile.juniorAgeMonths;
  return /cavy|guinea/i.test(profile?.name ?? '') ? 4 : 6;
}

/** Promotes every `Kit` past its species' junior age to `Junior`, and writes why on the record. */
export function promoteAgedKits(
  animals: Animal[],
  profiles: SpeciesProfile[],
  referenceDateIso: string = todayDateIso()
): { animals: Animal[]; promoted: string[] } {
  const byName = new Map(profiles.map((p) => [p.name.trim().toLowerCase(), p]));
  const promoted: string[] = [];
  const next = animals.map((animal) => {
    if (animal.status !== 'Kit') return animal;
    const profile = byName.get((animal.species || '').trim().toLowerCase());
    if (!profile || resolveAgeStatus(animal.birthDateIso, profile, referenceDateIso) !== 'Junior') {
      return animal;
    }
    promoted.push(animal.name);
    const line = `[${referenceDateIso}] Became Junior automatically (past the ${juniorAgeMonthsForSpecies(profile)}-month junior age).`;
    const notes = (animal.notes || '').trim();
    return { ...animal, status: 'Junior' as const, notes: notes ? `${notes}\n${line}` : line };
  });
  return { animals: promoted.length > 0 ? next : animals, promoted };
}

/**
 * The status a newborn carries today: `Kit` until it reaches the species' junior age, then
 * `Junior`. Returns null when the birth date is missing or not a date.
 */
export function resolveAgeStatus(
  birthDateIso: string | undefined,
  profile?: Pick<SpeciesProfile, 'name' | 'juniorAgeMonths'> | null,
  referenceDateIso: string = todayDateIso()
): 'Kit' | 'Junior' | null {
  if (!birthDateIso) return null;
  const birthMs = Date.parse(`${birthDateIso}T00:00:00Z`);
  const refMs = Date.parse(`${referenceDateIso}T00:00:00Z`);
  if (!Number.isFinite(birthMs) || !Number.isFinite(refMs) || refMs < birthMs) return null;
  const months = (refMs - birthMs) / (86_400_000 * 30.4375);
  return months < juniorAgeMonthsForSpecies(profile) ? 'Kit' : 'Junior';
}

/**
 * Classifies whether an animal is a non-adult (juvenile/pre-maturity) based on `status === 'Junior'`
 * or age against `speciesProfile.maturityDays` (falling back to `weanDaysAfterBirth * 2`).
 */
export function isAnimalNonAdult(
  animal: Pick<Animal, 'status' | 'birthDateIso'>,
  speciesProfile?: Pick<SpeciesProfile, 'maturityDays' | 'weanDaysAfterBirth'>,
  referenceDateIso: string = todayDateIso()
): boolean {
  if (animal.status === 'Junior' || animal.status === 'Kit') return true;
  if (!animal.birthDateIso || !referenceDateIso) return false;
  const birthMs = Date.parse(`${animal.birthDateIso}T00:00:00Z`);
  const refMs = Date.parse(`${referenceDateIso}T00:00:00Z`);
  if (!Number.isFinite(birthMs) || !Number.isFinite(refMs) || refMs < birthMs) return false;
  const ageDays = Math.floor((refMs - birthMs) / 86_400_000);
  const cutoff =
    speciesProfile?.maturityDays && speciesProfile.maturityDays > 0
      ? speciesProfile.maturityDays
      : Math.max(28, (speciesProfile?.weanDaysAfterBirth || 42) * 2);
  return ageDays < cutoff;
}

/** JSON backup schema version written by current exports. */
export const CURRENT_BACKUP_SCHEMA_VERSION = 6;
/** Keeper sentence for a database newer than this copy; no codes and no schema numbers. */
export const NEWER_DATABASE_RELOAD_SENTENCE =
  'This app is behind the database on this device, so saving is stopped until you reload.';
/** Envelope `version` every backup writer stamps — the container format revision, not the schema. */
export const BACKUP_ENVELOPE_FORMAT_VERSION = 5;
/** Schema build tag stored in backups and checked by the upgrade gate. */
export const APP_SCHEMA_BUILD_TAG = `pedigree-v${CURRENT_BACKUP_SCHEMA_VERSION}`;

/**
 * The schema stamp a backup, archive or database carries, or `null` when it carries none.
 *
 * One owner for a comparison every restore surface needs: a file written by a newer build parses
 * cleanly, and the next save writes this build's field list back over the fields it never knew about.
 * `legacyVersionField` is for pre-envelope backups, where `version` held the schema number; the
 * current `pedigree-backup` envelope reuses `version` for its container format, so there it must
 * never be read as a schema.
 */
export function readDeclaredSchemaVersion(
  record: unknown,
  options?: { legacyVersionField?: boolean }
): number | null {
  if (!record || typeof record !== 'object' || Array.isArray(record)) return null;
  const raw = record as Record<string, unknown>;
  const declared = raw._schemaVersion ?? (options?.legacyVersionField ? raw.version : undefined);
  if (declared === undefined || declared === null || declared === '') return null;
  const parsed = Number(declared);
  return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed) : null;
}

/**
 * Refuses a stamp from a newer build by name, while the file or database is still intact.
 * `current` is the reader's own ceiling: backup files compare against
 * `CURRENT_BACKUP_SCHEMA_VERSION`, while the SQLite database has its own, higher number.
 */
export function assertSchemaNotFromFuture(
  declared: number | null,
  surface: string,
  current: number = CURRENT_BACKUP_SCHEMA_VERSION
): void {
  if (declared === null || declared <= current) return;
  throw new Error(
    `This ${surface} was written by a newer version of the app (schema v${declared}; this build reads up to v${current}). Update the app first — loading it here would discard the newer fields.`
  );
}

/**
 * The oldest backup schema these readers can still transform. Below it there is no upgrade path
 * (Kim's decision of 2026-12-14), so such a file is refused whole instead of read with guessed
 * fields: a v1 or v2 payload predates the record shapes these readers know.
 */
const OLDEST_READABLE_BACKUP_SCHEMA_VERSION = 3;

/**
 * Refuses a backup older than `oldest` in one sentence that names the reason. The future guard
 * above protects a newer build's fields; this one protects a keeper's old ones, which would
 * otherwise be replaced by defaults and land as real data.
 */
export function assertSchemaNotFromBefore(
  declared: number | null,
  surface: string,
  oldest: number = OLDEST_READABLE_BACKUP_SCHEMA_VERSION
): void {
  if (declared === null || declared >= oldest) return;
  throw new Error(
    `This ${surface} was written by an older version of the app (schema v${declared}; this build reads v${oldest} and up), and there is no upgrade path from it, so nothing was imported — its fields would have been guessed or dropped.`
  );
}

/** Minimal settings used when storage cannot be read. */
export function buildEmptyFallbackSettings(): WorkspaceSettings {
  const ts = nowIsoUtc();
  return {
    id: 'workspace_settings',
    workspaceName: 'My Workspace',
    breederName: '',
    preferredUnit: 'lbs_oz',
    currencyCode: 'USD',
    defaultSpecies: 'Rabbit',
    pinnedLandingSpecies: '',
    // Five is the default depth for a new workspace; the screen floor is three
    // (`MIN_DRAWN_PEDIGREE_GENERATIONS` in `usePedigreeScreenBindings.tsx`).
    defaultGenerations: 5,
    // A new workspace follows the phone's own light/dark setting (dark when it cannot be read,
    // e.g. in tests): opening dark on a light-mode phone is the worst starting point outdoors.
    themeMode:
      typeof globalThis.matchMedia === 'function' &&
      globalThis.matchMedia('(prefers-color-scheme: light)').matches
        ? 'light'
        : 'dark',
    imageOptimizationPreset: 'balanced',
    workspaceNameOnboarded: false,
    ignoredTaskIds: [],
    dismissedTaskGroupKeys: {},
    dismissedMemoAlertSignatures: {},
    allSpeciesMemoText: '',
    speciesHubBlockOrder: {},
    includePhotoOnPedigree: false,
    calendarSync: { ...DEFAULT_CALENDAR_SYNC_SETTINGS },
    calendarImport: {
      speciesCodes: {},
      identifierField: 'name',
      pairOrder: 'either',
      titlesHaveNoSpeciesCode: false,
      defaultSpeciesName: '',
    },
    autoOffloadRetiredToOpfs: false,
    updatedAt: ts,
  };
}

/** Empty snapshot with fallback settings and the preset species only. */
/**
 * Builds an animal record with every defaulted field filled in, so a caller that only knows the
 * identifying facts (id, name, species, sex) does not paste the same twenty-line literal. Anything a
 * caller needs differently — status, archived, needsAttention, notes, timestamps — is an override, and
 * overrides win in the order they are spread.
 */
export function createEmptyAnimal(
  overrides: Partial<Animal> & Pick<Animal, 'id' | 'name' | 'species' | 'sex'>
): Animal {
  return {
    tattoo: '',
    breed: '',
    variety: '',
    status: 'Active',
    birthDateIso: '',
    weightGrams: 0,
    genotype: [],
    genotypeRaw: '',
    registrationNumber: '',
    grandChampionNumber: '',
    legsCount: 0,
    cageLocation: '',
    breederName: '',
    ownerName: '',
    sireId: '',
    damId: '',
    notes: '',
    createdAt: '',
    updatedAt: '',
    ...overrides,
  };
}

export function buildEmptyShellSnapshot(): WorkspaceSnapshot {
  const ts = nowIsoUtc();
  return {
    settings: buildEmptyFallbackSettings(),
    speciesProfiles: PREDEFINED_SPECIES_PRESETS.map((p, idx) => ({
      ...p,
      sortOrder: idx,
      createdAt: ts,
      updatedAt: ts,
    })),
    animals: [],
    animalPhotos: [],
    cages: [],
    breedings: [],
    tasks: [],
    careLogs: [],
    shows: [],
    feedBatches: [],
    feedAllocations: [],
    ledgerEntries: [],
    processingLogs: [],
    youthProjectBooks: [],
    clientContacts: [],
    waitlistEntries: [],
    animalReservations: [],
    woolHarvests: [],
    mileageLogs: [],
    journalEntries: [],
    judgeClubs: [],
    judgeAssignments: [],
    judgeExpenses: [],
  };
}

/**
 * Returns true if an entity ID belongs to built-in sample/testing seed data (`seed-...`).
 */
export function isSampleTestingId(id: string | undefined | null): boolean {
  return Boolean(id && id.startsWith('seed-'));
}

/**
 * True while a built-in sample animal is still exactly as seeded (not yet edited).
 *
 * Sample rows are seeded with `createdAt === updatedAt`; every owner write moves `updatedAt`.
 * This only detects that an edit happened (for counts and warnings) — it never ends the sample
 * claim: sample animals are always sample animals, edited or not.
 */
export function isSampleRecordAnimal(animal: {
  id: string;
  createdAt?: string;
  updatedAt?: string;
}): boolean {
  if (!isSampleTestingId(animal.id)) return false;
  const updated = (animal.updatedAt ?? '').trim();
  if (!updated) return true;
  return updated === (animal.createdAt ?? '').trim();
}

/**
 * Ids of sample-managed animals that sample cleanup removes and sample counts include: every
 * built-in sample animal — edited or not, because editing does not convert a sample animal into
 * the keeper's — plus every descendant of one, at any depth. No animal with a sample parent is
 * left unflagged, and editing a sample parent never unflags its descendants.
 */
export function collectSampleManagedAnimalIds(
  animals: readonly Pick<Animal, 'id' | 'sireId' | 'damId' | 'createdAt' | 'updatedAt'>[]
): Set<string> {
  const ids = new Set(animals.filter((a) => isSampleTestingId(a.id)).map((a) => a.id));
  let size = 0;
  while (ids.size !== size) {
    size = ids.size;
    for (const a of animals) {
      if (ids.has(a.sireId) || ids.has(a.damId)) ids.add(a.id);
    }
  }
  return ids;
}

/**
 * How many sample animals of `speciesName` the keeper has edited, so a removal prompt can warn
 * that edited sample animals are removed too: `createdAt` no longer equals `updatedAt`.
 */
/**
 * The literal name onboarding stores when the owner leaves the workspace name blank. It is a prompt,
 * not a name, so a document never prints it as one.
 */
const PLACEHOLDER_WORKSPACE_NAME = 'my workspace';

/** A trimmed person or workspace name, with the onboarding placeholder treated as unset. */
export function cleanWorkspacePersonName(value?: string | null): string {
  const trimmed = (value ?? '').trim();
  return trimmed.toLowerCase() === PLACEHOLDER_WORKSPACE_NAME ? '' : trimmed;
}

/** The one sentence removal prompts use for edited sample animals going with the sample set. */
export function editedSampleAnimalsSentence(count: number): string {
  return count > 0
    ? ` Including ${count} edited sample animal${count === 1 ? '' : 's'} — editing doesn't make a sample animal yours.`
    : '';
}

export function countEditedSampleAnimals(
  snapshot: WorkspaceSnapshot,
  speciesName?: string
): number {
  return snapshot.animals.filter(
    (a) =>
      (!speciesName || isSameSpecies(a.species, speciesName)) &&
      isSampleTestingId(a.id) &&
      !isSampleRecordAnimal(a)
  ).length;
}

/**
 * Cleans and case-insensitively deduplicates a list of genetic carrier trait strings
 * while preserving the user's original capitalization on the first occurrence.
 */
export function normalizeCarrierTraitList(raw: unknown): string[] {
  if (!Array.isArray(raw)) {
    if (typeof raw === 'string' && raw.trim()) {
      raw = raw.split(/[;,]+/);
    } else {
      return [];
    }
  }
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of raw as unknown[]) {
    if (typeof item !== 'string') continue;
    const clean = item.replace(/\s+/g, ' ').trim();
    if (!clean) continue;
    const lower = clean.toLowerCase();
    if (seen.has(lower)) continue;
    seen.add(lower);
    result.push(clean);
  }
  return result;
}

function normalizeCarrierProofTypePure(raw: unknown): ClearedCarrierProofType {
  if (
    raw === 'test_bred' ||
    raw === 'dna_tested' ||
    raw === 'homozygous_locus' ||
    raw === 'breeder_verified'
  ) {
    return raw;
  }
  return 'test_bred';
}

/**
 * Normalizes and case-insensitively deduplicates `clearedCarrierOf` proof records.
 */
function normalizeClearedCarrierList(raw: unknown): ClearedCarrierRecord[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: ClearedCarrierRecord[] = [];
  for (const entry of raw) {
    let trait = '';
    let proofType: ClearedCarrierProofType = 'breeder_verified';
    let testBreedingCount: number | undefined;
    let note: string | undefined;
    let recordedAt: string | undefined;

    if (typeof entry === 'string') {
      trait = entry.replace(/\s+/g, ' ').trim();
    } else if (entry && typeof entry === 'object') {
      const obj = entry as Record<string, unknown>;
      trait = typeof obj.trait === 'string' ? obj.trait.replace(/\s+/g, ' ').trim() : '';
      proofType = normalizeCarrierProofTypePure(obj.proofType);
      const countNum = Number(obj.testBreedingCount);
      if (Number.isFinite(countNum) && countNum > 0) {
        testBreedingCount = Math.round(countNum);
      }
      if (typeof obj.note === 'string' && obj.note.trim()) {
        note = obj.note.replace(/\s+/g, ' ').trim();
      }
      if (typeof obj.recordedAt === 'string' && obj.recordedAt.trim()) {
        recordedAt = obj.recordedAt.trim();
      }
    }

    if (!trait) continue;
    const key = trait.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    out.push({
      trait,
      proofType,
      ...(testBreedingCount ? { testBreedingCount } : {}),
      ...(note ? { note } : {}),
      ...(recordedAt ? { recordedAt } : {}),
    });
  }
  return out;
}

/**
 * Normalizes `suspectedCarrierOf`, `confirmedCarrierOf`, and `clearedCarrierOf` together:
 * - Confirmed and Cleared always supersede Suspected.
 * - By default (`priority: 'confirmed'`), Confirmed supersedes Cleared; when `priority: 'cleared'`,
 *   moving a trait into Cleared cleanly strips it from both Confirmed and Suspected.
 */
export function reconcileCarrierTraitLists(
  suspectedRaw: unknown,
  confirmedRaw: unknown,
  clearedRaw?: unknown,
  priority: 'confirmed' | 'cleared' = 'confirmed'
): {
  suspectedCarrierOf: string[];
  confirmedCarrierOf: string[];
  clearedCarrierOf: ClearedCarrierRecord[];
} {
  let confirmedCarrierOf = normalizeCarrierTraitList(confirmedRaw);
  let clearedCarrierOf = normalizeClearedCarrierList(clearedRaw);

  if (priority === 'cleared') {
    const clearedKeys = new Set(clearedCarrierOf.map((c) => c.trait.toLowerCase()));
    confirmedCarrierOf = confirmedCarrierOf.filter((t) => !clearedKeys.has(t.toLowerCase()));
  } else {
    const confirmedKeys = new Set(confirmedCarrierOf.map((t) => t.toLowerCase()));
    clearedCarrierOf = clearedCarrierOf.filter((c) => !confirmedKeys.has(c.trait.toLowerCase()));
  }

  const blockingLower = new Set<string>([
    ...confirmedCarrierOf.map((t) => t.toLowerCase()),
    ...clearedCarrierOf.map((c) => c.trait.toLowerCase()),
  ]);

  const suspectedCarrierOf = normalizeCarrierTraitList(suspectedRaw).filter(
    (t) => !blockingLower.has(t.toLowerCase())
  );

  return { suspectedCarrierOf, confirmedCarrierOf, clearedCarrierOf };
}

/** Rounds a finite non-negative number, or returns `fallback` for anything else. */
export function nonNegInt(value: unknown, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : fallback;
}

/** A count with its English noun, pluralised with a plain `s` unless it is one. */
export function formatCountNoun(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? '' : 's'}`;
}

/** Splits `items` into consecutive chunks of at most `size` items. */
export function chunkArray<T>(items: readonly T[], size: number): T[][] {
  const safeSize = Math.max(1, size);
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += safeSize) {
    chunks.push(items.slice(i, i + safeSize));
  }
  return chunks;
}

/** True for a string that is a real calendar day in `YYYY-MM-DD` form (`2026-13-01` is not). */
export function isValidYmdIso(iso: string | undefined): iso is string {
  if (!iso || !YMD_DATE.test(iso.trim())) return false;
  const [y, m, d] = iso.trim().split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

/**
 * What a caller means when it asks for open chores.
 *
 * `speciesName` scopes to one species (blank or absent means every species).
 * `requireRealDueDate` keeps only tasks whose due date is a real calendar day — the calendar feed and
 * the due-task alert need that; a count on a dashboard does not.
 */
export interface OpenTaskQuery {
  readonly speciesName?: string;
  readonly requireRealDueDate?: boolean;
}

/**
 * The one answer to "is this chore still open".
 *
 * Every count, list, alert, calendar feed and printed card in the app asks this function or the two
 * below it. It used to be written by hand in eleven places with four different answers — some counted
 * every open chore, some only the ones with a due date, one accepted `2026-13-01` as a date — so one
 * workspace could show four different chore totals.
 *
 * @param task Any record that carries the `completed` flag
 * @returns `true` while the chore is open
 */
export function isTaskOpen(task: Pick<WorkspaceTask, 'completed'>): boolean {
  return !task.completed;
}

/**
 * The open chores for a query, in the order they were given.
 *
 * The only place a task filter over `completed` may be written. A sixth definition is a defect: the
 * test `src/domain/__tests__/openTaskRule.test.ts` reads the source tree and fails when one appears.
 */
export function selectOpenTasks<T extends WorkspaceTask>(
  tasks: readonly T[],
  query: OpenTaskQuery = {}
): T[] {
  const species = (query.speciesName ?? '').trim();
  return tasks.filter(
    (task) =>
      isTaskOpen(task) &&
      (species === '' || isSameSpecies(task.species, species)) &&
      (query.requireRealDueDate !== true || isValidYmdIso(task.dueDateIso))
  );
}

/** How many chores in `tasks` are open under this query. */
export function countOpenTasks(tasks: readonly WorkspaceTask[], query: OpenTaskQuery = {}): number {
  return selectOpenTasks(tasks, query).length;
}

/** Parses a dollar amount typed by a keeper into whole cents; blank or invalid reads as zero. */
export function parseDollarsToCents(raw: string): number {
  const cleaned = raw.replace(/[^0-9.-]/g, '').trim();
  const num = Number.parseFloat(cleaned);
  if (!Number.isFinite(num) || num <= 0) return 0;
  return Math.round(num * 100);
}

/** Parses typed text as a non-negative number, capped at `max`; optional integer rounding, blank or invalid reads as zero. */
export function safeNonNegNumber(
  raw: string,
  roundInt = false,
  max = Number.MAX_SAFE_INTEGER
): number {
  const num = Number(raw);
  if (!Number.isFinite(num) || num <= 0) return 0;
  const bounded = Math.min(max, num);
  return roundInt ? Math.round(bounded) : bounded;
}

/** Horizontal plot position for point `idx`, centered when there is only one point. */
export function chartXAt(count: number, idx: number, padLeft: number, plotWidth: number): number {
  return count === 1 ? padLeft + plotWidth / 2 : padLeft + (idx / (count - 1)) * plotWidth;
}

/** Compare key for breed, variety and tattoo text: trimmed, lowercase. */
/** Return the value in `ref`, or throw the friendly "adapter not ready" error. */
export function requireAdapter<T>(ref: { current: T | null }): T {
  const adapter = ref.current;
  if (!adapter) throw new Error(ADAPTER_NOT_READY_MESSAGE);
  return adapter;
}

export function normalizeBreedKey(value: string | undefined | null): string {
  return (value || '').trim().toLowerCase();
}


/**
 * Form drafts: a half-typed form kept on this device so a call, dead battery or refresh does
 * not throw the entry away. One versioned, stamped localStorage slot per form key; drafts older
 * than seven days, oversized or unreadable are absent, never guessed. Cleared on save/discard.
 */
interface FormDraftStorage {
  readonly length?: number;
  key?(index: number): string | null;
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const DRAFT_PREFIX = 'pedigree.formDraft.';
const DRAFT_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const DRAFT_MAX_BYTES = 64 * 1024;

export function defaultStorage(): FormDraftStorage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    // Blocked storage means no draft, never a broken form.
    return null;
  }
}

let formDraftStorageFullHandler: (() => void) | null = null;

/** Lets the storage layer register the shared full-storage marker without a domain-to-storage import. */
export function setFormDraftStorageFullHandler(handler: (() => void) | null): void {
  formDraftStorageFullHandler = handler;
}

/** Reads a live draft for `key`, or `null` when absent, expired or unreadable. */
export function readFormDraft<T>(
  key: string,
  storage: FormDraftStorage | null = defaultStorage(),
  nowMs: number = Date.now()
): T | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(DRAFT_PREFIX + key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { v?: unknown; at?: unknown; data?: unknown };
    if (parsed.v !== 1 || typeof parsed.at !== 'number' || nowMs - parsed.at > DRAFT_MAX_AGE_MS) {
      storage.removeItem(DRAFT_PREFIX + key);
      return null;
    }
    return (parsed.data ?? null) as T | null;
  } catch {
    try {
      storage.removeItem(DRAFT_PREFIX + key);
    } catch {
      // Blocked storage: nothing to clean up.
    }
    return null;
  }
}

export interface StoredFormDraft<T> {
  key: string;
  data: T;
  savedAt: number;
}

/** Lists live drafts whose key starts with `keyPrefix`, newest first; bad or expired entries are dropped. */
export function listFormDrafts<T>(
  keyPrefix: string,
  storage: FormDraftStorage | null = defaultStorage(),
  nowMs: number = Date.now()
): StoredFormDraft<T>[] {
  if (!storage) return [];
  const prefix = DRAFT_PREFIX + keyPrefix;
  const drafts: StoredFormDraft<T>[] = [];
  try {
    const count = typeof storage.length === 'number' ? storage.length : 0;
    const fullKeys: string[] = [];
    for (let i = 0; i < count; i += 1) {
      const key = storage.key?.(i);
      if (key && key.startsWith(prefix)) fullKeys.push(key);
    }
    for (const fullKey of fullKeys) {
      try {
        const raw = storage.getItem(fullKey);
        if (!raw) continue;
        const parsed = JSON.parse(raw) as { v?: unknown; at?: unknown; data?: unknown };
        if (
          parsed.v !== 1 ||
          typeof parsed.at !== 'number' ||
          nowMs - parsed.at > DRAFT_MAX_AGE_MS
        ) {
          storage.removeItem(fullKey);
          continue;
        }
        drafts.push({
          key: fullKey.slice(DRAFT_PREFIX.length),
          data: (parsed.data ?? null) as T,
          savedAt: parsed.at,
        });
      } catch {
        try {
          storage.removeItem(fullKey);
        } catch {
          // Blocked storage: skip this draft.
        }
      }
    }
  } catch {
    // Unreadable storage: no drafts can be listed.
    return [];
  }
  return drafts.sort((a, b) => b.savedAt - a.savedAt);
}

/** Persists `data` as the draft for `key`; oversized or unwritable drafts are skipped. */
export function writeFormDraft(
  key: string,
  data: unknown,
  storage: FormDraftStorage | null = defaultStorage(),
  nowMs: number = Date.now()
): void {
  if (!storage) return;
  try {
    const raw = JSON.stringify({ v: 1, at: nowMs, data });
    if (raw.length > DRAFT_MAX_BYTES) return;
    storage.setItem(DRAFT_PREFIX + key, raw);
  } catch (err) {
    // A full or blocked store must never break typing in the form.
    if (isQuotaExceededError(err)) formDraftStorageFullHandler?.();
  }
}

/** Drops the draft for `key` (after a save, or when the keeper discards it). */
export function clearFormDraft(
  key: string,
  storage: FormDraftStorage | null = defaultStorage()
): void {
  try {
    storage?.removeItem(DRAFT_PREFIX + key);
  } catch {
    // Blocked storage: the draft simply stays unreadable.
  }
}

/** Removes every stored form draft past the same age limit as `readFormDraft`; never throws. */
export function sweepExpiredFormDrafts(
  storage: FormDraftStorage | null = defaultStorage(),
  nowMs: number = Date.now()
): number {
  if (!storage) return 0;
  let removed = 0;
  try {
    const keys: string[] = [];
    const count = typeof storage.length === 'number' ? storage.length : 0;
    for (let i = 0; i < count; i += 1) {
      const key = storage.key?.(i);
      if (key && key.startsWith(DRAFT_PREFIX)) keys.push(key);
    }
    for (const fullKey of keys) {
      try {
        const raw = storage.getItem(fullKey);
        if (!raw) continue;
        const parsed = JSON.parse(raw) as { v?: unknown; at?: unknown };
        if (parsed.v === 1 && typeof parsed.at === 'number' && nowMs - parsed.at <= DRAFT_MAX_AGE_MS) {
          continue;
        }
        storage.removeItem(fullKey);
        removed += 1;
      } catch {
        try {
          storage.removeItem(fullKey);
          removed += 1;
        } catch {
          // Blocked storage: skip this draft; the sweep must not block boot.
        }
      }
    }
  } catch {
    // A sweep failure must never block boot; stale drafts are harmless until read.
  }
  return removed;
}
