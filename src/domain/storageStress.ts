/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Builds fake herd records on purpose, in four named sizes, so the owner can
 * make the local database big and watch where it breaks on a tight device. Every row this module
 * makes carries one marker, so the Clear button can remove exactly those rows and nothing else.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Admin storage-stress dataset (`@domain/storageStress.ts`).
 *
 * Pure and deterministic: `buildStorageStressDataset(presetId, seed)` is a function of its two
 * arguments alone, so the same seed gives the same rows and a test can pin the counts the buttons
 * promise. No `Date.now()`, no `Math.random()`, no DOM.
 *
 * A row belongs to this tool only when its table, owning species, generated id shape and
 * `STRESS_TAG` all match (`isStorageStressAnimal`, `isStorageStressBreeding`, `isStorageStressPhoto`,
 * `isStorageStressSpeciesProfile`). Every Clear and export helper goes through those predicates, so
 * a keeper row whose id happens to start with `stress-` is never marked or deleted. The id prefix
 * alone is not proof of ownership: a restored backup can keep any id it was given.
 *
 * Rows land in their own species (`STRESS_SPECIES`), which is the app's unit of a workspace. The
 * safety rule lives in `countKeeperRowsInStressWorkspace` and
 * `countKeeperRowsBlockingStorageStress`: a keeper row in the stress species, or one using an id
 * shape this tool reserves, refuses every write instead of risking an overwrite.
 *
 * Nothing here runs at boot, on a timer or in the sample-data path: only
 * `src/components/StorageStressPage.tsx` imports it, and that page is mounted by AdminScreen.
 *
 * Where this is meant to move: after the `0.1.0-alpha.3` tag this module may become the data half
 * of a small standalone stress app that proves the engine can be reused outside this product. It
 * imports nothing but type-only record shapes from `./models` and keeps every rule in plain
 * functions, so the file can move into that app unchanged — no UI, no storage call, no app import
 * to rewrite.
 */

import type { Animal, AnimalPhoto, BreedingRecord, SpeciesProfile, WorkspaceSnapshot } from './models';

/** The species this tool owns. Named for the purpose and shown in the UI. */
export const STRESS_SPECIES = 'Storage Stress';

/** Id prefix every generated row carries; the one marker Clear trusts. */
export const STRESS_ID_PREFIX = 'stress-';

/** Tag written into the free-text fields, so a person reading the herd screen sees the source. */
export const STRESS_TAG = 'storage-stress-generated';

/** Generated id shapes, per table. The prefix alone is not enough to claim a row. */
const STRESS_ANIMAL_ID_PATTERN = /^stress-a-\d+$/;
const STRESS_BREEDING_ID_PATTERN = /^stress-b-\d+$/;
const STRESS_PHOTO_ID_PATTERN = /^stress-p-\d+$/;
const STRESS_SPECIES_PROFILE_ID = 'stress-species';

/** The four button sizes, in the order the row shows them. */
export type StorageStressPresetId = 'small' | 'medium' | 'large' | 'detonate';

/** What one run writes, before it starts. */
export interface StorageStressCounts {
  /** Animal records. */
  readonly animals: number;
  /** Breeding records; each one is a pairing and its litter outcome. */
  readonly breedings: number;
  /** Litter weigh-in rows, three per breeding. */
  readonly weighIns: number;
  /** Photo records with a full-size image blob. */
  readonly photos: number;
  /** Decoded bytes in one photo blob. The base64 text is about a third larger. */
  readonly photoBytes: number;
}

/** One named size. `seed` is fixed per size, so a run is reproducible. */
interface StorageStressPreset {
  readonly id: StorageStressPresetId;
  readonly seed: number;
  readonly counts: StorageStressCounts;
}

const PHOTO_BLOB_BYTES = 48 * 1024;

/**
 * The sizes. Each one is stepped from the last, and the counts are what the button says: the page
 * reads `counts` and prints them, so a button can never advertise a figure the generator ignores.
 *
 * Detonate is the largest set the tool can write in one go: 20,000 animals, 2,000 breedings with
 * 6,000 weigh-ins, and 1,500 photo blobs of 48 KiB each (about 97 MiB of base64 text with their
 * thumbnails), on top of roughly 10 MiB of animal and litter rows. The saved SQLite image measured
 * 107.2 MiB in desktop Chromium.
 */
export const STORAGE_STRESS_PRESETS: readonly StorageStressPreset[] = Object.freeze([
  {
    id: 'small',
    seed: 101,
    counts: { animals: 300, breedings: 30, weighIns: 90, photos: 30, photoBytes: PHOTO_BLOB_BYTES },
  },
  {
    id: 'medium',
    seed: 202,
    counts: {
      animals: 1500,
      breedings: 150,
      weighIns: 450,
      photos: 120,
      photoBytes: PHOTO_BLOB_BYTES,
    },
  },
  {
    id: 'large',
    seed: 303,
    counts: {
      animals: 5000,
      breedings: 500,
      weighIns: 1500,
      photos: 400,
      photoBytes: PHOTO_BLOB_BYTES,
    },
  },
  {
    id: 'detonate',
    seed: 404,
    counts: {
      animals: 20000,
      breedings: 2000,
      weighIns: 6000,
      photos: 1500,
      photoBytes: PHOTO_BLOB_BYTES,
    },
  },
]);

/** The preset for one id, or `null` for an id this build does not carry. */
export function findStorageStressPreset(
  presetId: string
): StorageStressPreset | null {
  return STORAGE_STRESS_PRESETS.find((preset) => preset.id === presetId) ?? null;
}

/** One set of marked rows, ready for the write port. A growth batch carries no preset. */
export interface StorageStressRowSet {
  readonly speciesProfile: SpeciesProfile;
  readonly animals: readonly Animal[];
  readonly breedings: readonly BreedingRecord[];
  readonly photos: readonly AnimalPhoto[];
}

/** One run's rows, ready for the write port. */
export interface StorageStressDataset extends StorageStressRowSet {
  readonly presetId: StorageStressPresetId;
  readonly seed: number;
  readonly counts: StorageStressCounts;
}

/**
 * Every row a run writes, as the rows really are: one per animal, breeding, photo and the species
 * profile that names the workspace.
 *
 * Weigh-ins are **not** counted: three of them live inside each breeding row, so adding them would
 * print a total larger than the number of rows Clear can remove. The page shows this one figure as
 * the progress total, the finished total and the marked total, so the three can never disagree.
 */
export function countStorageStressRows(dataset: StorageStressDataset): number {
  return dataset.animals.length + dataset.breedings.length + dataset.photos.length + 1;
}

/**
 * True for an id with the tool's prefix. This is a quick prefix check only; it is not proof that a
 * row belongs to the tool, because a restored keeper row can carry any safe id. Membership checks
 * use the per-table predicates below.
 */
export function isStorageStressRowId(id: string): boolean {
  return typeof id === 'string' && id.startsWith(STRESS_ID_PREFIX);
}

/** True only for an animal row this tool made: stress species, generated id shape and tag. */
export function isStorageStressAnimal(row: Pick<Animal, 'id' | 'species' | 'notes'>): boolean {
  return (
    row.species === STRESS_SPECIES &&
    STRESS_ANIMAL_ID_PATTERN.test(row.id) &&
    row.notes === STRESS_TAG
  );
}

/** True only for a breeding row this tool made: stress species, generated id shape and tag. */
export function isStorageStressBreeding(
  row: Pick<BreedingRecord, 'id' | 'species' | 'notes'>
): boolean {
  return (
    row.species === STRESS_SPECIES &&
    STRESS_BREEDING_ID_PATTERN.test(row.id) &&
    row.notes === STRESS_TAG
  );
}

/** True only for a photo row this tool made: stress species, generated id shape and tag. */
export function isStorageStressPhoto(
  row: Pick<AnimalPhoto, 'id' | 'species' | 'caption'>
): boolean {
  return (
    row.species === STRESS_SPECIES &&
    STRESS_PHOTO_ID_PATTERN.test(row.id) &&
    typeof row.caption === 'string' &&
    row.caption.startsWith(STRESS_TAG)
  );
}

/** True only for the species profile this tool made: fixed id, stress name and tag. */
export function isStorageStressSpeciesProfile(
  row: Pick<SpeciesProfile, 'id' | 'name' | 'memoText'>
): boolean {
  return (
    row.id === STRESS_SPECIES_PROFILE_ID &&
    row.name === STRESS_SPECIES &&
    row.memoText === STRESS_TAG
  );
}

/** mulberry32: small, fast, and identical on every engine for the same seed. */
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

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
/** Every two-character base64 pair, so one random word becomes five base64 characters at a time. */
const BASE64_PAIRS: readonly string[] = Array.from(
  { length: 4096 },
  (_, index) => `${ALPHABET[index >> 6]}${ALPHABET[index & 63]}`
);
const FIXED_STAMP = '2026-01-01T00:00:00.000Z';
const FIRST_NAMES = ['Ash', 'Birch', 'Clover', 'Daisy', 'Ember', 'Fern', 'Gale', 'Hazel'];
const BREEDS = ['Standard', 'Mini', 'Giant', 'Rex'];
const VARIETIES = ['Chestnut', 'Black', 'Blue', 'Cream', 'Otter'];

function padZeroWidth(value: number, width: number): string {
  return value.toString().padStart(width, '0');
}

/** 32-bit seed mix, so every row and purpose starts the generator from its own state. */
function mixPhotoSeed(seed: number, rowIndex: number, salt: number): number {
  const mixed = Math.imul((seed ^ 0x9e3779b9) + salt * 0x27d4eb2d, 0x85ebca6b) >>> 0;
  const stepped = (mixed ^ (rowIndex + 0x85ebca6b)) >>> 0;
  return stepped === 0 ? 0x9e3779b9 : stepped;
}

/**
 * One photo blob of exactly `charLength` base64 characters, drawn from a deterministic xorshift32
 * stream.
 *
 * The bytes must be incompressible and differ from every other shot: the tool is a storage stress
 * test, and a repeating pattern or one shared body collapses on a storage engine that compresses
 * (IndexedDB over LevelDB/Snappy) or deduplicates. Five base64 characters come from each 32-bit
 * word, so a full 48 KiB photo costs a few thousand steps. Deterministic: the same seed, row and
 * purpose give the same text on every run.
 */
function buildPhotoBody(charLength: number, seed: number, rowIndex: number, salt: number): string {
  let state = mixPhotoSeed(seed, rowIndex, salt);
  let body = '';
  for (let produced = 0; produced < charLength; produced += 5) {
    state ^= state << 13;
    state >>>= 0;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    body += `${BASE64_PAIRS[(state >>> 20) & 4095]}${BASE64_PAIRS[(state >>> 8) & 4095]}${
      ALPHABET[state & 63]
    }`;
  }
  return body.slice(0, charLength);
}

/** Exactly `charLength` base64 characters; 65,536 characters decode to 48 KiB. */
const PHOTO_TEXT_LENGTH = Math.ceil(PHOTO_BLOB_BYTES / 3) * 4;
const THUMBNAIL_TEXT_LENGTH = 2048;
const STRESS_JPEG_SUFFIX =
  '/9sAQwAQCwwODAoQDg0OEhEQExgoGhgWFhgxIyUdKDozPTw5Mzg3QEhcTkBEV0U3OFBtUVdfYmdoZz5NcXlwZHhcZWdj/9sAQwEREhIYFRgvGhovY0I4QmNjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2Nj/8AAEQgAAQABAwEiAAIRAQMRAf/EABUAAQEAAAAAAAAAAAAAAAAAAAAD/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/EABQBAQAAAAAAAAAAAAAAAAAAAAD/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCgAP/Z';

/** A valid JPEG with the incompressible random body inside its comment segment, so <img> loads it. */
function buildPhotoText(charLength: number, seed: number, rowIndex: number, salt: number): string {
  const head = charLength === THUMBNAIL_TEXT_LENGTH ? '/9j//gT0' : '/9j//r70';
  return `${head}${buildPhotoBody(charLength - head.length - STRESS_JPEG_SUFFIX.length, seed, rowIndex, salt)}${STRESS_JPEG_SUFFIX}`;
}

function buildAnimals(count: number, random: () => number, offset = 0): Animal[] {
  const rows: Animal[] = [];
  for (let index = 0; index < count; index += 1) {
    const pick = Math.floor(random() * FIRST_NAMES.length);
    const rowNumber = offset + index + 1;
    const id = `${STRESS_ID_PREFIX}a-${padZeroWidth(rowNumber, 6)}`;
    const sex = index % 2 === 0 ? 'Female' : 'Male';
    rows.push({
      id,
      tattoo: `STRESS-${padZeroWidth(rowNumber, 6)}`,
      name: `${FIRST_NAMES[pick]} ${padZeroWidth(rowNumber, 5)}`,
      species: STRESS_SPECIES,
      breed: BREEDS[index % BREEDS.length],
      variety: VARIETIES[index % VARIETIES.length],
      sex,
      status: 'Active',
      birthDateIso: `2025-${padZeroWidth((index % 12) + 1, 2)}-${padZeroWidth((index % 27) + 1, 2)}`,
      weightGrams: 1500 + (index % 900),
      genotype: [],
      genotypeRaw: '',
      registrationNumber: '',
      grandChampionNumber: '',
      legsCount: index % 4,
      cageLocation: '',
      breederName: 'Storage Stress',
      ownerName: 'Storage Stress',
      sireId: '',
      damId: '',
      notes: STRESS_TAG,
      createdAt: FIXED_STAMP,
      updatedAt: FIXED_STAMP,
    });
  }
  return rows;
}

function buildBreedings(
  count: number,
  animals: readonly Animal[],
  weighInsPerBreeding: number,
  offset = 0
): BreedingRecord[] {
  const rows: BreedingRecord[] = [];
  for (let index = 0; index < count; index += 1) {
    const dam = animals[(index * 2) % animals.length];
    const sire = animals[(index * 2 + 1) % animals.length];
    const milestones = [];
    for (let step = 0; step < weighInsPerBreeding; step += 1) {
      milestones.push({
        id: `${STRESS_ID_PREFIX}w-${padZeroWidth(offset + index + 1, 5)}-${step + 1}`,
        ageDays: (step + 1) * 7,
        label: `Day ${(step + 1) * 7} weigh-in`,
        liveCount: 5 + (step % 3),
        totalWeightGrams: 900 + step * 220,
        avgWeightGrams: 180 + step * 40,
        notes: STRESS_TAG,
      });
    }
    rows.push({
      id: `${STRESS_ID_PREFIX}b-${padZeroWidth(offset + index + 1, 5)}`,
      species: STRESS_SPECIES,
      sireId: sire?.id ?? '',
      damId: dam?.id ?? '',
      sireName: sire?.name ?? '',
      damName: dam?.name ?? '',
      bredDateIso: '2025-06-01',
      expectedDueDateIso: '2025-07-01',
      actualBirthDateIso: '2025-07-02',
      projectedCoiPercent: 0,
      liveCount: 6,
      stillbornCount: 0,
      fosteredCount: 0,
      weanedCount: 6,
      offspringCreated: false,
      status: 'Weaned',
      litterWeightMilestones: milestones,
      notes: STRESS_TAG,
      createdAt: FIXED_STAMP,
      updatedAt: FIXED_STAMP,
    });
  }
  return rows;
}

function buildPhotos(
  count: number,
  animals: readonly Animal[],
  offset = 0,
  seed = 0
): AnimalPhoto[] {
  const rows: AnimalPhoto[] = [];
  for (let index = 0; index < count; index += 1) {
    const rowNumber = offset + index + 1;
    const animal = animals[index % animals.length];
    rows.push({
      id: `${STRESS_ID_PREFIX}p-${padZeroWidth(rowNumber, 5)}`,
      species: STRESS_SPECIES,
      animalId: animal?.id ?? '',
      isPrimary: true,
      sortOrder: 0,
      caption: `${STRESS_TAG} photo ${rowNumber}`,
      originalFileName: `stress-${padZeroWidth(rowNumber, 5)}.jpg`,
      mimeType: 'image/jpeg',
      width: 1024,
      height: 768,
      originalBytes: PHOTO_BLOB_BYTES,
      storedBytes: PHOTO_BLOB_BYTES,
      thumbnailDataUrl: `data:image/jpeg;base64,${buildPhotoText(THUMBNAIL_TEXT_LENGTH, seed, rowNumber, 2)}`,
      dataUrl: `data:image/jpeg;base64,${buildPhotoText(PHOTO_TEXT_LENGTH, seed, rowNumber, 1)}`,
      createdAt: FIXED_STAMP,
      updatedAt: FIXED_STAMP,
    });
  }
  return rows;
}

/**
 * The species profile the run owns, so the bloat workspace has a name in the app's species list.
 * Marked with the same id prefix, so Clear removes it too.
 */
export function buildStorageStressSpeciesProfile(): SpeciesProfile {
  return {
    id: `${STRESS_ID_PREFIX}species`,
    name: STRESS_SPECIES,
    gestationDays: 31,
    rebreedDaysAfterBirth: 14,
    weanDaysAfterBirth: 28,
    birthEventLabel: 'Kindling',
    maleLabel: 'Buck',
    femaleLabel: 'Doe',
    offspringLabel: 'Kit',
    exampleBreeds: BREEDS,
    milestones: [],
    memoText: STRESS_TAG,
    createdAt: FIXED_STAMP,
    updatedAt: FIXED_STAMP,
  };
}

/**
 * Builds one preset's rows.
 *
 * @param presetId One of `STORAGE_STRESS_PRESETS`
 * @param seed Overrides the preset's seed; the same seed always gives the same rows
 * @returns The dataset, or `null` when the id is not a preset in this build
 */
export function buildStorageStressDataset(
  presetId: string,
  seed?: number
): StorageStressDataset | null {
  const preset = findStorageStressPreset(presetId);
  if (!preset) return null;
  const resolvedSeed = seed ?? preset.seed;
  const random = createRandom(resolvedSeed);
  const animals = buildAnimals(preset.counts.animals, random);
  const weighInsPerBreeding = Math.max(
    1,
    Math.round(preset.counts.weighIns / Math.max(1, preset.counts.breedings))
  );
  const breedings = buildBreedings(preset.counts.breedings, animals, weighInsPerBreeding);
  const photos = buildPhotos(preset.counts.photos, animals, 0, resolvedSeed);
  return {
    presetId: preset.id,
    seed: resolvedSeed,
    counts: {
      ...preset.counts,
      weighIns: preset.counts.weighIns,
    },
    speciesProfile: buildStorageStressSpeciesProfile(),
    animals,
    breedings,
    photos,
  };
}

/**
 * The growing sizes a "find the edge" run writes, smallest first.
 *
 * Detonate is one fixed 20,000 rows, so a phone that refuses at 9,000 never shows its edge. This
 * plan grows by half each batch and the run stops at the first refusal, which is the row count and
 * the byte count a tight device really answers with.
 *
 * The first ten batches are unchanged: 200 animals to 7,695, 27,231 rows in all. A big phone held
 * all ten, so the plan continues upward to round 13 (25,973 animals, 31,168 rows) and stops before
 * the round-14 batch would pass the 100,000-row cap. A run also stops at 2 GiB written by the run,
 * whichever comes first, and says plainly that the tool's cap, not the phone, ended it. Photos
 * stay at a tenth of the animals, so the expensive write stays last in every batch.
 */
export const STORAGE_STRESS_GROWTH = Object.freeze({
  startAnimals: 200,
  growthPercentPerBatch: 50,
  maxBatches: 14,
  capRows: 100_000,
  capBytesWritten: 2 * 1024 ** 3,
});

/** Why a growth run stopped at the tool's cap instead of the phone's refusal. */
export type StorageStressGrowthCapReason = 'rows' | 'bytes' | null;

/**
 * The cap check for one growth step. `nextBatchRows` is passed before writing a batch, so a batch
 * that would pass the row cap is never started; the byte cap is read from the run's own counter, so
 * it is measured, not guessed. `null` means the run may continue.
 */
export function storageStressGrowthCapReason(input: {
  readonly rowsWritten: number;
  readonly bytesWritten: number;
  readonly nextBatchRows?: number;
}): StorageStressGrowthCapReason {
  if (input.bytesWritten >= STORAGE_STRESS_GROWTH.capBytesWritten) return 'bytes';
  if (
    input.nextBatchRows !== undefined &&
    input.rowsWritten + input.nextBatchRows > STORAGE_STRESS_GROWTH.capRows
  ) {
    return 'rows';
  }
  return null;
}

/** The cap in words, for the question before the press and the stopped-at-cap panel. */
export function describeStorageStressGrowthCap(): string {
  return `${STORAGE_STRESS_GROWTH.capRows.toLocaleString('en-US')} rows or ${formatStorageStressBytes(
    STORAGE_STRESS_GROWTH.capBytesWritten
  )} written by the run, whichever comes first`;
}

/** One batch of a growth run: how many animals it adds, and where its ids start. */
export interface StorageStressGrowthBatch {
  readonly round: number;
  readonly animals: number;
  readonly animalsBefore: number;
  readonly rows: number;
}

function buildGrowthCounts(animals: number): StorageStressCounts {
  const breedings = Math.max(1, Math.round(animals / 10));
  const photos = Math.max(1, Math.round(animals / 10));
  return { animals, breedings, weighIns: breedings * 3, photos, photoBytes: PHOTO_BLOB_BYTES };
}

/** The batches a growth run writes, in order. Pure, so a test can pin the sizes and the totals. */
export function storageStressGrowthBatches(): readonly StorageStressGrowthBatch[] {
  const batches: StorageStressGrowthBatch[] = [];
  let animals: number = STORAGE_STRESS_GROWTH.startAnimals;
  let animalsBefore = 0;
  let totalRows = 0;
  for (let round = 1; round <= STORAGE_STRESS_GROWTH.maxBatches; round += 1) {
    const counts = buildGrowthCounts(animals);
    const rows = counts.animals + counts.breedings + counts.photos + 1;
    if (totalRows + rows > STORAGE_STRESS_GROWTH.capRows) break;
    batches.push({ round, animals, animalsBefore, rows });
    animalsBefore += animals;
    totalRows += rows;
    animals = Math.round(animals * (1 + STORAGE_STRESS_GROWTH.growthPercentPerBatch / 100));
  }
  return batches;
}

/** The rows every growth batch together would write, for the sentence before the press. */
export function storageStressGrowthTotalRows(): number {
  return storageStressGrowthBatches().reduce((total, batch) => total + batch.rows, 0);
}

/**
 * One growth batch's rows. Ids continue from `animalsBefore`, so a second batch never overwrites the
 * first and Clear can name every row the run made.
 */
export function buildStorageStressGrowthDataset(
  batch: StorageStressGrowthBatch
): StorageStressRowSet {
  const counts = buildGrowthCounts(batch.animals);
  const random = createRandom(500 + batch.round);
  const animals = buildAnimals(counts.animals, random, batch.animalsBefore);
  const breedings = buildBreedings(counts.breedings, animals, 3, batch.animalsBefore);
  const photos = buildPhotos(counts.photos, animals, batch.animalsBefore, 500 + batch.round);
  return {
    speciesProfile: buildStorageStressSpeciesProfile(),
    animals,
    breedings,
    photos,
  };
}

/** The ids Clear must delete, read from a snapshot and filtered by the marker. */
interface StorageStressIds {
  readonly animalIds: readonly string[];
  readonly breedingIds: readonly string[];
  readonly photoIds: readonly string[];
  readonly profileIds: readonly string[];
}

/** Every marked row id in a snapshot, per table. The only source Clear deletes from. */
export function selectStorageStressIds(snapshot: WorkspaceSnapshot | null): StorageStressIds {
  if (!snapshot) return { animalIds: [], breedingIds: [], photoIds: [], profileIds: [] };
  return {
    animalIds: snapshot.animals.filter(isStorageStressAnimal).map((row) => row.id),
    breedingIds: snapshot.breedings.filter(isStorageStressBreeding).map((row) => row.id),
    photoIds: (snapshot.animalPhotos ?? []).filter(isStorageStressPhoto).map((row) => row.id),
    profileIds: snapshot.speciesProfiles
      .filter(isStorageStressSpeciesProfile)
      .map((row) => row.id),
  };
}

/** True when a marked id list is empty on every table, so Clear has nothing to do. */
export function isEmptyStorageStressSelection(ids: StorageStressIds): boolean {
  return (
    ids.animalIds.length === 0 &&
    ids.breedingIds.length === 0 &&
    ids.photoIds.length === 0 &&
    ids.profileIds.length === 0
  );
}

/**
 * Rows in the stress species that this tool did not make.
 *
 * The safety rule: the tool writes only into its own species, and a species that already holds a
 * keeper row is refused with this count. A keeper row is anything in the stress species that does
 * not pass the full generated-row predicate for its table.
 */
export function countKeeperRowsInStressWorkspace(snapshot: WorkspaceSnapshot | null): number {
  if (!snapshot) return 0;
  const keeperAnimal = (row: Animal): boolean =>
    row.species === STRESS_SPECIES && !isStorageStressAnimal(row);
  const keeperBreeding = (row: BreedingRecord): boolean =>
    row.species === STRESS_SPECIES && !isStorageStressBreeding(row);
  const keeperPhoto = (row: AnimalPhoto): boolean =>
    row.species === STRESS_SPECIES && !isStorageStressPhoto(row);
  const animals = snapshot.animals.filter(keeperAnimal).length;
  const breedings = snapshot.breedings.filter(keeperBreeding).length;
  const photos = (snapshot.animalPhotos ?? []).filter(keeperPhoto).length;
  return animals + breedings + photos;
}

/**
 * Keeper rows that block every write: rows in the stress species this tool did not make, and any
 * keeper row in another species whose id uses one of the table's reserved generated shapes. The
 * second rule stops a restored keeper row with an id such as `stress-a-000001` from being
 * overwritten by a later run before Clear ever sees it.
 */
export function countKeeperRowsBlockingStorageStress(snapshot: WorkspaceSnapshot | null): number {
  if (!snapshot) return 0;
  const keeperAnimal = (row: Animal): boolean =>
    !isStorageStressAnimal(row) &&
    (row.species === STRESS_SPECIES || STRESS_ANIMAL_ID_PATTERN.test(row.id));
  const keeperBreeding = (row: BreedingRecord): boolean =>
    !isStorageStressBreeding(row) &&
    (row.species === STRESS_SPECIES || STRESS_BREEDING_ID_PATTERN.test(row.id));
  const keeperPhoto = (row: AnimalPhoto): boolean =>
    !isStorageStressPhoto(row) &&
    (row.species === STRESS_SPECIES || STRESS_PHOTO_ID_PATTERN.test(row.id));
  const keeperProfile = (row: SpeciesProfile): boolean =>
    !isStorageStressSpeciesProfile(row) &&
    (row.name === STRESS_SPECIES || row.id === STRESS_SPECIES_PROFILE_ID);
  return (
    snapshot.animals.filter(keeperAnimal).length +
    snapshot.breedings.filter(keeperBreeding).length +
    (snapshot.animalPhotos ?? []).filter(keeperPhoto).length +
    snapshot.speciesProfiles.filter(keeperProfile).length
  );
}

/**
 * A copy of the snapshot with every marked row removed, used by the Clear test and by Export's
 * opposite: it proves in one pure function that the marker is what decides membership.
 */
export function clearStorageStressRows(snapshot: WorkspaceSnapshot): WorkspaceSnapshot {
  return {
    ...snapshot,
    animals: snapshot.animals.filter((row) => !isStorageStressAnimal(row)),
    breedings: snapshot.breedings.filter((row) => !isStorageStressBreeding(row)),
    animalPhotos: (snapshot.animalPhotos ?? []).filter((row) => !isStorageStressPhoto(row)),
    speciesProfiles: snapshot.speciesProfiles.filter(
      (row) => !isStorageStressSpeciesProfile(row)
    ),
  };
}

/** A copy of the snapshot holding only the stress species and the rows this tool made. */
export function selectStorageStressWorkspace(snapshot: WorkspaceSnapshot): WorkspaceSnapshot {
  return {
    ...snapshot,
    animals: snapshot.animals.filter(isStorageStressAnimal),
    breedings: snapshot.breedings.filter(isStorageStressBreeding),
    animalPhotos: (snapshot.animalPhotos ?? []).filter(isStorageStressPhoto),
    speciesProfiles: snapshot.speciesProfiles.filter(isStorageStressSpeciesProfile),
  };
}

const squash = (value: string): string => value.toLowerCase().replace(/[\s/]+/g, '');

/**
 * The device line, with a form factor the tier label already names taken out of the signal summary.
 *
 * The tier label ends in the form factor (`Tier 5 · Desktop / Laptop`) and the hardware summary
 * repeats it (`Desktop/Laptop · ~16 GB browser RAM · …`), so joining them printed the same fact
 * twice on one crowded line at phone width.
 *
 * @param shortLabel Tier label from the capability card, e.g. `Tier 5 · Desktop / Laptop`
 * @param signalSummary Hardware summary, e.g. `Desktop/Laptop · ~16 GB browser RAM`
 * @returns The two joined, with the repeated form factor kept once
 */
export function formatDeviceLine(shortLabel: string, signalSummary: string): string {
  const parts = signalSummary.split(' · ').filter((part) => part.trim() !== '');
  const first = parts[0];
  const keepFirst = first === undefined || !squash(shortLabel).includes(squash(first));
  return [shortLabel, ...(keepFirst ? parts : parts.slice(1))].join(' · ');
}

/**
 * Rows Clear would remove right now.
 *
 * The page writes through the open adapter, so the snapshot it was handed at open does not hold the
 * rows a run just wrote. The count is therefore the larger of the two honest figures — rows the
 * snapshot holds and rows this page wrote — and 0 after a Clear, because the rows this page wrote
 * are gone. Without that rule a Small run left Clear disabled until the app was reloaded.
 *
 * @param input Snapshot count, rows this page wrote, and whether this page has just cleared
 * @returns The number of rows Clear would remove
 */
export function countClearableRows(input: {
  readonly snapshotMarkedCount: number;
  readonly rowsWrittenByThisPage: number;
  readonly cleared: boolean;
}): number {
  if (input.cleared) return 0;
  const snapshotCount = Number.isFinite(input.snapshotMarkedCount) ? input.snapshotMarkedCount : 0;
  const writtenCount = Number.isFinite(input.rowsWrittenByThisPage)
    ? input.rowsWrittenByThisPage
    : 0;
  return Math.max(snapshotCount, writtenCount);
}

/**
 * The bytes one run's database image takes, as a number to compare with the free space the browser
 * reports.
 *
 * The photo text is the bulk: each 48 KiB decoded blob is stored as 64 KiB of base64 text, plus its
 * thumbnail. Animal and litter rows are small. On desktop Chromium the saved Detonate image measured
 * 112,414,720 bytes (107.2 MiB) against this 116,776,000-byte (111 MiB) sum, so the estimate tracks
 * the file instead of padding it with a second-copy factor.
 *
 * `readRunBytesWritten` on the page reports what the run really wrote across all its whole-image
 * saves, and the two are deliberately separate figures.
 */
function estimateStorageStressCountsBytes(counts: StorageStressCounts): number {
  const photoTextBytes = counts.photos * (Math.ceil(counts.photoBytes / 3) * 4 + 2048);
  const animalBytes = counts.animals * 700;
  const breedingBytes = counts.breedings * 700;
  return Math.round(photoTextBytes + animalBytes + breedingBytes);
}

export function estimateStorageStressRunBytes(presetId: StorageStressPresetId): number {
  const preset = findStorageStressPreset(presetId);
  if (!preset) return 0;
  return estimateStorageStressCountsBytes(preset.counts);
}

/**
 * The on-disk estimate for the rows a growth plan writes, re-estimated for the extended plan.
 * It sums each batch's real row counts (the rows do not overwrite each other) through the same
 * shared formula a named size uses, so a bigger plan does not keep the old ten-batch figure.
 */
export function estimateStorageStressGrowthBytes(
  batches: readonly StorageStressGrowthBatch[] = storageStressGrowthBatches()
): number {
  let animals = 0;
  let breedings = 0;
  let photos = 0;
  for (const batch of batches) {
    const counts = buildGrowthCounts(batch.animals);
    animals += counts.animals;
    breedings += counts.breedings;
    photos += counts.photos;
  }
  return estimateStorageStressCountsBytes({
    animals,
    breedings,
    weighIns: breedings * 3,
    photos,
    photoBytes: PHOTO_BLOB_BYTES,
  });
}

/** Bytes as a phone owner reads them: one decimal, and the unit named. */
export function formatStorageStressBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return 'not reported';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  const units = ['KiB', 'MiB', 'GiB', 'TiB'];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value.toFixed(value >= 10 ? 0 : 1)} ${units[unit]}`;
}

/**
 * The one sentence a run says when the device cannot hold it. It names the free space, the space
 * needed and the two ways forward, and it is printed before any row is written.
 */
export function describeStorageStressSpaceRefusal(input: {
  readonly freeBytes: number;
  readonly neededBytes: number;
}): string {
  return `This device has ${formatStorageStressBytes(input.freeBytes)} free and this set needs about ${formatStorageStressBytes(input.neededBytes)}; clear the marked rows or run a smaller set.`;
}

/** How a failed write is named on screen. An unnamed failure is a defect. */
export type StorageStressFailureKind = 'quota' | 'contiguous' | 'write';

/** The named failure, with the message that caused it. */
export interface StorageStressFailure {
  readonly kind: StorageStressFailureKind;
  readonly message: string;
}

/**
 * Names a write failure: quota exceeded, the storage engine refusing one contiguous block, or any
 * other refused write. Never swallows the message.
 */
export function classifyStorageStressFailure(error: unknown): StorageStressFailure {
  const name = error instanceof Error ? error.name : '';
  const message = error instanceof Error ? error.message : String(error);
  const text = `${name} ${message}`;
  if (/quota|QuotaExceeded/i.test(text)) {
    return { kind: 'quota', message };
  }
  if (
    error instanceof RangeError ||
    /invalid string length|array buffer|allocation failed|string too long|out of memory/i.test(text)
  ) {
    return { kind: 'contiguous', message };
  }
  return { kind: 'write', message };
}
