/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A calm end-of-day summary of what was logged today in the barn: weights,
 * chores checked off, breedings and births, care and treatments, plus chores that slipped past
 * their due date.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure helper for WO-84 (`src/domain/dailyBarnWrapUp.ts`). Zero React/DOM imports and no writes.
 * Every date is compared as an exact `YYYY-MM-DD` string using the pure UTC calendar date, so a
 * record dated yesterday or tomorrow never counts as today. Item lists keep at most 5 entries per
 * group and report the rest as an overflow count.
 */

import { isValidYmdIso } from './models/helpers';

export const BARN_WRAP_UP_ITEM_CAP = 5;

export interface BarnWrapUpGroup {
  /** Total records in this group for the day (or, for slipped tasks, all overdue open chores). */
  count: number;
  /** At most `BARN_WRAP_UP_ITEM_CAP` concise labels. */
  items: string[];
  /** How many records did not fit in `items`. */
  overflowCount: number;
}

export interface BarnWrapUpAnimalLike {
  id: string;
  name?: string;
  tattoo?: string;
  birthDateIso?: string;
  deletedAtIso?: string;
}

export interface BarnWrapUpTaskLike {
  id: string;
  title?: string;
  completed?: boolean;
  dueDateIso?: string;
  updatedAt?: string;
}

export interface BarnWrapUpBreedingLike {
  id: string;
  sireName?: string;
  damName?: string;
  bredDateIso?: string;
  actualBirthDateIso?: string;
  liveCount?: number;
}

export interface BarnWrapUpCareLike {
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
  animals?: ReadonlyArray<BarnWrapUpAnimalLike>;
  tasks?: ReadonlyArray<BarnWrapUpTaskLike>;
  breedings?: ReadonlyArray<BarnWrapUpBreedingLike>;
  careEntries?: ReadonlyArray<BarnWrapUpCareLike>;
  weightLogs?: ReadonlyArray<BarnWrapUpCareLike>;
}

export interface DailyBarnWrapUp {
  todayIso: string;
  /** True when nothing was logged today (a calm, neutral day). */
  isEmpty: boolean;
  /** Sum of the four logged-today groups. */
  totalLogged: number;
  weights: BarnWrapUpGroup;
  tasksCompleted: BarnWrapUpGroup;
  breedingsBirths: BarnWrapUpGroup;
  treatments: BarnWrapUpGroup;
  slippedTasks: BarnWrapUpGroup;
}

/**
 * Pure UTC calendar date of a `YYYY-MM-DD` value or an ISO timestamp ('' when unreadable).
 * Pure calendar dates stay as written; timestamps are read in UTC.
 */
function utcDateIsoOf(value: string | undefined): string {
  const raw = (value ?? '').trim();
  if (!raw) return '';
  if (isValidYmdIso(raw)) return raw;
  const ms = Date.parse(raw);
  if (Number.isNaN(ms)) return '';
  return new Date(ms).toISOString().slice(0, 10);
}

function makeGroup(items: string[]): BarnWrapUpGroup {
  return {
    count: items.length,
    items: items.slice(0, BARN_WRAP_UP_ITEM_CAP),
    overflowCount: Math.max(0, items.length - BARN_WRAP_UP_ITEM_CAP),
  };
}

function displayName(value: string | undefined, fallback: string): string {
  const clean = (value ?? '').trim();
  return clean || fallback;
}

function breedingLabel(sireName: string | undefined, damName: string | undefined): string {
  const sire = (sireName ?? '').trim();
  const dam = (damName ?? '').trim();
  if (sire && dam) return `${sire} × ${dam}`;
  return sire || dam || 'Pairing';
}

/** Builds the read-only end-of-day barn wrap-up for one exact calendar day. */
export function buildDailyBarnWrapUp(input: DailyBarnWrapUpInput): DailyBarnWrapUp {
  const todayIso = isValidYmdIso(input.todayIso) ? input.todayIso.trim() : '';
  const animals = input.animals ?? [];
  const tasks = input.tasks ?? [];
  const breedings = input.breedings ?? [];
  const careEntries = input.careEntries ?? [];
  const weightLogs = input.weightLogs ?? [];

  const animalNameById = new Map<string, string>();
  for (const animal of animals) {
    if (animal.deletedAtIso) continue;
    animalNameById.set(animal.id, displayName(animal.name || animal.tattoo, 'Unnamed animal'));
  }

  let weights: BarnWrapUpGroup = makeGroup([]);
  let tasksCompleted: BarnWrapUpGroup = makeGroup([]);
  let breedingsBirths: BarnWrapUpGroup = makeGroup([]);
  let treatments: BarnWrapUpGroup = makeGroup([]);
  let slippedTasks: BarnWrapUpGroup = makeGroup([]);

  if (todayIso) {
    const weightItems: string[] = [];
    for (const log of weightLogs) {
      if (utcDateIsoOf(log.dateIso) !== todayIso) continue;
      const name = animalNameById.get(log.animalId ?? '') ?? 'Unnamed animal';
      const grams = typeof log.weightGrams === 'number' && log.weightGrams > 0
        ? ` · ${log.weightGrams} g`
        : '';
      weightItems.push(`${name}${grams}`);
    }
    weights = makeGroup(weightItems);

    const taskItems: string[] = [];
    const slippedItems: string[] = [];
    for (const task of tasks) {
      const title = displayName(task.title, 'Untitled chore');
      if (task.completed) {
        if (utcDateIsoOf(task.updatedAt) === todayIso) taskItems.push(title);
        continue;
      }
      const dueIso = utcDateIsoOf(task.dueDateIso);
      if (dueIso && dueIso < todayIso) slippedItems.push(`${title} · due ${dueIso}`);
    }
    tasksCompleted = makeGroup(taskItems);
    slippedTasks = makeGroup(slippedItems);

    const breedingItems: string[] = [];
    for (const breeding of breedings) {
      const pairing = breedingLabel(breeding.sireName, breeding.damName);
      if (utcDateIsoOf(breeding.bredDateIso) === todayIso) {
        breedingItems.push(`Bred: ${pairing}`);
      }
      if (utcDateIsoOf(breeding.actualBirthDateIso) === todayIso) {
        const live = typeof breeding.liveCount === 'number' && breeding.liveCount > 0
          ? ` (${breeding.liveCount} live)`
          : '';
        breedingItems.push(`Birth: ${pairing}${live}`);
      }
    }
    for (const animal of animals) {
      if (animal.deletedAtIso) continue;
      if (utcDateIsoOf(animal.birthDateIso) !== todayIso) continue;
      breedingItems.push(`Newborn: ${displayName(animal.name || animal.tattoo, 'Unnamed animal')}`);
    }
    breedingsBirths = makeGroup(breedingItems);

    const treatmentItems: string[] = [];
    for (const entry of careEntries) {
      if (utcDateIsoOf(entry.dateIso) !== todayIso) continue;
      const name = animalNameById.get(entry.animalId ?? '') ?? 'Unnamed animal';
      const what = displayName(entry.title || entry.medicationName || entry.type, 'Care');
      treatmentItems.push(`${name} · ${what}`);
    }
    treatments = makeGroup(treatmentItems);
  }

  const totalLogged =
    weights.count + tasksCompleted.count + breedingsBirths.count + treatments.count;

  return {
    todayIso,
    isEmpty: totalLogged === 0,
    totalLogged,
    weights,
    tasksCompleted,
    breedingsBirths,
    treatments,
    slippedTasks,
  };
}
