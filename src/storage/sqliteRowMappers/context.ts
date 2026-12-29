/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The row mapper context, its counters and the four fixed-choice sanitizers.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Context and normalisers moved verbatim out of `src/storage/sqliteRowMappers.ts` (R10(a)); the barrel re-exports the public exports.
 */
import { BreedingStatus, CareLogType, TaskCategory, TaskPriority } from '../../domain/models';

const VALID_BREEDING_STATUSES: ReadonlySet<BreedingStatus> = new Set([
  'Planned',
  'Bred',
  'Palpated Positive',
  'Born',
  'Weaned',
  'Missed',
]);

export function normalizeSqliteBreedingStatus(raw: unknown): BreedingStatus {
  const s = typeof raw === 'string' ? raw : String(raw ?? '');
  return VALID_BREEDING_STATUSES.has(s as BreedingStatus)
    ? (s as BreedingStatus)
    : 'Planned';
}

const VALID_TASK_CATEGORIES: ReadonlySet<TaskCategory> = new Set([
  'Care',
  'Palpation',
  'Nestbox',
  'Birth Check',
  'Weaning',
  'Rebreed',
  'Health',
  'Show Prep',
  'Other',
]);

export function normalizeSqliteTaskCategory(raw: unknown): TaskCategory {
  const s = typeof raw === 'string' ? raw : String(raw ?? '');
  return VALID_TASK_CATEGORIES.has(s as TaskCategory) ? (s as TaskCategory) : 'Other';
}

export function normalizeSqliteTaskPriority(raw: unknown): TaskPriority {
  if (raw === 'High' || raw === 'Normal' || raw === 'Low') {
    return raw;
  }
  return 'Normal';
}

const VALID_CARE_LOG_TYPES: ReadonlySet<CareLogType> = new Set([
  'Weight Check',
  'Show / Leg',
  'Palpation',
  'Ultrasound',
  'Health / Vet',
  'Health Score / BCS',
  'Grooming & Hoof',
  'Journal Note',
]);

export function normalizeSqliteCareLogType(raw: unknown): CareLogType {
  const s = typeof raw === 'string' ? raw : String(raw ?? '');
  return VALID_CARE_LOG_TYPES.has(s as CareLogType)
    ? (s as CareLogType)
    : 'Journal Note';
}

export type SafeParseSqliteJsonFn = <T>(
  raw: unknown,
  fallback: T,
  contextLabel: string
) => T;

export interface SqliteRowMapperContext {
  safeParseJson: SafeParseSqliteJsonFn;
  finiteNum: (raw: unknown, fallback: number) => number;
  finiteNonNeg: (raw: unknown, fallback?: number) => number;
  safeArray: <T>(val: unknown) => T[];
  getSanitizedNumericCount: () => number;
}

export function createSqliteRowMapperContext(
  safeParseJson: SafeParseSqliteJsonFn
): SqliteRowMapperContext {
  let sanitizedNumericCount = 0;
  const finiteNum = (raw: unknown, fallback: number): number => {
    if (raw === null || raw === undefined || raw === '') return fallback;
    const num = Number(raw);
    if (!Number.isFinite(num)) {
      sanitizedNumericCount++;
      return fallback;
    }
    return num;
  };
  const finiteNonNeg = (raw: unknown, fallback = 0): number => {
    const n = finiteNum(raw, fallback);
    if (n < 0) {
      sanitizedNumericCount++;
      return fallback;
    }
    return n;
  };
  const safeArray = <T>(val: unknown): T[] => (Array.isArray(val) ? (val as T[]) : []);
  return {
    safeParseJson,
    finiteNum,
    finiteNonNeg,
    safeArray,
    getSanitizedNumericCount: () => sanitizedNumericCount,
  };
}
