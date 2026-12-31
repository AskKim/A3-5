/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Defines exactly what an animal record contains and how it is written down when saved or shared.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Canonical Animal Profile Schema & Serialization (`@app/animalProfileSchema.ts`).
 */

import { parseGenotypeString } from '../domain/geneticsEngine';
import {
  type Animal,
  type BiologicalSex,
  generateUuid,
  normalizeAnimalStatus,
  nowIsoUtc,
  YMD_DATE,
} from '../domain/models';

export const ANIMAL_PROFILE_SCHEMA_VERSION = 1 as const;

interface AnimalProfileEnvelope {
  format: 'pedigree-animal-profiles';
  schemaVersion: typeof ANIMAL_PROFILE_SCHEMA_VERSION;
  exportedAtIso: string;
  profiles: Animal[];
}

export function normalizeAnimalSex(raw: unknown): BiologicalSex {
  if (typeof raw !== 'string') return 'Unknown';
  const clean = raw.trim().toLowerCase();
  if (
    clean === 'm' ||
    clean === 'male' ||
    clean === 'buck' ||
    clean === 'ram' ||
    clean === 'bull' ||
    clean === 'boar' ||
    clean === 'stallion' ||
    clean === 'rooster' ||
    clean === 'sire'
  ) {
    return 'Male';
  }
  if (
    clean === 'f' ||
    clean === 'female' ||
    clean === 'doe' ||
    clean === 'ewe' ||
    clean === 'cow' ||
    clean === 'sow' ||
    clean === 'mare' ||
    clean === 'hen' ||
    clean === 'dam'
  ) {
    return 'Female';
  }
  return 'Unknown';
}

/**
 * Optional Animal fields copied straight through when present, so no saved field is ever dropped.
 * Anything not listed here still survives through the unknown-field passthrough at the end.
 */
const PRESERVED_ANIMAL_FIELDS = [
  'deletedAtIso',
  'needsAttention',
  'ignoredConflicts',
  'needsFixLater',
  'pedigreePending',
  'pedigreeRequestedDate',
  'weanedDateIso',
  'rufusLevel',
  'suspectedCarrierOf',
  'confirmedCarrierOf',
  'clearedCarrierOf',
  'ownershipArrangement',
  'ownershipPartnerName',
  'ownershipReturnDateIso',
  'ownershipAttributionLine',
  'culled',
  'cullKind',
  'cullDateIso',
  'cullReason',
  'deceasedDateIso',
  'deathCause',
  'soldDateIso',
  'salePriceCents',
  'purchaseCostCents',
  'buyerName',
  'forSale',
  'askingPriceCents',
  'saleNotes',
  'importShowName',
  'importShowAward',
  'importBatchId',
  'customFields',
  'offloadedColdKey',
  'offloadedAtIso',
] as const;

export function normalizeAnimalProfileRecord(
  input: Partial<Animal>,
  fallbackSpecies = ''
): Animal {
  const now = nowIsoUtc();
  const species = (input.species || '').trim() || (fallbackSpecies || '').trim();
  const genotypeRaw = (input.genotypeRaw || '').trim();
  const genotype =
    Array.isArray(input.genotype) && input.genotype.length > 0
      ? input.genotype
      : genotypeRaw
      ? parseGenotypeString(genotypeRaw, species)
      : [];

  const record: Animal = {
    id: (input.id || '').trim() || generateUuid(),
    tattoo: (input.tattoo || '').trim(),
    name: (input.name || '').trim(),
    species,
    breed: (input.breed || '').trim(),
    variety: (input.variety || '').trim(),
    sex: normalizeAnimalSex(input.sex),
    status: normalizeAnimalStatus(input.status),
    birthDateIso: (input.birthDateIso || '').trim(),
    weightGrams:
      typeof input.weightGrams === 'number' && Number.isFinite(input.weightGrams) && input.weightGrams >= 0
        ? Math.round(input.weightGrams)
        : 0,
    genotype,
    genotypeRaw,
    registrationNumber: (input.registrationNumber || '').trim(),
    grandChampionNumber: (input.grandChampionNumber || '').trim(),
    legsCount:
      typeof input.legsCount === 'number' && Number.isFinite(input.legsCount) && input.legsCount >= 0
        ? Math.round(input.legsCount)
        : 0,
    cageLocation: (input.cageLocation || '').trim(),
    breederName: (input.breederName || '').trim(),
    ownerName: (input.ownerName || '').trim(),
    sireId: (input.sireId || '').trim(),
    damId: (input.damId || '').trim(),
    notes: (input.notes || '').trim(),
    createdAt: (input.createdAt || '').trim() || now,
    updatedAt: (input.updatedAt || '').trim() || now,
    ...(input.archived !== undefined ? { archived: Boolean(input.archived) } : {}),
    ...(input.ownershipType ? { ownershipType: input.ownershipType } : {}),
    ...(input._rev !== undefined ? { _rev: input._rev } : {}),
  };

  const source = input as Record<string, unknown>;
  const target = record as unknown as Record<string, unknown>;
  for (const field of PRESERVED_ANIMAL_FIELDS) {
    const value = source[field];
    if (value !== undefined) target[field] = value;
  }
  for (const [key, value] of Object.entries(source)) {
    if (value !== undefined && !(key in target)) target[key] = value;
  }

  return record;
}

export function validateAnimalProfile(
  input: Partial<Animal>,
  fallbackSpecies = ''
): { ok: boolean; errors: string[]; record: Animal } {
  const record = normalizeAnimalProfileRecord(input, fallbackSpecies);
  const errors: string[] = [];

  if (!record.name && !record.tattoo) {
    errors.push('Animal profile requires at least a name or ID/tag/tattoo.');
  }
  if (!record.species) {
    errors.push('Animal profile requires a species.');
  }
  if (record.birthDateIso && !YMD_DATE.test(record.birthDateIso)) {
    errors.push('Birth date must use YYYY-MM-DD format.');
  }
  if (!Number.isFinite(record.weightGrams) || record.weightGrams < 0) {
    errors.push('Weight in grams must be a non-negative number.');
  }

  return {
    ok: errors.length === 0,
    errors,
    record,
  };
}

export function serializeAnimalProfiles(profiles: Animal[]): string {
  const envelope: AnimalProfileEnvelope = {
    format: 'pedigree-animal-profiles',
    schemaVersion: ANIMAL_PROFILE_SCHEMA_VERSION,
    exportedAtIso: nowIsoUtc(),
    profiles: profiles.map((p) => normalizeAnimalProfileRecord(p, p.species || '')),
  };
  return JSON.stringify(envelope);
}

export function deserializeAnimalProfiles(rawJson: string): Animal[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson) as unknown;
  } catch {
    // Keep the SyntaxError type the callers classify on, with the archive refusal sentence.
    throw new SyntaxError('Unrecognized animal profile archive format');
  }
  if (Array.isArray(parsed)) {
    return parsed
      .filter((item): item is Partial<Animal> => Boolean(item && typeof item === 'object'))
      .map((item) => normalizeAnimalProfileRecord(item));
  }
  if (parsed && typeof parsed === 'object') {
    const env = parsed as Partial<AnimalProfileEnvelope>;
    if (env.format === 'pedigree-animal-profiles' && Array.isArray(env.profiles)) {
      return env.profiles.map((item) => normalizeAnimalProfileRecord(item));
    }
  }
  throw new Error('Unrecognized animal profile archive format');
}
