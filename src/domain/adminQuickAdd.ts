/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Builds a batch of made-up rabbits for Admin Quick Add. Each rabbit gets a
 * `qadd-` id and an `admin-quick-add` tag, and the batch is mixed fresh on every click.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure quick-add generator and ownership predicates (`@domain/adminQuickAdd`).
 *
 * No DOM, no storage, no boot import: only `AdminQuickAddPanel` and its run helper import this.
 * Clear goes through `isAdminQuickAddAnimal` and `isAdminQuickAddPhoto`, which require the
 * generated id shape AND the tag, so seed, stress and keeper rows are never selected.
 */

import type {
  Animal,
  AnimalPhoto,
  AnimalStatus,
  BiologicalSex,
  WorkspaceSnapshot,
} from './models';

export const ADMIN_QUICK_ADD_ID_PREFIX = 'qadd-';
export const ADMIN_QUICK_ADD_TAG = 'admin-quick-add';
export const ADMIN_QUICK_ADD_COUNT_PRESETS = [5, 10, 25, 50] as const;
export const ADMIN_QUICK_ADD_CUSTOM_MIN = 1;
export const ADMIN_QUICK_ADD_CUSTOM_MAX = 200;

const ANIMAL_ID_PATTERN = /^qadd-a-[a-z0-9]+-\d+$/;
const PHOTO_ID_PATTERN = /^qadd-p-[a-z0-9]+-\d+$/;
const TAG_PREFIX = `${ADMIN_QUICK_ADD_TAG} |`;
const FALLBACK_STAMP = '2026-01-01T00:00:00.000Z';

export interface AdminQuickAddPhoto {
  readonly id: string;
  readonly fileName: string;
  readonly mimeType: string;
  readonly width: number;
  readonly height: number;
  readonly originalBytes?: number;
  readonly storedBytes?: number;
  readonly thumbnailDataUrl?: string;
  readonly dataUrl: string;
}

export interface BuildAdminQuickAddOptions {
  readonly species: string;
  readonly count: number;
  readonly photos?: readonly AdminQuickAddPhoto[];
  readonly exampleBreeds?: readonly string[];
  readonly now?: string;
  readonly random?: () => number;
  readonly batchId?: string;
}

export interface AdminQuickAddBatch {
  readonly batchId: string;
  readonly animals: Animal[];
  readonly photos: AnimalPhoto[];
  readonly photosUsed: number;
}

export interface AdminQuickAddIds {
  readonly animalIds: string[];
  readonly photoIds: string[];
}

const RABBIT_BREEDS = [
  'New Zealand',
  'Mini Rex',
  'Holland Lop',
  'Californian',
  'Flemish Giant',
  'Dutch',
  'Rex',
  'Lionhead',
  'English Spot',
  'Polish',
  'Silver Fox',
  'Harlequin',
];

const VARIETIES = [
  'Red',
  'White',
  'Black',
  'Blue',
  'Chestnut',
  'Broken',
  'Tortoise',
  'Otter',
  'Himalayan',
  'Orange',
  'Chinchilla',
  'Cream',
];

const FIRST_NAMES = [
  'Clover',
  'Juniper',
  'Willow',
  'Maple',
  'Hazel',
  'Ash',
  'Birch',
  'Daisy',
  'Fern',
  'Pepper',
  'Sage',
  'Olive',
  'Mocha',
  'Pip',
  'Thumper',
  'Cocoa',
  'Bun Bun',
  'Luna',
];

const LAST_NAMES = [
  'Meadow',
  'Hopkins',
  'Burrow',
  'Whiskers',
  'Cottontail',
  'O\'Malley',
  'Bramble',
  'Petal',
];

const BREEDERS = ['Meadowbrook Rabbitry', 'Willow Creek', 'Copper Hill', 'Quiet Pines'];
const OWNERS = ['A. Keeper', 'J. Rivera', 'S. Lee', 'M. Carter'];
const GENOTYPES = ['', 'A_ B_ C_ D_ ee ww', 'aa B_ C_ D_ E_ ww', 'A_ bb C_ D_ E_ ww'];
const NOTE_EXTRAS = [
  '',
  'picked up at show',
  'check ear tag',
  'friendly doe, good mother',
  'needs a weight check next week',
  'long note: kept indoors during the cold snap and moved back to the barn when the weather warmed',
  'name has "quotes" & an apostrophe',
];

const STATUS_MIX: readonly AnimalStatus[] = [
  'Active',
  'Active',
  'Active',
  'Active',
  'Active',
  'Active',
  'Active',
  'Active',
  'Junior',
  'Retired',
  'Sold',
  'Deceased',
  'Archived',
];

let batchSequence = 0;

/** Keeps a custom count inside the allowed range and rounds it to a whole number. */
export function clampAdminQuickAddCount(value: number): number {
  if (!Number.isFinite(value)) return ADMIN_QUICK_ADD_CUSTOM_MIN;
  return Math.min(
    ADMIN_QUICK_ADD_CUSTOM_MAX,
    Math.max(ADMIN_QUICK_ADD_CUSTOM_MIN, Math.round(value))
  );
}

/** True only for a rabbit this tool generated: qadd id shape and the quick-add note tag. */
export function isAdminQuickAddAnimal(row: Pick<Animal, 'id' | 'notes'>): boolean {
  return (
    typeof row.id === 'string' &&
    ANIMAL_ID_PATTERN.test(row.id) &&
    typeof row.notes === 'string' &&
    (row.notes === ADMIN_QUICK_ADD_TAG || row.notes.startsWith(TAG_PREFIX))
  );
}

/** True only for a photo this tool generated for one of its qadd rabbits. */
export function isAdminQuickAddPhoto(
  row: Pick<AnimalPhoto, 'id' | 'animalId' | 'caption'>
): boolean {
  return (
    typeof row.id === 'string' &&
    PHOTO_ID_PATTERN.test(row.id) &&
    typeof row.animalId === 'string' &&
    ANIMAL_ID_PATTERN.test(row.animalId) &&
    typeof row.caption === 'string' &&
    (row.caption === ADMIN_QUICK_ADD_TAG || row.caption.startsWith(TAG_PREFIX))
  );
}

/** Every marked row id in a snapshot. Clear deletes from this list only. */
export function selectAdminQuickAddIds(snapshot: WorkspaceSnapshot | null): AdminQuickAddIds {
  if (!snapshot) return { animalIds: [], photoIds: [] };
  return {
    animalIds: snapshot.animals.filter(isAdminQuickAddAnimal).map((row) => row.id),
    photoIds: (snapshot.animalPhotos ?? []).filter(isAdminQuickAddPhoto).map((row) => row.id),
  };
}

/** A copy of the snapshot with only qadd rows removed; used by tests and pure checks. */
export function clearAdminQuickAddSnapshot(snapshot: WorkspaceSnapshot): WorkspaceSnapshot {
  return {
    ...snapshot,
    animals: snapshot.animals.filter((row) => !isAdminQuickAddAnimal(row)),
    animalPhotos: (snapshot.animalPhotos ?? []).filter((row) => !isAdminQuickAddPhoto(row)),
  };
}

function pick<T>(list: readonly T[], random: () => number): T {
  const index = Math.min(list.length - 1, Math.floor(random() * list.length));
  return list[Math.max(0, index)]!;
}

function isoDateDaysAgo(baseMs: number, daysAgo: number): string {
  const date = new Date(baseMs - daysAgo * 24 * 60 * 60 * 1000);
  return Number.isFinite(date.getTime()) ? date.toISOString().slice(0, 10) : '';
}

function estimateDataUrlBytes(dataUrl: string): number {
  const comma = dataUrl.indexOf(',');
  const body = comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl;
  return Math.max(0, Math.floor((body.length * 3) / 4));
}

function makeBatchId(nowMs: number, random: () => number): string {
  batchSequence = (batchSequence + 1) % 46656;
  const stamp = Math.max(0, Math.floor(nowMs)).toString(36);
  const sequence = batchSequence.toString(36);
  const token = Math.floor(random() * 0xffffff)
    .toString(36)
    .padStart(4, '0');
  return `${stamp}${sequence}${token}`;
}

function uniqueBreeds(exampleBreeds?: readonly string[]): string[] {
  const seen = new Set<string>();
  const list: string[] = [];
  for (const breed of [...(exampleBreeds ?? []), ...RABBIT_BREEDS]) {
    const clean = breed.trim();
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    list.push(clean);
  }
  return list.length > 0 ? list : ['Mixed'];
}

/**
 * Builds one batch. Every call mixes names, breeds, dates, weights, tattoos and notes from the
 * random source, and uses a fresh batch id so two clicks never collide.
 */
export function buildAdminQuickAddBatch(options: BuildAdminQuickAddOptions): AdminQuickAddBatch {
  const random = options.random ?? Math.random;
  const nowIso = options.now ?? new Date().toISOString();
  const nowMs = Date.parse(nowIso);
  const safeNow = Number.isFinite(nowMs) ? nowMs : Date.parse(FALLBACK_STAMP);
  const count = clampAdminQuickAddCount(options.count);
  const batchId = (options.batchId ?? makeBatchId(safeNow, random))
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '') || makeBatchId(safeNow, random);
  const breeds = uniqueBreeds(options.exampleBreeds);
  const pack = options.photos ?? [];
  const animals: Animal[] = [];
  const photos: AnimalPhoto[] = [];
  let photoCounter = 0;

  for (let index = 0; index < count; index += 1) {
    const id = `${ADMIN_QUICK_ADD_ID_PREFIX}a-${batchId}-${index + 1}`;
    const status = pick(STATUS_MIX, random);
    const sex = pick<BiologicalSex>(['Female', 'Male', 'Unknown'], random);
    const first = pick(FIRST_NAMES, random);
    const last = pick(LAST_NAMES, random);
    const nameRoll = random();
    const name =
      nameRoll < 0.05
        ? ''
        : nameRoll < 0.2
          ? first
          : nameRoll < 0.85
            ? `${first} ${last}`
            : `${first} ${last} of ${pick(['Meadow', 'Pine', 'Creek', 'Barn'], random)}`;

    const tattooRoll = random();
    const animalNumber = index + 1;
    const duplicateTattoo = index > 0 && tattooRoll < 0.08 ? animals[index - 1]!.tattoo : '';
    const tattoo =
      duplicateTattoo ||
      (tattooRoll > 0.94
        ? ''
        : `QA-${Math.floor(random() * 9000 + 1000)}-${String(animalNumber).padStart(2, '0')}`);

    const weightRoll = random();
    const weightGrams =
      weightRoll < 0.06 ? 0 : weightRoll > 0.97 ? 9000 : Math.round(900 + random() * 4200);

    const birthRoll = random();
    const birthDateIso =
      birthRoll < 0.07
        ? ''
        : isoDateDaysAgo(safeNow, Math.floor(20 + random() * 1900));

    const noteExtra = pick(NOTE_EXTRAS, random);
    const notes = noteExtra ? `${TAG_PREFIX} ${noteExtra}` : `${TAG_PREFIX} `;
    const createdIso = nowIso;
    const statusExtras: Partial<Animal> =
      status === 'Archived'
        ? { archived: true }
        : status === 'Sold'
          ? { soldDateIso: isoDateDaysAgo(safeNow, Math.floor(random() * 120)), buyerName: 'Quick Add Buyer' }
          : status === 'Deceased'
            ? {
                deceasedDateIso: isoDateDaysAgo(safeNow, Math.floor(random() * 200)),
                deathCause: 'Unknown',
              }
            : {};

    animals.push({
      id,
      tattoo,
      name,
      species: options.species,
      breed: pick(breeds, random),
      variety: pick(VARIETIES, random),
      sex,
      status,
      archived: status === 'Archived' ? true : undefined,
      birthDateIso,
      weightGrams,
      genotype: [],
      genotypeRaw: pick(GENOTYPES, random),
      registrationNumber: random() < 0.25 ? `REG-${Math.floor(random() * 999999)}` : '',
      grandChampionNumber: random() < 0.05 ? `GC-${Math.floor(random() * 999)}` : '',
      legsCount: Math.floor(random() * 5),
      cageLocation: random() < 0.7 ? `QA-${Math.floor(random() * 12) + 1}` : '',
      breederName: pick(BREEDERS, random),
      ownerName: pick(OWNERS, random),
      sireId: '',
      damId: '',
      notes,
      ...statusExtras,
      createdAt: createdIso,
      updatedAt: createdIso,
    });

    if (pack.length > 0 && random() < 0.75) {
      const selected = pick(pack, random);
      const fullId = `${ADMIN_QUICK_ADD_ID_PREFIX}p-${batchId}-${photoCounter + 1}`;
      photoCounter += 1;
      const bytes = selected.storedBytes ?? selected.originalBytes ?? estimateDataUrlBytes(selected.dataUrl);
      photos.push({
        id: fullId,
        species: options.species,
        animalId: id,
        isPrimary: true,
        sortOrder: 0,
        caption: `${TAG_PREFIX} ${selected.fileName}`,
        originalFileName: selected.fileName,
        mimeType: selected.mimeType,
        width: selected.width,
        height: selected.height,
        originalBytes: bytes,
        storedBytes: bytes,
        thumbnailDataUrl: selected.thumbnailDataUrl ?? selected.dataUrl,
        dataUrl: selected.dataUrl,
        createdAt: createdIso,
        updatedAt: createdIso,
      });
    }
  }

  return { batchId, animals, photos, photosUsed: photos.length };
}
