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

interface BuildAdminQuickAddOptions {
  readonly species: string;
  readonly count: number;
  readonly photos?: readonly AdminQuickAddPhoto[];
  readonly exampleBreeds?: readonly string[];
  readonly now?: string;
  readonly random?: () => number;
}

export interface AdminQuickAddBatch {
  readonly batchId: string;
  readonly animals: Animal[];
  readonly photos: AnimalPhoto[];
}

export interface AdminQuickAddIds {
  readonly animalIds: string[];
  readonly photoIds: string[];
}

const list = (text: string): string[] => text.split(',');
const RABBIT_BREEDS = list(
  'New Zealand,Mini Rex,Holland Lop,Californian,Flemish Giant,Dutch,Rex,Lionhead'
);
const VARIETIES = list('Red,White,Black,Blue,Chestnut,Broken,Tortoise,Himalayan');
const FIRST_NAMES = list('Clover,Juniper,Willow,Maple,Hazel,Ash,Daisy,Pepper');
const LAST_NAMES = list('Meadow,Hopkins,Burrow,Whiskers,Cottontail');
const NOTE_EXTRAS = [
  '',
  'picked up at show',
  'long note: kept indoors in the cold snap then moved back to the barn',
  'name has "quotes" & an apostrophe',
];
const STATUS_MIX = list(
  'Active,Active,Active,Active,Junior,Retired,Sold,Deceased,Archived'
) as AnimalStatus[];

let batchSequence = 0;

/** Keeps a custom count inside the allowed range and rounds it to a whole number. */
export function clampAdminQuickAddCount(value: number): number {
  return Number.isFinite(value)
    ? Math.min(ADMIN_QUICK_ADD_CUSTOM_MAX, Math.max(ADMIN_QUICK_ADD_CUSTOM_MIN, Math.round(value)))
    : ADMIN_QUICK_ADD_CUSTOM_MIN;
}

/** True only for a rabbit this tool generated: qadd id shape and the quick-add note tag. */
export function isAdminQuickAddAnimal(row: Pick<Animal, 'id' | 'notes'>): boolean {
  const notes = row.notes ?? '';
  return (
    ANIMAL_ID_PATTERN.test(row.id) &&
    (notes === ADMIN_QUICK_ADD_TAG || notes.startsWith(TAG_PREFIX))
  );
}

/** True only for a photo this tool generated for one of its qadd rabbits. */
export function isAdminQuickAddPhoto(
  row: Pick<AnimalPhoto, 'id' | 'animalId' | 'caption'>
): boolean {
  const caption = row.caption ?? '';
  return (
    PHOTO_ID_PATTERN.test(row.id) &&
    ANIMAL_ID_PATTERN.test(row.animalId) &&
    (caption === ADMIN_QUICK_ADD_TAG || caption.startsWith(TAG_PREFIX))
  );
}

/** Every marked row id in a snapshot. Clear deletes from this list only. */
export function selectAdminQuickAddIds(snapshot: WorkspaceSnapshot | null): AdminQuickAddIds {
  return {
    animalIds: (snapshot?.animals ?? []).filter(isAdminQuickAddAnimal).map((row) => row.id),
    photoIds: (snapshot?.animalPhotos ?? []).filter(isAdminQuickAddPhoto).map((row) => row.id),
  };
}

function pick<T>(list: readonly T[], random: () => number): T {
  if (list.length === 0) throw new Error('pick requires a non-empty list');
  return list[Math.min(list.length - 1, Math.floor(random() * list.length))];
}

function uniqueBreeds(exampleBreeds?: readonly string[]): string[] {
  const breeds = Array.from(
    new Set([...(exampleBreeds ?? []), ...RABBIT_BREEDS].map((breed) => breed.trim()).filter(Boolean))
  );
  return breeds.length > 0 ? breeds : ['Mixed'];
}

/**
 * Builds one batch. Every call mixes names, breeds, dates, weights, tattoos and notes from the
 * random source, and uses a fresh batch id so two clicks never collide.
 */
export function buildAdminQuickAddBatch(options: BuildAdminQuickAddOptions): AdminQuickAddBatch {
  const random = options.random ?? Math.random;
  const nowIso = options.now ?? new Date().toISOString();
  const nowMs = Date.parse(nowIso);
  const safeNow = Number.isFinite(nowMs) ? nowMs : Date.parse('2026-01-01T00:00:00.000Z');
  const count = clampAdminQuickAddCount(options.count);
  batchSequence = (batchSequence + 1) % 46656;
  const batchId = `${Math.max(0, Math.floor(safeNow)).toString(36)}${batchSequence.toString(
    36
  )}${Math.floor(random() * 0xffffff)
    .toString(36)
    .padStart(4, '0')}`;
  const breeds = uniqueBreeds(options.exampleBreeds);
  const pack = options.photos ?? [];
  const animals: Animal[] = [];
  const photos: AnimalPhoto[] = [];
  const animalPrefix = `${ADMIN_QUICK_ADD_ID_PREFIX}a-${batchId}-`;
  const photoPrefix = `${ADMIN_QUICK_ADD_ID_PREFIX}p-${batchId}-`;
  let photoCounter = 0;

  for (let index = 0; index < count; index += 1) {
    const id = `${animalPrefix}${index + 1}`;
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
    const duplicateTattoo =
      index > 0 && tattooRoll < 0.08 ? animals[index - 1]?.tattoo || '' : '';
    const tattoo =
      duplicateTattoo ||
      (tattooRoll > 0.94
        ? ''
        : `QA-${Math.floor(random() * 9000 + 1000)}-${String(index + 1).padStart(2, '0')}`);
    const weightRoll = random();
    const weightGrams =
      weightRoll < 0.06 ? 0 : weightRoll > 0.97 ? 9000 : Math.round(900 + random() * 4200);
    const birthRoll = random();
    const birthDateIso =
      birthRoll < 0.07
        ? ''
        : new Date(safeNow - Math.floor(20 + random() * 1900) * 864e5)
            .toISOString()
            .slice(0, 10);
    const noteExtra = pick(NOTE_EXTRAS, random);
    const notes = noteExtra ? `${TAG_PREFIX} ${noteExtra}` : `${TAG_PREFIX} `;
    animals.push({
      id,
      tattoo,
      name,
      species: options.species,
      breed: pick(breeds, random),
      variety: pick(VARIETIES, random),
      sex,
      status,
      birthDateIso,
      weightGrams,
      genotype: [],
      genotypeRaw: '',
      registrationNumber: '',
      grandChampionNumber: '',
      legsCount: 0,
      cageLocation: '',
      breederName: '',
      ownerName: '',
      sireId: '',
      damId: '',
      notes,
      createdAt: nowIso,
      updatedAt: nowIso,
    });

    if (pack.length > 0 && random() < 0.75) {
      const selected = pick(pack, random);
      const fullId = `${photoPrefix}${photoCounter + 1}`;
      photoCounter += 1;
      const bytes =
        selected.storedBytes ??
        selected.originalBytes ??
        Math.floor(selected.dataUrl.length * 0.75);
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
        createdAt: nowIso,
        updatedAt: nowIso,
      });
    }
  }

  return { batchId, animals, photos };
}
