/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Builds varied test rabbits for the Admin Quick Add button. Every row carries
 * a `qadd-` animal id and an `admin-quick-add` tag, so Clear removes only these rows and never a
 * keeper record. The generator is pure: one seed always gives the same batch.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Admin Quick Add generator (`@domain/adminQuickAdd`).
 *
 * No DOM, no storage, no clock unless the caller passes `todayIso`. Records are save drafts for the
 * same animal save path users use. Parent links point only at an older, opposite-sex animal already
 * in the batch or herd, so they cannot form a cycle or a sex mismatch. Photo assets come from the
 * separately downloaded quick-add photo pack; without a pack the batch is text-only.
 */

import type { AnimalSaveDraft } from './animalConflicts';
import type { OptimizedImagePayload } from './imageOptimizationSpec';
import type { Animal, AnimalPhoto, CareLog, SpeciesProfile } from './models';

export const QUICK_ADD_ID_PREFIX = 'qadd-';
export const QUICK_ADD_TAG = 'admin-quick-add';
export const QUICK_ADD_COUNT_PRESETS = [10, 50, 250] as const;
export const QUICK_ADD_CUSTOM_MIN = 1;
export const QUICK_ADD_CUSTOM_MAX = 500;
export const QUICK_ADD_PHOTO_PACK_URL = 'quick-add/quick-add-photo-pack.json';
export const QUICK_ADD_PHOTO_PACK_LOCAL_KEY = 'pedigree.adminQuickAdd.photoPack.v1';

const QUICK_ADD_ANIMAL_ID_PATTERN = /^qadd-a-[a-z0-9]+-\d+$/i;
const QUICK_ADD_ANIMAL_REF_PATTERN = /^qadd-a-/i;

export interface QuickAddPhotoAsset {
  readonly id: string;
  readonly fileName: string;
  readonly mimeType: string;
  readonly width: number;
  readonly height: number;
  readonly originalBytes: number;
  readonly storedBytes: number;
  readonly dataUrl: string;
  readonly thumbnailDataUrl?: string;
}

export interface QuickAddPhotoPack {
  readonly schema: 1;
  readonly name: string;
  readonly version: string;
  readonly source: string;
  readonly photos: readonly QuickAddPhotoAsset[];
}

export type QuickAddCareLogDraft = Omit<CareLog, 'id' | 'createdAt' | 'updatedAt'>;

export interface QuickAddGeneratedRecord {
  readonly id: string;
  readonly draft: AnimalSaveDraft & { id: string };
  readonly photos: Array<OptimizedImagePayload & { caption?: string }>;
  readonly careLogs: QuickAddCareLogDraft[];
}

export interface QuickAddBatch {
  readonly seed: number;
  readonly count: number;
  readonly records: QuickAddGeneratedRecord[];
  readonly photoCount: number;
  readonly usedPhotoPack: boolean;
}

export interface BuildQuickAddBatchInput {
  readonly count: number;
  readonly seed: number;
  readonly speciesProfile: Pick<SpeciesProfile, 'name' | 'exampleBreeds' | 'defaultAnimalPrefix'>;
  readonly existingAnimals: readonly Animal[];
  readonly photoPack?: QuickAddPhotoPack | null;
  readonly breederName?: string;
  readonly ownerName?: string;
  readonly todayIso?: string;
}

/** Smallest whole number of rabbits one press may add, or `null` when the input is not valid. */
export function normalizeQuickAddCount(raw: unknown): number | null {
  const value = typeof raw === 'number' ? raw : Number.parseInt(String(raw ?? '').trim(), 10);
  if (!Number.isFinite(value)) return null;
  const whole = Math.trunc(value);
  if (whole < QUICK_ADD_CUSTOM_MIN || whole > QUICK_ADD_CUSTOM_MAX) return null;
  return whole;
}

/** Resolves a preset button or a custom input to a count; `null` means the custom number is invalid. */
export function resolveQuickAddCount(preset: number | null, customRaw: string): number | null {
  if (preset !== null) return normalizeQuickAddCount(preset);
  return normalizeQuickAddCount(customRaw);
}

/** True only for an animal row this tool made: qadd id shape and tag in its notes. */
export function isQuickAddAnimal(row: Pick<Animal, 'id' | 'notes'>): boolean {
  return (
    QUICK_ADD_ANIMAL_ID_PATTERN.test(row.id) &&
    typeof row.notes === 'string' &&
    row.notes.includes(QUICK_ADD_TAG)
  );
}

/** True only for a photo row tied to a qadd animal and carrying the tag in its caption. */
export function isQuickAddPhoto(
  row: Pick<AnimalPhoto, 'id' | 'animalId' | 'caption'>,
  animalIds?: ReadonlySet<string>
): boolean {
  if (typeof row.caption !== 'string' || !row.caption.startsWith(QUICK_ADD_TAG)) return false;
  if (animalIds) return animalIds.has(row.animalId);
  return QUICK_ADD_ANIMAL_REF_PATTERN.test(row.animalId);
}

/** True only for a care log tied to a qadd animal and carrying the tag in its notes. */
export function isQuickAddCareLog(
  row: Pick<CareLog, 'id' | 'animalId' | 'notes'>,
  animalIds?: ReadonlySet<string>
): boolean {
  if (typeof row.notes !== 'string' || !row.notes.includes(QUICK_ADD_TAG)) return false;
  if (animalIds) return animalIds.has(row.animalId);
  return QUICK_ADD_ANIMAL_REF_PATTERN.test(row.animalId);
}

/** All generated rows Clear may remove from a workspace snapshot. Keeper rows never match. */
export function selectQuickAddRows(snapshot: {
  animals?: readonly Animal[];
  animalPhotos?: readonly AnimalPhoto[];
  careLogs?: readonly CareLog[];
}): { animalIds: string[]; photoIds: string[]; careLogIds: string[] } {
  const animals = snapshot.animals ?? [];
  const animalIds = animals.filter(isQuickAddAnimal).map((row) => row.id);
  const idSet = new Set(animalIds);
  const photoIds = (snapshot.animalPhotos ?? [])
    .filter((row) => isQuickAddPhoto(row, idSet))
    .map((row) => row.id);
  const careLogIds = (snapshot.careLogs ?? [])
    .filter((row) => isQuickAddCareLog(row, idSet))
    .map((row) => row.id);
  return { animalIds, photoIds, careLogIds };
}

function createRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(random: () => number, list: readonly T[], fallback: T): T {
  if (list.length === 0) return fallback;
  return list[Math.floor(random() * list.length) % list.length] ?? fallback;
}

function pad(value: number, width: number): string {
  return String(value).padStart(width, '0');
}

function dateIsoDaysAgo(todayIso: string, daysAgo: number): string {
  const [year, month, day] = todayIso.split('-').map((part) => Number(part));
  const base = Date.UTC(year || 2026, (month || 1) - 1, day || 1);
  const date = new Date(base - Math.max(0, Math.floor(daysAgo)) * 86_400_000);
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1, 2)}-${pad(date.getUTCDate(), 2)}`;
}

const NAMES = [
  'Clover', 'Juniper', 'Willow', 'Maple', 'Bramble', 'Hazel', 'Pippin', 'Dumpling',
  'Biscuit', 'Thistle', 'Sorrel', 'Mochi', 'Pepper', 'Sage', 'Basil', 'Nutmeg',
  'Cinnamon', 'Bluebell', 'Pebble', 'Acorn', 'Marigold', 'Poppy', 'Rue', 'Wren',
] as const;

const UNUSUAL_NAMES = [
  'Éowyn “Sweetpea” O’Hare',
  'Bun-Bun #2 (the Sequel)',
  '小圆面包',
  'Sir Hopsalot III',
  'Mocha — “the loud one”',
  '🐰 Lucky',
  'D’Artagnan',
  'Lil\' Bit',
] as const;

const RABBIT_BREEDS = [
  'New Zealand Red', 'New Zealand White', 'Californian', 'Rex', 'Mini Rex',
  'Holland Lop', 'Flemish Giant', 'English Spot', 'Dutch', 'Lionhead',
  'Silver Fox', 'Polish', 'Harlequin', 'American Sable', 'Mixed / Pet',
] as const;

const VARIETIES = [
  'Red', 'White', 'Broken', 'Castor', 'Black', 'Blue', 'Chinchilla', 'Tortoise',
  'Harlequin', 'Sable', 'Frosty', 'Pointed White', 'Otter', 'Unknown', '',
] as const;

const CAGE_LOCATIONS = [
  '', '', 'Hutch A-1', 'Hutch A-12', 'Barn 2 / Pen 3', 'Back yard row 4',
  'Quarantine pen', 'Grow-out hutch B-7', 'Cage 12-B (top)', 'Nest box row',
] as const;

const NOTE_LINES = [
  '',
  'Friendly at the cage door. First pick of the litter.',
  'Eats pellets and timothy hay well.',
  'Keep an eye on the left ear.',
  'Reserved for the spring show.',
  'Groomed before the county fair.',
  'Needs a nail trim next week.',
  'Calm with the kids; dislikes the carrier.',
] as const;

const LONG_NOTE =
  'Long keeper note: this rabbit came from a mixed barn with several breeds and was handled daily. ' +
  'The pedigree is incomplete on the sire side, weights were written on paper cards and typed in later, ' +
  'and the ear tattoo is faint. Check the birth date against the kindling card before breeding. '.repeat(3);

const CUSTOMER_NAMES = [
  '', 'Meadowbrook Farm', 'The Hendersons', 'Riverside 4-H', 'O\'Connor family',
  'Smith & Sons Rabbitry', 'Local feed store',
] as const;

const STATUS_POOL: readonly Animal['status'][] = [
  'Active', 'Active', 'Active', 'Active', 'Active', 'Active', 'Active', 'Active',
  'Junior', 'Junior', 'Kit', 'Retired', 'Sold', 'Deceased', 'Archived',
];

interface PoolAnimal {
  readonly id: string;
  readonly name: string;
  readonly breed: string;
  readonly variety: Animal['variety'];
  readonly sex: Animal['sex'];
  readonly birthDateIso: string;
}

/**
 * Generates one batch. The same input (seed, count, herd, pack, day) gives the same records every
 * time. Generated ids are deterministic from the seed and index, so two batches with different
 * seeds never collide.
 */
export function buildQuickAddBatch(input: BuildQuickAddBatchInput): QuickAddBatch {
  const {
    seed: rawSeed,
    speciesProfile,
    existingAnimals,
    photoPack,
    breederName = '',
    ownerName = '',
    todayIso = '2026-12-18',
  } = input;
  const count = normalizeQuickAddCount(input.count) ?? 0;
  const seed = (Number.isFinite(rawSeed) ? Math.trunc(rawSeed) : 1) >>> 0;
  const random = createRandom(seed || 1);
  const seedPart = (seed || 1).toString(36);
  const species = speciesProfile.name;
  const breeds =
    species === 'Rabbit'
      ? [...RABBIT_BREEDS]
      : speciesProfile.exampleBreeds.length > 0
        ? [...speciesProfile.exampleBreeds]
        : [...RABBIT_BREEDS];
  const photos = photoPack && Array.isArray(photoPack.photos) ? photoPack.photos : [];
  const pool: PoolAnimal[] = existingAnimals
    .filter((animal) => animal.species === species && animal.id && animal.sex !== 'Unknown')
    .map((animal) => ({
      id: animal.id,
      name: animal.name,
      breed: animal.breed,
      variety: animal.variety,
      sex: animal.sex,
      birthDateIso: animal.birthDateIso || '',
    }));
  const records: QuickAddGeneratedRecord[] = [];
  let photoCount = 0;

  for (let index = 0; index < count; index += 1) {
    const id = `${QUICK_ADD_ID_PREFIX}a-${seedPart}-${pad(index + 1, 4)}`;
    const r = random();
    let name: string;
    if (r < 0.12 && pool.length > 0) {
      const earlier = pool[Math.floor(random() * pool.length)];
      name = earlier?.name || pick(random, NAMES, 'Clover');
    } else if (r < 0.18) {
      name = pick(random, UNUSUAL_NAMES, 'Clover');
    } else {
      name = pick(random, NAMES, 'Clover');
    }
    if (random() < 0.04) {
      name = `${name} ${'very '.repeat(8)}long name #${index + 1}`;
    }
    const sex: Animal['sex'] = random() < 0.48 ? 'Male' : random() < 0.06 ? 'Unknown' : 'Female';
    const status = pick(random, STATUS_POOL, 'Active');
    const ageDays =
      status === 'Kit' ? 20 + Math.floor(random() * 45) : 60 + Math.floor(random() * 2400);
    const birthDateIso = random() < 0.08 ? '' : dateIsoDaysAgo(todayIso, ageDays);
    let breed = pick(random, breeds, 'Mixed / Pet');
    let variety: Animal['variety'] = pick<Animal['variety']>(random, VARIETIES, '');
    let sireId = '';
    let damId = '';

    if (birthDateIso && random() < 0.42) {
      const options = pool.filter(
        (candidate) =>
          candidate.sex === 'Male' &&
          candidate.id !== id &&
          (!candidate.birthDateIso || candidate.birthDateIso < birthDateIso)
      );
      const sire = options.length > 0 ? pick(random, options, options[0]!) : null;
      if (sire) {
        sireId = sire.id;
        if (random() < 0.7) {
          breed = sire.breed || breed;
          variety = sire.variety || variety;
        }
      }
    }
    if (birthDateIso && random() < 0.42) {
      const options = pool.filter(
        (candidate) =>
          candidate.sex === 'Female' &&
          candidate.id !== id &&
          (!candidate.birthDateIso || candidate.birthDateIso < birthDateIso)
      );
      const dam = options.length > 0 ? pick(random, options, options[0]!) : null;
      if (dam) {
        damId = dam.id;
        if (random() < 0.6) {
          breed = dam.breed || breed;
          variety = dam.variety || variety;
        }
      }
    }

    const tattoo =
      random() < 0.12
        ? ''
        : random() < 0.08
          ? `Q${seedPart}-${index + 1} / A`
          : `QA${seedPart.toUpperCase()}${pad(index + 1, 3)}`;
    const weightGrams = random() < 0.12 ? 0 : Math.round(350 + random() * 5200);
    const noteRoll = random();
    const noteText =
      noteRoll < 0.1
        ? ''
        : noteRoll < 0.16
          ? LONG_NOTE
          : pick(random, NOTE_LINES, '');
    const notes = `${QUICK_ADD_TAG}${noteText ? ` ${noteText}` : ''}`;
    const archived = status === 'Archived';
    const sold = status === 'Sold';
    const deceased = status === 'Deceased';
    const culled = random() < 0.05 && status !== 'Kit';
    const eventDateIso = dateIsoDaysAgo(todayIso, Math.max(0, ageDays - Math.floor(random() * 40)));
    const registrationNumber =
      random() < 0.2
        ? ''
        : random() < 0.1
          ? `ARBA “${seedPart.toUpperCase()}” ${index + 1}`
          : `ARBA ${seedPart.toUpperCase()}-${pad(index + 1, 4)}`;
    const breeder = random() < 0.15 ? '' : breederName || pick(random, CUSTOMER_NAMES, '');
    const owner = random() < 0.15 ? '' : ownerName || pick(random, CUSTOMER_NAMES, '');

    const draft: AnimalSaveDraft & { id: string } = {
      id,
      tattoo,
      name,
      species,
      breed,
      variety,
      sex,
      status,
      archived,
      needsAttention: random() < 0.08,
      birthDateIso,
      ...(random() < 0.08 && birthDateIso ? { weanedDateIso: dateIsoDaysAgo(todayIso, Math.max(0, ageDays - 35)) } : {}),
      weightGrams,
      genotype: [],
      genotypeRaw: '',
      registrationNumber,
      grandChampionNumber: random() < 0.05 ? `GC-${seedPart.toUpperCase()}-${index + 1}` : '',
      legsCount: random() < 0.08 ? Math.floor(random() * 4) : 0,
      cageLocation: pick(random, CAGE_LOCATIONS, ''),
      breederName: breeder,
      ownerName: owner,
      ownershipType: random() < 0.08 ? 'Outside' : 'Owned',
      culled,
      cullKind: culled ? (random() < 0.3 ? 'Hard' : 'Soft') : undefined,
      cullDateIso: culled ? eventDateIso : '',
      cullReason: culled ? pick(random, ['Retired from breeding', 'Health', 'Meat pen', ''], '') : '',
      deceasedDateIso: deceased ? eventDateIso : '',
      deathCause: deceased ? pick(random, ['Unknown', 'Illness', 'Age', 'Predator'], 'Unknown') : '',
      soldDateIso: sold ? eventDateIso : '',
      salePriceCents: sold ? Math.round(1500 + random() * 8500) * 10 : 0,
      purchaseCostCents: random() < 0.3 ? Math.round(1000 + random() * 5000) * 10 : 0,
      buyerName: sold ? pick(random, CUSTOMER_NAMES, '') : '',
      forSale: status === 'Active' && !archived && random() < 0.1,
      askingPriceCents: random() < 0.1 ? Math.round(2000 + random() * 6000) * 10 : 0,
      saleNotes: random() < 0.08 ? 'Friendly, litter trained. ' : '',
      sireId,
      damId,
      notes,
    };

    const animalPhotos: Array<OptimizedImagePayload & { caption?: string }> = [];
    if (photos.length > 0 && random() < 0.68) {
      const photo = pick(random, photos, photos[0]!);
      if (photo) {
        animalPhotos.push({
          originalFileName: photo.fileName,
          mimeType: photo.mimeType,
          width: photo.width,
          height: photo.height,
          originalBytes: photo.originalBytes,
          storedBytes: photo.storedBytes,
          savingsPercent: 0,
          thumbnailDataUrl: photo.thumbnailDataUrl || photo.dataUrl,
          dataUrl: photo.dataUrl,
          caption: `${QUICK_ADD_TAG} ${photo.id}`,
        });
        photoCount += 1;
      }
    }

    const careLogs: QuickAddCareLogDraft[] = [];
    if (random() < 0.34) {
      const logCount = 1 + Math.floor(random() * 3);
      for (let logIndex = 0; logIndex < logCount; logIndex += 1) {
        const type = pick(
          random,
          ['Weight Check', 'Health / Vet', 'Grooming & Hoof', 'Journal Note'] as const,
          'Journal Note'
        );
        const logWeight = type === 'Weight Check' && weightGrams > 0 ? weightGrams : 0;
        careLogs.push({
          species,
          animalId: id,
          dateIso: dateIsoDaysAgo(todayIso, Math.floor(random() * 60)),
          type,
          title: pick(random, ['Routine check', 'Quick weigh-in', 'Nail trim', 'Note'], 'Note'),
          weightGrams: logWeight,
          showLegEarned: false,
          notes: `${QUICK_ADD_TAG} ${pick(random, NOTE_LINES, '')}`.trim(),
        });
      }
    }

    records.push({ id, draft, photos: animalPhotos, careLogs });
    pool.push({ id, name, breed, variety, sex, birthDateIso });
  }

  return { seed, count, records, photoCount, usedPhotoPack: photos.length > 0 };
}
