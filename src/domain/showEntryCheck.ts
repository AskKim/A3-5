/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Pre-flight entry checklist for a show string: flags every entered
 * animal that is missing an Ear #, Variety or Sex, has no recent Weight, or carries an
 * active medication withdrawal hold, before the keeper mails or emails entries.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * WO-88. Pure TypeScript, zero DOM/React imports. Deterministic UTC date math via
 * `parseIsoUtcMs` / `addDaysIso` so DST and invalid dates never drift.
 */

import {
  Animal,
  CareLog,
  YMD_DATE,
  addDaysIso,
  parseIsoUtcMs,
} from './models';
import { buildWithdrawalByAnimalMap, type AnimalWithdrawalEvaluation } from './alerts';

export type ShowEntryBlockerReason =
  | 'missing-ear-number'
  | 'missing-variety'
  | 'missing-sex'
  | 'no-recent-weight'
  | 'active-withdrawal-hold';

export interface ShowEntryBlocker {
  animalId: string;
  animalName: string;
  animalLabel: string;
  reason: ShowEntryBlockerReason;
  message: string;
}

export interface ShowEntryPreflightResult {
  blockers: ShowEntryBlocker[];
  readyCount: number;
  totalCount: number;
  hasBlockers: boolean;
}

export interface ShowEntryPreflightInput {
  animals: readonly Animal[];
  enteredAnimalIds: readonly string[];
  careLogs: readonly CareLog[];
  todayIso: string;
  showDateIso?: string;
  recentWeightWindowDays?: number;
}

const DEFAULT_RECENT_WEIGHT_WINDOW_DAYS = 180;

function validIso(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  return YMD_DATE.test(trimmed) && parseIsoUtcMs(trimmed) !== null ? trimmed : '';
}

function animalLabel(animal: Animal): string {
  const name = (animal.name || '').trim();
  const tattoo = (animal.tattoo || '').trim();
  if (name && tattoo) return `${name} (${tattoo})`;
  return name || tattoo || animal.id;
}

function hasRecentWeight(
  animal: Animal,
  careLogs: readonly CareLog[],
  referenceIso: string,
  windowDays: number
): boolean {
  if (animal.weightGrams > 0) {
    // A recorded current weight counts as weight on file even without a dated log.
  }
  const refUtc = parseIsoUtcMs(referenceIso);
  if (refUtc === null) {
    // Fall back to the animal's own recorded weight.
    return animal.weightGrams > 0;
  }
  const cutoffIso = addDaysIso(referenceIso, -windowDays);
  const cutoffUtc = cutoffIso ? parseIsoUtcMs(cutoffIso) : null;
  for (const log of careLogs) {
    if (log.animalId !== animal.id) continue;
    if (!log.weightGrams || log.weightGrams <= 0) continue;
    const logDate = typeof log.dateIso === 'string' ? log.dateIso.trim().slice(0, 10) : '';
    if (!YMD_DATE.test(logDate)) continue;
    const logUtc = parseIsoUtcMs(logDate);
    if (logUtc === null) continue;
    if (logUtc > refUtc) continue; // future-dated logs do not count as recent past weight
    if (cutoffUtc !== null && logUtc < cutoffUtc) continue;
    return true;
  }
  // Fall back to a recorded current weight when no dated log exists.
  return animal.weightGrams > 0;
}

/**
 * Evaluates the pre-flight entry checklist for one show string. Returns one blocker per
 * missing/hold condition per entered animal. Empty input is safe.
 */
export function evaluateShowEntryPreflight(
  input: ShowEntryPreflightInput
): ShowEntryPreflightResult {
  const animals = Array.isArray(input?.animals) ? input.animals : [];
  const enteredIds = Array.isArray(input?.enteredAnimalIds) ? input.enteredAnimalIds : [];
  const careLogs = Array.isArray(input?.careLogs) ? input.careLogs : [];
  const todayIso = validIso(input?.todayIso) || '';
  const showDateIso = validIso(input?.showDateIso);
  const windowDays =
    typeof input?.recentWeightWindowDays === 'number' && Number.isFinite(input.recentWeightWindowDays) && input.recentWeightWindowDays > 0
      ? Math.round(input.recentWeightWindowDays)
      : DEFAULT_RECENT_WEIGHT_WINDOW_DAYS;

  const byId = new Map<string, Animal>();
  for (const a of animals) {
    if (a && typeof a.id === 'string' && a.id.trim()) {
      byId.set(a.id, a);
    }
  }

  const referenceIso = showDateIso || todayIso;
  const withdrawalRef = showDateIso || todayIso || referenceIso;

  const withdrawalByAnimal = withdrawalRef
    ? buildWithdrawalByAnimalMap(careLogs, { todayIso: withdrawalRef })
    : new Map<string, AnimalWithdrawalEvaluation>();

  const seen = new Set<string>();
  const orderedIds: string[] = [];
  for (const raw of enteredIds) {
    const id = typeof raw === 'string' ? raw.trim() : '';
    if (!id || seen.has(id)) continue;
    seen.add(id);
    orderedIds.push(id);
  }

  const blockers: ShowEntryBlocker[] = [];
  let readyCount = 0;
  let totalCount = 0;

  for (const id of orderedIds) {
    const animal = byId.get(id);
    if (!animal) continue;
    totalCount += 1;

    const label = animalLabel(animal);
    const name = (animal.name || '').trim() || label;
    let animalHasBlocker = false;

    const tattoo = (animal.tattoo || '').trim();
    if (!tattoo) {
      animalHasBlocker = true;
      blockers.push({
        animalId: id,
        animalName: name,
        animalLabel: label,
        reason: 'missing-ear-number',
        message: `${label} is missing an Ear #.`,
      });
    }

    const variety = (animal.variety || '').trim();
    if (!variety) {
      animalHasBlocker = true;
      blockers.push({
        animalId: id,
        animalName: name,
        animalLabel: label,
        reason: 'missing-variety',
        message: `${label} is missing a Variety.`,
      });
    }

    const sex = (animal.sex || '').trim();
    if (!sex || sex === 'Unknown') {
      animalHasBlocker = true;
      blockers.push({
        animalId: id,
        animalName: name,
        animalLabel: label,
        reason: 'missing-sex',
        message: `${label} is missing a Sex.`,
      });
    }

    if (!hasRecentWeight(animal, careLogs, referenceIso || todayIso, windowDays)) {
      animalHasBlocker = true;
      blockers.push({
        animalId: id,
        animalName: name,
        animalLabel: label,
        reason: 'no-recent-weight',
        message: `${label} has no recent Weight.`,
      });
    }

    const withdrawal = withdrawalByAnimal.get(id);
    if (withdrawal?.isActive) {
      animalHasBlocker = true;
      blockers.push({
        animalId: id,
        animalName: name,
        animalLabel: label,
        reason: 'active-withdrawal-hold',
        message: `${label} carries an active withdrawal hold (clears ${withdrawal.clearDateIso}).`,
      });
    }

    if (!animalHasBlocker) readyCount += 1;
  }

  return {
    blockers,
    readyCount,
    totalCount,
    hasBlockers: blockers.length > 0,
  };
}

/** Convenience: true when the entered string has no pre-flight blockers. */
export function isShowEntryReady(result: ShowEntryPreflightResult): boolean {
  return !result.hasBlockers;
}
