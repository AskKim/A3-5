/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Works out litter kits and stillborn records, and catches offspring tattoo clashes and impossible parent sexes.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure planning functions for litter offspring drafts and conflict checks on breeding outcomes.
 */

import {
  Animal,
  BiologicalSex,
  BreedingRecord,
  EarNumberUniquenessLevel,
  applyAnimalNamePrefix,
  generateUuid,
  isSameSpecies,
  normalizeBreedKey as normalizeTattooKey,
  normalizeEarNumberUniqueness,
} from '../models';
import { findEarNumberCollisions } from './earNumberTattooCollisions';
import type { KitDisposition } from '../weanSplitPlan';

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
  > &
    Partial<Pick<BreedingRecord, 'species'>>,
  animals: Animal[],
  birthDateOverride?: string
): Animal[] {
  const marker = buildLitterNotes(breeding.sireName, breeding.damName);
  const stillbornMarker = buildStillbornLitterNotes(breeding.sireName, breeding.damName);
  const pairKits = animals.filter(
    (a) =>
      (!breeding.species || isSameSpecies(a.species, breeding.species)) &&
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
  > &
    Partial<Pick<BreedingRecord, 'species'>>,
  animals: Animal[],
  birthDateOverride?: string
): Animal[] {
  const marker = buildStillbornLitterNotes(breeding.sireName, breeding.damName);
  const candidates = animals.filter(
    (a) =>
      (!breeding.species || isSameSpecies(a.species, breeding.species)) &&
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
  drafts?: Array<
    Pick<LitterOffspringDraft, 'name' | 'tattoo' | 'sex' | 'disposition' | 'variety' | 'cageLocation'>
  >;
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
    const disposition = draftItem?.disposition;
    const salePatch =
      disposition === 'for-sale'
        ? { forSale: true }
        : disposition === 'keep' || disposition === 'growout'
          ? { forSale: false }
          : {};
    const typedVariety = draftItem?.variety?.trim() || '';
    const typedCage = draftItem?.cageLocation?.trim() || '';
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
        ...salePatch,
        ...(typedVariety ? { variety: typedVariety } : {}),
        cageLocation: typedCage || previousKit.cageLocation || dam?.cageLocation || '',
        notes:
          disposition === 'growout' && !(previousKit.notes || '').includes('Growout')
            ? `${previousKit.notes || ''} Growout`.trim()
            : previousKit.notes,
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
      variety: typedVariety || dam?.variety || sire?.variety || '',
      sex: draftItem?.sex || (i % 2 === 0 ? 'Male' : 'Female'),
      status: 'Kit',
      archived: false,
      ...salePatch,
      birthDateIso: birthDateIso || breeding.expectedDueDateIso,
      ...(weanedDateIso ? { weanedDateIso } : {}),
      weightGrams: 0,
      genotype: [],
      genotypeRaw: '',
      registrationNumber: '',
      grandChampionNumber: '',
      legsCount: 0,
      cageLocation: typedCage || dam?.cageLocation || '',
      breederName,
      ownerName,
      ownershipType: 'Owned',
      sireId: breeding.sireId,
      damId: breeding.damId,
      notes:
        disposition === 'growout'
          ? `${buildLitterNotes(breeding.sireName, breeding.damName)} Growout`
          : buildLitterNotes(breeding.sireName, breeding.damName),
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
  existingAnimals: Animal[],
  options?: { level?: EarNumberUniquenessLevel; breed?: string; variety?: string }
): LitterTattooConflictDetail[] {
  const level = normalizeEarNumberUniqueness(options?.level);
  if (level === 'Always Allowed') return [];
  const results: LitterTattooConflictDetail[] = [];
  const draftKeys = drafts.map((d) => normalizeTattooKey(d.tattoo));

  for (let i = 0; i < drafts.length; i++) {
    const draft = drafts[i];
    const tatKey = draftKeys[i];
    if (!tatKey) continue;

    const existingMatches = findEarNumberCollisions({
      tattoo: draft.tattoo,
      sex: draft.sex,
      species,
      breed: options?.breed,
      variety: options?.variety,
      level,
      animals: existingAnimals,
    });

    const batchPeerIndices: number[] = [];
    for (let j = 0; j < drafts.length; j++) {
      if (i === j) continue;
      const other = drafts[j];
      // Same litter shares breed/variety, so only the Sex level separates batch peers by sex.
      if (
        normalizeTattooKey(other.tattoo) === tatKey &&
        (level !== 'Sex' || other.sex === draft.sex)
      ) {
        batchPeerIndices.push(j);
      }
    }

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

export interface LitterOffspringDraft {
  index: number;
  name: string;
  tattoo: string;
  sex: BiologicalSex;
  disposition?: KitDisposition;
  variety?: string;
  cageLocation?: string;
}

interface LitterTattooConflictDetail {
  rowIndex: number;
  tattoo: string;
  sex: BiologicalSex;
  existingMatches: Animal[];
  batchPeerIndices: number[];
}

