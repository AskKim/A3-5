/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Finds animals that share an ear number or tattoo at the species uniqueness level.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Collision queries, clash grouping, override confirmation and same-sex duplicate-tattoo checks.
 */

import {
  Animal,
  BiologicalSex,
  EarNumberUniquenessLevel,
  isSameSpecies,
  normalizeBreedKey as normalizeTattooKey,
  normalizeEarNumberUniqueness,
} from '../models';
interface EarNumberCollisionQuery {
  tattoo: string;
  sex: BiologicalSex;
  species: string;
  breed?: string;
  variety?: string;
  /** Absent means the species default, `Sex`. */
  level?: EarNumberUniquenessLevel;
  animals: Animal[];
  excludeAnimalIds?: string[];
}

/**
 * Finds existing animals that share this ear number inside the species' uniqueness level.
 * `Species` compares the whole species, `Breed` and `Variety` widen the group each step, `Sex`
 * allows one number per sex, and `Always Allowed` never reports a collision.
 */
export function findEarNumberCollisions(query: EarNumberCollisionQuery): Animal[] {
  const level = normalizeEarNumberUniqueness(query.level);
  if (level === 'Always Allowed') return [];
  const tatKey = normalizeTattooKey(query.tattoo);
  if (!tatKey) return [];
  const excluded = new Set(query.excludeAnimalIds || []);
  const breedKey = normalizeTattooKey(query.breed);
  const varietyKey = normalizeTattooKey(query.variety);
  return query.animals.filter((a) => {
    if (excluded.has(a.id)) return false;
    if (!isSameSpecies(a.species, query.species)) return false;
    if (normalizeTattooKey(a.tattoo) !== tatKey) return false;
    switch (level) {
      case 'Species':
        return true;
      case 'Breed':
        return normalizeTattooKey(a.breed) === breedKey;
      case 'Variety':
        return normalizeTattooKey(a.variety) === varietyKey;
      case 'Sex':
        return a.sex === query.sex;
    }
  });
}

/** One shared ear number, grouped at the species' chosen level. */
interface EarNumberClashGroup {
  tattoo: string;
  animalIds: string[];
}

/**
 * Lists the ear numbers that more than one animal already shares at this level, so the species
 * settings screen can show the current clashes under the choice.
 */
export function listEarNumberClashGroups(
  animals: Animal[],
  level?: EarNumberUniquenessLevel
): EarNumberClashGroup[] {
  const resolved = normalizeEarNumberUniqueness(level);
  if (resolved === 'Always Allowed') return [];
  const groups = new Map<string, Animal[]>();
  for (const animal of animals) {
    const key = `${(animal.species || '').trim().toLowerCase()}|${earNumberGroupKey(animal, resolved)}`;
    if (!key.endsWith('|')) {
      const list = groups.get(key) || [];
      list.push(animal);
      groups.set(key, list);
    }
  }
  const out: EarNumberClashGroup[] = [];
  for (const list of groups.values()) {
    if (list.length > 1) {
      out.push({ tattoo: list[0].tattoo.trim(), animalIds: list.map((a) => a.id) });
    }
  }
  return out;
}

/** The map key a level groups one animal by; empty means "never a collision". */
export function earNumberGroupKey(animal: Animal, level: EarNumberUniquenessLevel): string {
  const tatKey = normalizeTattooKey(animal.tattoo);
  if (!tatKey) return '';
  switch (level) {
    case 'Species':
      return tatKey;
    case 'Breed':
      return `${tatKey}|b:${normalizeTattooKey(animal.breed)}`;
    case 'Variety':
      return `${tatKey}|v:${normalizeTattooKey(animal.variety)}`;
    case 'Sex':
      return `${tatKey}|s:${animal.sex}`;
    case 'Always Allowed':
      return '';
  }
}

export function isOverrideConfirmationValid(raw: string | undefined | null): boolean {
  return (raw || '').trim().toLowerCase() === 'override';
}

/**
 * Finds preexisting animals in the SAME species with the SAME sex and normalized tattoo/ear #.
 * Used during animal creation and bulk litter creation to discourage accidental duplicate IDs
 * unless the user explicitly types `override`.
 */
export function findSameSexDuplicateTattooCollisions(params: {
  tattoo: string;
  sex: BiologicalSex;
  species: string;
  animals: Animal[];
  excludeAnimalIds?: string[];
}): Animal[] {
  const tatKey = normalizeTattooKey(params.tattoo);
  if (!tatKey) return [];
  const excluded = new Set(params.excludeAnimalIds || []);
  return params.animals.filter(
    (a) =>
      !excluded.has(a.id) &&
      isSameSpecies(a.species, params.species) &&
      normalizeTattooKey(a.tattoo) === tatKey &&
      a.sex === params.sex
  );
}

/**
 * Finds all same-species duplicate tattoo peers (any sex) for informational/editing checks.
 */
export function findAllSpeciesDuplicateTattooPeers(params: {
  tattoo: string;
  species: string;
  animals: Animal[];
  excludeAnimalIds?: string[];
}): Animal[] {
  const tatKey = normalizeTattooKey(params.tattoo);
  if (!tatKey) return [];
  const excluded = new Set(params.excludeAnimalIds || []);
  return params.animals.filter(
    (a) =>
      !excluded.has(a.id) &&
      isSameSpecies(a.species, params.species) &&
      normalizeTattooKey(a.tattoo) === tatKey
  );
}

/**
 * Validates bulk litter offspring drafts against existing animals of the same species/sex
 * AND against other babies in the same litter batch.
 */
/** The note written on every kit a litter registers, so the same litter can be found again. */
