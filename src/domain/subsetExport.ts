/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Builds a small, shareable JSON file holding only the animals the keeper
 * selected plus the linked parents and grandparents needed to read their pedigrees.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure, deterministic subset export helpers (WO-56). No DOM, store or clock access in the walk:
 * `collectAnimalSubsetWithAncestors` walks `sireId`/`damId` with a visited Set (cycle-safe) and
 * reports linked parent ids that are not in the herd. `buildAnimalSubsetExport` serializes a
 * clearly labelled "Portable Animal Subset Share" JSON; it never mutates the live herd and keeps
 * sample records (seed-* ids) exactly as stored.
 */
import type { Animal, AnimalPhoto } from './models';

/** Stable format marker written into every subset file. */
export const ANIMAL_SUBSET_FORMAT_ID = 'portable-animal-subset-share';

/** Plain warning shown in the preview and written into the file header. */
export const ANIMAL_SUBSET_WARNING =
  'Portable Animal Subset Share (JSON) — not a full backup. It holds only the selected animals and their linked ancestors. Merge (.JSON) adds these rows beside your herd; Replace replaces the whole herd.';

export interface AnimalSubsetResult {
  /** Selected animals plus every linked ancestor, sorted by id (deterministic). */
  animals: Animal[];
  /** Count of included animals that are ancestors, not selected themselves. */
  includedAncestorCount: number;
  /** Linked parent ids that are not present in `allAnimals`, unique and sorted. */
  missingAncestorIds: string[];
}

export interface AnimalSubsetExportOptions {
  /** Include stored photos for the included animals. Defaults to false (smaller file). */
  includePhotos?: boolean;
  /** Stored photos to filter when `includePhotos` is true. */
  photos?: readonly AnimalPhoto[];
  /** Workspace name used for the download filename. */
  workspaceName?: string;
  /** Fixed timestamp for deterministic tests; defaults to now. */
  exportedAtIsoUtc?: string;
}

export interface AnimalSubsetExportFile {
  filename: string;
  mimeType: string;
  content: string;
  selectedCount: number;
  ancestorCount: number;
  missingAncestorIds: string[];
  photoCount: number;
}

function compareIds(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function sanitizeSlug(value: string): string {
  return (
    value
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'pedigree'
  );
}

/**
 * Collects the selected animals and their linked ancestor chain.
 *
 * - A visited Set makes cycles safe (a parent loop never repeats or hangs).
 * - `maxGenerations` limits ancestor depth (1 = parents only); omitted means all generations.
 * - Output animals and missing ids are sorted by id, so the result never depends on input order.
 * - Unknown selected ids are ignored; unknown linked parent ids go to `missingAncestorIds`.
 */
export function collectAnimalSubsetWithAncestors(
  allAnimals: readonly Animal[],
  selectedIds: readonly string[],
  maxGenerations?: number
): AnimalSubsetResult {
  const byId = new Map<string, Animal>();
  for (const animal of allAnimals) {
    if (animal && animal.id && !byId.has(animal.id)) byId.set(animal.id, animal);
  }

  const selected: string[] = [];
  const seenSelected = new Set<string>();
  for (const id of selectedIds) {
    if (!id || seenSelected.has(id)) continue;
    seenSelected.add(id);
    if (byId.has(id)) selected.push(id);
  }

  const included = new Set<string>(selected);
  const missing = new Set<string>();
  const limit =
    typeof maxGenerations === 'number' && Number.isFinite(maxGenerations)
      ? Math.max(0, Math.floor(maxGenerations))
      : Number.POSITIVE_INFINITY;

  let frontier = selected.slice().sort(compareIds);
  let generation = 0;
  while (frontier.length > 0 && generation < limit) {
    const next = new Set<string>();
    for (const id of frontier) {
      const animal = byId.get(id);
      if (!animal) continue;
      for (const parentId of [animal.sireId, animal.damId]) {
        if (!parentId || included.has(parentId)) continue;
        const parent = byId.get(parentId);
        if (!parent) {
          missing.add(parentId);
          continue;
        }
        included.add(parentId);
        next.add(parentId);
      }
    }
    frontier = [...next].sort(compareIds);
    generation += 1;
  }

  const animals = [...included]
    .map((id) => byId.get(id))
    .filter((animal): animal is Animal => Boolean(animal))
    .sort((a, b) => compareIds(a.id, b.id));

  return {
    animals,
    includedAncestorCount: animals.length - selected.length,
    missingAncestorIds: [...missing].sort(compareIds),
  };
}

/**
 * Builds the downloadable subset JSON file. Pure: the live herd and the input animals are never
 * mutated, and every copied record keeps its fields (including sample ids) unchanged.
 */
export function buildAnimalSubsetExport(
  allAnimals: readonly Animal[],
  selectedIds: readonly string[],
  options: AnimalSubsetExportOptions = {}
): AnimalSubsetExportFile {
  const subset = collectAnimalSubsetWithAncestors(allAnimals, selectedIds);
  const includedIds = new Set(subset.animals.map((animal) => animal.id));
  const includePhotos = options.includePhotos === true;
  const photos = includePhotos
    ? (options.photos ?? []).filter((photo) => includedIds.has(photo.animalId))
    : [];
  const selectedCount = subset.animals.length - subset.includedAncestorCount;
  const filename = `${sanitizeSlug(options.workspaceName ?? 'pedigree')}-animal-subset-${subset.animals.length}-animals.json`;
  const payload = {
    format: ANIMAL_SUBSET_FORMAT_ID,
    formatLabel: 'Portable Animal Subset Share (JSON)',
    transferShape: 'animal-subset',
    exportedAtIsoUtc: options.exportedAtIsoUtc ?? new Date().toISOString(),
    warning: ANIMAL_SUBSET_WARNING,
    selectedCount,
    ancestorCount: subset.includedAncestorCount,
    missingAncestorIds: subset.missingAncestorIds,
    includesPhotos: includePhotos,
    animals: subset.animals,
    ...(includePhotos ? { animalPhotos: photos } : {}),
  };

  return {
    filename,
    mimeType: 'application/json;charset=utf-8',
    content: JSON.stringify(payload, null, 2),
    selectedCount,
    ancestorCount: subset.includedAncestorCount,
    missingAncestorIds: subset.missingAncestorIds,
    photoCount: photos.length,
  };
}
