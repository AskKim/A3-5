/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Builds the exact field changes for the bulk herd actions — assign a cage,
 * set a status or the For Sale flag, and log one care or weight entry — so a batch update changes
 * only what the keeper chose and leaves cage, notes and every other field alone.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure, deterministic patch builders for `HerdBulkActionBar`. No store, DOM or clock:
 * - `assignCage` changes only `cageLocation`.
 * - `setStatus` changes only `status` (and `forSale` when the keeper chose to change it).
 * - `logGroupWeightOrCare` builds one care-log draft per animal and reads decimals and `#` lb/oz
 *   through `parseWeightInputToGrams`; a weight that reads as 0 is refused, never saved as unweighed.
 * Sample animals are editable like any other, but the patches never touch identity, parent links or
 * timestamps, so a sample animal stays sample. Offloaded and deleted-stub rows are skipped.
 */
import type { Animal, AnimalStatus, CareLog, CareLogType, WeightUnit } from './models';
import { ANIMAL_STATUSES, CARE_LOG_TYPES } from './models';
import { getWeightInputError, parseWeightInputToGrams } from './models/weightInput';

export type BulkHerdUpdateAction = 'assignCage' | 'setStatus' | 'logGroupWeightOrCare';

/** The only animal fields a bulk update may ever change. */
export type BulkAnimalChanges = Partial<
  Pick<Animal, 'cageLocation' | 'status' | 'forSale'>
>;

/** A care-log draft in the exact shape the existing single-entry care writer accepts. */
export type BulkCareLogDraft = Omit<CareLog, 'id' | 'createdAt' | 'updatedAt'>;

export interface BulkAnimalPatch {
  animalId: string;
  animalName: string;
  changes: BulkAnimalChanges;
}

export interface BulkCareLogPatch {
  animalId: string;
  animalName: string;
  draft: BulkCareLogDraft;
}

interface BulkSelectionInput {
  animals: readonly Animal[];
  animalIds: readonly string[];
}

export interface BulkCageUpdateInput extends BulkSelectionInput {
  action: 'assignCage';
  cageLocation: string;
}

export interface BulkStatusUpdateInput extends BulkSelectionInput {
  action: 'setStatus';
  status: AnimalStatus;
  /** `undefined` leaves the For Sale flag alone. */
  forSale?: boolean | undefined;
}

export interface BulkCareLogInput extends BulkSelectionInput {
  action: 'logGroupWeightOrCare';
  species?: string | undefined;
  type: CareLogType;
  dateIso: string;
  title?: string | undefined;
  weightInput: string;
  weightUnit: WeightUnit;
  notes?: string | undefined;
}

export type BulkHerdUpdateInput =
  | BulkCageUpdateInput
  | BulkStatusUpdateInput
  | BulkCareLogInput;

export type BulkHerdUpdateResult =
  | {
      ok: true;
      action: 'assignCage' | 'setStatus';
      updatedCount: number;
      patches: BulkAnimalPatch[];
      skippedIds: string[];
    }
  | {
      ok: true;
      action: 'logGroupWeightOrCare';
      updatedCount: number;
      careLogs: BulkCareLogPatch[];
      skippedIds: string[];
    }
  | { ok: false; action: BulkHerdUpdateAction; error: string };

const YMD_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function skipReason(animal: Animal | undefined): string | null {
  if (!animal) return 'not found';
  if (animal.deletedAtIso) return 'deleted record';
  if (animal.offloadedColdKey) return 'in cold storage';
  return null;
}

/**
 * Splits a selected-id list into animals that can be written and ids that cannot, in selection
 * order, with duplicates removed. Empty selection returns two empty lists.
 */
export function resolveBulkHerdTargets(
  animals: readonly Animal[],
  animalIds: readonly string[]
): { targets: Animal[]; skippedIds: string[] } {
  const byId = new Map(animals.map((animal) => [animal.id, animal]));
  const seen = new Set<string>();
  const targets: Animal[] = [];
  const skippedIds: string[] = [];
  for (const id of animalIds) {
    if (seen.has(id)) continue;
    seen.add(id);
    const animal = byId.get(id);
    if (skipReason(animal)) skippedIds.push(id);
    else if (animal) targets.push(animal);
  }
  return { targets, skippedIds };
}

/**
 * Reads a typed bulk weight with the shared weight parser: `9.5` is a decimal in the active unit
 * and `9#5` is 9 lb 5 oz. A non-empty entry that reads as no weight is refused with a plain message.
 */
export function parseBulkCareWeight(
  weightInput: string,
  weightUnit: WeightUnit,
  type: CareLogType
): { ok: true; weightGrams: number } | { ok: false; error: string } {
  const clean = weightInput.trim();
  if (!clean) {
    return type === 'Weight Check'
      ? { ok: false, error: 'Type a weight for a Weight Check.' }
      : { ok: true, weightGrams: 0 };
  }
  const weightError = getWeightInputError(weightInput, weightUnit);
  const weightGrams = parseWeightInputToGrams(weightInput, weightUnit);
  if (weightError) return { ok: false, error: weightError };
  if (!Number.isFinite(weightGrams) || weightGrams <= 0) {
    return {
      ok: false,
      error: 'That weight could not be read. Type it like 9.5, 9#5, or 9 lb 5 oz.',
    };
  }
  return { ok: true, weightGrams };
}

/** Builds deterministic patches for the chosen bulk herd action. Never throws. */
export function buildBulkHerdUpdate(input: BulkHerdUpdateInput): BulkHerdUpdateResult {
  const { targets, skippedIds } = resolveBulkHerdTargets(input.animals, input.animalIds);

  if (input.action === 'assignCage') {
    if (targets.length === 0) {
      return { ok: true, action: 'assignCage', updatedCount: 0, patches: [], skippedIds };
    }
    const cageLocation = input.cageLocation.trim();
    if (!cageLocation) {
      return { ok: false, action: 'assignCage', error: 'Enter a cage location.' };
    }
    const patches: BulkAnimalPatch[] = targets.map((animal) => ({
      animalId: animal.id,
      animalName: animal.name,
      changes: { cageLocation },
    }));
    return { ok: true, action: 'assignCage', updatedCount: patches.length, patches, skippedIds };
  }

  if (input.action === 'setStatus') {
    if (targets.length === 0) {
      return { ok: true, action: 'setStatus', updatedCount: 0, patches: [], skippedIds };
    }
    if (!ANIMAL_STATUSES.includes(input.status)) {
      return { ok: false, action: 'setStatus', error: 'Choose a status.' };
    }
    const changes: BulkAnimalChanges = { status: input.status };
    if (typeof input.forSale === 'boolean') changes.forSale = input.forSale;
    const patches: BulkAnimalPatch[] = targets.map((animal) => ({
      animalId: animal.id,
      animalName: animal.name,
      changes: { ...changes },
    }));
    return { ok: true, action: 'setStatus', updatedCount: patches.length, patches, skippedIds };
  }

  if (targets.length === 0) {
    return {
      ok: true,
      action: 'logGroupWeightOrCare',
      updatedCount: 0,
      careLogs: [],
      skippedIds,
    };
  }
  if (!CARE_LOG_TYPES.includes(input.type)) {
    return { ok: false, action: 'logGroupWeightOrCare', error: 'Choose a care entry type.' };
  }
  const dateIso = input.dateIso.trim();
  if (!YMD_DATE_PATTERN.test(dateIso)) {
    return { ok: false, action: 'logGroupWeightOrCare', error: 'Choose a valid entry date.' };
  }
  const weight = parseBulkCareWeight(input.weightInput, input.weightUnit, input.type);
  if (!weight.ok) return { ok: false, action: 'logGroupWeightOrCare', error: weight.error };
  const title = (input.title ?? '').trim() || input.type;
  const notes = (input.notes ?? '').trim();

  const careLogs: BulkCareLogPatch[] = targets.map((animal) => ({
    animalId: animal.id,
    animalName: animal.name,
    draft: {
      species: (input.species ?? '').trim() || animal.species,
      animalId: animal.id,
      dateIso,
      type: input.type,
      title,
      weightGrams: weight.weightGrams,
      showLegEarned: false,
      notes,
    },
  }));
  return {
    ok: true,
    action: 'logGroupWeightOrCare',
    updatedCount: careLogs.length,
    careLogs,
    skippedIds,
  };
}
