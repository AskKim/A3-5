/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Finds ancestors that appear more than once in a pedigree tree up to 8
 * generations deep. Each repeated ancestor gets a letter badge (A, B, C...) and exact counts for
 * the Sire side and the Dam side. A loop in the stored parent links is skipped, so it cannot hang.
 * PART 2 — FOR AI / DEVELOPERS: Pure analyzer for the hidden `linebreeding-map` module. It walks
 * parent links from the root with a depth cap and a per-path visited set; it does not change COI
 * math or read UI state.
 */

import type { Animal } from './models';

export const MAX_LINEBREEDING_GENERATIONS = 8;

export type LinebreedingSide = 'sire' | 'dam';

export interface LinebreedingOccurrence {
  readonly slotKey: string;
  readonly generation: number;
  readonly slotIndex: number;
  readonly side: LinebreedingSide;
}

export interface RepeatedAncestor {
  readonly ancestorId: string;
  readonly animalId: string;
  readonly badge: string;
  readonly slotIndex: number;
  readonly sireCount: number;
  readonly damCount: number;
  readonly totalCount: number;
  readonly slotKeys: readonly string[];
  readonly occurrences: readonly LinebreedingOccurrence[];
}

export interface LinebreedingMapResult {
  readonly rootId: string;
  readonly maxGenerations: number;
  readonly repeatedAncestors: readonly RepeatedAncestor[];
  readonly repeatedAncestorIds: readonly string[];
  readonly byAnimalId: ReadonlyMap<string, RepeatedAncestor>;
}

export type AnimalByIdIndex =
  | ReadonlyMap<string, Animal>
  | Readonly<Record<string, Animal | undefined>>;

/** Spreadsheet-style letter badge: 0 -> A, 25 -> Z, 26 -> AA. */
export function linebreedingBadgeLabel(index: number): string {
  let n = Math.max(0, Math.floor(Number.isFinite(index) ? index : 0));
  let label = '';
  do {
    label = String.fromCharCode(65 + (n % 26)) + label;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return label;
}

function readAnimal(animalsById: AnimalByIdIndex | null | undefined, id: string): Animal | undefined {
  if (!animalsById || !id) return undefined;
  if (animalsById instanceof Map) return animalsById.get(id);
  return Object.prototype.hasOwnProperty.call(animalsById, id)
    ? (animalsById as Readonly<Record<string, Animal | undefined>>)[id]
    : undefined;
}

function compareOccurrences(a: LinebreedingOccurrence, b: LinebreedingOccurrence): number {
  return a.generation - b.generation || a.slotIndex - b.slotIndex;
}

/**
 * Analyzes repeated ancestors from `rootId` up to `maxGenerations` (capped at 8).
 * The root itself is never reported as a repeated ancestor. Missing records are skipped, and a
 * parent already on the current path is skipped as a cycle instead of being followed again.
 */
export function analyzeRepeatedAncestors(
  rootId: string,
  animalsById: AnimalByIdIndex | null | undefined,
  maxGenerations: number = MAX_LINEBREEDING_GENERATIONS
): LinebreedingMapResult {
  const requested = Number.isFinite(maxGenerations) ? Math.floor(maxGenerations) : 0;
  const cappedGenerations = Math.max(1, Math.min(MAX_LINEBREEDING_GENERATIONS, requested));
  const root = typeof rootId === 'string' ? rootId.trim() : '';
  const occurrencesById = new Map<string, LinebreedingOccurrence[]>();

  if (!root || !readAnimal(animalsById, root)) {
    return {
      rootId: root,
      maxGenerations: cappedGenerations,
      repeatedAncestors: [],
      repeatedAncestorIds: [],
      byAnimalId: new Map(),
    };
  }

  const walk = (
    animalId: string,
    generation: number,
    slotIndex: number,
    path: ReadonlySet<string>
  ): void => {
    if (generation >= cappedGenerations) return;
    const current = readAnimal(animalsById, animalId);
    if (!current) return;
    const parents: ReadonlyArray<readonly [string, boolean]> = [
      [typeof current.sireId === 'string' ? current.sireId.trim() : '', true],
      [typeof current.damId === 'string' ? current.damId.trim() : '', false],
    ];
    for (const [parentId, isSireSlot] of parents) {
      if (!parentId || path.has(parentId)) continue;
      const nextGeneration = generation + 1;
      const nextSlotIndex = slotIndex * 2 + (isSireSlot ? 0 : 1);
      const nextPath = new Set(path);
      nextPath.add(parentId);
      if (parentId !== root) {
        // Gen 1 is [sire, dam]; every later generation keeps the first half on the Sire side.
        const side: LinebreedingSide =
          nextSlotIndex < 1 << (nextGeneration - 1) ? 'sire' : 'dam';
        const occurrence: LinebreedingOccurrence = {
          slotKey: `${nextGeneration}:${nextSlotIndex}`,
          generation: nextGeneration,
          slotIndex: nextSlotIndex,
          side,
        };
        const list = occurrencesById.get(parentId);
        if (list) list.push(occurrence);
        else occurrencesById.set(parentId, [occurrence]);
      }
      walk(parentId, nextGeneration, nextSlotIndex, nextPath);
    }
  };

  walk(root, 0, 0, new Set([root]));

  const repeated = Array.from(occurrencesById.entries())
    .map(([ancestorId, occurrences]) => ({
      ancestorId,
      occurrences: [...occurrences].sort(compareOccurrences),
    }))
    .filter((item) => item.occurrences.length > 1)
    .sort((a, b) => compareOccurrences(a.occurrences[0], b.occurrences[0]));

  const byAnimalId = new Map<string, RepeatedAncestor>();
  const repeatedAncestors: RepeatedAncestor[] = repeated.map((item, index) => {
    const sireCount = item.occurrences.filter((occurrence) => occurrence.side === 'sire').length;
    const damCount = item.occurrences.length - sireCount;
    const entry: RepeatedAncestor = {
      ancestorId: item.ancestorId,
      animalId: item.ancestorId,
      badge: linebreedingBadgeLabel(index),
      slotIndex: index,
      sireCount,
      damCount,
      totalCount: item.occurrences.length,
      slotKeys: item.occurrences.map((occurrence) => occurrence.slotKey),
      occurrences: item.occurrences,
    };
    byAnimalId.set(entry.ancestorId, entry);
    return entry;
  });

  return {
    rootId: root,
    maxGenerations: cappedGenerations,
    repeatedAncestors,
    repeatedAncestorIds: repeatedAncestors.map((entry) => entry.ancestorId),
    byAnimalId,
  };
}
