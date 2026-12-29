/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Resolves imported animal conflicts by the keeper field choices.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Row-fold conflicts, initial selection defaults and applying chosen values into resolved animals.
 */

import { reconcileCarrierTraitLists } from '../../carrierGenetics';
import { parseGenotypeString } from '../../geneticsEngine';
import { Animal, WorkspaceSnapshot, isSameSpecies, normalizeRufusLevel, nowIsoUtc, SpeciesProfile, WeightUnit } from '../../models';
import { buildSpeciesHerdMap, wouldCreateCycle } from '../../pedigreeCalculator';
import { AnimalConflictFieldKey, AnimalImportConflict, ConflictSelectionMap, makeConflictSelectionKey } from './conflictTypes';
import { buildAnimalContradictions } from './contradictionBuilder';

const positiveCents = (ex: number | undefined, inc: number | undefined) =>
  ex && ex > 0 ? ex : inc && inc > 0 ? inc : 0;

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
