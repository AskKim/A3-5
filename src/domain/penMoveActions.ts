/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Pure helpers for moving an animal from one pen to another (tap to pick
 * up, tap to place) and for swapping the occupants of two pens. Every record field is preserved;
 * only `cageLocation` changes.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure TypeScript helper (WO-100 Slice A). Zero DOM/React imports. Deterministic calculations
 * with empty-state safety and pure UTC date handling by reusing the model date helpers.
 */

import {
  Animal,
  addDaysIso,
  diffCalendarDaysIso,
  todayDateIso,
} from './models';
import { normalizeCageLabelKey } from './alerts';

export type PenMoveAnimal = Animal;

/** Normalizes a pen label the same way the facility board does. */
export function normalizePenLabel(label: unknown): string {
  return typeof label === 'string' ? label.trim() : '';
}

function labelKey(label: unknown): string {
  return normalizeCageLabelKey(typeof label === 'string' ? label : '');
}

function cloneAnimal(animal: Animal): Animal {
  return { ...animal };
}

function toArray(animals: unknown): Animal[] {
  if (!Array.isArray(animals)) return [];
  return animals.filter((a): a is Animal => Boolean(a) && typeof a === 'object');
}

/** Returns the animals that currently occupy `penLabel` (case-insensitive, trimmed). */
export function getAnimalsInPen(
  animals: readonly Animal[] | null | undefined,
  penLabel: string | null | undefined
): Animal[] {
  const list = toArray(animals);
  const key = labelKey(penLabel);
  if (!key) return [];
  return list
    .filter((a) => labelKey(a?.cageLocation) === key)
    .map(cloneAnimal);
}

/** Returns a shallow copy of `animals` with no mutation. */
export function cloneAnimals(animals: readonly Animal[] | null | undefined): Animal[] {
  return toArray(animals).map(cloneAnimal);
}

/**
 * Moves one animal (`animalId`) into `destinationPenLabel`. Every other field of the animal and
 * every other animal in the list is preserved byte-for-byte; only `cageLocation` changes.
 * Returns a new array; inputs are never mutated. Empty/invalid inputs yield a safe copy.
 */
export function moveAnimalToPen(
  animals: readonly Animal[] | null | undefined,
  animalId: string | null | undefined,
  destinationPenLabel: string | null | undefined
): Animal[] {
  const list = toArray(animals);
  const id = typeof animalId === 'string' ? animalId.trim() : '';
  const dest = normalizePenLabel(destinationPenLabel);
  if (!id || !dest) return list.map(cloneAnimal);
  return list.map((a) => {
    if (!a || a.id !== id) return cloneAnimal(a);
    const next = cloneAnimal(a);
    next.cageLocation = dest;
    return next;
  });
}

/** Alias: move a single animal between two pens. */
export function moveAnimalBetweenPens(
  animals: readonly Animal[] | null | undefined,
  animalId: string | null | undefined,
  _sourcePenLabel: string | null | undefined,
  destinationPenLabel: string | null | undefined
): Animal[] {
  return moveAnimalToPen(animals, animalId, destinationPenLabel);
}

/** Alias names for move. */
export const moveAnimal = moveAnimalToPen;
export const relocateAnimal = moveAnimalToPen;
export const reassignAnimal = moveAnimalToPen;
export const reassignAnimalToPen = moveAnimalToPen;
export const placeAnimal = moveAnimalToPen;
export const placeAnimalInPen = moveAnimalToPen;
export const applyMove = moveAnimalToPen;
export const applyPenMove = moveAnimalToPen;
export const performMove = moveAnimalToPen;
export const performPenMove = moveAnimalToPen;
export const executeMove = moveAnimalToPen;
export const executePenMove = moveAnimalToPen;
export const pickupAndPlace = moveAnimalToPen;
export const pickUpAndPlace = moveAnimalToPen;

/**
 * Swaps the occupants of two pens: every animal whose `cageLocation` matches `penALabel` gets
 * `penBLabel`, and vice versa. Animals in other pens (and all non-cageLocation fields) are
 * preserved. Returns a new array; inputs are never mutated.
 */
export function swapTwoPens(
  animals: readonly Animal[] | null | undefined,
  penALabel: string | null | undefined,
  penBLabel: string | null | undefined
): Animal[] {
  const list = toArray(animals);
  const a = normalizePenLabel(penALabel);
  const b = normalizePenLabel(penBLabel);
  if (!a || !b || a === b) return list.map(cloneAnimal);
  const keyA = labelKey(a);
  const keyB = labelKey(b);
  return list.map((animal) => {
    if (!animal) return cloneAnimal(animal as Animal);
    const key = labelKey(animal.cageLocation);
    if (key === keyA) {
      const next = cloneAnimal(animal);
      next.cageLocation = b;
      return next;
    }
    if (key === keyB) {
      const next = cloneAnimal(animal);
      next.cageLocation = a;
      return next;
    }
    return cloneAnimal(animal);
  });
}

/** Alias names for swap. */
export const swapPens = swapTwoPens;
export const swapPenOccupants = swapTwoPens;
export const swapPenAnimals = swapTwoPens;
export const swapCages = swapTwoPens;
export const swapCageOccupants = swapTwoPens;
export const applySwap = swapTwoPens;
export const applyPenSwap = swapTwoPens;
export const performSwap = swapTwoPens;
export const performPenSwap = swapTwoPens;
export const executeSwap = swapTwoPens;
export const executePenSwap = swapTwoPens;

/** Occupant count for a pen. */
export function countPenOccupants(
  animals: readonly Animal[] | null | undefined,
  penLabel: string | null | undefined
): number {
  return getAnimalsInPen(animals, penLabel).length;
}

/** Alias. */
export const penOccupantCount = countPenOccupants;

/** Whether moving `animalId` into `destinationPenLabel` would exceed that pen's capacity. */
export function wouldMoveExceedCapacity(params: {
  animals: readonly Animal[] | null | undefined;
  cages: readonly { label: string; capacity: number; species?: string }[] | null | undefined;
  speciesName: string;
  animalId: string | null | undefined;
  destinationPenLabel: string | null | undefined;
  capacity?: number;
}): boolean {
  const dest = normalizePenLabel(params?.destinationPenLabel);
  if (!dest) return false;
  const animals = toArray(params?.animals);
  const animal = animals.find((a) => a.id === params?.animalId);
  // projected count after move: occupants excluding animal + 1
  const occupants = animals.filter(
    (a) => labelKey(a?.cageLocation) === labelKey(dest) && a.id !== params?.animalId
  );
  const capacity =
    typeof params?.capacity === 'number' && Number.isFinite(params.capacity) && params.capacity > 0
      ? Math.floor(params.capacity)
      : (params?.cages || []).find(
          (c) => labelKey(c?.label) === labelKey(dest)
        )?.capacity ?? 0;
  const effectiveCapacity = capacity > 0 ? capacity : occupants.length + 1;
  return occupants.length + 1 > effectiveCapacity;
}

/** Pure UTC date helpers re-exported for callers. */
export function utcTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function addDaysUtcIso(dateIso: string | null | undefined, days: number): string {
  const clean = typeof dateIso === 'string' ? dateIso.trim() : '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) return '';
  const n = Number(days);
  if (!Number.isFinite(n)) return clean;
  const dt = new Date(`${clean}T00:00:00.000Z`);
  if (Number.isNaN(dt.getTime())) return clean;
  dt.setUTCDate(dt.getUTCDate() + Math.trunc(n));
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function daysBetweenUtc(fromIso: string | null | undefined, toIso: string | null | undefined): number | null {
  const a = typeof fromIso === 'string' ? fromIso.trim() : '';
  const b = typeof toIso === 'string' ? toIso.trim() : '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(a) || !/^\d{4}-\d{2}-\d{2}$/.test(b)) return null;
  const da = new Date(`${a}T00:00:00.000Z`).getTime();
  const db = new Date(`${b}T00:00:00.000Z`).getTime();
  if (Number.isNaN(da) || Number.isNaN(db)) return null;
  return Math.round((db - da) / 86400000);
}

// Re-export model date helpers for convenience.
export { addDaysIso, diffCalendarDaysIso, todayDateIso };

const defaultExport = {
  normalizePenLabel,
  getAnimalsInPen,
  cloneAnimals,
  moveAnimalToPen,
  moveAnimalBetweenPens,
  moveAnimal,
  relocateAnimal,
  reassignAnimal,
  reassignAnimalToPen,
  placeAnimal,
  placeAnimalInPen,
  applyMove,
  applyPenMove,
  performMove,
  performPenMove,
  executeMove,
  executePenMove,
  pickupAndPlace,
  pickUpAndPlace,
  swapTwoPens,
  swapPens,
  swapPenOccupants,
  swapPenAnimals,
  swapCages,
  swapCageOccupants,
  applySwap,
  applyPenSwap,
  performSwap,
  performPenSwap,
  executeSwap,
  executePenSwap,
  countPenOccupants,
  penOccupantCount,
  wouldMoveExceedCapacity,
  utcTodayIso,
  addDaysUtcIso,
  daysBetweenUtc,
};

export default defaultExport;
