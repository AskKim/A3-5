/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Builds four invented sample herds, one at the top boundary of each device
 * tier, so a keeper can test-drive the storage estimates on a real phone. Each set has about 25%
 * of its animals with profile images, a mix of compact, middle-of-the-road and quite large images,
 * and a mix of deep and four-generation pedigrees. The same fixed seed gives the same images and
 * the same files every run.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Deterministic tier sample-set generator (`scripts/generate-tier-sample-sets.ts`).
 *
 * Writes four complete workspace `.zip` archives, one per tier boundary:
 *   - `tier-1-1000.zip`  — 1,000 animals (Tier 1: Up to about 1,000 records)
 *   - `tier-2-3000.zip`  — 3,000 animals (Tier 2: Up to about 3,000 records)
 *   - `tier-3-10000.zip` — 10,000 animals (Tier 3: Up to about 10,000 records)
 *   - `tier-4-25000.zip` — 25,000 animals (Tier 4: 25,000+ records)
 *
 * Each archive is a complete workspace backup in the app's own `.zip` archive shape:
 *   - `pedigree-backup.json` — real `exportWorkspaceBackupJson()` output with metadata-only photos
 *   - `photos/manifest.json` — one entry per photo record, pointing at a shared pool image
 *   - `photos/pool/*.png` — a small deterministic pool of real PNG images per band
 *   - `README.txt` — a short note about the shared image pool
 *
 * The shared pool keeps the staged `.zip` files small while the restored workspace still carries
 * one full data URL per photo record. `parseBackupArchiveInput` reconstructs each photo from its
 * manifest entry and the pool image, so the app's storage estimate sees the full per-photo bytes.
 *
 * Every record is invented. No real keeper data, names, addresses, emails, phone numbers or
 * registration numbers are used. The generator changes no app estimate, ceiling, gate or budget.
 *
 * Run:
 *   TZ=UTC npx tsx scripts/generate-tier-sample-sets.ts --out <dir> [--manifest <path>]
 * Check without writing:
 *   TZ=UTC npx tsx scripts/generate-tier-sample-sets.ts --out <dir> --check
 */

import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { deflateSync } from 'node:zlib';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { zipSync, type Zippable } from 'fflate';
import {
  addDaysIso,
  buildEmptyFallbackSettings,
  type Animal,
  type AnimalPhoto,
  type SpeciesProfile,
  type WorkspaceSettings,
  type WorkspaceSnapshot,
  PREDEFINED_SPECIES_PRESETS,
} from '../src/domain/models';
import {
  exportWorkspaceBackupJson,
  parseWorkspaceBackupJson,
} from '../src/domain/syncAndExports';

process.env.TZ = 'UTC';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FIXED_REFERENCE_DATE = '2026-12-18';
const FIXED_TS = '2026-12-18T00:00:00.000Z';
const FIXED_EXPORTED_AT = '2026-12-18T00:00:00.000Z';
const FIXED_EXPORTED_LOCAL = '12/18/2026, 12:00:00 AM';
const FIXED_ZIP_MTIME = new Date('2026-12-18T00:00:00.000Z');
const GLOBAL_SEED = 0x54494552;

const RABBIT_PRESET_FOUND = PREDEFINED_SPECIES_PRESETS.find((preset) => preset.name === 'Rabbit');
if (!RABBIT_PRESET_FOUND) {
  throw new Error('Rabbit species preset is missing.');
}
const RABBIT_PRESET: Omit<SpeciesProfile, 'createdAt' | 'updatedAt'> = RABBIT_PRESET_FOUND;

const BREEDS = ['New Zealand Red', 'Californian', 'Mini Rex', 'Holland Lop'] as const;
const VARIETIES = ['Red', 'Standard', 'Castor', 'Chestnut'] as const;

type BandId = 'compact' | 'middle' | 'large';

interface ImageBandSpec {
  readonly id: BandId;
  readonly label: string;
  readonly width: number;
  readonly height: number;
  readonly thumbnailWidth: number;
  readonly thumbnailHeight: number;
  readonly seeds: readonly number[];
  readonly poolPrefix: string;
}

const IMAGE_BANDS: readonly ImageBandSpec[] = [
  {
    id: 'compact',
    label: 'Compact',
    width: 960,
    height: 720,
    thumbnailWidth: 64,
    thumbnailHeight: 48,
    seeds: [1, 2, 3, 4, 5, 6, 7, 8],
    poolPrefix: 'compact',
  },
  {
    id: 'middle',
    label: 'Middle of the road',
    width: 1280,
    height: 960,
    thumbnailWidth: 80,
    thumbnailHeight: 60,
    seeds: [2, 4, 5, 6, 7, 8, 9, 10, 11, 14, 16, 17],
    poolPrefix: 'middle',
  },
  {
    id: 'large',
    label: 'Quite large',
    width: 2048,
    height: 1536,
    thumbnailWidth: 96,
    thumbnailHeight: 72,
    seeds: [1, 2, 3, 4],
    poolPrefix: 'large',
  },
];

interface TierSpec {
  readonly id: string;
  readonly tier: 1 | 2 | 3 | 4;
  readonly fileName: string;
  readonly animalCount: number;
  readonly tierLabel: string;
  readonly tierTitle: string;
  readonly recordLimitWording: string;
  readonly deepSubjectCount: number;
  readonly fourGenSubjectCount: number;
  readonly seed: number;
}

const TIER_SPECS: readonly TierSpec[] = [
  {
    id: 'tier-1-1000',
    tier: 1,
    fileName: 'tier-1-1000.zip',
    animalCount: 1000,
    tierLabel: 'Tier 1 · Very small phone',
    tierTitle: 'Up to about 1,000 records (very small phone)',
    recordLimitWording: 'Up to about 1,000 records',
    deepSubjectCount: 1,
    fourGenSubjectCount: 50,
    seed: GLOBAL_SEED ^ 0x1001,
  },
  {
    id: 'tier-2-3000',
    tier: 2,
    fileName: 'tier-2-3000.zip',
    animalCount: 3000,
    tierLabel: 'Tier 2 · Everyday phone',
    tierTitle: 'Up to about 3,000 records (everyday phone)',
    recordLimitWording: 'Up to about 3,000 records',
    deepSubjectCount: 5,
    fourGenSubjectCount: 150,
    seed: GLOBAL_SEED ^ 0x3001,
  },
  {
    id: 'tier-3-10000',
    tier: 3,
    fileName: 'tier-3-10000.zip',
    animalCount: 10000,
    tierLabel: 'Tier 3 · Main phone or tablet',
    tierTitle: 'Up to about 10,000 records (main phone or tablet)',
    recordLimitWording: 'Up to about 10,000 records',
    deepSubjectCount: 20,
    fourGenSubjectCount: 500,
    seed: GLOBAL_SEED ^ 0x10001,
  },
  {
    id: 'tier-4-25000',
    tier: 4,
    fileName: 'tier-4-25000.zip',
    animalCount: 25000,
    tierLabel: 'Tier 4 · Newer phone or tablet',
    tierTitle: '25,000+ records (newer phone or tablet)',
    recordLimitWording: '25,000+ records',
    deepSubjectCount: 60,
    fourGenSubjectCount: 1250,
    seed: GLOBAL_SEED ^ 0x25001,
  },
];

interface PoolImage {
  readonly band: ImageBandSpec;
  readonly index: number;
  readonly fileName: string;
  readonly archivePath: string;
  readonly bytes: Buffer;
  readonly dataUrl: string;
  readonly byteLength: number;
  readonly width: number;
  readonly height: number;
  readonly thumbnailBytes: Buffer;
  readonly thumbnailDataUrl: string;
  readonly thumbnailByteLength: number;
  readonly thumbnailWidth: number;
  readonly thumbnailHeight: number;
}

interface PhotoPlanEntry {
  readonly id: string;
  readonly animalId: string;
  readonly band: BandId;
  readonly poolIndex: number;
  readonly isPrimary: boolean;
  readonly sortOrder: number;
  readonly caption: string;
  readonly originalFileName: string;
  readonly width: number;
  readonly height: number;
  readonly decodedBytes: number;
  readonly dataUrlChars: number;
  readonly thumbnailDataUrlChars: number;
  readonly thumbnailWidth: number;
  readonly thumbnailHeight: number;
  readonly createdAt: string;
  readonly updatedAt: string;
}

interface BandStats {
  readonly label: string;
  readonly pixelSize: string;
  readonly width: number;
  readonly height: number;
  readonly thumbnailPixelSize: string;
  readonly thumbnailWidth: number;
  readonly thumbnailHeight: number;
  readonly uniqueImageFiles: number;
  readonly uniqueImageBytes: number;
  readonly uniqueImageBytesMin: number;
  readonly uniqueImageBytesMax: number;
  readonly uniqueImageBytesAvg: number;
  readonly uniqueThumbnailBytes: number;
  readonly photoCount: number;
  readonly photoSharePercent: number;
  readonly photoDecodedBytes: number;
  readonly photoDataUrlBytes: number;
  readonly photoThumbnailDataUrlBytes: number;
  readonly photoTotalDataUrlBytes: number;
}

interface SetManifest {
  readonly id: string;
  readonly tier: number;
  readonly tierLabel: string;
  readonly tierTitle: string;
  readonly recordLimitWording: string;
  readonly animalCount: number;
  readonly photoAnimalCount: number;
  readonly photoAnimalPercent: number;
  readonly photoCount: number;
  readonly photoCountPerPhotoAnimal: number;
  readonly uniqueImageFileCount: number;
  readonly pedigreeDepthMix: Record<string, number>;
  readonly deepPedigreeCount: number;
  readonly fourGenerationCount: number;
  readonly imageBands: Record<BandId, BandStats>;
  readonly estimatedBackupJsonBytes: number;
  readonly estimatedBackupCompactJsonBytes: number;
  readonly estimatedStorageBytes: number;
  readonly estimatedCollectionFootprintBytes: number;
  readonly file: {
    readonly name: string;
    readonly bytes: number;
    readonly sha256: string;
    readonly format: 'zip';
    readonly zipEntries: number;
    readonly zipUncompressedBytes: number;
  };
}

interface TierSampleManifest {
  readonly format: 'pedigree-tier-sample-sets-v1';
  readonly generatedBy: 'scripts/generate-tier-sample-sets.ts';
  readonly generatedAtIsoUtc: string;
  readonly referenceDate: string;
  readonly globalSeed: number;
  readonly tierLimitsSource: 'src/domain/deviceCapability.ts';
  readonly imageBands: Record<
    BandId,
    {
      readonly label: string;
      readonly pixelSize: string;
      readonly width: number;
      readonly height: number;
      readonly thumbnailPixelSize: string;
      readonly thumbnailWidth: number;
      readonly thumbnailHeight: number;
      readonly uniqueImageFiles: number;
      readonly uniqueImageBytes: number;
      readonly uniqueImageBytesMin: number;
      readonly uniqueImageBytesMax: number;
      readonly uniqueImageBytesAvg: number;
      readonly uniqueThumbnailBytes: number;
    }
  >;
  readonly sets: readonly SetManifest[];
  readonly notes: readonly string[];
}

function pad(value: number, width: number): string {
  return String(value).padStart(width, '0');
}

function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

function sum(values: readonly number[]): number {
  let total = 0;
  for (const value of values) total += value;
  return total;
}

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return 'not reported';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  const units = ['KiB', 'MiB', 'GiB', 'TiB'];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value.toFixed(value >= 10 ? 1 : 2)} ${units[unit]}`;
}

function formatKiB(bytes: number): string {
  return `${(bytes / 1024).toFixed(1)} KiB`;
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

/**
 * One deterministic RGB PNG. The smooth sine/cosine field compresses to the same byte range as a
 * real optimized photo at the same pixel size, while the seed changes the pattern and the bytes.
 */
function makePng(width: number, height: number, seed: number): Buffer {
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
  const fx = 1 + (seed % 3);
  const fy = 1 + ((seed >> 2) % 3);
  const phase = (seed % 17) * 0.37;

  for (let y = 0; y < height; y += 1) {
    const rowStart = y * stride;
    raw[rowStart] = 0;
    for (let x = 0; x < width; x += 1) {
      const pixel = rowStart + 1 + x * 3;
      const u = x / width;
      const v = y / height;
      const base = Math.round(
        128 +
          55 * Math.sin(u * Math.PI * 2 * fx + phase) +
          35 * Math.cos(v * Math.PI * 2 * fy - phase)
      );
      raw[pixel] = Math.max(0, Math.min(255, Math.round(base)));
      raw[pixel + 1] = Math.max(0, Math.min(255, Math.round(base * 0.82)));
      raw[pixel + 2] = Math.max(0, Math.min(255, Math.round(base * 0.64)));
    }
  }

  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function buildImagePool(): Record<BandId, PoolImage[]> {
  const pools = {} as Record<BandId, PoolImage[]>;
  for (const band of IMAGE_BANDS) {
    const images: PoolImage[] = [];
    for (let index = 0; index < band.seeds.length; index += 1) {
      const seed = band.seeds[index];
      const bytes = makePng(band.width, band.height, seed);
      const thumbnailBytes = makePng(band.thumbnailWidth, band.thumbnailHeight, seed);
      const fileName = `${band.poolPrefix}-${pad(index + 1, 2)}.png`;
      images.push({
        band,
        index,
        fileName,
        archivePath: `photos/pool/${fileName}`,
        bytes,
        dataUrl: `data:image/png;base64,${bytes.toString('base64')}`,
        byteLength: bytes.byteLength,
        width: band.width,
        height: band.height,
        thumbnailBytes,
        thumbnailDataUrl: `data:image/png;base64,${thumbnailBytes.toString('base64')}`,
        thumbnailByteLength: thumbnailBytes.byteLength,
        thumbnailWidth: band.thumbnailWidth,
        thumbnailHeight: band.thumbnailHeight,
      });
    }
    pools[band.id] = images;
  }
  return pools;
}

function buildSettings(spec: TierSpec): WorkspaceSettings {
  return {
    id: 'workspace_settings',
    workspaceName: `Tier ${spec.tier} Sample Herd (${spec.animalCount.toLocaleString('en-US')} animals)`,
    breederName: 'Tier Sample Herd',
    preferredUnit: 'lbs_oz',
    currencyCode: 'USD',
    defaultSpecies: 'Rabbit',
    pinnedLandingSpecies: 'Rabbit',
    defaultGenerations: 4,
    pedigreePreviewGenerations: 4,
    themeMode: 'light',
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

function buildSpeciesProfile(spec: TierSpec): SpeciesProfile {
  return {
    ...RABBIT_PRESET,
    id: 'species-rabbit',
    name: 'Rabbit',
    sortOrder: 0,
    defaultAnimalPrefix: `T${spec.tier}`,
    preferredUnit: 'lbs_oz',
    memoText:
      'Invented tier sample herd for test-driving storage estimates. No real keeper data.',
    memoUpdatedAt: FIXED_TS,
    exampleBreeds: [...BREEDS],
    breedOverrides: [],
    targetWeightCurve: [],
    crossbreed: { naming: 'cross-name', muttBreed: '', autoPromote: true, pedigreeDepth: 3 },
    earNumberUniqueness: 'Species',
    recordStillbornOffspring: false,
    createdAt: FIXED_TS,
    updatedAt: FIXED_TS,
  };
}

interface AnimalSet {
  readonly animals: Animal[];
  readonly deepSubjectIds: string[];
  readonly fourGenSubjectIds: string[];
  readonly depthById: Map<string, number>;
  readonly depthMix: Record<string, number>;
}

function buildAnimals(spec: TierSpec): AnimalSet {
  const all: Animal[] = [];
  const byId = new Map<string, Animal>();
  let seq = 0;

  const addAnimal = (params: {
    sex: 'Male' | 'Female';
    birthDateIso: string;
    sireId?: string;
    damId?: string;
    notes: string;
  }): Animal => {
    seq += 1;
    const id = `${spec.id}-animal-${pad(seq, 5)}`;
    const animal: Animal = {
      id,
      tattoo: `T${spec.tier}-${pad(seq, 5)}`,
      name: `Tier ${spec.tier} Rabbit ${pad(seq, 5)}`,
      species: 'Rabbit',
      breed: BREEDS[(seq - 1) % BREEDS.length],
      variety: VARIETIES[(seq - 1) % VARIETIES.length],
      sex: params.sex,
      status: 'Active',
      archived: false,
      birthDateIso: params.birthDateIso,
      weightGrams: 1500 + ((seq * 37) % 3500),
      genotype: [],
      genotypeRaw: '',
      registrationNumber: '',
      grandChampionNumber: '',
      legsCount: 0,
      cageLocation: '',
      breederName: 'Tier Sample Herd',
      ownerName: 'Tier Sample Herd',
      ownershipType: 'Owned',
      sireId: params.sireId ?? '',
      damId: params.damId ?? '',
      notes: params.notes,
      createdAt: FIXED_TS,
      updatedAt: FIXED_TS,
    };
    all.push(animal);
    byId.set(animal.id, animal);
    return animal;
  };

  // Deep line: 8 generations, 4 animals per generation (2 male, 2 female).
  const deepGenerations: Animal[][] = [];
  for (let generation = 8; generation >= 1; generation -= 1) {
    const generationAnimals: Animal[] = [];
    for (let i = 0; i < 4; i += 1) {
      const sex: 'Male' | 'Female' = i % 2 === 0 ? 'Male' : 'Female';
      let sireId = '';
      let damId = '';
      if (generation < 8) {
        const parents = deepGenerations[deepGenerations.length - 1];
        const males = parents.filter((animal) => animal.sex === 'Male');
        const females = parents.filter((animal) => animal.sex === 'Female');
        sireId = males[(i + generation) % males.length].id;
        damId = females[(i + generation) % females.length].id;
      }
      generationAnimals.push(
        addAnimal({
          sex,
          birthDateIso: `${2026 - generation}-03-01`,
          sireId,
          damId,
          notes: `Deep pedigree generation ${generation} sample.`,
        })
      );
    }
    deepGenerations.push(generationAnimals);
  }

  // Four-generation line: 4 generations, 8 animals per generation (4 male, 4 female).
  const fourGenGenerations: Animal[][] = [];
  for (let generation = 4; generation >= 1; generation -= 1) {
    const generationAnimals: Animal[] = [];
    for (let i = 0; i < 8; i += 1) {
      const sex: 'Male' | 'Female' = i % 2 === 0 ? 'Male' : 'Female';
      let sireId = '';
      let damId = '';
      if (generation < 4) {
        const parents = fourGenGenerations[fourGenGenerations.length - 1];
        const males = parents.filter((animal) => animal.sex === 'Male');
        const females = parents.filter((animal) => animal.sex === 'Female');
        sireId = males[(i + generation) % males.length].id;
        damId = females[(i + generation) % females.length].id;
      }
      generationAnimals.push(
        addAnimal({
          sex,
          birthDateIso: `${2026 - generation}-03-01`,
          sireId,
          damId,
          notes: 'Four-generation pedigree sample.',
        })
      );
    }
    fourGenGenerations.push(generationAnimals);
  }

  const deepGen1 = deepGenerations[deepGenerations.length - 1];
  const deepMales = deepGen1.filter((animal) => animal.sex === 'Male');
  const deepFemales = deepGen1.filter((animal) => animal.sex === 'Female');
  const deepSubjects: Animal[] = [];
  for (let i = 0; i < spec.deepSubjectCount; i += 1) {
    const sire = deepMales[i % deepMales.length];
    const dam = deepFemales[(i + 1) % deepFemales.length];
    deepSubjects.push(
      addAnimal({
        sex: i % 2 === 0 ? 'Female' : 'Male',
        birthDateIso: '2026-03-01',
        sireId: sire.id,
        damId: dam.id,
        notes: 'Deep 8-generation pedigree subject.',
      })
    );
  }

  const fourGen1 = fourGenGenerations[fourGenGenerations.length - 1];
  const fourMales = fourGen1.filter((animal) => animal.sex === 'Male');
  const fourFemales = fourGen1.filter((animal) => animal.sex === 'Female');
  const fourGenSubjects: Animal[] = [];
  for (let i = 0; i < spec.fourGenSubjectCount; i += 1) {
    const sire = fourMales[i % fourMales.length];
    const dam = fourFemales[(i + 1) % fourFemales.length];
    fourGenSubjects.push(
      addAnimal({
        sex: i % 2 === 0 ? 'Female' : 'Male',
        birthDateIso: '2026-03-01',
        sireId: sire.id,
        damId: dam.id,
        notes: 'Four-generation pedigree subject.',
      })
    );
  }

  const remaining = spec.animalCount - all.length;
  if (remaining < 0) {
    throw new Error(`Tier ${spec.tier} pedigree scaffold exceeds the animal count.`);
  }
  const remainingAnimals: Animal[] = [];
  for (let i = 0; i < remaining; i += 1) {
    const birthDateIso = addDaysIso(
      '2023-01-01',
      Math.floor((i * 1400) / Math.max(1, remaining))
    );
    remainingAnimals.push(
      addAnimal({
        sex: i % 2 === 0 ? 'Female' : 'Male',
        birthDateIso,
        notes: 'Tier sample animal.',
      })
    );
  }

  const animals = [
    ...deepSubjects,
    ...fourGenSubjects,
    ...deepGenerations.flat(),
    ...fourGenGenerations.flat(),
    ...remainingAnimals,
  ];
  if (animals.length !== spec.animalCount) {
    throw new Error(`Tier ${spec.tier} built ${animals.length} animals, expected ${spec.animalCount}.`);
  }

  const depthMemo = new Map<string, number>();
  const depthById = new Map<string, number>();
  const depthMix: Record<string, number> = {};
  for (let depth = 0; depth <= 8; depth += 1) depthMix[String(depth)] = 0;
  for (const animal of animals) {
    const depth = computeDepth(animal.id, byId, depthMemo);
    depthById.set(animal.id, depth);
    depthMix[String(depth)] = (depthMix[String(depth)] ?? 0) + 1;
  }

  return {
    animals,
    deepSubjectIds: deepSubjects.map((animal) => animal.id),
    fourGenSubjectIds: fourGenSubjects.map((animal) => animal.id),
    depthById,
    depthMix,
  };
}

function computeDepth(
  animalId: string,
  byId: Map<string, Animal>,
  memo: Map<string, number>
): number {
  const cached = memo.get(animalId);
  if (cached !== undefined) return cached;
  const animal = byId.get(animalId);
  if (!animal) return 0;
  const parents = [animal.sireId, animal.damId].filter(Boolean);
  if (parents.length === 0) {
    memo.set(animalId, 0);
    return 0;
  }
  const depth = 1 + Math.max(...parents.map((parentId) => computeDepth(parentId, byId, memo)));
  memo.set(animalId, depth);
  return depth;
}

function bandForPhoto(photoNumber: number): BandId {
  if (photoNumber % 67 === 0) return 'large';
  if (photoNumber % 4 === 0) return 'compact';
  return 'middle';
}

function buildPhotoPlan(
  spec: TierSpec,
  animals: readonly Animal[],
  pools: Record<BandId, PoolImage[]>
): PhotoPlanEntry[] {
  const photoAnimalCount = Math.round(spec.animalCount * 0.25);
  const photoAnimals: Animal[] = [];
  for (let i = 0; i < photoAnimalCount; i += 1) {
    const index = Math.floor((i * animals.length) / photoAnimalCount);
    photoAnimals.push(animals[index]);
  }

  const bandCursor: Record<BandId, number> = { compact: 0, middle: 0, large: 0 };
  const plan: PhotoPlanEntry[] = [];
  let photoSeq = 0;

  const addPhoto = (animal: Animal, sortOrder: number): void => {
    photoSeq += 1;
    const band = bandForPhoto(photoSeq);
    const pool = pools[band];
    const cursor = bandCursor[band];
    const image = pool[cursor % pool.length];
    bandCursor[band] = cursor + 1;
    const isPrimary = sortOrder === 0;
    plan.push({
      id: `${spec.id}-photo-${pad(photoSeq, 5)}`,
      animalId: animal.id,
      band,
      poolIndex: image.index,
      isPrimary,
      sortOrder,
      caption: `${animal.name} - ${isPrimary ? 'profile' : 'second view'}`,
      originalFileName: `${slugify(animal.name)}-${isPrimary ? 'profile' : 'second'}.png`,
      width: image.width,
      height: image.height,
      decodedBytes: image.byteLength,
      dataUrlChars: image.dataUrl.length,
      thumbnailDataUrlChars: image.thumbnailDataUrl.length,
      thumbnailWidth: image.thumbnailWidth,
      thumbnailHeight: image.thumbnailHeight,
      createdAt: FIXED_TS,
      updatedAt: FIXED_TS,
    });
  };

  for (let i = 0; i < photoAnimals.length; i += 1) {
    const animal = photoAnimals[i];
    addPhoto(animal, 0);
    if (i % 20 === 0) addPhoto(animal, 1);
  }

  return plan;
}

function buildMetadataPhoto(entry: PhotoPlanEntry): AnimalPhoto {
  return {
    id: entry.id,
    species: 'Rabbit',
    animalId: entry.animalId,
    isPrimary: entry.isPrimary,
    sortOrder: entry.sortOrder,
    caption: entry.caption,
    originalFileName: entry.originalFileName,
    mimeType: 'image/png',
    width: entry.width,
    height: entry.height,
    originalBytes: entry.decodedBytes,
    storedBytes: entry.decodedBytes,
    thumbnailDataUrl: '',
    dataUrl: '',
    createdAt: entry.createdAt,
    updatedAt: entry.updatedAt,
  };
}

function buildSnapshot(
  spec: TierSpec,
  animals: readonly Animal[],
  metadataPhotos: readonly AnimalPhoto[]
): WorkspaceSnapshot {
  return {
    settings: buildSettings(spec),
    speciesProfiles: [buildSpeciesProfile(spec)],
    animals: [...animals],
    animalPhotos: [...metadataPhotos],
    cages: [],
    breedings: [],
    tasks: [],
    careLogs: [],
    shows: [],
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
}

function buildBaseBackupJson(snapshot: WorkspaceSnapshot): {
  compact: string;
  pretty: string;
} {
  const exported = exportWorkspaceBackupJson(snapshot);
  const payload = JSON.parse(exported) as Record<string, unknown>;
  payload.exportedAtIsoUtc = FIXED_EXPORTED_AT;
  payload.exportedAtLocal = FIXED_EXPORTED_LOCAL;
  const compactBeforeNormalize = JSON.stringify(payload);

  // The app's parser fills defaults on restore, so the restored snapshot exports a little larger
  // than the raw generated snapshot. Parse the base once, put the metadata-only photos back (the
  // parser drops photos with no data URL), and export that normalized snapshot. The estimate then
  // matches what a keeper gets from a real export after restore.
  const parsed = parseWorkspaceBackupJson(
    compactBeforeNormalize,
    buildEmptyFallbackSettings()
  );
  const normalized: WorkspaceSnapshot = {
    ...parsed,
    animalPhotos: snapshot.animalPhotos ?? [],
  };
  const normalizedExported = exportWorkspaceBackupJson(normalized);
  const normalizedPayload = JSON.parse(normalizedExported) as Record<string, unknown>;
  normalizedPayload.exportedAtIsoUtc = FIXED_EXPORTED_AT;
  normalizedPayload.exportedAtLocal = FIXED_EXPORTED_LOCAL;
  return {
    compact: JSON.stringify(normalizedPayload),
    pretty: JSON.stringify(normalizedPayload, null, 2),
  };
}

function buildBandStats(
  photoPlan: readonly PhotoPlanEntry[],
  pools: Record<BandId, PoolImage[]>
): Record<BandId, BandStats> {
  const stats = {} as Record<BandId, BandStats>;
  const totalPhotos = photoPlan.length;
  for (const band of IMAGE_BANDS) {
    const entries = photoPlan.filter((entry) => entry.band === band.id);
    const uniqueImages = pools[band.id];
    const uniqueSizes = uniqueImages.map((image) => image.byteLength);
    const photoDecodedBytes = sum(entries.map((entry) => entry.decodedBytes));
    const photoDataUrlBytes = sum(entries.map((entry) => entry.dataUrlChars));
    const photoThumbnailDataUrlBytes = sum(
      entries.map((entry) => entry.thumbnailDataUrlChars)
    );
    stats[band.id] = {
      label: band.label,
      pixelSize: `${band.width}x${band.height}`,
      width: band.width,
      height: band.height,
      thumbnailPixelSize: `${band.thumbnailWidth}x${band.thumbnailHeight}`,
      thumbnailWidth: band.thumbnailWidth,
      thumbnailHeight: band.thumbnailHeight,
      uniqueImageFiles: uniqueImages.length,
      uniqueImageBytes: sum(uniqueSizes),
      uniqueImageBytesMin: Math.min(...uniqueSizes),
      uniqueImageBytesMax: Math.max(...uniqueSizes),
      uniqueImageBytesAvg: Math.round(sum(uniqueSizes) / uniqueSizes.length),
      uniqueThumbnailBytes: sum(uniqueImages.map((image) => image.thumbnailByteLength)),
      photoCount: entries.length,
      photoSharePercent:
        totalPhotos > 0 ? Math.round((entries.length / totalPhotos) * 1000) / 10 : 0,
      photoDecodedBytes,
      photoDataUrlBytes,
      photoThumbnailDataUrlBytes,
      photoTotalDataUrlBytes: photoDataUrlBytes + photoThumbnailDataUrlBytes,
    };
  }
  return stats;
}

function buildZipFile(input: {
  spec: TierSpec;
  baseCompactJson: string;
  manifestPhotos: readonly Record<string, unknown>[];
  pools: Record<BandId, PoolImage[]>;
  photoCount: number;
}): {
  bytes: Buffer;
  entryCount: number;
  uncompressedBytes: number;
} {
  const zipFiles: Zippable = {};
  const backupBytes = Buffer.from(input.baseCompactJson, 'utf8');
  zipFiles['pedigree-backup.json'] = [
    backupBytes,
    { level: 6, mtime: FIXED_ZIP_MTIME },
  ];

  const manifestPayload = {
    format: 'pedigree-photos-archive-v1',
    package: 'Pedigree',
    exportedAtIsoUtc: FIXED_EXPORTED_AT,
    filterSpecies: null,
    photoCount: input.photoCount,
    photos: input.manifestPhotos,
  };
  const manifestBytes = Buffer.from(JSON.stringify(manifestPayload), 'utf8');
  zipFiles['photos/manifest.json'] = [
    manifestBytes,
    { level: 6, mtime: FIXED_ZIP_MTIME },
  ];

  for (const band of IMAGE_BANDS) {
    for (const image of input.pools[band.id]) {
      zipFiles[image.archivePath] = [image.bytes, { level: 0, mtime: FIXED_ZIP_MTIME }];
    }
  }

  const readme = [
    `Tier ${input.spec.tier} sample set - ${input.spec.animalCount.toLocaleString('en-US')} animals`,
    `Generated by scripts/generate-tier-sample-sets.ts with fixed seed ${input.spec.seed}.`,
    'This archive stores a shared pool of deterministic PNG images.',
    'Each photo record in photos/manifest.json points to one pool image.',
    'On restore, the app expands each photo record to its own data URL, so the restored workspace carries the full per-photo bytes.',
    'No real keeper data is used.',
  ].join('\n');
  zipFiles['README.txt'] = [Buffer.from(readme, 'utf8'), { level: 6, mtime: FIXED_ZIP_MTIME }];

  const zipBytes = zipSync(zipFiles);
  const bytes = Buffer.from(zipBytes);
  const uncompressedBytes = Object.values(zipFiles).reduce((total, entry) => {
    const data = Array.isArray(entry) ? entry[0] : entry;
    return total + (data instanceof Uint8Array ? data.byteLength : 0);
  }, 0);
  return {
    bytes,
    entryCount: Object.keys(zipFiles).length,
    uncompressedBytes,
  };
}

function buildSetManifest(
  spec: TierSpec,
  animalSet: AnimalSet,
  photoPlan: readonly PhotoPlanEntry[],
  pools: Record<BandId, PoolImage[]>,
  baseCompactJson: string,
  basePrettyJson: string
): { manifest: SetManifest; zipBytes: Buffer; manifestPhotos: Record<string, unknown>[] } {
  const animalById = new Map(animalSet.animals.map((animal) => [animal.id, animal]));
  const baseCompactBytes = Buffer.byteLength(baseCompactJson, 'utf8');
  const basePrettyBytes = Buffer.byteLength(basePrettyJson, 'utf8');

  // Group manifest entries by pool image so the repeated thumbnail data URL sits next to itself
  // and the ZIP deflate window can collapse it. The parser restores each photo by its own id,
  // animalId and sortOrder, so manifest order does not change the restored workspace.
  const manifestPlan = [...photoPlan].sort((left, right) => {
    const bandOrder = left.band.localeCompare(right.band);
    if (bandOrder !== 0) return bandOrder;
    if (left.poolIndex !== right.poolIndex) return left.poolIndex - right.poolIndex;
    return left.id.localeCompare(right.id);
  });
  const manifestPhotos = manifestPlan.map((entry) => {
    const image = pools[entry.band][entry.poolIndex];
    const animal = animalById.get(entry.animalId);
    return {
      id: entry.id,
      species: 'Rabbit',
      animalId: entry.animalId,
      animalName: animal?.name ?? '',
      animalTattoo: animal?.tattoo ?? '',
      isPrimary: entry.isPrimary,
      sortOrder: entry.sortOrder,
      caption: entry.caption,
      originalFileName: entry.originalFileName,
      mimeType: 'image/png',
      width: entry.width,
      height: entry.height,
      originalBytes: entry.decodedBytes,
      storedBytes: entry.decodedBytes,
      archivePath: image.archivePath,
      thumbnailDataUrl: image.thumbnailDataUrl,
      createdAt: entry.createdAt,
      updatedAt: entry.updatedAt,
    };
  });

  const zip = buildZipFile({
    spec,
    baseCompactJson,
    manifestPhotos,
    pools,
    photoCount: photoPlan.length,
  });

  const photoDataUrlBytes = sum(photoPlan.map((entry) => entry.dataUrlChars));
  const photoThumbnailDataUrlBytes = sum(
    photoPlan.map((entry) => entry.thumbnailDataUrlChars)
  );
  const photoDecodedBytes = sum(photoPlan.map((entry) => entry.decodedBytes));
  const photoCount = photoPlan.length;
  const animalCount = animalSet.animals.length;
  const photoAnimalCount = Math.round(animalCount * 0.25);
  const photoCountPerPhotoAnimal = Math.round((photoCount / photoAnimalCount) * 100) / 100;

  const estimatedBackupCompactJsonBytes =
    baseCompactBytes + photoDataUrlBytes + photoThumbnailDataUrlBytes;
  const estimatedBackupJsonBytes =
    basePrettyBytes + photoDataUrlBytes + photoThumbnailDataUrlBytes;
  const estimatedStorageBytes =
    512 +
    480 +
    animalCount * 650 +
    photoCount * 220 +
    photoDataUrlBytes +
    photoThumbnailDataUrlBytes;
  const thumbnailEstimatedBytes = sum(
    photoPlan.map((entry) => Math.round(entry.thumbnailDataUrlChars * 0.73))
  );
  const estimatedCollectionFootprintBytes =
    animalCount * 650 +
    (photoCount * 220 + photoDecodedBytes + thumbnailEstimatedBytes) +
    640;

  const bandStats = buildBandStats(photoPlan, pools);
  const uniqueImageFileCount = IMAGE_BANDS.reduce(
    (total, band) => total + pools[band.id].length,
    0
  );
  const deepPedigreeCount = animalSet.animals.filter(
    (animal) => (animalSet.depthById.get(animal.id) ?? 0) >= 8
  ).length;
  const fourGenerationCount = animalSet.animals.filter(
    (animal) => (animalSet.depthById.get(animal.id) ?? 0) === 4
  ).length;

  const manifest: SetManifest = {
    id: spec.id,
    tier: spec.tier,
    tierLabel: spec.tierLabel,
    tierTitle: spec.tierTitle,
    recordLimitWording: spec.recordLimitWording,
    animalCount,
    photoAnimalCount,
    photoAnimalPercent:
      animalCount > 0 ? Math.round((photoAnimalCount / animalCount) * 1000) / 10 : 0,
    photoCount,
    photoCountPerPhotoAnimal,
    uniqueImageFileCount,
    pedigreeDepthMix: animalSet.depthMix,
    deepPedigreeCount,
    fourGenerationCount,
    imageBands: bandStats,
    estimatedBackupJsonBytes,
    estimatedBackupCompactJsonBytes,
    estimatedStorageBytes,
    estimatedCollectionFootprintBytes,
    file: {
      name: spec.fileName,
      bytes: zip.bytes.byteLength,
      sha256: createHash('sha256').update(zip.bytes).digest('hex'),
      format: 'zip',
      zipEntries: zip.entryCount,
      zipUncompressedBytes: zip.uncompressedBytes,
    },
  };

  return { manifest, zipBytes: zip.bytes, manifestPhotos };
}

function buildManifest(
  setManifests: readonly SetManifest[],
  pools: Record<BandId, PoolImage[]>
): TierSampleManifest {
  const imageBands = {} as TierSampleManifest['imageBands'];
  for (const band of IMAGE_BANDS) {
    const images = pools[band.id];
    const sizes = images.map((image) => image.byteLength);
    imageBands[band.id] = {
      label: band.label,
      pixelSize: `${band.width}x${band.height}`,
      width: band.width,
      height: band.height,
      thumbnailPixelSize: `${band.thumbnailWidth}x${band.thumbnailHeight}`,
      thumbnailWidth: band.thumbnailWidth,
      thumbnailHeight: band.thumbnailHeight,
      uniqueImageFiles: images.length,
      uniqueImageBytes: sum(sizes),
      uniqueImageBytesMin: Math.min(...sizes),
      uniqueImageBytesMax: Math.max(...sizes),
      uniqueImageBytesAvg: Math.round(sum(sizes) / sizes.length),
      uniqueThumbnailBytes: sum(images.map((image) => image.thumbnailByteLength)),
    };
  }

  return {
    format: 'pedigree-tier-sample-sets-v1',
    generatedBy: 'scripts/generate-tier-sample-sets.ts',
    generatedAtIsoUtc: FIXED_EXPORTED_AT,
    referenceDate: FIXED_REFERENCE_DATE,
    globalSeed: GLOBAL_SEED,
    tierLimitsSource: 'src/domain/deviceCapability.ts',
    imageBands,
    sets: setManifests,
    notes: [
      'Every animal, name, tattoo, pedigree link and image is invented. No real keeper data is used.',
      'Each .zip stores a shared pool of deterministic PNG images; each photo record points to one pool image. On restore, the app expands each photo record to its own data URL, so the restored workspace carries the full per-photo bytes.',
      'estimatedBackupJsonBytes is the pretty-printed full JSON backup with embedded images, matching exportWorkspaceBackupJson formatting. estimatedBackupCompactJsonBytes is the compact JSON equivalent.',
      'estimatedStorageBytes mirrors estimateSnapshotByteSize in src/storage/storageProtection.ts. estimatedCollectionFootprintBytes mirrors computeSnapshotCollectionFootprint in src/domain/developmentGuardrails.ts.',
      'The 10,000 and 25,000 sets have full JSON backups above the app 150 MB JSON import limit; use the .zip files.',
      'No app estimate, ceiling, gate or budget was changed.',
    ],
  };
}

function buildStagingReadme(manifest: TierSampleManifest): string {
  const lines: string[] = [];
  lines.push('# Tier sample sets for storage estimates');
  lines.push('');
  lines.push(
    'Invented sample herds for test-driving the app storage estimates on a device in each tier bracket. No real keeper data is used.'
  );
  lines.push('');
  lines.push('## Files');
  lines.push('');
  lines.push('| File | Tier | Animals | Animals with images | Photos | ZIP size | SHA-256 |');
  lines.push('| --- | --- | ---: | ---: | ---: | ---: | --- |');
  for (const set of manifest.sets) {
    lines.push(
      `| \`${set.file.name}\` | ${set.tierLabel} | ${set.animalCount.toLocaleString('en-US')} | ${set.photoAnimalCount.toLocaleString('en-US')} (${set.photoAnimalPercent}%) | ${set.photoCount.toLocaleString('en-US')} | ${set.file.bytes.toLocaleString('en-US')} B (${formatBytes(set.file.bytes)}) | \`${set.file.sha256}\` |`
    );
  }
  lines.push('');
  lines.push('## Image bands');
  lines.push('');
  lines.push(
    'Each archive stores a small shared pool of deterministic PNG images. Each photo record in `photos/manifest.json` points to one pool image. On restore, the app expands each photo record to its own data URL, so the restored workspace carries the full per-photo bytes.'
  );
  lines.push('');
  lines.push(
    '| Band | Full image | Thumbnail | Unique files | Unique image bytes | Photo records | Decoded bytes across photos | Data URL bytes across photos | Thumbnail data URL bytes across photos |'
  );
  lines.push('| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |');
  for (const band of IMAGE_BANDS) {
    const info = manifest.imageBands[band.id];
    const photoCount = manifest.sets.reduce(
      (total, set) => total + set.imageBands[band.id].photoCount,
      0
    );
    const photoDecoded = manifest.sets.reduce(
      (total, set) => total + set.imageBands[band.id].photoDecodedBytes,
      0
    );
    const photoDataUrl = manifest.sets.reduce(
      (total, set) => total + set.imageBands[band.id].photoDataUrlBytes,
      0
    );
    const photoThumb = manifest.sets.reduce(
      (total, set) => total + set.imageBands[band.id].photoThumbnailDataUrlBytes,
      0
    );
    lines.push(
      `| ${info.label} | ${info.pixelSize} px | ${info.thumbnailPixelSize} px | ${info.uniqueImageFiles} | ${info.uniqueImageBytes.toLocaleString('en-US')} B (${formatBytes(info.uniqueImageBytes)}) | ${photoCount.toLocaleString('en-US')} | ${photoDecoded.toLocaleString('en-US')} B (${formatBytes(photoDecoded)}) | ${photoDataUrl.toLocaleString('en-US')} B (${formatBytes(photoDataUrl)}) | ${photoThumb.toLocaleString('en-US')} B (${formatBytes(photoThumb)}) |`
    );
  }
  lines.push('');
  lines.push('Per-band unique image byte range:');
  lines.push('');
  for (const band of IMAGE_BANDS) {
    const info = manifest.imageBands[band.id];
    lines.push(
      `- **${info.label}** (${info.pixelSize} px, thumbnail ${info.thumbnailPixelSize} px): ${info.uniqueImageFiles} unique PNGs, ${info.uniqueImageBytesMin.toLocaleString('en-US')}–${info.uniqueImageBytesMax.toLocaleString('en-US')} B each (${formatKiB(info.uniqueImageBytesMin)}–${formatKiB(info.uniqueImageBytesMax)}), average ${formatKiB(info.uniqueImageBytesAvg)}.`
    );
  }
  lines.push('');
  lines.push('## Pedigree depth mix');
  lines.push('');
  lines.push(
    'Depth is the number of ancestor generations the app can follow from the animal. Depth 8 is the deepest chart the app draws; depth 4 is the four-generation group.'
  );
  lines.push('');
  lines.push('| Set | Depth 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |');
  lines.push('| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |');
  for (const set of manifest.sets) {
    const cells = [];
    for (let depth = 0; depth <= 8; depth += 1) {
      cells.push((set.pedigreeDepthMix[String(depth)] ?? 0).toLocaleString('en-US'));
    }
    lines.push(`| \`${set.file.name}\` | ${cells.join(' | ')} |`);
  }
  lines.push('');
  lines.push('## Estimated sizes');
  lines.push('');
  lines.push(
    '| Set | Estimated full JSON backup | Estimated compact JSON backup | Estimated storage (rolling snapshot estimate) | Estimated collection footprint |'
  );
  lines.push('| --- | ---: | ---: | ---: | ---: |');
  for (const set of manifest.sets) {
    lines.push(
      `| \`${set.file.name}\` | ${set.estimatedBackupJsonBytes.toLocaleString('en-US')} B (${formatBytes(set.estimatedBackupJsonBytes)}) | ${set.estimatedBackupCompactJsonBytes.toLocaleString('en-US')} B (${formatBytes(set.estimatedBackupCompactJsonBytes)}) | ${set.estimatedStorageBytes.toLocaleString('en-US')} B (${formatBytes(set.estimatedStorageBytes)}) | ${set.estimatedCollectionFootprintBytes.toLocaleString('en-US')} B (${formatBytes(set.estimatedCollectionFootprintBytes)}) |`
    );
  }
  lines.push('');
  lines.push(
    'The full JSON backup estimate matches `exportWorkspaceBackupJson` pretty-print formatting with embedded image data URLs. The storage estimate mirrors `estimateSnapshotByteSize` in `src/storage/storageProtection.ts`. The collection footprint mirrors `computeSnapshotCollectionFootprint` in `src/domain/developmentGuardrails.ts`.'
  );
  lines.push('');
  lines.push('## How to load a set');
  lines.push('');
  lines.push('1. Open the app and go to **Import / Export**.');
  lines.push('2. Choose **Restore / Replace (.JSON / .ZIP)**.');
  lines.push('3. Pick one `.zip` file from this folder.');
  lines.push('4. Read the Pre-Restore Inspector and check the workspace name and counts.');
  lines.push('5. Press **Confirm & Replace Workspace Data**.');
  lines.push('');
  lines.push(
    'Use replace, not merge. Each file is a complete workspace, so merging it with another workspace would mix two different sets of ids.'
  );
  lines.push('');
  lines.push('## How to regenerate');
  lines.push('');
  lines.push(
    'From the `AskKim/A3-5` repo root, with `AskKim/staging` cloned beside it as `../staging`:'
  );
  lines.push('');
  lines.push('```bash');
  lines.push(
    'TZ=UTC npx tsx scripts/generate-tier-sample-sets.ts --out ../staging/staging/sample-data-tier-tests'
  );
  lines.push('```');
  lines.push('');
  lines.push(
    'The generator uses fixed seeds and fixed timestamps, so the same images and the same `.zip` bytes come back every run. To check without writing:'
  );
  lines.push('');
  lines.push('```bash');
  lines.push(
    'TZ=UTC npx tsx scripts/generate-tier-sample-sets.ts --out ../staging/staging/sample-data-tier-tests --check'
  );
  lines.push('```');
  lines.push('');
  lines.push(
    'The generator and the manifest live in `AskKim/A3-5`: `scripts/generate-tier-sample-sets.ts` and `docs/fixtures/tier-sample-sets/manifest.json`. The how-to page lives in `AskKim/buffy`: `fixtures/tier-sample-sets/README.md`.'
  );
  lines.push('');
  lines.push('## Notes');
  lines.push('');
  for (const note of manifest.notes) {
    lines.push(`- ${note}`);
  }
  lines.push('');
  return lines.join('\n');
}

interface GeneratedSet {
  readonly spec: TierSpec;
  readonly manifest: SetManifest;
  readonly zipBytes: Buffer;
}

function generateAll(): {
  manifest: TierSampleManifest;
  sets: GeneratedSet[];
  pools: Record<BandId, PoolImage[]>;
} {
  const pools = buildImagePool();
  const generated: GeneratedSet[] = [];
  for (const spec of TIER_SPECS) {
    const animalSet = buildAnimals(spec);
    const photoPlan = buildPhotoPlan(spec, animalSet.animals, pools);
    const metadataPhotos = photoPlan.map((entry) => buildMetadataPhoto(entry));
    const snapshot = buildSnapshot(spec, animalSet.animals, metadataPhotos);
    const base = buildBaseBackupJson(snapshot);
    const { manifest, zipBytes } = buildSetManifest(
      spec,
      animalSet,
      photoPlan,
      pools,
      base.compact,
      base.pretty
    );
    generated.push({ spec, manifest, zipBytes });
  }
  const manifest = buildManifest(
    generated.map((set) => set.manifest),
    pools
  );
  return { manifest, sets: generated, pools };
}

function parseArgs(argv: readonly string[]): {
  outDir: string;
  manifestPath: string | null;
  checkOnly: boolean;
} {
  let outDir = '';
  let manifestPath: string | null = null;
  let checkOnly = false;
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--out') {
      outDir = argv[i + 1] ?? '';
      i += 1;
    } else if (arg === '--manifest') {
      manifestPath = argv[i + 1] ?? null;
      i += 1;
    } else if (arg === '--check') {
      checkOnly = true;
    } else if (arg === '--help' || arg === '-h') {
      console.log(
        'Usage: npx tsx scripts/generate-tier-sample-sets.ts --out <dir> [--manifest <path>] [--check]'
      );
      process.exit(0);
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }
  if (!outDir) {
    throw new Error('--out <dir> is required.');
  }
  return { outDir: path.resolve(outDir), manifestPath: manifestPath ? path.resolve(manifestPath) : null, checkOnly };
}

function main(): void {
  const args = parseArgs(process.argv.slice(2));
  const { manifest, sets } = generateAll();
  const manifestJson = `${JSON.stringify(manifest, null, 2)}\n`;
  const stagingReadme = buildStagingReadme(manifest);

  if (args.checkOnly) {
    let failures = 0;
    for (const set of sets) {
      const target = path.join(args.outDir, set.spec.fileName);
      const existing = fs.existsSync(target) ? fs.readFileSync(target) : null;
      if (!existing || !existing.equals(set.zipBytes)) {
        failures += 1;
        console.error(`[generate:tier-sets] FAIL ${set.spec.fileName} is out of date.`);
      } else {
        console.log(
          `[generate:tier-sets] PASS ${set.spec.fileName} - ${set.manifest.animalCount} animals, ${set.manifest.photoCount} photos, ${set.zipBytes.byteLength} B`
        );
      }
    }
    const manifestTarget = path.join(args.outDir, 'manifest.json');
    const existingManifest = fs.existsSync(manifestTarget)
      ? fs.readFileSync(manifestTarget, 'utf8')
      : '';
    if (existingManifest !== manifestJson) {
      failures += 1;
      console.error('[generate:tier-sets] FAIL manifest.json is out of date.');
    } else {
      console.log('[generate:tier-sets] PASS manifest.json');
    }
    const readmeTarget = path.join(args.outDir, 'README.md');
    const existingReadme = fs.existsSync(readmeTarget)
      ? fs.readFileSync(readmeTarget, 'utf8')
      : '';
    if (existingReadme !== stagingReadme) {
      failures += 1;
      console.error('[generate:tier-sets] FAIL README.md is out of date.');
    } else {
      console.log('[generate:tier-sets] PASS README.md');
    }
    if (args.manifestPath) {
      const existing = fs.existsSync(args.manifestPath)
        ? fs.readFileSync(args.manifestPath, 'utf8')
        : '';
      if (existing !== manifestJson) {
        failures += 1;
        console.error(`[generate:tier-sets] FAIL ${args.manifestPath} is out of date.`);
      } else {
        console.log(`[generate:tier-sets] PASS ${args.manifestPath}`);
      }
    }
    if (failures > 0) process.exit(1);
    return;
  }

  fs.mkdirSync(args.outDir, { recursive: true });
  for (const set of sets) {
    const target = path.join(args.outDir, set.spec.fileName);
    fs.writeFileSync(target, set.zipBytes);
    console.log(
      `[generate:tier-sets] wrote ${target} - ${set.manifest.animalCount} animals, ${set.manifest.photoCount} photos, ${set.zipBytes.byteLength} B`
    );
  }
  fs.writeFileSync(path.join(args.outDir, 'manifest.json'), manifestJson, 'utf8');
  fs.writeFileSync(path.join(args.outDir, 'README.md'), stagingReadme, 'utf8');
  if (args.manifestPath) {
    fs.mkdirSync(path.dirname(args.manifestPath), { recursive: true });
    fs.writeFileSync(args.manifestPath, manifestJson, 'utf8');
    console.log(`[generate:tier-sets] wrote ${args.manifestPath}`);
  }
  console.log(`[generate:tier-sets] wrote ${path.join(args.outDir, 'README.md')}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main();
}
