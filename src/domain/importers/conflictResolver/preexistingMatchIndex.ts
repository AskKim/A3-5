/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Finds the existing herd animal that an imported row refers to.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Indexed lookup by species and identity keys with parent-label helpers.
 */

import { Animal, isSampleTestingId } from '../../models';
import { PreexistingAnimalMatch } from './conflictTypes';
export function normStr(val: string | undefined | null): string {
  return (val || '').trim().toLowerCase();
}

/**
 * Matching index over one existing herd, by species then by each identity key.
 *
 * The rescan this replaces walked the whole herd up to five times per incoming
 * row — quadratic, 6.3 s to match 5,000 rows against a 5,000 herd (batch 11).
 * Lists keep herd order, so ambiguity answers are identical. Cached on the
 * herd array's identity and rebuilt if its length changes; animal records are
 * immutable snapshots, so a same-length array holds the same records.
 */
interface PreexistingMatchIndex {
  byId: Map<string, Animal[]>;
  byRegistration: Map<string, Animal[]>;
  byTag: Map<string, Animal[]>;
  byName: Map<string, Animal[]>;
}

const matchIndexCache = new WeakMap<
  Animal[],
  { length: number; bySpecies: Map<string, PreexistingMatchIndex>; position: Map<Animal, number> }
>();

function pushIndexed(map: Map<string, Animal[]>, key: string, animal: Animal): void {
  if (!key) return;
  const list = map.get(key);
  if (list) list.push(animal);
  else map.set(key, [animal]);
}

function preexistingMatchIndex(
  existingAnimals: Animal[],
  species: string
): { index: PreexistingMatchIndex; position: Map<Animal, number> } | null {
  let cached = matchIndexCache.get(existingAnimals);
  if (!cached || cached.length !== existingAnimals.length) {
    const bySpecies = new Map<string, PreexistingMatchIndex>();
    const position = new Map<Animal, number>();
    existingAnimals.forEach((animal, i) => position.set(animal, i));
    for (const animal of existingAnimals) {
      const speciesKey = normStr(animal.species);
      let index = bySpecies.get(speciesKey);
      if (!index) {
        index = { byId: new Map(), byRegistration: new Map(), byTag: new Map(), byName: new Map() };
        bySpecies.set(speciesKey, index);
      }
      pushIndexed(index.byId, normStr(animal.id), animal);
      pushIndexed(index.byRegistration, normStr(animal.registrationNumber), animal);
      pushIndexed(index.byTag, normStr(animal.tattoo), animal);
      pushIndexed(index.byName, normStr(animal.name), animal);
    }
    cached = { length: existingAnimals.length, bySpecies, position };
    matchIndexCache.set(existingAnimals, cached);
  }
  const index = cached.bySpecies.get(normStr(species));
  return index ? { index, position: cached.position } : null;
}

/** Same-species, same-name herd animals in herd order, sample rows excluded. */
export function findSameNameHerdAnimals(
  existingAnimals: Animal[],
  species: string,
  name: string | undefined
): Animal[] {
  const nameNorm = normStr(name);
  if (!nameNorm) return [];
  const index = preexistingMatchIndex(existingAnimals, species);
  return (index?.index.byName.get(nameNorm) ?? []).filter((a) => !isSampleTestingId(a.id));
}

/**
 * Finds a preexisting animal in `existingAnimals` within `speciesName` that represents
 * the same real-world animal as the incoming row.
 *
 * Note: Sample seed animals (`seed-...`) only match if their exact ID or exact Tag/Registration
 * matches, avoiding accidental collisions with unrelated real imports.
 */
export function findPreexistingAnimalMatch(
  existingAnimals: Animal[],
  params: {
    species: string;
    candidateDeterministicId: string;
    externalId?: string;
    tattoo?: string;
    registrationNumber?: string;
    name?: string;
    birthDateIso?: string;
  }
): PreexistingAnimalMatch | null {
  const found = preexistingMatchIndex(existingAnimals, params.species);
  if (!found) return null;
  const { index, position } = found;

  const extIdNorm = normStr(params.externalId);
  const candDetNorm = normStr(params.candidateDeterministicId);
  const regNorm = normStr(params.registrationNumber);
  const tattooNorm = normStr(params.tattoo);
  const nameNorm = normStr(params.name);
  const dobNorm = normStr(params.birthDateIso);

  // 1. Exact ID match (e.g. re-importing an updated HerdBoss export or matching UUID).
  // Herd order decides when both ids hit different animals, as the rescan did.
  const idHits = [
    ...(index.byId.get(candDetNorm) ?? []),
    ...(extIdNorm && extIdNorm !== candDetNorm ? (index.byId.get(extIdNorm) ?? []) : []),
  ];
  if (idHits.length > 0) {
    const first = idHits.reduce((a, b) =>
      (position.get(a) ?? 0) <= (position.get(b) ?? 0) ? a : b
    );
    return { animal: first, matchedBy: 'ID' };
  }

  // A shared registration/tag is not identity: when two herd animals carry
  // it, only a name (and birth date, when given) that singles one out may
  // match; otherwise the row imports as its own animal for the keeper to sort.
  const pickUnambiguous = (hits: Animal[]): Animal | null => {
    if (hits.length === 1) return hits[0];
    if (hits.length === 0 || !nameNorm) return null;
    const narrowed = hits.filter(
      (ex) =>
        normStr(ex.name) === nameNorm &&
        (!dobNorm || !normStr(ex.birthDateIso) || normStr(ex.birthDateIso) === dobNorm)
    );
    return narrowed.length === 1 ? narrowed[0] : null;
  };

  // 2. Non-empty Registration Number match within the same species
  if (regNorm) {
    const byReg = pickUnambiguous(index.byRegistration.get(regNorm) ?? []);
    if (byReg) {
      return { animal: byReg, matchedBy: 'Registration #' };
    }
  }

  // 3. Non-empty Tag / Tattoo match within the same species
  if (tattooNorm) {
    const byTag = pickUnambiguous(index.byTag.get(tattooNorm) ?? []);
    if (byTag) {
      return { animal: byTag, matchedBy: 'Tag / Tattoo' };
    }
  }

  const sameName = nameNorm ? (index.byName.get(nameNorm) ?? []) : [];

  // 4. Exact Name + Birth Date match (when tags don't explicitly contradict two distinct tagged animals)
  if (nameNorm && dobNorm) {
    const byNameDob = pickUnambiguous(sameName.filter((ex) => {
      if (isSampleTestingId(ex.id)) return false;
      if (normStr(ex.birthDateIso) !== dobNorm) return false;
      // If both records carry non-empty, different tags, treat them as distinct littermates/animals
      if (tattooNorm && normStr(ex.tattoo) && normStr(ex.tattoo) !== tattooNorm) return false;
      return true;
    }));
    if (byNameDob) {
      return { animal: byNameDob, matchedBy: 'Name & Birth Date' };
    }
  }

  // 5. Unique Name match when at least one side has no tag and birth dates don't conflict
  if (nameNorm && !/^animal #\d+$/i.test(nameNorm)) {
    const nameMatches = sameName.filter((ex) => {
      if (isSampleTestingId(ex.id)) return false;
      if (tattooNorm && normStr(ex.tattoo) && normStr(ex.tattoo) !== tattooNorm) return false;
      if (dobNorm && normStr(ex.birthDateIso) && normStr(ex.birthDateIso) !== dobNorm) {
        return false;
      }
      return true;
    });
    if (nameMatches.length === 1) {
      return { animal: nameMatches[0], matchedBy: 'Name' };
    }
  }

  return null;
}

export function formatParentLabel(
  parentId: string,
  allKnownAnimalsById: Map<string, Animal>
): string {
  if (!parentId) return 'Unlinked';
  const found = allKnownAnimalsById.get(parentId);
  if (!found) return parentId;
  return found.tattoo ? `${found.name} (${found.tattoo})` : found.name;
}

export function isSameParentAnimal(
  existingParentId: string,
  incomingParentId: string,
  allKnownAnimalsById: Map<string, Animal>
): boolean {
  if (existingParentId === incomingParentId) return true;
  const ex = allKnownAnimalsById.get(existingParentId);
  const inc = allKnownAnimalsById.get(incomingParentId);
  if (!ex || !inc) return false;
  if (ex.tattoo && inc.tattoo && normStr(ex.tattoo) === normStr(inc.tattoo)) return true;
  if (
    ex.registrationNumber &&
    inc.registrationNumber &&
    normStr(ex.registrationNumber) === normStr(inc.registrationNumber)
  ) {
    return true;
  }
  return normStr(ex.name) === normStr(inc.name) && normStr(ex.name) !== '';
}

