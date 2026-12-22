/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Builds three invented rabbitry backups, one small, one big-herd and one large, for speed testing.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Deterministic mock-herd generator (`scripts/generate-mock-herds.ts`).
 *
 * Writes three compact full-workspace JSON backups under `docs/fixtures/mock-herds/`:
 *   - `meadowbrook-rabbitry-small.json` (150 rabbits, Meadowbrook Rabbitry)
 *   - `willow-bend-rabbitry-200.json` (200 rabbits, Willow Bend Rabbitry)
 *   - `stonebridge-rabbitry-large.json` (1,500 rabbits, Stonebridge Rabbitry)
 *
 * Every record is invented. No real keeper data, real addresses, emails, phone numbers or real
 * registration numbers are used. The output is built from the real domain record shapes and passed
 * through the real `exportWorkspaceBackupJson` exporter; only the export timestamps are pinned so
 * regeneration is byte-identical.
 *
 * Run: `npx tsx scripts/generate-mock-herds.ts`
 * Check drift without writing: `npx tsx scripts/generate-mock-herds.ts --check`
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { deflateSync } from 'node:zlib';
import {
  addDaysIso,
  type Animal,
  type AnimalPhoto,
  type BreedingRecord,
  type CageLocation,
  type CareLog,
  type LitterWeightMilestone,
  type ShowEvent,
  type SpeciesProfile,
  type WorkspaceSettings,
  type WorkspaceSnapshot,
  type WorkspaceTask,
  PREDEFINED_SPECIES_PRESETS,
} from '../src/domain/models';
import { calculatePairingCoi } from '../src/domain/pedigreeCalculator';
import { exportWorkspaceBackupJson } from '../src/domain/syncAndExports';
import { sealBackupPayload } from '../src/domain/backupIntegrity';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const MOCK_HERD_DIR = path.join(ROOT, 'docs/fixtures/mock-herds');

const TODAY = '2026-12-17';
const FIXED_TS = '2026-12-17T15:00:00.000Z';
const FIXED_EXPORTED_AT = '2026-12-17T15:00:00.000Z';
const FIXED_EXPORTED_LOCAL = '12/17/2026, 3:00:00 PM';

const RABBIT_PRESET_FOUND = PREDEFINED_SPECIES_PRESETS.find((preset) => preset.name === 'Rabbit');
if (!RABBIT_PRESET_FOUND) {
  throw new Error('Rabbit species preset is missing.');
}
const RABBIT_PRESET: Omit<SpeciesProfile, 'createdAt' | 'updatedAt'> = RABBIT_PRESET_FOUND;

interface BreedSpec {
  breed: string;
  varieties: string[];
  adultWeightGrams: [number, number];
  juniorWeightGrams: [number, number];
}

const BREED_CATALOG: BreedSpec[] = [
  {
    breed: 'New Zealand Red',
    varieties: ['Red'],
    adultWeightGrams: [4300, 5200],
    juniorWeightGrams: [2200, 3300],
  },
  {
    breed: 'Californian',
    varieties: ['Standard'],
    adultWeightGrams: [3600, 4500],
    juniorWeightGrams: [1800, 2800],
  },
  {
    breed: 'Mini Rex',
    varieties: ['Castor', 'Black', 'Blue', 'Broken Castor', 'Chocolate', 'Lilac', 'Opal', 'Red', 'Tortoise'],
    adultWeightGrams: [1500, 2100],
    juniorWeightGrams: [800, 1450],
  },
  {
    breed: 'Holland Lop',
    varieties: ['Broken Orange', 'Solid Black', 'Chestnut', 'Fawn', 'Blue', 'Tortoise', 'Sable Point', 'Frosty'],
    adultWeightGrams: [1400, 2000],
    juniorWeightGrams: [750, 1350],
  },
  {
    breed: 'Rex',
    varieties: ['Castor', 'Black', 'Blue', 'Broken Castor', 'Chinchilla', 'Amber'],
    adultWeightGrams: [3200, 4200],
    juniorWeightGrams: [1600, 2550],
  },
  {
    breed: 'Dutch',
    varieties: ['Black', 'Blue', 'Chocolate', 'Tortoise', 'Gray'],
    adultWeightGrams: [2000, 2700],
    juniorWeightGrams: [1000, 1650],
  },
  {
    breed: 'New Zealand White',
    varieties: ['White'],
    adultWeightGrams: [4200, 5100],
    juniorWeightGrams: [2100, 3200],
  },
  {
    breed: 'Flemish Giant',
    varieties: ['Sandy', 'Fawn', 'Light Gray', 'Steel', 'Black'],
    adultWeightGrams: [6000, 8000],
    juniorWeightGrams: [3000, 4600],
  },
  {
    breed: 'Lionhead',
    varieties: ['Tortoise', 'Black', 'Blue', 'Ruby-Eyed White'],
    adultWeightGrams: [1400, 2000],
    juniorWeightGrams: [750, 1350],
  },
  {
    breed: 'Netherland Dwarf',
    varieties: ['Siamese Sable', 'Chestnut', 'Opal', 'Blue', 'Orange', 'Himalayan'],
    adultWeightGrams: [800, 1200],
    juniorWeightGrams: [450, 820],
  },
  {
    breed: 'English Spot',
    varieties: ['Black', 'Blue', 'Chocolate', 'Lilac', 'Tortoise'],
    adultWeightGrams: [2800, 3600],
    juniorWeightGrams: [1400, 2250],
  },
  {
    breed: 'Silver Fox',
    varieties: ['Silver', 'Black', 'Chocolate'],
    adultWeightGrams: [4200, 5400],
    juniorWeightGrams: [2100, 3300],
  },
];

const RABBIT_GIVEN_NAMES = [
  'Clover', 'Juniper', 'Willow', 'Hazel', 'Bramble', 'Thistle', 'Sage', 'Maple', 'Aspen', 'Birch',
  'Cedar', 'Rowan', 'Alder', 'Fern', 'Heather', 'Sorrel', 'Tansy', 'Poppy', 'Daisy', 'Primrose',
  'Lavender', 'Marigold', 'Nutmeg', 'Cinnamon', 'Pepper', 'Ginger', 'Mocha', 'Latte', 'Cocoa', 'Toffee',
  'Caramel', 'Honey', 'Amber', 'Copper', 'Rusty', 'Ember', 'Blaze', 'Ash', 'Flint', 'Onyx',
  'Jasper', 'Quartz', 'Opal', 'Pearl', 'Ruby', 'Garnet', 'Topaz', 'Indigo', 'Violet', 'Lilac',
  'Orchid', 'Iris', 'Lily', 'Rose', 'Petunia', 'Zinnia', 'Aster', 'Magnolia', 'Olive', 'Pippin',
];

const RABBIT_SECOND_NAMES = [
  'Moon', 'Star', 'Petal', 'Brook', 'Glade', 'Meadow', 'Thicket', 'Hollow', 'Ridge', 'Crest',
  'Stone', 'Pebble', 'Creek', 'Spring', 'Dew', 'Frost', 'Snow', 'Cloud', 'Breeze', 'Echo',
  'Shadow', 'Smoke', 'Cinder', 'Coal', 'Slate', 'Granite', 'Marble', 'Basalt', 'Quarry', 'Garden',
  'Patch', 'Grove', 'Hill', 'Vale', 'Briar', 'Bloom', 'Blossom', 'Sprig', 'Twig', 'Leaf',
  'Acorn', 'Chestnut', 'Pine', 'Spruce', 'Holly', 'Ivy', 'Moss', 'Fern', 'Coral', 'Opal',
  'Velvet', 'Silk', 'Satin', 'Dusk', 'Dawn', 'Aurora', 'Sunny', 'Breezy', 'Happy', 'Merry',
];

const BUYER_LABELS = [
  'Local pet home',
  'Hobby farm home',
  'Show home',
  '4-H family home',
  'Neighborhood pet home',
];

const JUDGE_NAMES = ['Morgan Ellery', 'Taylor Winslow', 'Jordan Avery', 'Casey Rowan'];
const NOTE_TEMPLATES = [
  'Easy to handle, bright eyes and steady appetite.',
  'Strong topline and even coat condition.',
  'Calm temperament; good keeper prospect.',
  'Good growth curve and clean nestbox habits.',
  'Alert and active; weighs in well for the breed.',
  'Nice bone and balanced shoulders.',
];

interface HerdSpec {
  key: 'small' | 'big-herd' | 'large';
  fileName: string;
  workspaceName: string;
  rabbitry: string;
  tagPrefix: string;
  expectedAnimals: number;
}

export const MOCK_HERD_SPECS: readonly HerdSpec[] = [
  {
    key: 'small',
    fileName: 'meadowbrook-rabbitry-small.json',
    workspaceName: 'Meadowbrook Rabbitry',
    rabbitry: 'Meadowbrook Rabbitry',
    tagPrefix: 'MB',
    expectedAnimals: 150,
  },
  {
    key: 'big-herd',
    fileName: 'willow-bend-rabbitry-200.json',
    workspaceName: 'Willow Bend Rabbitry',
    rabbitry: 'Willow Bend Rabbitry',
    tagPrefix: 'WB',
    expectedAnimals: 200,
  },
  {
    key: 'large',
    fileName: 'stonebridge-rabbitry-large.json',
    workspaceName: 'Stonebridge Rabbitry',
    rabbitry: 'Stonebridge Rabbitry',
    tagPrefix: 'SB',
    expectedAnimals: 1500,
  },
];

interface HerdConfig extends HerdSpec {
  seed: number;
  breedCount: number;
  generationCounts: number[];
  activeBreedingCount: number;
  generalTaskCount: number;
  themeMode: 'light' | 'dark';
  memoText: string;
  photoCount: number;
}

const HERD_CONFIGS: HerdConfig[] = [
  {
    ...MOCK_HERD_SPECS[0],
    seed: 0x4d425231,
    breedCount: 6,
    generationCounts: [24, 24, 30, 36, 36],
    activeBreedingCount: 6,
    generalTaskCount: 14,
    themeMode: 'light',
    memoText:
      'Barn notes: keep grow-out pens dry, check water bottles daily, and confirm show entries two weeks before the deadline.',
    photoCount: 5,
  },
  {
    ...MOCK_HERD_SPECS[1],
    seed: 0x57425231,
    breedCount: 8,
    generationCounts: [40, 45, 50, 45, 20],
    activeBreedingCount: 12,
    generalTaskCount: 20,
    themeMode: 'light',
    memoText:
      'Barn notes: keep the grow-out pens dry, check water bottles daily, and confirm show entries two weeks before the deadline.',
    photoCount: 5,
  },
  {
    ...MOCK_HERD_SPECS[2],
    seed: 0x53425231,
    breedCount: 12,
    generationCounts: [150, 225, 300, 375, 450],
    activeBreedingCount: 30,
    generalTaskCount: 30,
    themeMode: 'dark',
    memoText:
      'Breeding notes: track due dates on the calendar, keep nestbox bedding stocked, and weigh litters at 21 days.',
    photoCount: 4,
  },
];

export interface MockHerdCounts {
  animals: number;
  breedings: number;
  tasks: number;
  careLogs: number;
  cages: number;
  shows: number;
  photos: number;
  speciesProfiles: number;
}

export interface MockHerdFile {
  spec: HerdSpec;
  json: string;
  byteLength: number;
  snapshot: WorkspaceSnapshot;
  counts: MockHerdCounts;
}

function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pad(value: number, width: number): string {
  return String(value).padStart(width, '0');
}

function randInt(rng: () => number, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

function pick<T>(rng: () => number, items: readonly T[]): T {
  return items[Math.floor(rng() * items.length) % items.length];
}

function daysBetween(startIso: string, endIso: string): number {
  return Math.round((Date.parse(endIso) - Date.parse(startIso)) / 86400000);
}

function maxIso(a: string, b: string): string {
  return a >= b ? a : b;
}

function minIso(a: string, b: string): string {
  return a <= b ? a : b;
}

function timestampForDay(dateIso: string): string {
  return `${minIso(dateIso, TODAY)}T12:00:00.000Z`;
}

function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

function makeUniqueName(rabbitry: string, rng: () => number, used: Set<string>): string {
  const first = pick(rng, RABBIT_GIVEN_NAMES);
  const second = pick(rng, RABBIT_SECOND_NAMES);
  let candidate = `${rabbitry} ${first} ${second}`;
  let attempts = 0;
  while (used.has(candidate.toLowerCase())) {
    attempts += 1;
    const firstIndex = RABBIT_GIVEN_NAMES.indexOf(first);
    const secondIndex = RABBIT_SECOND_NAMES.indexOf(second);
    const nextFirst = RABBIT_GIVEN_NAMES[(firstIndex + attempts) % RABBIT_GIVEN_NAMES.length];
    const nextSecond =
      RABBIT_SECOND_NAMES[(secondIndex + attempts * 3) % RABBIT_SECOND_NAMES.length];
    candidate = `${rabbitry} ${nextFirst} ${nextSecond}`;
    if (attempts > 500) {
      candidate = `${rabbitry} ${first} ${second} ${used.size + 1}`;
    }
  }
  used.add(candidate.toLowerCase());
  return candidate;
}

function spreadDate(
  startIso: string,
  endIso: string,
  index: number,
  count: number,
  rng: () => number
): string {
  const totalDays = daysBetween(startIso, endIso);
  if (totalDays <= 0 || count <= 1) return startIso;
  const base = Math.floor((index / (count - 1)) * totalDays);
  const jitter = randInt(rng, -5, 5);
  return addDaysIso(startIso, Math.max(0, Math.min(totalDays, base + jitter)));
}

function weightForAge(breed: BreedSpec, ageDays: number, rng: () => number): number {
  const age = Math.max(0, Math.round(ageDays));
  const [adultMin, adultMax] = breed.adultWeightGrams;
  const [juniorMin] = breed.juniorWeightGrams;
  if (age < 42) {
    const base = 55 + (juniorMin - 55) * (age / 42);
    return Math.max(55, Math.round(base * (0.9 + rng() * 0.2)));
  }
  if (age < 180) {
    const span = Math.max(1, adultMin - juniorMin);
    const base = juniorMin + span * ((age - 42) / 138);
    return Math.max(juniorMin, Math.round(base * (0.9 + rng() * 0.2)));
  }
  return Math.round(adultMin + rng() * (adultMax - adultMin));
}

function chooseStatusForAge(
  generation: number,
  ageDays: number,
  rng: () => number
): Animal['status'] {
  if (ageDays < 42) return 'Kit';
  if (ageDays < 180) return 'Junior';
  const roll = rng();
  if (generation === 0) {
    if (roll < 0.55) return 'Retired';
    if (roll < 0.75) return 'Archived';
    return 'Sold';
  }
  if (generation === 1) {
    if (roll < 0.58) return 'Active';
    if (roll < 0.77) return 'Retired';
    if (roll < 0.95) return 'Sold';
    return 'Archived';
  }
  if (generation === 2) {
    if (roll < 0.66) return 'Active';
    if (roll < 0.81) return 'Retired';
    if (roll < 0.95) return 'Sold';
    return 'Archived';
  }
  if (generation === 3) {
    if (roll < 0.82) return 'Active';
    if (roll < 0.90) return 'Sold';
    if (roll < 0.96) return 'Retired';
    return 'Archived';
  }
  if (roll < 0.78) return 'Active';
  if (roll < 0.90) return 'Sold';
  if (roll < 0.95) return 'Retired';
  return 'Archived';
}

function computeSoldDate(birthDateIso: string, ageDays: number, rng: () => number): string {
  const earliest = addDaysIso(birthDateIso, Math.min(42, Math.max(0, ageDays)));
  const recent = addDaysIso(TODAY, -randInt(rng, 0, 30));
  return minIso(TODAY, maxIso(earliest, recent));
}

function planLitterSizes(total: number, rng: () => number): number[] {
  const sizes: number[] = [];
  let remaining = total;
  while (remaining > 0) {
    if (remaining <= 5) {
      if (remaining === 1 && sizes.length > 0) {
        sizes[sizes.length - 1] += 1;
        remaining = 0;
      } else {
        sizes.push(remaining);
        remaining = 0;
      }
      break;
    }
    let size = randInt(rng, 2, 5);
    if (remaining - size === 1) {
      size = Math.min(5, size + 1);
      if (remaining - size === 1) size = Math.max(2, size - 1);
    }
    if (remaining - size < 0) size = remaining;
    sizes.push(size);
    remaining -= size;
  }
  return sizes;
}

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) {
    crc ^= bytes[i];
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const typeBytes = Buffer.from(type, 'ascii');
  const lengthBytes = Buffer.alloc(4);
  lengthBytes.writeUInt32BE(data.length, 0);
  const crcBytes = Buffer.alloc(4);
  crcBytes.writeUInt32BE(crc32(Buffer.concat([typeBytes, data])), 0);
  return Buffer.concat([lengthBytes, typeBytes, data, crcBytes]);
}

function makeTinyPngDataUrl(
  width: number,
  height: number,
  rgb: readonly [number, number, number]
): { dataUrl: string; bytes: number } {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = 1 + width * 3;
  const raw = Buffer.alloc(height * stride);
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * stride;
    raw[rowStart] = 0;
    for (let x = 0; x < width; x += 1) {
      const pixel = rowStart + 1 + x * 3;
      const shade = 0.85 + (0.15 * ((x + y) % 5)) / 4;
      raw[pixel] = Math.min(255, Math.round(rgb[0] * shade));
      raw[pixel + 1] = Math.min(255, Math.round(rgb[1] * shade));
      raw[pixel + 2] = Math.min(255, Math.round(rgb[2] * shade));
    }
  }

  const idat = deflateSync(raw);
  const png = Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
  return {
    dataUrl: `data:image/png;base64,${png.toString('base64')}`,
    bytes: png.byteLength,
  };
}

function buildSettings(config: HerdConfig): WorkspaceSettings {
  return {
    id: 'workspace_settings',
    workspaceName: config.workspaceName,
    breederName: config.rabbitry,
    preferredUnit: 'lbs_oz',
    currencyCode: 'USD',
    defaultSpecies: 'Rabbit',
    pinnedLandingSpecies: 'Rabbit',
    defaultGenerations: 4,
    pedigreePreviewGenerations: 4,
    themeMode: config.themeMode,
    imageOptimizationPreset: 'balanced',
    showHomeSummaryGrid: true,
    workspaceNameOnboarded: true,
    setupCompletedAt: FIXED_TS,
    initialWorkspaceMode: 'import',
    ignoredTaskIds: [],
    dismissedTaskGroupKeys: {},
    dismissedMemoAlertSignatures: {},
    speciesHerdView: { Rabbit: 'by-breed' },
    includePhotoOnPedigree: true,
    feedTagPurgeWindowDays: 60,
    enableJudgeNotebook: false,
    showShowBreederTerms: true,
    updatedAt: FIXED_TS,
  };
}

function buildSpeciesProfile(config: HerdConfig, breeds: BreedSpec[]): SpeciesProfile {
  return {
    ...RABBIT_PRESET,
    id: 'species-rabbit',
    name: 'Rabbit',
    sortOrder: 0,
    defaultAnimalPrefix: config.tagPrefix,
    preferredUnit: 'lbs_oz',
    memoText: config.memoText,
    memoUpdatedAt: FIXED_TS,
    exampleBreeds: breeds.map((breed) => breed.breed),
    breedOverrides: [],
    targetWeightCurve: [],
    crossbreed: { naming: 'cross-name', muttBreed: '', autoPromote: true, pedigreeDepth: 3 },
    earNumberUniqueness: 'Species',
    recordStillbornOffspring: false,
    createdAt: FIXED_TS,
    updatedAt: FIXED_TS,
  };
}

function buildCompactBackupJson(snapshot: WorkspaceSnapshot): string {
  const exported = exportWorkspaceBackupJson(snapshot);
  const payload = JSON.parse(exported) as Record<string, unknown>;
  payload.exportedAtIsoUtc = FIXED_EXPORTED_AT;
  payload.exportedAtLocal = FIXED_EXPORTED_LOCAL;
  return JSON.stringify(sealBackupPayload(payload));
}

function buildHerd(config: HerdConfig): MockHerdFile {
  const rng = createRng(config.seed);
  const breeds = BREED_CATALOG.slice(0, config.breedCount);
  const breedIndexByName = new Map(breeds.map((breed, index) => [breed.breed, index]));
  const breedSpecByName = new Map(breeds.map((breed) => [breed.breed, breed]));

  const animals: Animal[] = [];
  const herdMap = new Map<string, Animal>();
  const usedNames = new Set<string>();
  const breedings: BreedingRecord[] = [];
  const cages: CageLocation[] = [];
  const careLogs: CareLog[] = [];
  const tasks: WorkspaceTask[] = [];
  const shows: ShowEvent[] = [];
  const animalPhotos: AnimalPhoto[] = [];
  const litterIdByAnimalId = new Map<string, string>();
  const litterLiveCountById = new Map<string, number>();
  const litterDamNameById = new Map<string, string>();

  let animalSeq = 0;
  let breedingSeq = 0;
  let careSeq = 0;
  let taskSeq = 0;
  let showSeq = 0;
  let photoSeq = 0;
  let cageSeq = 0;

  const makeAnimal = (params: {
    sex: Animal['sex'];
    breedSpec: BreedSpec;
    birthDateIso: string;
    status: Animal['status'];
    sireId?: string;
    damId?: string;
    notes: string;
    variety?: string;
  }): Animal => {
    animalSeq += 1;
    const id = `animal-${pad(animalSeq, 4)}`;
    const tattoo = `${config.tagPrefix}-${pad(animalSeq, 4)}`;
    const name = makeUniqueName(config.rabbitry, rng, usedNames);
    const ageDays = daysBetween(params.birthDateIso, TODAY);
    const weightGrams = weightForAge(params.breedSpec, ageDays, rng);
    const variety = params.variety ?? pick(rng, params.breedSpec.varieties);
    const archived =
      params.status === 'Retired' || params.status === 'Sold' || params.status === 'Archived';
    const animal: Animal = {
      id,
      tattoo,
      name,
      species: 'Rabbit',
      breed: params.breedSpec.breed,
      variety,
      sex: params.sex,
      status: params.status,
      archived,
      birthDateIso: params.birthDateIso,
      weightGrams,
      genotype: [],
      genotypeRaw: '',
      registrationNumber: animalSeq % 4 === 0 ? `${config.tagPrefix}-REG-${pad(animalSeq, 4)}` : '',
      grandChampionNumber: '',
      legsCount: 0,
      cageLocation: '',
      breederName: config.rabbitry,
      ownerName: config.rabbitry,
      ownershipType: 'Owned',
      sireId: params.sireId ?? '',
      damId: params.damId ?? '',
      notes: params.notes,
      createdAt: timestampForDay(minIso(addDaysIso(params.birthDateIso, 14), TODAY)),
      updatedAt: FIXED_TS,
    };
    if (params.status === 'Sold') {
      animal.soldDateIso = computeSoldDate(params.birthDateIso, ageDays, rng);
      animal.salePriceCents = randInt(rng, 4500, 15000);
      animal.buyerName = pick(rng, BUYER_LABELS);
      animal.saleNotes = 'Sold to a local home; transfer notes filed.';
    }
    if (params.status === 'Retired') {
      animal.notes = `${animal.notes} Retired from breeding and kept for the pedigree line.`;
    }
    animals.push(animal);
    herdMap.set(animal.id, animal);
    return animal;
  };

  // Generation 0: foundation rabbits born 2021-2022, with no parents.
  const gen0Count = config.generationCounts[0];
  const sexOccurrenceByBreed = new Map<number, number>();
  const gen0: Animal[] = [];
  for (let i = 0; i < gen0Count; i += 1) {
    const breedIndex = i % breeds.length;
    const breedSpec = breeds[breedIndex];
    const occurrence = sexOccurrenceByBreed.get(breedIndex) ?? 0;
    sexOccurrenceByBreed.set(breedIndex, occurrence + 1);
    const sex: Animal['sex'] = occurrence % 2 === 0 ? 'Male' : 'Female';
    const birthDateIso = spreadDate('2021-03-01', '2022-09-30', i, gen0Count, rng);
    const ageDays = daysBetween(birthDateIso, TODAY);
    const status = chooseStatusForAge(0, ageDays, rng);
    gen0.push(
      makeAnimal({
        sex,
        breedSpec,
        birthDateIso,
        status,
        notes: `${breedSpec.breed} foundation stock; strong type and calm temperament.`,
      })
    );
  }

  let previousGeneration = gen0;
  for (let generation = 1; generation < config.generationCounts.length; generation += 1) {
    const target = config.generationCounts[generation];
    const litterSizes = planLitterSizes(target, rng);
    const parentPool =
      generation === 4 ? previousGeneration.filter((animal) => animal.status === 'Active') : previousGeneration;

    const malesByBreed = new Map<number, Animal[]>();
    const femalesByBreed = new Map<number, Animal[]>();
    for (const animal of parentPool) {
      const breedIndex = breedIndexByName.get(animal.breed);
      if (breedIndex === undefined) continue;
      const bucket = animal.sex === 'Male' ? malesByBreed : animal.sex === 'Female' ? femalesByBreed : null;
      if (!bucket) continue;
      const list = bucket.get(breedIndex) ?? [];
      list.push(animal);
      bucket.set(breedIndex, list);
    }

    const damCursor = new Map<number, number>();
    const sireCursor = new Map<number, number>();
    const windowStart =
      generation === 1
        ? '2023-01-01'
        : generation === 2
        ? '2024-01-01'
        : generation === 3
        ? '2025-01-01'
        : '2026-01-01';
    const windowEnd =
      generation === 1
        ? '2023-12-31'
        : generation === 2
        ? '2024-12-31'
        : generation === 3
        ? '2025-12-31'
        : '2026-11-10';

    const newGeneration: Animal[] = [];
    let breedCursor = 0;

    for (let litterIndex = 0; litterIndex < litterSizes.length; litterIndex += 1) {
      const litterSize = litterSizes[litterIndex];
      let chosenBreedIndex = -1;
      for (let attempt = 0; attempt < breeds.length; attempt += 1) {
        const index = (breedCursor + attempt) % breeds.length;
        const males = malesByBreed.get(index) ?? [];
        const females = femalesByBreed.get(index) ?? [];
        const usedDams = damCursor.get(index) ?? 0;
        if (males.length > 0 && females.length > 0 && usedDams < females.length) {
          chosenBreedIndex = index;
          breedCursor = (index + 1) % breeds.length;
          break;
        }
      }
      if (chosenBreedIndex === -1) {
        for (let attempt = 0; attempt < breeds.length; attempt += 1) {
          const index = (breedCursor + attempt) % breeds.length;
          if (
            (malesByBreed.get(index)?.length ?? 0) > 0 &&
            (femalesByBreed.get(index)?.length ?? 0) > 0
          ) {
            chosenBreedIndex = index;
            breedCursor = (index + 1) % breeds.length;
            break;
          }
        }
      }
      if (chosenBreedIndex === -1) {
        throw new Error(`No eligible parents for ${config.workspaceName} generation ${generation}`);
      }

      const breedSpec = breeds[chosenBreedIndex];
      const males = malesByBreed.get(chosenBreedIndex) ?? [];
      const females = femalesByBreed.get(chosenBreedIndex) ?? [];
      const sireCursorValue = sireCursor.get(chosenBreedIndex) ?? 0;
      const sire = males[sireCursorValue % males.length];
      sireCursor.set(chosenBreedIndex, sireCursorValue + 1);
      const damCursorValue = damCursor.get(chosenBreedIndex) ?? 0;
      const dam = females[damCursorValue % females.length];
      damCursor.set(chosenBreedIndex, damCursorValue + 1);

      const earliestBred = maxIso(
        addDaysIso(sire.birthDateIso, 180),
        addDaysIso(dam.birthDateIso, 180)
      );
      const windowSpan = Math.max(0, daysBetween(windowStart, windowEnd));
      const spreadOffset = Math.floor(
        (litterIndex / Math.max(1, litterSizes.length - 1)) * windowSpan
      );
      const desiredBred = addDaysIso(windowStart, Math.max(0, spreadOffset + randInt(rng, -5, 5)));
      const maxAllowedBred = addDaysIso(TODAY, -33);
      const bredDateIso = minIso(
        maxIso(maxIso(desiredBred, windowStart), earliestBred),
        minIso(windowEnd, maxAllowedBred)
      );

      const expectedDueDateIso = addDaysIso(bredDateIso, 31);
      const actualBirthDateIso = addDaysIso(expectedDueDateIso, randInt(rng, -1, 1));
      const weanedDateIso = addDaysIso(actualBirthDateIso, 42);
      const isWeaned = weanedDateIso <= TODAY;
      const status: BreedingRecord['status'] = isWeaned ? 'Weaned' : 'Born';
      const stillbornCount = rng() < 0.12 ? 1 : 0;
      const projectedCoiPercent =
        Math.round(calculatePairingCoi(sire.id, dam.id, herdMap).coiPercent * 100) / 100;

      breedingSeq += 1;
      const breedingId = `breeding-${pad(breedingSeq, 4)}`;
      const newbornAgeDays = daysBetween(actualBirthDateIso, TODAY);

      for (let kitIndex = 0; kitIndex < litterSize; kitIndex += 1) {
        const sex: Animal['sex'] = (kitIndex + litterIndex) % 2 === 0 ? 'Male' : 'Female';
        const kitAgeDays = daysBetween(actualBirthDateIso, TODAY);
        const kitStatus = chooseStatusForAge(generation, kitAgeDays, rng);
        const kit = makeAnimal({
          sex,
          breedSpec,
          birthDateIso: actualBirthDateIso,
          status: kitStatus,
          sireId: sire.id,
          damId: dam.id,
          variety: rng() < 0.5 ? dam.variety : undefined,
          notes: `From ${dam.name} x ${sire.name} litter; ${
            isWeaned ? 'weaned at 42 days' : 'nursing in the nestbox'
          }.`,
        });
        if (isWeaned) kit.weanedDateIso = weanedDateIso;
        newGeneration.push(kit);
        litterIdByAnimalId.set(kit.id, breedingId);
      }

      litterLiveCountById.set(breedingId, litterSize);
      litterDamNameById.set(breedingId, dam.name);

      const milestones: LitterWeightMilestone[] = [];
      const addMilestone = (ageDays: number) => {
        if (ageDays > newbornAgeDays) return;
        const average =
          ageDays === 7
            ? Math.round(breedSpec.juniorWeightGrams[0] * 0.12)
            : ageDays === 14
            ? Math.round(breedSpec.juniorWeightGrams[0] * 0.25)
            : Math.round(breedSpec.juniorWeightGrams[0] * 0.42);
        milestones.push({
          id: `lwm-${breedingId}-${ageDays}`,
          ageDays,
          dateIso: addDaysIso(actualBirthDateIso, ageDays),
          label: `${ageDays}-Day Weigh-In`,
          liveCount: litterSize,
          totalWeightGrams: average * litterSize,
          avgWeightGrams: average,
          notes: 'Litter weighed together in the nestbox.',
        });
      };
      if (isWeaned) {
        addMilestone(21);
      } else {
        if (newbornAgeDays >= 7) addMilestone(7);
        if (newbornAgeDays >= 14) addMilestone(14);
      }

      const breeding: BreedingRecord = {
        id: breedingId,
        species: 'Rabbit',
        sireId: sire.id,
        damId: dam.id,
        sireName: sire.name,
        damName: dam.name,
        bredDateIso,
        expectedDueDateIso,
        actualBirthDateIso,
        projectedCoiPercent,
        liveCount: litterSize,
        stillbornCount,
        fosteredCount: 0,
        weanedCount: isWeaned ? litterSize : 0,
        weanedDateIso: isWeaned ? weanedDateIso : '',
        offspringCreated: true,
        status,
        litterWeightMilestones: milestones,
        notes: `Kindled ${litterSize} live kit${litterSize === 1 ? '' : 's'}${
          stillbornCount > 0 ? ` and ${stillbornCount} stillborn` : ''
        }; ${isWeaned ? 'weaned at 42 days' : 'nursing in the nestbox'}.`,
        createdAt: timestampForDay(bredDateIso),
        updatedAt: FIXED_TS,
      };
      breedings.push(breeding);
    }

    previousGeneration = newGeneration;
  }

  // Open and closed pairings that are not part of the generation litters.
  const activeByBreedSex = new Map<string, Animal[]>();
  for (const animal of animals) {
    if (animal.status !== 'Active') continue;
    const breedIndex = breedIndexByName.get(animal.breed);
    if (breedIndex === undefined) continue;
    const key = `${breedIndex}-${animal.sex}`;
    const list = activeByBreedSex.get(key) ?? [];
    list.push(animal);
    activeByBreedSex.set(key, list);
  }
  const activeCursor = new Map<string, number>();
  const pickActiveParent = (
    breedIndex: number,
    sex: Animal['sex'],
    bredDateIso: string
  ): Animal | null => {
    const key = `${breedIndex}-${sex}`;
    const pool = activeByBreedSex.get(key) ?? [];
    if (pool.length === 0) return null;
    const start = activeCursor.get(key) ?? 0;
    for (let offset = 0; offset < pool.length; offset += 1) {
      const candidate = pool[(start + offset) % pool.length];
      if (addDaysIso(candidate.birthDateIso, 180) <= bredDateIso) {
        activeCursor.set(key, start + offset + 1);
        return candidate;
      }
    }
    return null;
  };

  const activeStatuses: BreedingRecord['status'][] = [
    'Bred',
    'Palpated Positive',
    'Planned',
    'Missed',
  ];
  let activeBreedCursor = 0;
  for (let i = 0; i < config.activeBreedingCount; i += 1) {
    const status = activeStatuses[i % activeStatuses.length];
    const bredDateIso =
      status === 'Bred'
        ? addDaysIso(TODAY, -randInt(rng, 4, 26))
        : status === 'Palpated Positive'
        ? addDaysIso(TODAY, -randInt(rng, 16, 28))
        : status === 'Planned'
        ? addDaysIso(TODAY, randInt(rng, 2, 10))
        : addDaysIso(TODAY, -randInt(rng, 38, 55));
    let chosenBreedIndex = -1;
    let sire: Animal | null = null;
    let dam: Animal | null = null;
    for (let attempt = 0; attempt < breeds.length; attempt += 1) {
      const index = (activeBreedCursor + attempt) % breeds.length;
      const male = pickActiveParent(index, 'Male', bredDateIso);
      const female = pickActiveParent(index, 'Female', bredDateIso);
      if (male && female) {
        chosenBreedIndex = index;
        sire = male;
        dam = female;
        activeBreedCursor = (index + 1) % breeds.length;
        break;
      }
    }
    if (chosenBreedIndex === -1 || !sire || !dam) {
      throw new Error(`No active parents for ${config.workspaceName} open breeding ${i + 1}`);
    }

    breedingSeq += 1;
    const expectedDueDateIso = addDaysIso(bredDateIso, 31);
    const projectedCoiPercent =
      Math.round(calculatePairingCoi(sire.id, dam.id, herdMap).coiPercent * 100) / 100;
    const breeding: BreedingRecord = {
      id: `breeding-${pad(breedingSeq, 4)}`,
      species: 'Rabbit',
      sireId: sire.id,
      damId: dam.id,
      sireName: sire.name,
      damName: dam.name,
      bredDateIso,
      expectedDueDateIso,
      actualBirthDateIso: '',
      projectedCoiPercent,
      liveCount: 0,
      stillbornCount: 0,
      fosteredCount: 0,
      weanedCount: 0,
      weanedDateIso: '',
      offspringCreated: false,
      status,
      notes:
        status === 'Bred'
          ? 'Bred and due later this month; watch the nestbox calendar.'
          : status === 'Palpated Positive'
          ? 'Palpated positive; keep the nestbox and bedding ready.'
          : status === 'Planned'
          ? 'Planned pairing for the next breeding round.'
          : 'Bred but did not kindle; recheck condition and plan the next pairing.',
      createdAt: timestampForDay(minIso(bredDateIso, TODAY)),
      updatedAt: FIXED_TS,
    };
    if (status === 'Palpated Positive') {
      breeding.palpationResult = 'Probably pregnant';
      breeding.palpationDateIso = addDaysIso(bredDateIso, 14);
      breeding.ultrasoundDateIso = addDaysIso(bredDateIso, 18);
      breeding.ultrasoundResult = 'Positive';
      breeding.ultrasoundFetalCount = randInt(rng, 2, 6);
    }
    breedings.push(breeding);
  }

  // Shows: three judged shows with results and legs, plus one upcoming show with entries.
  const pastShowSpecs = [
    {
      name: 'Heartland Rabbit Fanciers Summer Show',
      location: 'Riverside Community Hall',
      sanctioningBody: 'Heartland Rabbit Fanciers Association',
      eventDateIso: '2026-08-15',
      entryDeadlineIso: '2026-08-01',
      judgeName: JUDGE_NAMES[0],
    },
    {
      name: 'River Valley Rabbit Club Fall Expo',
      location: 'Fairgrounds Exhibit Building',
      sanctioningBody: 'River Valley Rabbit Club',
      eventDateIso: '2026-09-19',
      entryDeadlineIso: '2026-09-05',
      judgeName: JUDGE_NAMES[1],
    },
    {
      name: 'Prairie State Rabbit Breeders Showcase',
      location: 'County Event Center',
      sanctioningBody: 'Heartland Rabbit Fanciers Association',
      eventDateIso: '2026-10-24',
      entryDeadlineIso: '2026-10-10',
      judgeName: JUDGE_NAMES[2],
    },
  ];
  const firstPastShowDate = pastShowSpecs[0].eventDateIso;
  const star =
    animals.find(
      (animal) =>
        animal.status === 'Active' &&
        daysBetween(animal.birthDateIso, firstPastShowDate) >= 90
    ) ?? null;
  const pastShowCursor = new Map<string, number>();
  for (let showIndex = 0; showIndex < pastShowSpecs.length; showIndex += 1) {
    const spec = pastShowSpecs[showIndex];
    const eligible = animals.filter(
      (animal) =>
        animal.status === 'Active' &&
        daysBetween(animal.birthDateIso, spec.eventDateIso) >= 90
    );
    const chosen: Animal[] = [];
    if (star && daysBetween(star.birthDateIso, spec.eventDateIso) >= 90) {
      chosen.push(star);
    }
    const otherTarget = config.key === 'small' ? 3 : 5;
    let attempt = 0;
    while (chosen.length < otherTarget + (star ? 1 : 0) && attempt < eligible.length * 3) {
      const candidate = eligible[(showIndex * 7 + attempt) % eligible.length];
      attempt += 1;
      if (!candidate || chosen.some((item) => item.id === candidate.id)) continue;
      chosen.push(candidate);
    }
    const results = chosen.map((animal, resultIndex) => {
      const isWinner = resultIndex === 0 && animal.id === star?.id;
      const isSecond = resultIndex === 1;
      const legsEarned = isWinner || isSecond ? 1 : 0;
      return {
        animalId: animal.id,
        classPlacement: `${resultIndex + 1}${resultIndex === 0 ? 'st' : resultIndex === 1 ? 'nd' : resultIndex === 2 ? 'rd' : 'th'}`,
        awards: isWinner ? (['BOB', 'BOV'] as const) : isSecond ? (['BOS'] as const) : [],
        judgeName: spec.judgeName,
        judgeNotes: isWinner
          ? 'Best of breed on type, shoulder and coat finish.'
          : isSecond
          ? 'Best opposite sex on topline and condition.'
          : 'Clean entry; steady type and good temperament.',
        legsEarned,
        legCertificateNumber: legsEarned > 0 ? `${config.tagPrefix}-LEG-${showIndex + 1}-${resultIndex + 1}` : undefined,
        eLegAttachments: [],
      };
    });
    showSeq += 1;
    const show: ShowEvent = {
      id: `show-${pad(showSeq, 4)}`,
      species: 'Rabbit',
      name: spec.name,
      location: spec.location,
      sanctioningBody: spec.sanctioningBody,
      eventDateIso: spec.eventDateIso,
      entryDeadlineIso: spec.entryDeadlineIso,
      enteredAnimalIds: results.map((result) => result.animalId),
      results: results.map((result) => ({
        ...result,
        awards: [...result.awards],
      })),
      notes: 'Ribbons and judge sheets filed in the show binder.',
      createdAt: timestampForDay(spec.entryDeadlineIso),
      updatedAt: FIXED_TS,
    };
    shows.push(show);
    pastShowCursor.set(spec.eventDateIso, chosen.length);
  }

  const upcomingDateIso = '2027-01-16';
  const upcomingEligible = animals
    .filter(
      (animal) =>
        (animal.status === 'Active' || animal.status === 'Junior') &&
        daysBetween(animal.birthDateIso, upcomingDateIso) >= 90
    )
    .slice(0, config.key === 'small' ? 6 : 10);
  const upcomingIds = upcomingEligible.map((animal) => animal.id);
  if (star && !upcomingIds.includes(star.id)) upcomingIds.unshift(star.id);
  showSeq += 1;
  shows.push({
    id: `show-${pad(showSeq, 4)}`,
    species: 'Rabbit',
    name: 'Oak Hollow Rabbit Club Winter Show',
    location: 'Maple Grove Grange Hall',
    sanctioningBody: 'Oak Hollow Rabbit Club',
    eventDateIso: upcomingDateIso,
    entryDeadlineIso: '2027-01-02',
    enteredAnimalIds: Array.from(new Set(upcomingIds)),
    notes: 'Entries filed; confirm tattoo legibility and travel carriers before the deadline.',
    createdAt: FIXED_TS,
    updatedAt: FIXED_TS,
  });

  const legsByAnimal = new Map<string, number>();
  for (const show of shows) {
    for (const result of show.results ?? []) {
      legsByAnimal.set(result.animalId, (legsByAnimal.get(result.animalId) ?? 0) + result.legsEarned);
    }
  }
  for (const animal of animals) {
    animal.legsCount = legsByAnimal.get(animal.id) ?? 0;
    if (animal.legsCount >= 3) {
      animal.grandChampionNumber = `${config.tagPrefix}-GC-${animal.id.slice(-4)}`;
    }
  }

  // Care logs: weight checks, body condition, grooming, journal notes, and show legs.
  const addCareLog = (params: {
    animal: Animal;
    dateIso: string;
    type: CareLog['type'];
    title: string;
    weightGrams: number;
    showLegEarned: boolean;
    notes: string;
    bodyConditionScore?: number;
    bodyConditionScale?: 9;
  }) => {
    if (!params.dateIso || params.dateIso < params.animal.birthDateIso || params.dateIso > TODAY) {
      return;
    }
    careSeq += 1;
    const log: CareLog = {
      id: `care-${pad(careSeq, 4)}`,
      species: 'Rabbit',
      animalId: params.animal.id,
      dateIso: params.dateIso,
      type: params.type,
      title: params.title,
      weightGrams: Math.max(1, Math.round(params.weightGrams)),
      showLegEarned: params.showLegEarned,
      notes: params.notes,
      ...(params.bodyConditionScore !== undefined
        ? { bodyConditionScore: params.bodyConditionScore }
        : {}),
      ...(params.bodyConditionScale !== undefined
        ? { bodyConditionScale: params.bodyConditionScale }
        : {}),
      createdAt: timestampForDay(params.dateIso),
      updatedAt: FIXED_TS,
    };
    careLogs.push(log);
  };

  for (let animalIndex = 0; animalIndex < animals.length; animalIndex += 1) {
    const animal = animals[animalIndex];
    const breedSpec = breedSpecByName.get(animal.breed) ?? breeds[0];
    const ageDays = daysBetween(animal.birthDateIso, TODAY);
    const usedDates = new Set<string>();
    const weightLogPlan: Array<{ dateIso: string; title: string }> = [];

    if (ageDays < 42) {
      weightLogPlan.push({
        dateIso: addDaysIso(animal.birthDateIso, Math.min(ageDays, 14)),
        title: 'Nestbox Weight Check',
      });
    } else if (ageDays < 180) {
      weightLogPlan.push({
        dateIso: addDaysIso(animal.birthDateIso, 56),
        title: '8-Week Weaning Weight',
      });
      weightLogPlan.push({
        dateIso: addDaysIso(animal.birthDateIso, 112),
        title: '16-Week Growth Check',
      });
    } else {
      weightLogPlan.push({
        dateIso: addDaysIso(animal.birthDateIso, 56),
        title: '8-Week Weaning Weight',
      });
      if (config.key === 'small') {
        weightLogPlan.push({
          dateIso: addDaysIso(animal.birthDateIso, 140),
          title: 'Pre-Breeding Weight',
        });
      }
      const recentDate = maxIso(
        addDaysIso(animal.birthDateIso, 180),
        addDaysIso(TODAY, -randInt(rng, 1, 45))
      );
      weightLogPlan.push({ dateIso: recentDate, title: 'Adult Maintenance Weight' });
    }

    for (const entry of weightLogPlan) {
      if (!entry.dateIso || entry.dateIso > TODAY || usedDates.has(entry.dateIso)) continue;
      usedDates.add(entry.dateIso);
      const weight = weightForAge(breedSpec, daysBetween(animal.birthDateIso, entry.dateIso), rng);
      addCareLog({
        animal,
        dateIso: entry.dateIso,
        type: 'Weight Check',
        title: `${entry.title} - ${animal.name}`,
        weightGrams: weight,
        showLegEarned: false,
        notes: pick(rng, NOTE_TEMPLATES),
      });
    }

    if (animalIndex % 4 === 0 && ageDays >= 42) {
      const dateIso = maxIso(
        addDaysIso(animal.birthDateIso, 42),
        addDaysIso(TODAY, -randInt(rng, 1, 30))
      );
      const score = randInt(rng, 5, 7);
      addCareLog({
        animal,
        dateIso,
        type: 'Health Score / BCS',
        title: `Body Condition Check - ${animal.name}`,
        weightGrams: animal.weightGrams,
        showLegEarned: false,
        bodyConditionScore: score,
        bodyConditionScale: 9,
        notes: `Condition ${score}/9; eyes clear and coat even.`,
      });
    }
    if (animalIndex % 7 === 0 && ageDays >= 56) {
      const dateIso = maxIso(
        addDaysIso(animal.birthDateIso, 56),
        addDaysIso(TODAY, -randInt(rng, 1, 30))
      );
      addCareLog({
        animal,
        dateIso,
        type: 'Grooming & Hoof',
        title: `Nail Trim & Grooming - ${animal.name}`,
        weightGrams: animal.weightGrams,
        showLegEarned: false,
        notes: 'Nails trimmed; coat brushed out and checked for mats.',
      });
    }
    if (animalIndex % 11 === 0 && ageDays >= 42) {
      const dateIso = maxIso(
        addDaysIso(animal.birthDateIso, 42),
        addDaysIso(TODAY, -randInt(rng, 1, 30))
      );
      addCareLog({
        animal,
        dateIso,
        type: 'Journal Note',
        title: `Temperament Note - ${animal.name}`,
        weightGrams: animal.weightGrams,
        showLegEarned: false,
        notes: pick(rng, NOTE_TEMPLATES),
      });
    }
  }

  for (const show of shows) {
    for (const result of show.results ?? []) {
      if (result.legsEarned <= 0) continue;
      const animal = herdMap.get(result.animalId);
      if (!animal) continue;
      addCareLog({
        animal,
        dateIso: show.eventDateIso,
        type: 'Show / Leg',
        title: `Show Leg - ${show.name} - ${animal.name}`,
        weightGrams: animal.weightGrams,
        showLegEarned: true,
        notes: `Earned ${result.awards.join('/') || 'a leg'} at ${show.name}.`,
      });
    }
  }

  // Tasks: cascaded chores from every breeding plus a handful of barn chores.
  const addTask = (params: {
    title: string;
    category: WorkspaceTask['category'];
    priority: WorkspaceTask['priority'];
    dueDateIso: string;
    completed: boolean;
    linkedAnimalId: string;
    linkedAnimalName: string;
    linkedBreedingId: string;
  }) => {
    if (!params.dueDateIso) return;
    taskSeq += 1;
    tasks.push({
      id: `task-${pad(taskSeq, 4)}`,
      species: 'Rabbit',
      title: params.title,
      category: params.category,
      priority: params.priority,
      dueDateIso: params.dueDateIso,
      linkedAnimalId: params.linkedAnimalId,
      linkedAnimalName: params.linkedAnimalName,
      linkedBreedingId: params.linkedBreedingId,
      completed: params.completed,
      createdAt: timestampForDay(minIso(params.dueDateIso, TODAY)),
      updatedAt: FIXED_TS,
    });
  };

  for (const breeding of breedings) {
    const dam = herdMap.get(breeding.damId);
    const sire = herdMap.get(breeding.sireId);
    if (!dam || !sire) continue;
    const pairing = `${dam.name} x ${sire.name}`;
    if (breeding.status === 'Missed') {
      const dueDateIso = addDaysIso(breeding.bredDateIso, 21);
      addTask({
        title: `Rebreed Readiness Check: ${dam.name}`,
        category: 'Rebreed',
        priority: 'Normal',
        dueDateIso,
        completed: dueDateIso < TODAY,
        linkedAnimalId: dam.id,
        linkedAnimalName: dam.name,
        linkedBreedingId: breeding.id,
      });
      continue;
    }
    const birthAnchor = breeding.actualBirthDateIso || breeding.expectedDueDateIso;
    const schedule: Array<{
      label: string;
      category: WorkspaceTask['category'];
      priority: WorkspaceTask['priority'];
      dueDateIso: string;
    }> = [
      {
        label: 'Palpation Check',
        category: 'Palpation',
        priority: 'High',
        dueDateIso: addDaysIso(breeding.bredDateIso, 14),
      },
      {
        label: 'Place Nestbox',
        category: 'Nestbox',
        priority: 'High',
        dueDateIso: addDaysIso(breeding.expectedDueDateIso, -3),
      },
      {
        label: 'Expected Kindling Check & Kit Count',
        category: 'Birth Check',
        priority: 'High',
        dueDateIso: breeding.expectedDueDateIso,
      },
      {
        label: 'Wean Kits',
        category: 'Weaning',
        priority: 'Normal',
        dueDateIso: addDaysIso(birthAnchor, 42),
      },
    ];
    for (const entry of schedule) {
      addTask({
        title: `${entry.label}: ${pairing}`,
        category: entry.category,
        priority: entry.priority,
        dueDateIso: entry.dueDateIso,
        completed: entry.dueDateIso < TODAY,
        linkedAnimalId: dam.id,
        linkedAnimalName: dam.name,
        linkedBreedingId: breeding.id,
      });
    }
  }

  const generalTaskTemplates: Array<{
    title: string;
    category: WorkspaceTask['category'];
    priority: WorkspaceTask['priority'];
  }> = [
    { title: 'Refresh water bottles - Barn A', category: 'Care', priority: 'High' },
    { title: 'Clean grow-out pens', category: 'Care', priority: 'Normal' },
    { title: 'Order 50 lb feed bags', category: 'Other', priority: 'Normal' },
    { title: 'Trim nails - breeding row', category: 'Health', priority: 'Low' },
    { title: 'Check nestbox bedding stock', category: 'Nestbox', priority: 'Normal' },
    { title: 'Weigh junior prospects', category: 'Care', priority: 'Normal' },
    { title: 'Confirm upcoming show entries', category: 'Show Prep', priority: 'High' },
    { title: 'Tidy hay storage', category: 'Other', priority: 'Low' },
    { title: 'Brush show string coats', category: 'Show Prep', priority: 'Normal' },
    { title: 'Check first-aid kit supplies', category: 'Health', priority: 'Low' },
  ];
  const activeAnimalsForTasks = animals.filter((animal) => animal.status === 'Active');
  for (let i = 0; i < config.generalTaskCount; i += 1) {
    const template = generalTaskTemplates[i % generalTaskTemplates.length];
    const completed = i % 2 === 0;
    const dueDateIso = completed
      ? addDaysIso(TODAY, -randInt(rng, 1, 21))
      : addDaysIso(TODAY, randInt(rng, 0, 14));
    const linkedAnimal =
      i % 3 === 0 && activeAnimalsForTasks.length > 0
        ? activeAnimalsForTasks[i % activeAnimalsForTasks.length]
        : null;
    addTask({
      title: linkedAnimal ? `${template.title} - ${linkedAnimal.name}` : template.title,
      category: template.category,
      priority: template.priority,
      dueDateIso,
      completed,
      linkedAnimalId: linkedAnimal?.id ?? '',
      linkedAnimalName: linkedAnimal?.name ?? '',
      linkedBreedingId: '',
    });
  }

  // Cages: one grow-out pen per litter for young rabbits, one hutch per adult.
  const cagePrefixCounts = new Map<string, number>();
  const growOutCageByLitter = new Map<string, CageLocation>();
  for (const animal of animals) {
    const ageDays = daysBetween(animal.birthDateIso, TODAY);
    const litterId = litterIdByAnimalId.get(animal.id);
    if (ageDays < 180 && litterId) {
      let growOutCage = growOutCageByLitter.get(litterId);
      if (!growOutCage) {
        const count = (cagePrefixCounts.get('G') ?? 0) + 1;
        cagePrefixCounts.set('G', count);
        const label = `G-${pad(count, 3)}`;
        const liveCount = litterLiveCountById.get(litterId) ?? 2;
        const damName = litterDamNameById.get(litterId) ?? 'litter';
        cageSeq += 1;
        growOutCage = {
          id: `cage-${pad(cageSeq, 4)}`,
          species: 'Rabbit',
          label,
          section: 'Grow-Out Barn',
          capacity: Math.max(2, liveCount),
          notes: `Grow-out pen for ${damName} litter`,
          unitType: 'pen',
          createdAt: FIXED_TS,
          updatedAt: FIXED_TS,
        };
        cages.push(growOutCage);
        growOutCageByLitter.set(litterId, growOutCage);
      }
      animal.cageLocation = growOutCage.label;
      continue;
    }

    const isRetired = animal.status === 'Retired' || animal.status === 'Archived';
    const isSold = animal.status === 'Sold';
    const prefix = isRetired ? 'R' : isSold ? 'S' : 'A';
    const section = isRetired
      ? 'Retired Row'
      : isSold
      ? 'Sales Row'
      : animal.sex === 'Female'
      ? 'Breeding Barn - Does'
      : 'Breeding Barn - Bucks';
    const count = (cagePrefixCounts.get(prefix) ?? 0) + 1;
    cagePrefixCounts.set(prefix, count);
    const label = `${prefix}-${pad(count, 3)}`;
    cageSeq += 1;
    cages.push({
      id: `cage-${pad(cageSeq, 4)}`,
      species: 'Rabbit',
      label,
      section,
      capacity: 1,
      notes: `Assigned to ${animal.name} (${animal.tattoo})`,
      unitType: 'hutch',
      createdAt: FIXED_TS,
      updatedAt: FIXED_TS,
    });
    animal.cageLocation = label;
  }

  // Tiny generated PNG photos on active or junior rabbits.
  const photoCandidates = animals.filter(
    (animal) =>
      (animal.status === 'Active' || animal.status === 'Junior') &&
      daysBetween(animal.birthDateIso, TODAY) >= 90
  );
  const photoAnimals = photoCandidates.slice(0, 4);
  const photoColors: Array<[number, number, number]> = [
    [176, 112, 68],
    [126, 92, 74],
    [214, 190, 160],
    [92, 104, 118],
    [156, 132, 108],
  ];
  const addPhoto = (
    animal: Animal,
    photoIndex: number,
    isPrimary: boolean,
    sortOrder: number,
    color: [number, number, number]
  ) => {
    const png = makeTinyPngDataUrl(24, 24, color);
    photoSeq += 1;
    animalPhotos.push({
      id: `photo-${pad(photoSeq, 4)}`,
      species: 'Rabbit',
      animalId: animal.id,
      isPrimary,
      sortOrder,
      caption: `${animal.name} - ${isPrimary ? 'portrait' : 'side profile'}`,
      originalFileName: `${slugify(animal.name)}-${isPrimary ? 'portrait' : 'side'}.png`,
      mimeType: 'image/png',
      width: 24,
      height: 24,
      originalBytes: png.bytes,
      storedBytes: png.bytes,
      thumbnailDataUrl: png.dataUrl,
      dataUrl: png.dataUrl,
      createdAt: timestampForDay(minIso(addDaysIso(animal.birthDateIso, 60), TODAY)),
      updatedAt: FIXED_TS,
    });
  };
  if (photoAnimals.length > 0) {
    addPhoto(photoAnimals[0], 0, true, 0, photoColors[0]);
    if (config.photoCount >= 5 && photoAnimals.length >= 4) {
      addPhoto(photoAnimals[0], 1, false, 1, photoColors[1]);
      addPhoto(photoAnimals[1], 2, true, 0, photoColors[2]);
      addPhoto(photoAnimals[2], 3, true, 0, photoColors[3]);
      addPhoto(photoAnimals[3], 4, true, 0, photoColors[4]);
    } else {
      for (let i = 1; i < Math.min(photoAnimals.length, config.photoCount); i += 1) {
        addPhoto(photoAnimals[i], i, true, 0, photoColors[i % photoColors.length]);
      }
    }
  }

  const snapshot: WorkspaceSnapshot = {
    settings: buildSettings(config),
    speciesProfiles: [buildSpeciesProfile(config, breeds)],
    animals,
    animalPhotos,
    cages,
    breedings,
    tasks,
    careLogs,
    shows,
    feedBatches: [],
    feedAllocations: [],
    ledgerEntries: [],
    processingLogs: [],
    youthProjectBooks: [],
    clientContacts: [],
    waitlistEntries: [],
    animalReservations: [],
    woolHarvests: [],
    mileageLogs: [],
    journalEntries: [],
    judgeClubs: [],
    judgeAssignments: [],
    judgeExpenses: [],
  };

  const json = buildCompactBackupJson(snapshot);
  return {
    spec: config,
    json,
    byteLength: Buffer.byteLength(json, 'utf8'),
    snapshot,
    counts: {
      animals: snapshot.animals.length,
      breedings: snapshot.breedings.length,
      tasks: snapshot.tasks.length,
      careLogs: snapshot.careLogs.length,
      cages: snapshot.cages.length,
      shows: snapshot.shows.length,
      photos: snapshot.animalPhotos.length,
      speciesProfiles: snapshot.speciesProfiles.length,
    },
  };
}

export function generateMockHerdFiles(): MockHerdFile[] {
  return HERD_CONFIGS.map((config) => buildHerd(config));
}

function main(): void {
  const checkOnly = process.argv.includes('--check');
  const files = generateMockHerdFiles();
  let failures = 0;
  if (!checkOnly) {
    fs.mkdirSync(MOCK_HERD_DIR, { recursive: true });
  }
  for (const file of files) {
    const target = path.join(MOCK_HERD_DIR, file.spec.fileName);
    if (checkOnly) {
      const existing = fs.existsSync(target) ? fs.readFileSync(target, 'utf8') : '';
      if (existing !== file.json) {
        failures += 1;
        console.error(`[generate:mock-herds] FAIL ${file.spec.fileName} is out of date.`);
      } else {
        console.log(
          `[generate:mock-herds] PASS ${file.spec.fileName} - ${file.counts.animals} animals, ${file.byteLength} B`
        );
      }
      continue;
    }
    fs.writeFileSync(target, file.json, 'utf8');
    console.log(
      `[generate:mock-herds] wrote docs/fixtures/mock-herds/${file.spec.fileName} - ` +
        `${file.counts.animals} animals, ${file.counts.breedings} breedings, ` +
        `${file.counts.tasks} tasks, ${file.counts.careLogs} care logs, ` +
        `${file.counts.cages} cages, ${file.counts.shows} shows, ` +
        `${file.counts.photos} photos, ${file.byteLength} B`
    );
  }
  if (failures > 0) process.exit(1);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main();
}
