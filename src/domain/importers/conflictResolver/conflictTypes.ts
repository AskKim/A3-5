/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Types for import conflict fields, choices and matches.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Field keys, resolution choices, conflict records and likely-match types.
 */

import { Animal } from '../../models';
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

export interface AnimalFieldContradiction {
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
