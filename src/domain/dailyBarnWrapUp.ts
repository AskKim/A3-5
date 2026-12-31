/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Builds the calm "Today's Wrap-Up" summary: what was logged today (weights,
 * completed tasks, breedings and births, treatments) and which open tasks slipped past today.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure helper for WO-84. Zero DOM/React/store imports and no writes. Saved calendar dates compare
 * as exact `YYYY-MM-DD` values in UTC (`Date.UTC` validates the calendar day); a completed task's
 * day comes from the keeper's local day of `updatedAt`, so a late-evening completion stays on
 * today's list. Item lists stop at `MAX_ITEMS_PER_GROUP` and report the rest as `moreCount` so the
 * sheet renders "+N more". A day with nothing logged is neutral (`isQuietDay`).
 */
import { localDateIsoFromDate } from '@engine/primitives/localDate';

export const MAX_ITEMS_PER_GROUP = 5;

export interface WrapUpAnimal {
  id: string;
  name?: string;
  tattoo?: string;
}

export interface WrapUpTask {
  id?: string;
  title?: string;
  completed?: boolean;
  dueDateIso?: string;
  updatedAt?: string;
}

export interface WrapUpBreeding {
  id?: string;
  damName?: string;
  sireName?: string;
  bredDateIso?: string;
  actualBirthDateIso?: string;
  liveCount?: number;
}

export interface WrapUpCareEntry {
  id?: string;
  animalId?: string;
  dateIso?: string;
  type?: string;
  title?: string;
  medicationName?: string;
  weightGrams?: number;
}

export interface DailyBarnWrapUpInput {
  todayIso: string;
  animals: readonly WrapUpAnimal[];
  tasks: readonly WrapUpTask[];
  breedings: readonly WrapUpBreeding[];
  careEntries?: readonly WrapUpCareEntry[];
  weightLogs?: readonly WrapUpCareEntry[];
}

export interface DailyBarnWrapUpGroup {
  count: number;
  items: string[];
  moreCount: number;
}

export interface DailyBarnWrapUp {
  todayIso: string;
  isQuietDay: boolean;
  totalLoggedToday: number;
  loggedToday: {
    weights: DailyBarnWrapUpGroup;
    tasksCompleted: DailyBarnWrapUpGroup;
    breedings: DailyBarnWrapUpGroup;
    treatments: DailyBarnWrapUpGroup;
  };
  slippedToTomorrow: DailyBarnWrapUpGroup;
}

const YMD_PREFIX = /^(\d{4})-(\d{2})-(\d{2})/;

/** Returns the UTC calendar day as `YYYY-MM-DD`, or null for an unreadable/impossible date. */
function utcDayKey(value: string | undefined): string | null {
  if (typeof value !== 'string') return null;
  const match = YMD_PREFIX.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day
  ) {
    return null;
  }
  return `${match[1]}-${match[2]}-${match[3]}`;
}

function toGroup(items: string[]): DailyBarnWrapUpGroup {
  return {
    count: items.length,
    items: items.slice(0, MAX_ITEMS_PER_GROUP),
    moreCount: Math.max(0, items.length - MAX_ITEMS_PER_GROUP),
  };
}

function animalLabel(animals: readonly WrapUpAnimal[], animalId: string | undefined): string {
  const animal = animalId ? animals.find((row) => row.id === animalId) : undefined;
  const label = (animal?.name || animal?.tattoo || animalId || '').trim();
  return label || 'Animal';
}

function isWeightEntry(entry: WrapUpCareEntry): boolean {
  return entry.type === 'Weight Check';
}

function isTreatmentEntry(entry: WrapUpCareEntry): boolean {
  if (isWeightEntry(entry)) return false;
  if (entry.type === 'Health / Vet') return true;
  return Boolean(entry.medicationName && entry.medicationName.trim());
}

function taskCompletionDay(task: WrapUpTask): string | null {
  if (task.updatedAt) {
    const completedAt = new Date(task.updatedAt);
    if (!Number.isNaN(completedAt.getTime())) {
      return localDateIsoFromDate(completedAt);
    }
    const legacyDay = utcDayKey(task.updatedAt);
    if (legacyDay) return legacyDay;
  }
  return utcDayKey(task.dueDateIso);
}

/**
 * Builds the read-only wrap-up for one species on `todayIso`. Pure: reads the arrays, never sorts
 * or changes them, and returns counts plus concise item lists.
 */
export function buildDailyBarnWrapUp(input: DailyBarnWrapUpInput): DailyBarnWrapUp {
  const todayKey = utcDayKey(input.todayIso) ?? '';
  const animals = input.animals ?? [];
  const tasks = input.tasks ?? [];
  const breedings = input.breedings ?? [];
  const careEntries = input.careEntries ?? [];
  const weightLogs = input.weightLogs ?? careEntries.filter(isWeightEntry);

  const weightItems: string[] = [];
  const completedTaskItems: string[] = [];
  const breedingItems: string[] = [];
  const treatmentItems: string[] = [];

  if (todayKey) {
    for (const log of weightLogs) {
      if (utcDayKey(log.dateIso) !== todayKey) continue;
      const label = (log.title || 'Weight check').trim();
      weightItems.push(`${animalLabel(animals, log.animalId)}: ${label}`);
    }
    for (const task of tasks) {
      if (!task.completed) continue;
      if (taskCompletionDay(task) !== todayKey) continue;
      completedTaskItems.push((task.title || 'Completed task').trim());
    }
    for (const breeding of breedings) {
      const pair = `${(breeding.damName || 'Dam').trim()} × ${(breeding.sireName || 'Sire').trim()}`;
      if (utcDayKey(breeding.actualBirthDateIso) === todayKey) {
        const live = typeof breeding.liveCount === 'number' ? ` (${breeding.liveCount} live)` : '';
        breedingItems.push(`${pair} birth${live}`);
      }
      if (utcDayKey(breeding.bredDateIso) === todayKey) {
        breedingItems.push(`${pair} breeding`);
      }
    }
    for (const entry of careEntries) {
      if (utcDayKey(entry.dateIso) !== todayKey) continue;
      if (!isTreatmentEntry(entry)) continue;
      const label = (entry.medicationName || entry.title || 'Treatment').trim();
      treatmentItems.push(`${animalLabel(animals, entry.animalId)}: ${label}`);
    }
  }

  const slippedItems: string[] = [];
  if (todayKey) {
    for (const task of tasks) {
      if (task.completed) continue;
      const dueKey = utcDayKey(task.dueDateIso);
      if (!dueKey || dueKey >= todayKey) continue;
      slippedItems.push((task.title || 'Open task').trim());
    }
  }

  const weights = toGroup(weightItems);
  const tasksCompleted = toGroup(completedTaskItems);
  const breedingsGroup = toGroup(breedingItems);
  const treatments = toGroup(treatmentItems);
  const totalLoggedToday =
    weights.count + tasksCompleted.count + breedingsGroup.count + treatments.count;

  return {
    todayIso: todayKey,
    isQuietDay: totalLoggedToday === 0,
    totalLoggedToday,
    loggedToday: {
      weights,
      tasksCompleted,
      breedings: breedingsGroup,
      treatments,
    },
    slippedToTomorrow: toGroup(slippedItems),
  };
}
