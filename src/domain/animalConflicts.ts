/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Spots clashes when importing - duplicate tattoos, contradictory records - and flags them for attention instead of quietly overwriting.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure TypeScript Animal Conflict Detection, Duplicate-Tattoo Override Guard &
 * Import Attention Engine (`src/domain/animalConflicts.ts`).
 *
 * CROSS-PLATFORM MIGRATION GUARDRAIL:
 * 100% pure TypeScript with zero browser DOM (`window`, `document`) or Node dependencies.
 * Runs identically in Web PWA, Node.js tests, and React Native / Expo.
 *
 * Covers:
 * - Same-species duplicate ear # / tattoo detection (with same-sex collision emphasis on creation)
 * - Explicit `"override"` confirmation verification
 * - Parent sex mismatch detection (Sire != Male, Dam != Female)
 * - Non-blocking import conflict alerting & `needsAttention` flagging
 * - Per-animal conflict ignore state that clears urgent attention while retaining soft warnings
 */

import {
  Animal,
  AnimalConflictKind,
  BiologicalSex,
  BreedingRecord,
  EarNumberUniquenessLevel,
  applyAnimalNamePrefix,
  generateUuid,
  isSameSpecies,
  normalizeBreedKey as normalizeTattooKey,
  normalizeEarNumberUniqueness,
  normalizeIgnoredConflicts,
  nowIsoUtc,
} from './models';

interface DuplicateTattooPeer {
  peer: Animal;
  sameSex: boolean;
}

interface ParentSexMismatchDetail {
  role: 'sire' | 'dam';
  expectedSex: 'Male' | 'Female';
  parent: Animal;
  actualSex: BiologicalSex;
}

export interface AnimalConflictSummary {
  animalId: string;
  species: string;
  duplicateTattooPeers: DuplicateTattooPeer[];
  /** The grouping this summary used, so the dialog and the species screen can name it. */
  duplicateTattooLevel: EarNumberUniquenessLevel;
  sireSexMismatch: ParentSexMismatchDetail | null;
  damSexMismatch: ParentSexMismatchDetail | null;
  conflictKinds: AnimalConflictKind[];
  ignoredKinds: AnimalConflictKind[];
  activeKinds: AnimalConflictKind[];
  hasAnyConflict: boolean;
  hasActiveConflict: boolean;
  isIgnoredWithSoftWarning: boolean;
  headlineReasons: string[];
}

export interface LitterOffspringDraft {
  index: number;
  name: string;
  tattoo: string;
  sex: BiologicalSex;
}

interface LitterTattooConflictDetail {
  rowIndex: number;
  tattoo: string;
  sex: BiologicalSex;
  existingMatches: Animal[];
  batchPeerIndices: number[];
}

export interface ImportConflictFlagResult {
  animals: Animal[];
  newlyFlaggedIds: string[];
  conflictedAnimalIds: string[];
  duplicateTattooAnimalCount: number;
  parentSexMismatchAnimalCount: number;
  alertMessage: string | null;
}

/** One ear-number collision question, answered at the level the species chose. */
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
function earNumberGroupKey(animal: Animal, level: EarNumberUniquenessLevel): string {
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
function buildLitterNotes(sireName: string, damName: string): string {
  return `Auto-registered from ${sireName} × ${damName} litter.`;
}

/** The note written on an opt-in stillborn record, kept apart from the live litter marker. */
function buildStillbornLitterNotes(sireName: string, damName: string): string {
  return `Auto-registered stillborn from ${sireName} × ${damName} litter.`;
}

/**
 * Finds the kit animals an existing breeding record already created. Reopening a kindled litter
 * updates these records instead of creating a second set. A different litter from the same pair is
 * told apart by its birth date.
 */
export function listBreedingLitterKits(
  breeding: Pick<
    BreedingRecord,
    'sireId' | 'damId' | 'sireName' | 'damName' | 'actualBirthDateIso' | 'offspringCreated'
  >,
  animals: Animal[],
  birthDateOverride?: string
): Animal[] {
  const marker = buildLitterNotes(breeding.sireName, breeding.damName);
  const stillbornMarker = buildStillbornLitterNotes(breeding.sireName, breeding.damName);
  const pairKits = animals.filter(
    (a) =>
      a.id !== breeding.sireId &&
      a.id !== breeding.damId &&
      a.sireId === breeding.sireId &&
      a.damId === breeding.damId &&
      !(a.notes || '').startsWith(stillbornMarker)
  );
  if (pairKits.length === 0) return [];
  const marked = pairKits.filter((a) => (a.notes || '').startsWith(marker));
  const candidates = marked.length > 0 ? marked : pairKits;
  const dates = [breeding.actualBirthDateIso, birthDateOverride]
    .filter((d): d is string => Boolean(d && /^\d{4}-\d{2}-\d{2}/.test(d)))
    .map((d) => d.slice(0, 10));
  if (dates.length > 0) {
    return candidates.filter((a) => dates.includes((a.birthDateIso || '').slice(0, 10)));
  }
  return breeding.offspringCreated ? candidates : [];
}

/** Finds the opt-in stillborn records already made for a breeding, so a resave never duplicates them. */
export function listBreedingStillbornRecords(
  breeding: Pick<
    BreedingRecord,
    'sireId' | 'damId' | 'sireName' | 'damName' | 'actualBirthDateIso' | 'offspringCreated'
  >,
  animals: Animal[],
  birthDateOverride?: string
): Animal[] {
  const marker = buildStillbornLitterNotes(breeding.sireName, breeding.damName);
  const candidates = animals.filter(
    (a) =>
      a.id !== breeding.sireId &&
      a.id !== breeding.damId &&
      a.sireId === breeding.sireId &&
      a.damId === breeding.damId &&
      (a.notes || '').startsWith(marker)
  );
  if (candidates.length === 0) return [];
  const dates = [breeding.actualBirthDateIso, birthDateOverride]
    .filter((d): d is string => Boolean(d && /^\d{4}-\d{2}-\d{2}/.test(d)))
    .map((d) => d.slice(0, 10));
  if (dates.length > 0) {
    return candidates.filter((a) => dates.includes((a.birthDateIso || '').slice(0, 10)));
  }
  return breeding.offspringCreated ? candidates : [];
}

function freeUniqueValue(base: string, taken: Set<string>): string {
  let value = base;
  for (let n = 2; taken.has(value.trim().toLowerCase()); n++) value = `${base}-${n}`;
  taken.add(value.trim().toLowerCase());
  return value;
}

interface LitterStillbornPlan {
  kits: Animal[];
  createdCount: number;
}

/**
 * Builds the opt-in stillborn records for a kindling: one Deceased animal per stillborn young,
 * dated on the birth date, inheriting the same breed and variety as the live kits. Existing records
 * are never returned or deleted.
 */
export function planLitterStillbornRecords(params: {
  breeding: BreedingRecord;
  existingStillborn: Animal[];
  stillbornCount: number;
  animals: Animal[];
  speciesName: string;
  offspringLabel: string;
  defaultAnimalPrefix?: string | undefined;
  dam?: Animal;
  sire?: Animal;
  ownerName: string;
  breederName: string;
  birthDateIso: string;
  ts: string;
}): LitterStillbornPlan {
  const {
    breeding,
    existingStillborn,
    stillbornCount,
    animals,
    speciesName,
    offspringLabel,
    defaultAnimalPrefix,
    dam,
    sire,
    ownerName,
    breederName,
    birthDateIso,
    ts,
  } = params;
  const kits: Animal[] = [];
  let createdCount = 0;
  const target = Math.min(16, Math.max(0, Math.round(Number(stillbornCount) || 0)));
  if (target <= existingStillborn.length) return { kits, createdCount };
  const takenNames = new Set(animals.map((a) => a.name.trim().toLowerCase()));
  const takenTattoos = new Set(animals.map((a) => a.tattoo.trim().toLowerCase()));
  const freeValue = freeUniqueValue;
  const dateIso = birthDateIso || breeding.expectedDueDateIso;
  const prefix = (dam?.tattoo || speciesName.slice(0, 3).toUpperCase()).slice(0, 6);
  for (let i = existingStillborn.length + 1; i <= target; i++) {
    const fallbackTattoo = `${prefix}-SB${i}`;
    const fallbackName = applyAnimalNamePrefix(
      `${breeding.damName} ${offspringLabel} Stillborn #${i}`,
      defaultAnimalPrefix
    );
    kits.push({
      id: generateUuid(),
      tattoo: freeValue(fallbackTattoo, takenTattoos),
      name: freeValue(fallbackName, takenNames),
      species: speciesName,
      breed: dam?.breed || sire?.breed || '',
      variety: dam?.variety || sire?.variety || '',
      sex: i % 2 === 0 ? 'Male' : 'Female',
      status: 'Deceased',
      archived: false,
      birthDateIso: dateIso,
      deceasedDateIso: dateIso,
      deathCause: 'Stillborn',
      weightGrams: 0,
      genotype: [],
      genotypeRaw: '',
      registrationNumber: '',
      grandChampionNumber: '',
      legsCount: 0,
      cageLocation: dam?.cageLocation || '',
      breederName,
      ownerName,
      ownershipType: 'Owned',
      sireId: breeding.sireId,
      damId: breeding.damId,
      notes: buildStillbornLitterNotes(breeding.sireName, breeding.damName),
      _rev: 1,
      createdAt: ts,
      updatedAt: ts,
    });
    createdCount += 1;
  }
  return { kits, createdCount };
}

interface LitterKitPlan {
  kits: Animal[];
  createdCount: number;
  updatedCount: number;
}

/**
 * Builds the kit records for a litter outcome: update a litter's own existing kits on a save
 * again, create only the missing ones, and never return the same kit twice.
 */
export function planLitterKitRecords(params: {
  breeding: BreedingRecord;
  existingKits: Animal[];
  drafts?: Array<Pick<LitterOffspringDraft, 'name' | 'tattoo' | 'sex'>>;
  effectiveCount: number;
  animals: Animal[];
  speciesName: string;
  offspringLabel: string;
  defaultAnimalPrefix?: string | undefined;
  dam?: Animal;
  sire?: Animal;
  ownerName: string;
  breederName: string;
  birthDateIso: string;
  weanedDateIso?: string;
  ts: string;
  nextRev: (id: string, rev?: number) => number;
}): LitterKitPlan {
  const {
    breeding,
    existingKits,
    drafts,
    effectiveCount,
    animals,
    speciesName,
    offspringLabel,
    defaultAnimalPrefix,
    dam,
    sire,
    ownerName,
    breederName,
    birthDateIso,
    weanedDateIso,
    ts,
    nextRev,
  } = params;
  const kits: Animal[] = [];
  let createdCount = 0;
  let updatedCount = 0;
  if (effectiveCount <= 0) return { kits, createdCount, updatedCount };
  const takenNames = new Set(animals.map((a) => a.name.trim().toLowerCase()));
  const takenTattoos = new Set(animals.map((a) => a.tattoo.trim().toLowerCase()));
  const freeValue = freeUniqueValue;
  const keepValue = (value: string, taken: Set<string>): string => {
    taken.add(value.toLowerCase());
    return value;
  };
  for (let i = 1; i <= effectiveCount; i++) {
    const draftItem = drafts?.[i - 1];
    const fallbackTattoo = `${(dam?.tattoo || speciesName.slice(0, 3).toUpperCase()).slice(0, 6)}-K${i}`;
    const fallbackName = applyAnimalNamePrefix(
      `${breeding.damName} ${offspringLabel} #${i}`,
      defaultAnimalPrefix
    );
    const typedName = draftItem?.name?.trim() || '';
    const typedTattoo = draftItem?.tattoo?.trim() || '';
    const previousKit = existingKits[i - 1];
    if (previousKit) {
      const kitRev = nextRev(previousKit.id, previousKit._rev);
      kits.push({
        ...previousKit,
        name: typedName ? keepValue(typedName, takenNames) : keepValue(previousKit.name, takenNames),
        tattoo: typedTattoo
          ? keepValue(typedTattoo, takenTattoos)
          : keepValue(previousKit.tattoo, takenTattoos),
        sex: draftItem?.sex || previousKit.sex,
        birthDateIso: birthDateIso || previousKit.birthDateIso,
        ...(weanedDateIso ? { weanedDateIso } : {}),
        cageLocation: previousKit.cageLocation || dam?.cageLocation || '',
        updatedAt: ts,
        _rev: kitRev,
      });
      updatedCount += 1;
      continue;
    }
    kits.push({
      id: generateUuid(),
      tattoo: typedTattoo ? keepValue(typedTattoo, takenTattoos) : freeValue(fallbackTattoo, takenTattoos),
      name: typedName ? keepValue(typedName, takenNames) : freeValue(fallbackName, takenNames),
      species: speciesName,
      breed: dam?.breed || sire?.breed || '',
      variety: dam?.variety || sire?.variety || '',
      sex: draftItem?.sex || (i % 2 === 0 ? 'Male' : 'Female'),
      status: 'Kit',
      archived: false,
      birthDateIso: birthDateIso || breeding.expectedDueDateIso,
      ...(weanedDateIso ? { weanedDateIso } : {}),
      weightGrams: 0,
      genotype: [],
      genotypeRaw: '',
      registrationNumber: '',
      grandChampionNumber: '',
      legsCount: 0,
      cageLocation: dam?.cageLocation || '',
      breederName,
      ownerName,
      ownershipType: 'Owned',
      sireId: breeding.sireId,
      damId: breeding.damId,
      notes: buildLitterNotes(breeding.sireName, breeding.damName),
      _rev: 1,
      createdAt: ts,
      updatedAt: ts,
    });
    createdCount += 1;
  }
  return { kits, createdCount, updatedCount };
}

export function findLitterOffspringTattooConflicts(
  drafts: LitterOffspringDraft[],
  species: string,
  existingAnimals: Animal[]
): LitterTattooConflictDetail[] {
  const results: LitterTattooConflictDetail[] = [];
  const draftKeys = drafts.map((d) => normalizeTattooKey(d.tattoo));

  // Index existing animals and batch drafts once by tattoo + sex, so a large litter or
  // herd is one pass instead of a scan per draft.
  const existingByKey = new Map<string, Animal[]>();
  for (const a of existingAnimals) {
    if (!isSameSpecies(a.species, species)) continue;
    const key = normalizeTattooKey(a.tattoo);
    if (!key) continue;
    const groupKey = `${key}\u0000${a.sex}`;
    const list = existingByKey.get(groupKey);
    if (list) list.push(a);
    else existingByKey.set(groupKey, [a]);
  }
  const batchPeersByKey = new Map<string, number[]>();
  for (let j = 0; j < drafts.length; j++) {
    const key = draftKeys[j];
    if (!key) continue;
    const groupKey = `${key}\u0000${drafts[j].sex}`;
    const list = batchPeersByKey.get(groupKey);
    if (list) list.push(j);
    else batchPeersByKey.set(groupKey, [j]);
  }

  for (let i = 0; i < drafts.length; i++) {
    const draft = drafts[i];
    const tatKey = draftKeys[i];
    if (!tatKey) continue;

    const groupKey = `${tatKey}\u0000${draft.sex}`;
    const existingMatches = (existingByKey.get(groupKey) ?? []).slice();
    const batchPeerIndices = (batchPeersByKey.get(groupKey) ?? []).filter((j) => j !== i);

    if (existingMatches.length > 0 || batchPeerIndices.length > 0) {
      results.push({
        rowIndex: draft.index,
        tattoo: draft.tattoo.trim(),
        sex: draft.sex,
        existingMatches,
        batchPeerIndices,
      });
    }
  }

  return results;
}

/**
 * Finds existing offspring within the same species that currently reference `parentId`
 * as their Sire or Dam so sex changes can be prevented before creating a mismatch.
 */
export function findOffspringRequiringParentSex(
  parentId: string,
  species: string,
  animals: Animal[]
): { asSireOf: Animal[]; asDamOf: Animal[] } {
  if (!parentId) return { asSireOf: [], asDamOf: [] };
  const asSireOf: Animal[] = [];
  const asDamOf: Animal[] = [];
  for (const a of animals) {
    if (!isSameSpecies(a.species, species) || a.id === parentId) continue;
    if (a.sireId === parentId) asSireOf.push(a);
    if (a.damId === parentId) asDamOf.push(a);
  }
  return { asSireOf, asDamOf };
}

/**
 * Computes live per-animal conflict summaries across all animals (strictly species-isolated).
 */
export function analyzeWorkspaceAnimalConflicts(
  animals: Animal[],
  options?: { levelForSpecies?: (species: string) => EarNumberUniquenessLevel }
): Map<string, AnimalConflictSummary> {
  const result = new Map<string, AnimalConflictSummary>();

  const bySpecies = new Map<string, Animal[]>();
  for (const a of animals) {
    const spKey = (a.species || '').trim().toLowerCase();
    const list = bySpecies.get(spKey) || [];
    list.push(a);
    bySpecies.set(spKey, list);
  }

  for (const speciesGroup of bySpecies.values()) {
    const byId = new Map<string, Animal>();
    const byTattoo = new Map<string, Animal[]>();
    const speciesName = speciesGroup[0]?.species ?? '';
    // Without a resolver the grouping stays species-wide, which is what imports have always used.
    const level: EarNumberUniquenessLevel = options?.levelForSpecies
      ? normalizeEarNumberUniqueness(options.levelForSpecies(speciesName))
      : 'Species';

    for (const a of speciesGroup) {
      byId.set(a.id, a);
      const groupKey = earNumberGroupKey(a, level);
      if (groupKey) {
        const list = byTattoo.get(groupKey) || [];
        list.push(a);
        byTattoo.set(groupKey, list);
      }
    }

    for (const a of speciesGroup) {
      const groupKey = earNumberGroupKey(a, level);
      const duplicateTattooPeers: DuplicateTattooPeer[] = groupKey
        ? (byTattoo.get(groupKey) || [])
            .filter((peer) => peer.id !== a.id)
            .map((peer) => ({
              peer,
              sameSex: peer.sex === a.sex,
            }))
        : [];

      let sireSexMismatch: ParentSexMismatchDetail | null = null;
      if (a.sireId) {
        const sire = byId.get(a.sireId);
        if (sire && sire.id !== a.id && sire.sex !== 'Male') {
          sireSexMismatch = {
            role: 'sire',
            expectedSex: 'Male',
            parent: sire,
            actualSex: sire.sex,
          };
        }
      }

      let damSexMismatch: ParentSexMismatchDetail | null = null;
      if (a.damId) {
        const dam = byId.get(a.damId);
        if (dam && dam.id !== a.id && dam.sex !== 'Female') {
          damSexMismatch = {
            role: 'dam',
            expectedSex: 'Female',
            parent: dam,
            actualSex: dam.sex,
          };
        }
      }

      const conflictKinds: AnimalConflictKind[] = [];
      if (duplicateTattooPeers.length > 0) {
        conflictKinds.push('duplicate_tattoo');
      }
      if (sireSexMismatch || damSexMismatch) {
        conflictKinds.push('parent_sex_mismatch');
      }

      const rawIgnored = normalizeIgnoredConflicts(a.ignoredConflicts);
      const ignoredKinds = conflictKinds.filter((k) => rawIgnored.includes(k));
      const activeKinds = conflictKinds.filter((k) => !ignoredKinds.includes(k));

      const headlineReasons: string[] = [];
      if (duplicateTattooPeers.length > 0) {
        const sameSexCount = duplicateTattooPeers.filter((p) => p.sameSex).length;
        headlineReasons.push(
          sameSexCount > 0
            ? `Duplicate tattoo "${a.tattoo.trim()}" (${sameSexCount} same-sex match${sameSexCount === 1 ? '' : 'es'})`
            : `Duplicate tattoo "${a.tattoo.trim()}" (${duplicateTattooPeers.length} match${duplicateTattooPeers.length === 1 ? '' : 'es'} in species)`
        );
      }
      if (sireSexMismatch) {
        headlineReasons.push(
          `Sire "${sireSexMismatch.parent.name}" is recorded as ${sireSexMismatch.actualSex}`
        );
      }
      if (damSexMismatch) {
        headlineReasons.push(
          `Dam "${damSexMismatch.parent.name}" is recorded as ${damSexMismatch.actualSex}`
        );
      }

      result.set(a.id, {
        animalId: a.id,
        species: a.species,
        duplicateTattooPeers,
        duplicateTattooLevel: level,
        sireSexMismatch,
        damSexMismatch,
        conflictKinds,
        ignoredKinds,
        activeKinds,
        hasAnyConflict: conflictKinds.length > 0,
        hasActiveConflict: activeKinds.length > 0,
        isIgnoredWithSoftWarning: conflictKinds.length > 0 && activeKinds.length === 0,
        headlineReasons,
      });
    }
  }

  return result;
}

/**
 * Flags animals involved in active duplicate-tattoo or parent-sex-mismatch conflicts
 * after an import WITHOUT blocking the import.
 *
 * - If `importedAnimalIds` is provided (merge / platform import), flags imported animals AND any
 *   existing herd peers newly colliding with those imported animals (unless ignored).
 * - If `importedAnimalIds` is omitted (full backup replace), evaluates the entire imported herd.
 */
export function applyImportConflictAttentionFlags(
  animals: Animal[],
  importedAnimalIds?: Set<string>
): ImportConflictFlagResult {
  const summaries = analyzeWorkspaceAnimalConflicts(animals);
  const ts = nowIsoUtc();

  const touchedIds = new Set<string>();
  const newlyFlaggedIds: string[] = [];
  const dupAnimals = new Set<string>();
  const mismatchAnimals = new Set<string>();

  const nextAnimals = animals.map((animal) => {
    const summary = summaries.get(animal.id);
    if (!summary || !summary.hasActiveConflict) {
      return animal;
    }

    const involvesImport =
      !importedAnimalIds ||
      importedAnimalIds.has(animal.id) ||
      summary.duplicateTattooPeers.some((p) => importedAnimalIds.has(p.peer.id)) ||
      (summary.sireSexMismatch ? importedAnimalIds.has(summary.sireSexMismatch.parent.id) : false) ||
      (summary.damSexMismatch ? importedAnimalIds.has(summary.damSexMismatch.parent.id) : false);

    if (!involvesImport) {
      return animal;
    }

    touchedIds.add(animal.id);
    if (summary.activeKinds.includes('duplicate_tattoo')) {
      dupAnimals.add(animal.id);
    }
    if (summary.activeKinds.includes('parent_sex_mismatch')) {
      mismatchAnimals.add(animal.id);
    }

    if (animal.needsAttention) {
      return animal;
    }
    newlyFlaggedIds.push(animal.id);
    return {
      ...animal,
      needsAttention: true,
      updatedAt: animal.updatedAt || ts,
    };
  });

  const conflictedAnimalIds = Array.from(touchedIds);
  const parts: string[] = [];
  if (dupAnimals.size > 0) {
    parts.push(`${dupAnimals.size} with duplicate ID/tattoo`);
  }
  if (mismatchAnimals.size > 0) {
    parts.push(`${mismatchAnimals.size} with parent sex mismatch`);
  }

  const alertMessage =
    conflictedAnimalIds.length > 0
      ? `Import completed with ${conflictedAnimalIds.length} record(s) needing review (${parts.join(', ')}). Profiles & pedigrees were flagged for attention.`
      : null;

  return {
    animals: nextAnimals,
    newlyFlaggedIds,
    conflictedAnimalIds,
    duplicateTattooAnimalCount: dupAnimals.size,
    parentSexMismatchAnimalCount: mismatchAnimals.size,
    alertMessage,
  };
}

/**
 * The card an import shows about the animals it flagged, built once for both import doors: the
 * platform merge and the snapshot installer. `extraMessage` lets a merge add its own note, and
 * `extraCount` adds the rows it skipped, so the card's number never disagrees with the toast.
 */
export function describeImportConflictCard(
  flagRes: ImportConflictFlagResult,
  extraMessage?: string | null,
  extraCount = 0
): { message: string; speciesNames: string[]; conflictedCount: number } | null {
  const message = [flagRes.alertMessage, extraMessage].filter(Boolean).join(' ');
  if (!message) return null;
  const conflicted = new Set(flagRes.conflictedAnimalIds);
  return {
    message,
    speciesNames: [
      ...new Set(
        flagRes.animals.filter((a) => conflicted.has(a.id)).map((a) => a.species)
      ),
    ],
    conflictedCount: flagRes.conflictedAnimalIds.length + extraCount,
  };
}

/**
 * Ranks animals so Active Conflicts come first, Ignored Soft Warnings second, and clean animals third.
 */
export function getConflictSortPriority(summary: AnimalConflictSummary | undefined): number {
  if (!summary || !summary.hasAnyConflict) return 2;
  if (summary.hasActiveConflict) return 0;
  return 1;
}

/**
 * The animal copy an editor opened on, plus the workspace restore stamp captured at open.
 * The stamp is internal save-guard bookkeeping and is never stored on the animal row.
 */
type OpenedAnimalBase = Animal & {
  readonly _openedAtRestoreIso?: string;
};

export const STALE_ANIMAL_SAVE_MESSAGE =
  'This animal changed in another tab. Reload it to see the saved copy.';

export type AnimalSaveDraft = Omit<Animal, 'id' | 'createdAt' | 'updatedAt'> & {
  id?: string;
  createdAt?: string;
  _concurrentBase?: OpenedAnimalBase;
  _forceConcurrentOverwrite?: boolean;
};

export interface AnimalConcurrentConflictField {
  field: keyof Animal;
  label: string;
}

export class ConcurrentEditConflictError extends Error {
  readonly conflictingFields: AnimalConcurrentConflictField[];
  /** Fields only the other tab changed; a forced overwrite replaces these too. */
  readonly mergedRemoteFields: AnimalConcurrentConflictField[];
  /** Every field the forced overwrite writes differently from the stored copy. */
  readonly overwriteFields: AnimalConcurrentConflictField[];
  readonly remoteAnimal: Animal | null;
  /** True when the stored animal moved past the open form: only reload is allowed. */
  readonly reloadOnly: boolean;

  constructor(
    conflictingFields: AnimalConcurrentConflictField[],
    remoteAnimal: Animal | null,
    message?: string,
    options?: {
      reloadOnly?: boolean;
      mergedRemoteFields?: AnimalConcurrentConflictField[];
      overwriteFields?: AnimalConcurrentConflictField[];
    }
  ) {
    super(message || 'This animal changed in another tab.');
    this.name = 'ConcurrentEditConflictError';
    this.conflictingFields = conflictingFields;
    this.mergedRemoteFields = options?.mergedRemoteFields ?? [];
    this.overwriteFields = options?.overwriteFields ?? [
      ...conflictingFields,
      ...this.mergedRemoteFields,
    ];
    this.remoteAnimal = remoteAnimal;
    this.reloadOnly = options?.reloadOnly ?? false;
  }
}

const MERGEABLE_ANIMAL_FIELDS: Array<{ field: keyof Animal; label: string }> = [
  { field: 'name', label: 'Name' },
  { field: 'tattoo', label: 'ID' },
  { field: 'breed', label: 'Breed' },
  { field: 'variety', label: 'Variety / Color' },
  { field: 'sex', label: 'Sex' },
  { field: 'status', label: 'Status' },
  { field: 'archived', label: 'Archived' },
  { field: 'needsAttention', label: 'Needs Attention' },
  { field: 'ignoredConflicts', label: 'Ignored Conflicts' },
  { field: 'birthDateIso', label: 'Birth Date' },
  { field: 'weightGrams', label: 'Weight' },
  { field: 'genotypeRaw', label: 'Genotype' },
  { field: 'genotype', label: 'Parsed Genotype' },
  { field: 'rufusLevel', label: 'Rufus Modifier' },
  { field: 'suspectedCarrierOf', label: 'Suspected Carriers' },
  { field: 'confirmedCarrierOf', label: 'Confirmed Carriers' },
  { field: 'clearedCarrierOf', label: 'Cleared Carriers' },
  { field: 'registrationNumber', label: 'Registration #' },
  { field: 'grandChampionNumber', label: 'Grand Champion #' },
  { field: 'legsCount', label: 'Legs Count' },
  { field: 'cageLocation', label: 'Cage / Pen' },
  { field: 'breederName', label: 'Breeder' },
  { field: 'ownerName', label: 'Owner' },
  { field: 'ownershipType', label: 'Ownership Type' },
  { field: 'culled', label: 'Culled' },
  { field: 'cullDateIso', label: 'Cull Date' },
  { field: 'cullReason', label: 'Cull Reason' },
  { field: 'deceasedDateIso', label: 'Deceased Date' },
  { field: 'deathCause', label: 'Cause of Death' },
  { field: 'soldDateIso', label: 'Sold Date' },
  { field: 'salePriceCents', label: 'Sale Price' },
  { field: 'purchaseCostCents', label: 'Purchase Cost' },
  { field: 'buyerName', label: 'Buyer' },
  { field: 'forSale', label: 'For Sale' },
  { field: 'askingPriceCents', label: 'Asking Price' },
  { field: 'saleNotes', label: 'Sale Notes' },
  { field: 'sireId', label: 'Sire' },
  { field: 'damId', label: 'Dam' },
  { field: 'notes', label: 'Notes' },
];

function isFieldEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if ((a === undefined || a === null || a === '') && (b === undefined || b === null || b === '')) {
    return true;
  }
  if (typeof a !== typeof b) return false;
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    return JSON.stringify(a) === JSON.stringify(b);
  }
  if (typeof a === 'object' && a !== null && b !== null) {
    return JSON.stringify(a) === JSON.stringify(b);
  }
  return false;
}

/** Every data field `upsertAnimalRow` writes, except the row's bookkeeping fields. */
const ANIMAL_OVERWRITE_FIELDS: ReadonlyArray<AnimalConcurrentConflictField> = [
  { field: 'tattoo', label: 'ID' },
  { field: 'name', label: 'Name' },
  { field: 'species', label: 'Species' },
  { field: 'breed', label: 'Breed' },
  { field: 'variety', label: 'Variety / Color' },
  { field: 'sex', label: 'Sex' },
  { field: 'status', label: 'Status' },
  { field: 'archived', label: 'Archived' },
  { field: 'deletedAtIso', label: 'Deleted At' },
  { field: 'needsAttention', label: 'Needs Attention' },
  { field: 'ignoredConflicts', label: 'Ignored Conflicts' },
  { field: 'needsFixLater', label: 'Needs Fix Later' },
  { field: 'birthDateIso', label: 'Birth Date' },
  { field: 'weanedDateIso', label: 'Weaned Date' },
  { field: 'weightGrams', label: 'Weight' },
  { field: 'genotypeRaw', label: 'Genotype' },
  { field: 'genotype', label: 'Parsed Genotype' },
  { field: 'rufusLevel', label: 'Rufus Modifier' },
  { field: 'suspectedCarrierOf', label: 'Suspected Carriers' },
  { field: 'confirmedCarrierOf', label: 'Confirmed Carriers' },
  { field: 'clearedCarrierOf', label: 'Cleared Carriers' },
  { field: 'registrationNumber', label: 'Registration #' },
  { field: 'grandChampionNumber', label: 'Grand Champion #' },
  { field: 'legsCount', label: 'Legs Count' },
  { field: 'cageLocation', label: 'Cage / Pen' },
  { field: 'breederName', label: 'Breeder' },
  { field: 'ownerName', label: 'Owner' },
  { field: 'ownershipType', label: 'Ownership Type' },
  { field: 'culled', label: 'Culled' },
  { field: 'cullKind', label: 'Cull Kind' },
  { field: 'cullDateIso', label: 'Cull Date' },
  { field: 'cullReason', label: 'Cull Reason' },
  { field: 'deceasedDateIso', label: 'Deceased Date' },
  { field: 'deathCause', label: 'Cause of Death' },
  { field: 'soldDateIso', label: 'Sold Date' },
  { field: 'salePriceCents', label: 'Sale Price' },
  { field: 'purchaseCostCents', label: 'Purchase Cost' },
  { field: 'buyerName', label: 'Buyer' },
  { field: 'forSale', label: 'For Sale' },
  { field: 'askingPriceCents', label: 'Asking Price' },
  { field: 'saleNotes', label: 'Sale Notes' },
  { field: 'sireId', label: 'Sire' },
  { field: 'damId', label: 'Dam' },
  { field: 'notes', label: 'Notes' },
  { field: 'offloadedColdKey', label: 'Offloaded Cold Key' },
  { field: 'offloadedAtIso', label: 'Offloaded At' },
];

/** Fields the forced overwrite changes between the stored copy and the local candidate. */
export function getAnimalOverwriteChangedFields(
  remote: Animal,
  local: Animal
): AnimalConcurrentConflictField[] {
  return ANIMAL_OVERWRITE_FIELDS.filter(
    (entry) => !isFieldEqual(remote[entry.field], local[entry.field])
  );
}

interface ConcurrentAnimalMergeResult {
  status: 'no_conflict' | 'merged' | 'conflict';
  mergedAnimal: Animal;
  mergedRemoteFields: AnimalConcurrentConflictField[];
  conflictingFields: AnimalConcurrentConflictField[];
}

/**
 * Performs a 3-way field-level merge between `base` (when editor opened), `remote` (latest
 * persisted record from another tab), and `local` (unsaved editor draft).
 * Disjoint edits are safely combined; same-field collisions are flagged instead of silently overwriting.
 */
export function mergeConcurrentAnimalEdit(params: {
  base: Animal;
  remote: Animal;
  local: Animal;
}): ConcurrentAnimalMergeResult {
  const { base, remote, local } = params;
  const hasRemoteRevisionChange =
    remote.updatedAt !== base.updatedAt ||
    (typeof base._rev === 'number' && typeof remote._rev === 'number' && remote._rev !== base._rev);

  if (!hasRemoteRevisionChange) {
    return {
      status: 'no_conflict',
      mergedAnimal: local,
      mergedRemoteFields: [],
      conflictingFields: [],
    };
  }

  const merged: Record<string, unknown> = { ...remote };
  const mergedRemoteFields: AnimalConcurrentConflictField[] = [];
  const conflictingFields: AnimalConcurrentConflictField[] = [];

  for (const entry of MERGEABLE_ANIMAL_FIELDS) {
    const baseVal = base[entry.field];
    const remoteVal = remote[entry.field];
    const localVal = local[entry.field];

    const localChanged = !isFieldEqual(baseVal, localVal);
    const remoteChanged = !isFieldEqual(baseVal, remoteVal);

    if (localChanged && remoteChanged && !isFieldEqual(localVal, remoteVal)) {
      conflictingFields.push(entry);
      merged[entry.field] = localVal;
    } else if (localChanged) {
      merged[entry.field] = localVal;
    } else if (remoteChanged) {
      merged[entry.field] = remoteVal;
      mergedRemoteFields.push(entry);
    } else {
      merged[entry.field] = localVal;
    }
  }

  // Keep local _rev / updatedAt metadata assigned by caller
  merged.id = local.id;
  merged.species = local.species;
  merged.createdAt = local.createdAt;
  merged.updatedAt = local.updatedAt;
  merged._rev = local._rev;
  merged.offloadedColdKey = remote.offloadedColdKey || local.offloadedColdKey;
  merged.offloadedAtIso = remote.offloadedAtIso || local.offloadedAtIso;

  return {
    status: conflictingFields.length > 0 ? 'conflict' : 'merged',
    mergedAnimal: merged as unknown as Animal,
    mergedRemoteFields,
    conflictingFields,
  };
}

