/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: When an import matches an animal you already have, it works out whether the two records agree and asks before overwriting.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Preexisting Animal Match & Contradiction Resolution Engine
 * (`src/domain/importers/conflictResolver.ts`).
 *
 * CROSS-PLATFORM MIGRATION GUARDRAIL:
 * 100% pure TypeScript with zero browser DOM (`window`, `document`) dependencies.
 *
 * Responsibilities:
 * 1. Matches incoming imported animal rows against preexisting workspace animals within the SAME species
 *    (by exact ID, Registration #, Tag/Tattoo, or Name + Birth Date).
 * 2. Distinguishes harmless blank-field enrichments from genuine data contradictions.
 * 3. Applies user-selected per-field resolutions (`'existing' | 'incoming' | 'combine'`) while
 *    keeping parsed genotypes and pedigree cycle guards strictly valid.
 * 4. Holds the sample-parent guard every import door shares: imported animals a sample parent
 *    would make sample data are flagged by name in the preview, and the keeper keeps them as
 *    theirs, keeps them as sample data, or skips them — never silently deleted.
 */

import { fnv1a32Base36 } from '@engine/primitives/crypto';
import { reconcileCarrierTraitLists } from '../carrierGenetics';
import { parseGenotypeString } from '../geneticsEngine';
import {
  Animal,
  BreedingRecord,
  WorkspaceSnapshot,
  collectSampleManagedAnimalIds,
  formatReadableDate,
  formatSexForSpecies,
  formatWeight,
  isSameSpecies,
  normalizeRufusLevel,
  nowIsoUtc,
  resolveSpeciesProfile,
  resolveSpeciesWeightUnit,
  SpeciesProfile,
  WeightUnit,
  isSampleTestingId,
} from '../models';
import { buildSpeciesHerdMap, wouldCreateCycle } from '../pedigreeCalculator';

export type AnimalConflictFieldKey =
  | 'name'
  | 'tattoo'
  | 'sex'
  | 'status'
  | 'archived'
  | 'birthDateIso'
  | 'breed'
  | 'variety'
  | 'weightGrams'
  | 'registrationNumber'
  | 'grandChampionNumber'
  | 'genotypeRaw'
  | 'rufusLevel'
  | 'cageLocation'
  | 'breederName'
  | 'ownerName'
  | 'sireId'
  | 'damId'
  | 'notes';

export type FieldResolutionChoice = 'existing' | 'incoming' | 'combine';

interface AnimalFieldContradiction {
  field: AnimalConflictFieldKey;
  label: string;
  existingDisplay: string;
  incomingDisplay: string;
  supportsCombine: boolean;
  defaultChoice: FieldResolutionChoice;
}

export interface AnimalImportConflict {
  animalId: string;
  species: string;
  displayName: string;
  displayTag: string;
  matchedBy: 'ID' | 'Registration #' | 'Tag / Tattoo' | 'Name & Birth Date' | 'Name';
  existingAnimal: Animal;
  incomingAnimal: Animal;
  contradictions: AnimalFieldContradiction[];
  /** True when the conflict is between two records of this same import, not the saved herd. */
  rowFold?: boolean;
}

/**
 * Keyed by `${animalId}::${field}` -> `'existing' | 'incoming' | 'combine'`.
 */
export type ConflictSelectionMap = Record<string, FieldResolutionChoice>;

export function makeConflictSelectionKey(
  animalId: string,
  field: AnimalConflictFieldKey
): string {
  return `${animalId}::${field}`;
}

export interface PreexistingAnimalMatch {
  animal: Animal;
  matchedBy: AnimalImportConflict['matchedBy'];
}

/** A same-name herd animal the review offers the keeper as Skip or Import as a new animal. */
export interface AnimalImportLikelyMatch {
  animalId: string;
  /** Keeper line: the incoming row, the herd animal it matches, and why. */
  reason: string;
}

export type LikelyMatchChoice = 'skip' | 'import';

function normStr(val: string | undefined | null): string {
  return (val || '').trim().toLowerCase();
}

const positiveCents = (ex: number | undefined, inc: number | undefined) =>
  ex && ex > 0 ? ex : inc && inc > 0 ? inc : 0;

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

function formatParentLabel(
  parentId: string,
  allKnownAnimalsById: Map<string, Animal>
): string {
  if (!parentId) return 'Unlinked';
  const found = allKnownAnimalsById.get(parentId);
  if (!found) return parentId;
  return found.tattoo ? `${found.name} (${found.tattoo})` : found.name;
}

function isSameParentAnimal(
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

/**
 * Compares an existing workspace `Animal` and an incoming imported `Animal` (with the same `id`),
 * returning all fields where BOTH sides have non-empty values that genuinely contradict.
 */
export function buildAnimalContradictions(
  existing: Animal,
  incoming: Animal,
  options: {
    preferredUnit: WeightUnit;
    speciesProfiles: SpeciesProfile[];
    allKnownAnimalsById?: Map<string, Animal>;
  },
  rowFold = false
): AnimalFieldContradiction[] {
  const contradictions: AnimalFieldContradiction[] = [];
  const sp = resolveSpeciesProfile(existing.species, options.speciesProfiles);
  const allKnownAnimalsById = options.allKnownAnimalsById ?? new Map<string, Animal>();
  const add = (
    field: AnimalConflictFieldKey,
    label: string,
    existingDisplay: string,
    incomingDisplay: string,
    supportsCombine = false,
    defaultChoice: FieldResolutionChoice = supportsCombine ? 'combine' : 'existing'
  ) =>
    contradictions.push({
      field,
      label,
      existingDisplay,
      incomingDisplay,
      supportsCombine,
      defaultChoice,
    });

  const checkText = (
    field: AnimalConflictFieldKey,
    label: string,
    caseInsensitive = false,
    supportsCombine = false
  ) => {
    const exClean = ((existing[field] as string) || '').trim();
    const incClean = ((incoming[field] as string) || '').trim();
    if (!exClean || !incClean) return;
    const exNorm = exClean.toLowerCase();
    const incNorm = incClean.toLowerCase();
    if (caseInsensitive ? exNorm === incNorm : exClean === incClean) return;
    // For notes, if one already contains the other substring, no contradiction
    if (supportsCombine && (exNorm.includes(incNorm) || incNorm.includes(exNorm))) return;
    add(field, label, exClean, incClean, supportsCombine);
  };

  checkText('name', 'Name', rowFold);
  checkText('tattoo', 'Tag / Tattoo', true);

  if (
    existing.sex !== 'Unknown' &&
    incoming.sex !== 'Unknown' &&
    existing.sex !== incoming.sex
  ) {
    add(
      'sex',
      'Biological Sex',
      `${formatSexForSpecies(existing.sex, sp)} (${existing.sex})`,
      `${formatSexForSpecies(incoming.sex, sp)} (${incoming.sex})`
    );
  }

  if (!rowFold) {
    if (existing.status && incoming.status && existing.status !== incoming.status) {
      add('status', 'Herd Status', existing.status, incoming.status);
    }
    if (Boolean(existing.archived) !== Boolean(incoming.archived)) {
      add(
        'archived',
        'Active vs. Archived',
        existing.archived ? 'Archived' : 'Active Herd',
        incoming.archived ? 'Archived' : 'Active Herd',
        false,
        incoming.archived ? 'incoming' : 'existing'
      );
    }
  }

  if (
    existing.birthDateIso &&
    incoming.birthDateIso &&
    existing.birthDateIso !== incoming.birthDateIso
  ) {
    add(
      'birthDateIso',
      'Birth Date',
      `${formatReadableDate(existing.birthDateIso)} (${existing.birthDateIso})`,
      `${formatReadableDate(incoming.birthDateIso)} (${incoming.birthDateIso})`
    );
  }

  checkText('breed', 'Breed', true);
  checkText('variety', 'Color / Variety', true);

  // Weight: treat > 5g difference when both > 0 as a contradiction
  const effectiveUnit = resolveSpeciesWeightUnit(sp, { preferredUnit: options.preferredUnit });
  if (
    existing.weightGrams > 0 &&
    incoming.weightGrams > 0 &&
    Math.abs(existing.weightGrams - incoming.weightGrams) > 5
  ) {
    add(
      'weightGrams',
      'Current Weight',
      formatWeight(existing.weightGrams, effectiveUnit),
      formatWeight(incoming.weightGrams, effectiveUnit)
    );
  }

  checkText('registrationNumber', 'Registration #', true);
  if (!rowFold) {
    checkText('grandChampionNumber', 'Grand Champion #', true);
    checkText('genotypeRaw', 'Genotype / DNA');
    checkText('rufusLevel', 'Rufus Intensity', true);
    checkText('cageLocation', 'Cage / Group Location', true);
    checkText('breederName', 'Breeder', true);
    checkText('ownerName', 'Owner', true);

    const checkParent = (field: 'sireId' | 'damId', label: string) => {
      if (
        existing[field] &&
        incoming[field] &&
        !isSameParentAnimal(existing[field], incoming[field], allKnownAnimalsById)
      ) {
        add(
          field,
          label,
          formatParentLabel(existing[field], allKnownAnimalsById),
          formatParentLabel(incoming[field], allKnownAnimalsById)
        );
      }
    };
    checkParent('sireId', `${sp.maleLabel} / Sire`);
    checkParent('damId', `${sp.femaleLabel} / Dam`);

    checkText('notes', 'Notes', false, true);
  }

  return contradictions;
}

/**
 * A row-to-row conflict for two records of one animal, or null when every real fact agrees.
 * Callers pass an incoming animal that differs only in the blocking facts (name, tattoo, breed,
 * variety, sex, birth date, weight, registration number), so flags and status never block a fold;
 * a case-only name difference is the same name.
 */
export function rowFoldConflict(
  existing: Animal,
  incoming: Pick<
    Animal,
    'name' | 'tattoo' | 'sex' | 'birthDateIso' | 'breed' | 'variety' | 'weightGrams' | 'registrationNumber'
  >,
  matchedBy: AnimalImportConflict['matchedBy'],
  options: { preferredUnit: WeightUnit; speciesProfiles: SpeciesProfile[] }
): AnimalImportConflict | null {
  const contradictions = buildAnimalContradictions(existing, incoming as Animal, options, true);
  if (contradictions.length === 0) return null;
  return {
    animalId: existing.id,
    species: existing.species,
    displayName: existing.name || incoming.name,
    displayTag: existing.tattoo || incoming.tattoo,
    matchedBy,
    existingAnimal: existing,
    incomingAnimal: incoming as Animal,
    contradictions,
    rowFold: true,
  };
}

/**
 * Builds the default `ConflictSelectionMap` for a list of `AnimalImportConflict` items.
 */
export function buildInitialConflictSelections(
  conflicts: AnimalImportConflict[]
): ConflictSelectionMap {
  const map: ConflictSelectionMap = {};
  for (const c of conflicts) {
    for (const item of c.contradictions) {
      map[makeConflictSelectionKey(c.animalId, item.field)] = item.defaultChoice;
    }
  }
  return map;
}

/**
 * Merges a preexisting `existing` animal with an `incoming` animal:
 * - Blank fields on either side automatically enrich from the non-blank side.
 * - Any contradicting field uses the user's explicit selection in `selections` (falling back to `'existing'`).
 * - Validates Sire/Dam cycle safety and re-parses `genotype` from `genotypeRaw`.
 */
export function resolveAnimalsWithConflictChoices(
  importedAnimals: Animal[],
  existingSnapshot: WorkspaceSnapshot,
  selections: ConflictSelectionMap,
  previewConflicts: AnimalImportConflict[] = []
): Animal[] {
  const ts = nowIsoUtc();
  const existingById = new Map<string, Animal>();
  for (const a of existingSnapshot.animals) {
    existingById.set(a.id, a);
  }

  const pickNonEmptyText = (
    animalId: string,
    field: AnimalConflictFieldKey,
    exVal: string,
    incVal: string
  ): string => {
    const exClean = (exVal || '').trim();
    const incClean = (incVal || '').trim();
    if (!exClean) return incClean;
    if (!incClean) return exClean;
    if (exClean === incClean) return exClean;

    const choice = selections[makeConflictSelectionKey(animalId, field)] || 'existing';
    if (choice === 'combine') {
      if (exClean.toLowerCase().includes(incClean.toLowerCase())) return exClean;
      if (incClean.toLowerCase().includes(exClean.toLowerCase())) return incClean;
      return `${exClean} · ${incClean}`;
    }
    return choice === 'incoming' ? incClean : exClean;
  };

  // First row-fold per animal, indexed once: a find per imported animal was
  // the second quadratic in the apply path (batch 11).
  const rowFoldByAnimalId = new Map<string, (typeof previewConflicts)[number]>();
  for (const conflict of previewConflicts) {
    if (conflict.rowFold && !rowFoldByAnimalId.has(conflict.animalId)) {
      rowFoldByAnimalId.set(conflict.animalId, conflict);
    }
  }
  const resolvedList: Animal[] = importedAnimals.map((input) => {
    let inc = input;
    // A conflicting second row of the same import waits for the keeper's choice too. The survivor
    // already holds the first row's values; an Incoming choice copies the second row's value in.
    const rowFold = rowFoldByAnimalId.get(input.id);
    if (rowFold) {
      inc = { ...input };
      for (const item of rowFold.contradictions) {
        if (selections[makeConflictSelectionKey(input.id, item.field)] === 'incoming') {
          (inc as unknown as Record<string, unknown>)[item.field] =
            (rowFold.incomingAnimal as unknown as Record<string, unknown>)[item.field];
        }
      }
    }
    const ex = existingById.get(inc.id);
    if (!ex) {
      // The reader may carry the file's own stamp (the roster's Updated_At_UTC). Keep it for a new
      // animal so the round trip survives the merge; an existing animal is updated now below.
      return { ...inc, updatedAt: inc.updatedAt || ts };
    }

    const pick = <T,>(field: AnimalConflictFieldKey, exVal: T, incVal: T, empty: (v: T) => boolean): T =>
      empty(exVal)
        ? incVal
        : empty(incVal)
          ? exVal
          : selections[makeConflictSelectionKey(ex.id, field)] === 'incoming'
            ? incVal
            : exVal;
    const text = (field: AnimalConflictFieldKey) =>
      pickNonEmptyText(ex.id, field, (ex[field] as string) || '', (inc[field] as string) || '');
    const resolvedSex = pick('sex', ex.sex, inc.sex, (v) => v === 'Unknown');
    const resolvedStatus = pick('status', ex.status, inc.status, (v) => !v);
    const resolvedWeight = pick('weightGrams', ex.weightGrams, inc.weightGrams, (v) => v <= 0);
    const resolvedGenotypeRaw = text('genotypeRaw');
    const resolvedSireId = pick('sireId', ex.sireId, inc.sireId, (v) => !v);
    const resolvedDamId = pick('damId', ex.damId, inc.damId, (v) => !v);
    // No explicit choice keeps the preview's own default: an archived herd
    // animal stays archived unless the file also archives it.
    const archivedChoice =
      selections[makeConflictSelectionKey(ex.id, 'archived')] ||
      (inc.archived ? 'incoming' : 'existing');
    const resolvedArchived =
      Boolean(ex.archived) === Boolean(inc.archived)
        ? Boolean(ex.archived)
        : archivedChoice === 'incoming'
          ? Boolean(inc.archived)
          : Boolean(ex.archived);

    const resolvedRufusLevel = normalizeRufusLevel(text('rufusLevel'));

    return {
      id: ex.id,
      species: ex.species,
      name: text('name') || ex.name,
      tattoo: text('tattoo'),
      sex: resolvedSex,
      status: resolvedStatus,
      archived: resolvedArchived,
      needsAttention: Boolean(ex.needsAttention || inc.needsAttention),
      ignoredConflicts: ex.ignoredConflicts || inc.ignoredConflicts,
      birthDateIso: text('birthDateIso'),
      breed: text('breed'),
      variety: text('variety'),
      weightGrams: resolvedWeight,
      genotypeRaw: resolvedGenotypeRaw,
      genotype: resolvedGenotypeRaw
        ? parseGenotypeString(resolvedGenotypeRaw, ex.species)
        : ex.genotype,
      rufusLevel: resolvedRufusLevel,
      ...reconcileCarrierTraitLists(
        [...(ex.suspectedCarrierOf || []), ...(inc.suspectedCarrierOf || [])],
        [...(ex.confirmedCarrierOf || []), ...(inc.confirmedCarrierOf || [])],
        [...(ex.clearedCarrierOf || []), ...(inc.clearedCarrierOf || [])]
      ),
      registrationNumber: text('registrationNumber'),
      grandChampionNumber: text('grandChampionNumber'),
      legsCount: Math.max(ex.legsCount || 0, inc.legsCount || 0),
      cageLocation: text('cageLocation'),
      breederName: text('breederName'),
      ownerName: text('ownerName'),
      ownershipType: ex.ownershipType || inc.ownershipType,
      culled: Boolean(ex.culled || inc.culled),
      cullDateIso: ex.cullDateIso || inc.cullDateIso || '',
      cullReason: ex.cullReason || inc.cullReason || '',
      deceasedDateIso: ex.deceasedDateIso || inc.deceasedDateIso || '',
      deathCause: ex.deathCause || inc.deathCause || '',
      soldDateIso: ex.soldDateIso || inc.soldDateIso || '',
      salePriceCents: positiveCents(ex.salePriceCents, inc.salePriceCents),
      purchaseCostCents: positiveCents(ex.purchaseCostCents, inc.purchaseCostCents),
      buyerName: ex.buyerName || inc.buyerName || '',
      sireId: resolvedSireId === ex.id ? '' : resolvedSireId,
      damId:
        resolvedDamId === ex.id || (resolvedDamId && resolvedDamId === resolvedSireId)
          ? ''
          : resolvedDamId,
      notes: text('notes'),
      createdAt: ex.createdAt || inc.createdAt || ts,
      updatedAt: ts,
    };
  });

  // Final cycle-safety pass across combined workspace + imported herd per species
  const combinedAnimals = new Map<string, Animal>();
  for (const a of existingSnapshot.animals) combinedAnimals.set(a.id, a);
  for (const a of resolvedList) combinedAnimals.set(a.id, a);

  const allCombined = Array.from(combinedAnimals.values());
  const speciesSet = new Set(resolvedList.map((a) => a.species));
  for (const spName of speciesSet) {
    const herdMap = buildSpeciesHerdMap(allCombined, spName);
    for (const animal of resolvedList) {
      if (!isSameSpecies(animal.species, spName)) continue;
      for (const field of ['sireId', 'damId'] as const) {
        if (animal[field] && wouldCreateCycle(animal.id, animal[field], herdMap)) animal[field] = '';
      }
    }
  }

  return resolvedList;
}

/**
 * What the keeper chose for imported animals a sample parent would make sample data.
 * `keep-mine` is the safe default: sample-parent links are cleared and a row that matched a
 * sample animal itself is imported as its own record. `keep-as-sample` keeps the links (and the
 * sample parents) so the animals are sample data too. `skip` leaves the flagged animals out.
 * No choice deletes an imported animal in the import write.
 */
export type SampleParentImportChoice = 'keep-mine' | 'keep-as-sample' | 'skip';

/** One imported animal the preview flags because a sample animal is its parent or its match. */
export interface SampleParentImportAnimal {
  animalId: string;
  name: string;
  tattoo: string;
  /** The row matched a sample animal itself (by tag/registration/id), not just a sample parent. */
  matchedSampleItself: boolean;
  /** The row only shares a name with a sample animal; it would land as a second animal of that name. */
  nameMatchesSample: boolean;
  /** Names of the sample-managed parents this row links to, when it links to any. */
  sampleParentNames: string[];
}

/**
 * Everything about this import that touches sample data, computed for the preview so the keeper
 * chooses before anything is written. Absent when the import touches no sample animal.
 */
export interface SampleParentImportImpact {
  animals: SampleParentImportAnimal[];
  /** Imported breeding records with a sample parent; their offspring would be sample data. */
  breedingCount: number;
  /**
   * Animals already in the barn (not in this file) that have a sample parent in an imported
   * species. The import purge keeps them and clears the sample link; they are never deleted
   * unnamed in the import write.
   */
  existingDescendantNames: string[];
  /** The one plain warning sentence every door prints in its preview warnings. */
  warning: string;
}

/**
 * Sample-parent guard shared by every import door (audit #4 finding 1): an imported animal whose
 * parent matches a sample animal becomes sample data on landing, and a row matching a sample
 * animal itself would take it over. The preview flags each by name and the keeper chooses:
 * keep-mine (default; sample links cleared, matched sample row imported as its own record),
 * keep-as-sample (links and sample parents kept), or skip. Nothing flagged is deleted.
 */
const combinedOf = (existing: readonly Animal[], incoming: readonly Animal[]) => [
  ...new Map([...existing, ...incoming].map((a) => [a.id, a])).values(),
];
const sampleBreedingsOf = (managed: ReadonlySet<string>, breedings: readonly BreedingRecord[]) =>
  breedings.filter((b) => managed.has(b.sireId) || managed.has(b.damId));
const nameList = (names: string[]) =>
  names.slice(0, 5).join(', ') + (names.length > 5 ? ` and ${names.length - 5} more` : '');
const formatCountNoun = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
const displayName = (a: Animal) => a.name || a.tattoo || a.id;

export function collectSampleParentImportImpact(params: {
  existingAnimals: readonly Animal[];
  incomingAnimals: readonly Animal[];
  incomingBreedings?: readonly BreedingRecord[];
  speciesDetected?: readonly string[];
}): SampleParentImportImpact | null {
  const { existingAnimals: existing, incomingAnimals: incoming } = params;
  const combined = combinedOf(existing, incoming);
  const byId = new Map(combined.map((a) => [a.id, a]));
  const managed = collectSampleManagedAnimalIds(combined);
  const managedExisting = collectSampleManagedAnimalIds(existing);
  if (!managedExisting.size && !incoming.some((a) => isSampleTestingId(a.id))) return null;
  const sampleNames = new Set(
    existing
      .filter((a) => managedExisting.has(a.id) && normStr(a.name))
      .map((a) => `${normStr(a.species)}::${normStr(a.name)}`)
  );
  const animals: SampleParentImportAnimal[] = [];
  for (const a of incoming) {
    const isManaged = managed.has(a.id);
    const nameMatchesSample =
      !isManaged &&
      sampleNames.has(`${normStr(a.species)}::${normStr(a.name)}`) &&
      !managedExisting.has(a.id);
    if (!isManaged && !nameMatchesSample) continue;
    animals.push({
      animalId: a.id,
      name: displayName(a),
      tattoo: a.tattoo || '',
      matchedSampleItself: isSampleTestingId(a.id) || managedExisting.has(a.id),
      nameMatchesSample,
      sampleParentNames: [
        ...new Set(
          [a.sireId, a.damId]
            .filter((id) => id && managed.has(id))
            .map((id) => byId.get(id)?.name || id)
        ),
      ],
    });
  }
  const breedingCount = sampleBreedingsOf(managed, params.incomingBreedings ?? []).length;
  const incomingIds = new Set(incoming.map((a) => a.id));
  const existingDescendantNames = existing
    .filter(
      (a) =>
        !incomingIds.has(a.id) &&
        !isSampleTestingId(a.id) &&
        managedExisting.has(a.id) &&
        (params.speciesDetected ?? []).some((name) => isSameSpecies(a.species, name))
    )
    .map(displayName);
  if (!animals.length && !breedingCount && !existingDescendantNames.length) return null;
  const parts: string[] = [];
  if (animals.length) {
    parts.push(
      `${formatCountNoun(animals.length, 'imported animal')} (${nameList(
        animals.map(
          (a) =>
            `${a.name} — ${a.matchedSampleItself ? 'matched a sample animal' : a.sampleParentNames.length ? `sample parent ${a.sampleParentNames.join(', ')}` : 'shares a sample name'}`
        )
      )}) — sample link/match, would become sample data too`
    );
  }
  if (breedingCount) {
    parts.push(
      `${formatCountNoun(breedingCount, 'imported breeding')}, sample parent — offspring sample data`
    );
  }
  if (existingDescendantNames.length) {
    parts.push(
      `${formatCountNoun(existingDescendantNames.length, 'animal')} already here (${nameList(existingDescendantNames)}) sample parent — stay yours, link cleared`
    );
  }
  return {
    animals,
    breedingCount,
    existingDescendantNames,
    warning:
      `Sample parent warning: ${parts.join('; ')}. Choose below: yours, sample data, or skip. ` +
      'Nothing flagged is deleted.',
  };
}

export interface SampleParentImportChoiceResult {
  animals: Animal[];
  breedings: BreedingRecord[];
  idRemap: Map<string, string>;
  skippedAnimalIds: Set<string>;
  keepSampleAnimalIds: Set<string>;
  clearedParentLinks: number;
  droppedBreedings: number;
}

export function applySampleParentImportChoice(params: {
  existingAnimals: readonly Animal[];
  animals: readonly Animal[];
  breedings: readonly BreedingRecord[];
  choice: SampleParentImportChoice;
}): SampleParentImportChoiceResult {
  const { existingAnimals: existing, animals, breedings, choice } = params;
  const base: SampleParentImportChoiceResult = {
    animals: [...animals],
    breedings: [...breedings],
    idRemap: new Map(),
    skippedAnimalIds: new Set(),
    keepSampleAnimalIds: new Set(),
    clearedParentLinks: 0,
    droppedBreedings: 0,
  };
  const impact = collectSampleParentImportImpact({
    existingAnimals: existing,
    incomingAnimals: animals,
    incomingBreedings: breedings,
  });
  if (!impact) return base;
  const combined = combinedOf(existing, animals);
  const byId = new Map(combined.map((a) => [a.id, a]));
  const managed = collectSampleManagedAnimalIds(combined);
  const flagged = new Set(impact.animals.map((a) => a.animalId));
  const sampleBreedingIds = new Set(sampleBreedingsOf(managed, breedings).map((b) => b.id));
  const incomingIds = new Set(animals.map((a) => a.id));
  const parentIds = (row: { sireId: string; damId: string }) => [row.sireId, row.damId];

  if (choice === 'keep-as-sample') {
    // Sample parents (and their sample ancestors) must survive the purge or the choice is undone.
    const keep = base.keepSampleAnimalIds;
    const keepSampleParentChain = (id: string) => {
      if (!id || keep.has(id) || !managed.has(id)) return;
      keep.add(id);
      const a = byId.get(id);
      if (a) parentIds(a).forEach(keepSampleParentChain);
    };
    for (const a of animals) if (flagged.has(a.id)) [...parentIds(a), a.id].forEach(keepSampleParentChain);
    for (const b of breedings) if (sampleBreedingIds.has(b.id)) parentIds(b).forEach(keepSampleParentChain);
    return base;
  }
  if (choice === 'skip') {
    base.animals = animals
      .filter((a) => !flagged.has(a.id))
      .map((a) =>
        parentIds(a).some((id) => flagged.has(id))
          ? { ...a, sireId: flagged.has(a.sireId) ? '' : a.sireId, damId: flagged.has(a.damId) ? '' : a.damId }
          : a
      );
    base.breedings = breedings.filter(
      (b) => !sampleBreedingIds.has(b.id) && !parentIds(b).some((id) => flagged.has(id))
    );
    base.skippedAnimalIds = flagged;
    base.droppedBreedings = breedings.length - base.breedings.length;
    return base;
  }
  // keep-mine: matched sample rows get a fresh id; direct links to sample animals not in the
  // file are cleared. Links to imported animals stay — they become the keeper's with them.
  const taken = new Set(combined.map((a) => a.id));
  for (const a of animals) {
    if (!isSampleTestingId(a.id)) continue;
    const slug = a.species.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'item';
    const seed = `${a.tattoo || a.registrationNumber || a.name}|${a.id}`;
    let id = '';
    for (let n = 0; !id || taken.has(id); n++) {
      id = `univ-${slug}-${fnv1a32Base36(n ? `${seed}::${n}` : seed)}`;
    }
    taken.add(id);
    base.idRemap.set(a.id, id);
  }
  const outsideSample = (id: string) => managed.has(id) && !incomingIds.has(id);
  const resolveParent = (id: string) => {
    if (!id || base.idRemap.has(id)) return base.idRemap.get(id) ?? id;
    if (outsideSample(id)) return base.clearedParentLinks++, '';
    return id;
  };
  base.animals = animals.map((a) => {
    const id = base.idRemap.get(a.id) ?? a.id;
    const sireId = resolveParent(a.sireId);
    const damId = resolveParent(a.damId);
    return id === a.id && sireId === a.sireId && damId === a.damId ? a : { ...a, id, sireId, damId };
  });
  base.breedings = breedings.flatMap((b) => {
    if (parentIds(b).some(outsideSample)) return base.droppedBreedings++, [];
    const sireId = base.idRemap.get(b.sireId) ?? b.sireId;
    const damId = base.idRemap.get(b.damId) ?? b.damId;
    return [sireId === b.sireId && damId === b.damId ? b : { ...b, sireId, damId }];
  });
  return base;
}

/** Positional form for the import doors, which hold animals/species in maps and sets. */
export const sampleParentImpactFor = (
  existing: readonly Animal[],
  incoming: Iterable<Animal>,
  species: Iterable<string>,
  breedings?: readonly BreedingRecord[]
) =>
  collectSampleParentImportImpact({
    existingAnimals: existing,
    incomingAnimals: [...incoming],
    incomingBreedings: breedings,
    speciesDetected: [...species],
  });

/** One impact for a merged preview: flagged animals and names deduped, counts added. */
export function mergeSampleParentImpacts(
  impacts: readonly (SampleParentImportImpact | null | undefined)[]
): SampleParentImportImpact | null {
  const present = impacts.filter((i): i is SampleParentImportImpact => Boolean(i));
  if (!present.length) return null;
  return {
    animals: [...new Map(present.flatMap((i) => i.animals).map((a) => [a.animalId, a])).values()],
    breedingCount: present.reduce((sum, i) => sum + i.breedingCount, 0),
    existingDescendantNames: [...new Set(present.flatMap((i) => i.existingDescendantNames))],
    warning: [...new Set(present.map((i) => i.warning))].join(' '),
  };
}

/**
 * Pedigree sanity for an import preview: impossible links are cleared here,
 * where the keeper can read why, instead of silently at apply time. Sex,
 * age and future-birth disagreements are warnings only — the file may hold a
 * typo the keeper can fix, and the record itself is not refused.
 */
export function sanitizeImportedPedigreeLinks(
  animals: Animal[],
  knownAnimals: readonly Animal[] = []
): string[] {
  const warnings: string[] = [];
  const byId = new Map<string, Animal>();
  for (const a of knownAnimals) byId.set(a.id, a);
  for (const a of animals) byId.set(a.id, a);
  const label = (a: Animal) => a.name || a.tattoo || a.id;
  const reaches = (fromId: string, targetId: string): boolean => {
    const seen = new Set<string>();
    const stack = [fromId];
    while (stack.length > 0) {
      const id = stack.pop() as string;
      if (id === targetId) return true;
      if (seen.has(id)) continue;
      seen.add(id);
      const node = byId.get(id);
      if (node?.sireId) stack.push(node.sireId);
      if (node?.damId) stack.push(node.damId);
    }
    return false;
  };
  const today = nowIsoUtc().slice(0, 10);
  for (const animal of animals) {
    if (animal.sireId && animal.sireId === animal.damId) {
      warnings.push(
        `${label(animal)}: same animal as sire and dam; dam link left blank.`
      );
      animal.damId = '';
    }
    for (const role of ['sireId', 'damId'] as const) {
      const parentId = animal[role];
      if (!parentId) continue;
      if (parentId === animal.id) {
        warnings.push(`${label(animal)}: names itself as a parent; link left blank.`);
        animal[role] = '';
        continue;
      }
      if (reaches(parentId, animal.id)) {
        warnings.push(
          `${label(animal)}: pedigree cycle; ${role === 'sireId' ? 'sire' : 'dam'} link left blank.`
        );
        animal[role] = '';
        continue;
      }
      const parent = byId.get(parentId);
      if (!parent) continue;
      const wantSex = role === 'sireId' ? 'Male' : 'Female';
      if (parent.sex !== 'Unknown' && parent.sex !== wantSex) {
        warnings.push(
          `${label(parent)} is ${parent.sex} but named ${role === 'sireId' ? 'sire' : 'dam'} of ${label(animal)}.`
        );
      }
      if (animal.birthDateIso && parent.birthDateIso && parent.birthDateIso >= animal.birthDateIso) {
        warnings.push(
          `"${label(animal)}" (born ${animal.birthDateIso}) is born before its ${role === 'sireId' ? 'sire' : 'dam'} "${label(parent)}" (born ${parent.birthDateIso}). One of the two birth dates is wrong.`
        );
      }
    }
    if (animal.birthDateIso && animal.birthDateIso > today) {
      warnings.push(`${label(animal)}: future birth date ${animal.birthDateIso}.`);
    }
    if (!Number.isFinite(animal.weightGrams) || animal.weightGrams > 5_000_000) {
      warnings.push(`${label(animal)}: impossible weight left at 0.`);
      animal.weightGrams = 0;
    }
    if (!Number.isFinite(animal.legsCount) || animal.legsCount < 0 || animal.legsCount > 999) {
      animal.legsCount = 0;
    }
  }
  return warnings;
}
