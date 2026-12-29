/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Detects when an animal was changed on another device or tab before a save overwrites it.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Stale-save message, `ConcurrentEditConflictError`, overwrite field diff and `mergeConcurrentAnimalEdit`.
 */

import { Animal } from '../models';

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

function isFieldEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if ((a === undefined || a === null || a === '') && (b === undefined || b === null || b === '')) {
    return true;
  }
  if (typeof a !== typeof b) return false;
  if (typeof a === 'object' && a !== null && b !== null) {
    // Key-order independent: compare by key, not by JSON text.
    const left = a as Record<string, unknown>;
    const right = b as Record<string, unknown>;
    const keys = Object.keys(left).filter((k) => left[k] !== undefined);
    return (
      keys.length === Object.keys(right).filter((k) => right[k] !== undefined).length &&
      keys.every((k) => isFieldEqual(left[k], right[k]))
    );
  }
  return false;
}

/** Every data field `upsertAnimalRow` writes, except the row's bookkeeping fields. */
const ANIMAL_OVERWRITE_FIELDS: ReadonlyArray<AnimalConcurrentConflictField> = (
  [
  ['tattoo', 'ID'],
  ['name', 'Name'],
  ['species', 'Species'],
  ['breed', 'Breed'],
  ['variety', 'Variety / Color'],
  ['sex', 'Sex'],
  ['status', 'Status'],
  ['archived', 'Archived'],
  ['deletedAtIso', 'Deleted At'],
  ['needsAttention', 'Needs Attention'],
  ['ignoredConflicts', 'Ignored Conflicts'],
  ['needsFixLater', 'Needs Fix Later'],
  ['birthDateIso', 'Birth Date'],
  ['weanedDateIso', 'Weaned Date'],
  ['weightGrams', 'Weight'],
  ['genotypeRaw', 'Genotype'],
  ['genotype', 'Parsed Genotype'],
  ['rufusLevel', 'Rufus Modifier'],
  ['suspectedCarrierOf', 'Suspected Carriers'],
  ['confirmedCarrierOf', 'Confirmed Carriers'],
  ['clearedCarrierOf', 'Cleared Carriers'],
  ['registrationNumber', 'Registration #'],
  ['grandChampionNumber', 'Grand Champion #'],
  ['legsCount', 'Legs Count'],
  ['cageLocation', 'Cage / Pen'],
  ['breederName', 'Breeder'],
  ['ownerName', 'Owner'],
  ['ownershipType', 'Ownership Type'],
  ['culled', 'Culled'],
  ['cullKind', 'Cull Kind'],
  ['cullDateIso', 'Cull Date'],
  ['cullReason', 'Cull Reason'],
  ['deceasedDateIso', 'Deceased Date'],
  ['deathCause', 'Cause of Death'],
  ['soldDateIso', 'Sold Date'],
  ['salePriceCents', 'Sale Price'],
  ['purchaseCostCents', 'Purchase Cost'],
  ['buyerName', 'Buyer'],
  ['forSale', 'For Sale'],
  ['askingPriceCents', 'Asking Price'],
  ['saleNotes', 'Sale Notes'],
  ['sireId', 'Sire'],
  ['damId', 'Dam'],
  ['notes', 'Notes'],
  ['offloadedColdKey', 'Offloaded Cold Key'],
  ['offloadedAtIso', 'Offloaded At'],
  ] as Array<[keyof Animal, string]>
).map(([field, label]) => ({ field, label }));

/** Every overwrite field except species identity merges 3-way, so no field is silently dropped. */
const MERGEABLE_ANIMAL_FIELDS = ANIMAL_OVERWRITE_FIELDS.filter((e) => e.field !== 'species');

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
    (typeof remote._rev === 'number' && remote._rev !== base._rev);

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

  return {
    status: conflictingFields.length > 0 ? 'conflict' : 'merged',
    mergedAnimal: merged as unknown as Animal,
    mergedRemoteFields,
    conflictingFields,
  };
}

