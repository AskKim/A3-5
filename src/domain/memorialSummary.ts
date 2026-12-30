/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The facts behind a deceased, retired or archived animal's memorial keepsake:
 * its lifespan, offspring counts and show honors (only when present).
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure TypeScript with no browser DOM. Lifespan math uses UTC dates only and never guesses an end
 * date: with no exit date it shows the birth year alone, and with no usable dates it says
 * `Dates incomplete`. Offspring counts are cycle-safe and keep the same depth cap and deleted-record
 * rule as the descendant tree, without importing that poster module.
 */

import {
  formatReadableDate,
  isAnimalArchived,
  YMD_DATE,
  type Animal,
} from './models';
import { formatGrandChampionNumber } from './grandChampionLabel';
import type { computeAnimalShowSummary } from '@askkim/pedigree-shows/showResults';

export type MemorialKind = 'deceased' | 'retired' | 'archived';

export interface MemorialSummary {
  readonly kind: MemorialKind;
  /** Short status word for the card header: `In loving memory`, `Retired` or `Archived`. */
  readonly label: string;
  /** Honest lifespan line; never invents a missing date. */
  readonly lifespanText: string;
  readonly directOffspringCount: number;
  readonly grandOffspringCount: number;
  /** Every descendant across generations, up to the descendant-tree depth. */
  readonly totalDescendantsCount: number;
  /** Show / Grand Champion honors line, or '' when the record has none. */
  readonly honorsText: string;
}

/** Deepest generation counted below the animal, matching the descendant tree. */
const MAX_DESCENDANT_DEPTH = 4;

function validYmd(raw: string | undefined): string {
  const value = (raw || '').trim();
  if (!YMD_DATE.test(value)) return '';
  const ms = Date.parse(`${value}T00:00:00Z`);
  return Number.isFinite(ms) && new Date(ms).toISOString().slice(0, 10) === value ? value : '';
}

/** Whole months between two valid UTC dates; the day of month is compared first. */
function wholeMonthsBetweenUtc(birthIso: string, endIso: string): number {
  const [by, bm, bd] = birthIso.split('-').map(Number) as [number, number, number];
  const [ey, em, ed] = endIso.split('-').map(Number) as [number, number, number];
  let months = (ey - by) * 12 + (em - bm);
  if (ed < bd) months -= 1;
  return Math.max(0, months);
}

function durationText(months: number): string {
  if (months <= 0) return 'less than a month';
  const years = Math.floor(months / 12);
  const rest = months % 12;
  const parts: string[] = [];
  if (years > 0) parts.push(`${years} year${years === 1 ? '' : 's'}`);
  if (rest > 0) parts.push(`${rest} month${rest === 1 ? '' : 's'}`);
  return parts.join(', ');
}

/** True for a deceased, retired or archived animal. */
export function isMemorialAnimal(animal: Animal): boolean {
  return (
    animal.status === 'Deceased' ||
    animal.status === 'Retired' ||
    animal.status === 'Archived' ||
    isAnimalArchived(animal)
  );
}

function memorialKindOf(animal: Animal): MemorialKind {
  if (animal.status === 'Deceased' || validYmd(animal.deceasedDateIso)) return 'deceased';
  if (animal.status === 'Retired') return 'retired';
  return 'archived';
}

export function memorialLifespanText(animal: Animal): string {
  const birth = validYmd(animal.birthDateIso);
  const exit = validYmd(animal.deceasedDateIso);
  if (!birth) return 'Dates incomplete';
  if (exit && exit >= birth) {
    return `${formatReadableDate(birth)} – ${formatReadableDate(exit)} (${durationText(
      wholeMonthsBetweenUtc(birth, exit)
    )})`;
  }
  // No exit date (or an unusable one): show the birth year alone, never a guessed end date.
  return `Born ${birth.slice(0, 4)}`;
}

/** Cycle-safe direct, grand and total descendant counts for one animal. */
function countOffspring(rootId: string, allAnimals: readonly Animal[]) {
  const childrenByParent = new Map<string, string[]>();
  for (const animal of allAnimals) {
    if (animal.deletedAtIso) continue;
    for (const parentId of new Set([animal.sireId, animal.damId].filter(Boolean))) {
      const list = childrenByParent.get(parentId);
      if (list) list.push(animal.id);
      else childrenByParent.set(parentId, [animal.id]);
    }
  }
  let direct = 0;
  let grand = 0;
  let total = 0;
  const walk = (parentId: string, generation: number, seen: Set<string>) => {
    if (generation >= MAX_DESCENDANT_DEPTH) return;
    for (const childId of childrenByParent.get(parentId) ?? []) {
      if (seen.has(childId)) continue;
      total += 1;
      if (generation === 0) direct += 1;
      else if (generation === 1) grand += 1;
      walk(childId, generation + 1, new Set(seen).add(childId));
    }
  };
  walk(rootId, 0, new Set([rootId]));
  return { direct, grand, total };
}

function honorsTextOf(
  animal: Animal,
  showSummary: ReturnType<typeof computeAnimalShowSummary> | null
): string {
  const line = (showSummary?.pedigreeHonorLine || '').trim();
  if (line) return line;
  return showSummary ? '' : formatGrandChampionNumber(animal.grandChampionNumber);
}

/**
 * Builds the keepsake facts for one animal: lifespan, cycle-safe offspring counts and optional
 * show/GC honors. Honors appear only when the record actually has them.
 */
export function buildMemorialSummary(
  animal: Animal,
  allAnimals: readonly Animal[],
  showSummary: ReturnType<typeof computeAnimalShowSummary> | null = null
): MemorialSummary {
  const kind = memorialKindOf(animal);
  const counts = countOffspring(animal.id, allAnimals);
  return {
    kind,
    label: kind === 'deceased' ? 'In loving memory' : kind === 'retired' ? 'Retired' : 'Archived',
    lifespanText: memorialLifespanText(animal),
    directOffspringCount: counts.direct,
    grandOffspringCount: counts.grand,
    totalDescendantsCount: counts.total,
    honorsText: honorsTextOf(animal, showSummary),
  };
}
