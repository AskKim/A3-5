/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Fills a new workspace with example animals, so the app can be tried out safely.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Multi-Species Sample Herd & Lineage Seeder.
 *
 * CROSS-PLATFORM MIGRATION GUARDRAIL:
 * 100% pure TypeScript with zero browser DOM dependencies.
 *
 * Provides authentic 3- to 6-generation pedigree trees (with ~half of active animals having a
 * complete 6-generation pedigree backed by archived/inactive foundation ancestors), active breedings,
 * cascaded Master Task List chores, cage/pen locations, weight/leg logs, and show rosters for ALL
 * predefined species—led by an ARBA-standard New Zealand Red rabbitry.
 *
 * Each species carries three breed groups — its primary breed, a second breed and a crossbred
 * (`Breed A × Breed B`) pair — so breed views, crossbred records and a deliberately linebred animal
 * (the same ancestors appear twice) can be tested with no hand-editing. Two litter records ship per
 * species: one `Weaned` litter behind the two 95-day-old juniors, and one `Born` litter that has not
 * yet been turned into animal rows, so "add offspring from litter" can be tried on real data.
 */

import { parseGenotypeString } from './geneticsEngine';

import {
  addDaysIso,
  Animal,
  AnimalPhoto,
  WoolHarvest,
  WorkspaceSnapshot,
  WorkspaceSettings,
  WorkspaceTask,
  BreedingRecord,
  CageLocation,
  CareLog,
  countAllSpeciesRecords,
  countSpeciesNonTestingRecords,
  buildSampleSpeciesMemo,
  countSpeciesTestingRecords,
  FeedAllocation,
  FeedBatch,
  isSameSpecies,
  isSampleTestingId,
  nowIsoUtc,
  PREDEFINED_SPECIES_PRESETS,
  resolveSpeciesProfile,
  ShowEvent,
  SpeciesProfile,
  todayDateIso,
} from './models';
import { SLUG_NON_ALNUM_PATTERN } from './inputSanitization';
import { calculatePairingCoi } from './pedigreeCalculator';
import { generateCascadedTasksForBreeding } from './taskMaster';

export {
  countAllSpeciesRecords,
  countSpeciesNonTestingRecords,
  buildSampleSpeciesMemo,
  countSpeciesTestingRecords,
  isSampleTestingId,
};

interface SeedFamilySpec {
  species: string;
  breed: string;
  /** A real variety of the primary breed. */
  varietyA: string;
  /** A second real variety of the primary breed (or the only variety when the breed has one). */
  varietyB: string;
  /** A real variety of the second breed; defaults to `varietyB` for species without an ARBA list. */
  secondBreedVariety?: string;
  tagPrefix: string;
  breederName: string;
  cagePrefix: string;
  avgAdultGrams: number;
  juniorGrams: number;
  /** Age at first breeding, in days. The age ladder below is built from this, not from a guess. */
  firstBreedingDays: number;
  genoPgs?: string;
  genoPgd?: string;
  genoMgs?: string;
  genoMgd?: string;
  genoSire?: string;
  genoDam?: string;
  genoSubject?: string;
  names: {
    pgs: string; // Paternal Grandsire
    pgd: string; // Paternal Granddam
    mgs: string; // Maternal Grandsire (can match pgs on purpose in some herds or stay distinct)
    mgd: string; // Maternal Granddam
    sire: string;
    dam: string;
    juniorFemale: string;
    juniorMale: string;
  };
  shareGrandsireForLinebreeding?: boolean;
  sanctionBody: string;
  showTitle: string;
  showLocation: string;
}

/**
 * The second breed each sample herd carries beside its primary breed. Breed views, crossbred rows
 * and the second-breed pedigree line all read this; a species without a row falls back to its first
 * preset example breed that differs from the seeded primary breed.
 */
const SECOND_BREED_BY_SPECIES: Readonly<Record<string, string>> = Object.freeze({
  rabbit: 'Californian',
  goat: 'Nubian',
  sheep: 'Dorper',
  'swine-pig': 'Duroc',
  cattle: 'Highland',
  'guinea-pig': 'Teddy',
  chinchilla: 'Beige',
  ferret: 'Silver',
  alpaca: 'Suri',
  dog: 'Labrador Retriever',
  cat: 'Ragdoll',
});

const SPECIES_SEED_SPECS: SeedFamilySpec[] = [
  {
    species: 'Rabbit',
    breed: 'New Zealand',
    varietyA: 'Red',
    varietyB: 'Broken Red',
    secondBreedVariety: 'Standard', // Californian's only ARBA variety
    tagPrefix: 'NZR',
    breederName: 'Copper Creek Rabbitry',
    cagePrefix: 'Hutch R',
    avgAdultGrams: 4650, // ~10 lb 4 oz ARBA Senior New Zealand Red
    juniorGrams: 2950,
    firstBreedingDays: 150, // 5 months: a doe kindles at 6-7 months
    genoPgs: 'AA BB CC DD ee ww',
    genoPgd: 'AA Bb CC DD ee ww',
    genoMgs: 'AA BB CC DD ee ww',
    genoMgd: 'Aa BB CC Dd ee ww',
    genoSire: 'AA Bb CC DD ee ww',
    genoDam: 'Aa BB CC Dd ee ww',
    genoSubject: 'AA B_ CC D_ ee ww',
    names: {
      pgs: 'Copper Creek Red Baron',
      pgd: 'Autumn Briar Scarlet',
      mgs: 'Redwood Ridge Rusty',
      mgd: 'Cinnamon Hollow Ember',
      sire: 'Copper Creek Firestorm',
      dam: 'Copper Creek Crimson Clover',
      juniorFemale: 'Copper Creek Ruby Rose',
      juniorMale: 'Copper Creek Blaze',
    },
    shareGrandsireForLinebreeding: true, // Classic mild linebreeding on Red Baron (12.5% COI)
    sanctionBody: 'ARBA',
    showTitle: 'Pacific Northwest ARBA All-Breed Show',
    showLocation: 'County Fairgrounds Pavilion',
  },
  {
    species: 'Goat',
    breed: 'Nigerian Dwarf',
    varietyA: 'Gold & White',
    varietyB: 'Buckskin',
    tagPrefix: 'NDG',
    breederName: ' Meadowbrook Dairy Goats',
    cagePrefix: 'Pen G',
    avgAdultGrams: 34000, // ~75 lbs
    juniorGrams: 16500,
    firstBreedingDays: 210, // 7 months
    names: {
      pgs: 'Cedar Glen Orion *B',
      pgd: 'Willow Run Honeybee 2*M',
      mgs: ' Cloverleaf Atlas *B',
      mgd: 'Meadowbrook Marigold',
      sire: 'Meadowbrook Ranger *B',
      dam: 'Meadowbrook Sweet Clover 3*M',
      juniorFemale: 'Meadowbrook Buttercup',
      juniorMale: 'Meadowbrook Flint',
    },
    shareGrandsireForLinebreeding: true,
    sanctionBody: 'ADGA / AGS',
    showTitle: 'Spring Dairy Goat Classic',
    showLocation: 'Valley Livestock Arena',
  },
  {
    species: 'Sheep',
    breed: 'Katahdin',
    varietyA: 'Red & White',
    varietyB: 'Tan',
    tagPrefix: 'KAT',
    breederName: 'Rolling Hills Hair Sheep',
    cagePrefix: 'Paddock S',
    avgAdultGrams: 68000, // ~150 lbs
    juniorGrams: 31000,
    firstBreedingDays: 210, // 7 months
    names: {
      pgs: 'Oakridge Monarch',
      pgd: 'Oakridge Fern',
      mgs: 'Prairie Wind Summit',
      mgd: 'Prairie Wind Laurel',
      sire: 'Rolling Hills Granite',
      dam: 'Rolling Hills Juniper',
      juniorFemale: 'Rolling Hills Hazel',
      juniorMale: 'Rolling Hills Canyon',
    },
    shareGrandsireForLinebreeding: false,
    sanctionBody: 'County / State Fair',
    showTitle: 'Autumn Hair Sheep & Forage Expo',
    showLocation: 'Tri-County Ag Center',
  },
  {
    species: 'Swine / Pig',
    breed: 'Berkshire',
    varietyA: 'Black w/ Six White Points',
    varietyB: 'Heritage Black',
    tagPrefix: 'BRK',
    breederName: 'Heritage Oak Farm',
    cagePrefix: 'Pasture Bay P',
    avgAdultGrams: 215000, // ~474 lbs
    juniorGrams: 48000,
    firstBreedingDays: 180, // 6 months
    names: {
      pgs: 'Ironwood Duke',
      pgd: 'Ironwood Duchess',
      mgs: 'Acorn Hollow Major',
      mgd: 'Acorn Hollow Pearl',
      sire: 'Heritage Oak Blacksmith',
      dam: 'Heritage Oak Maple',
      juniorFemale: 'Heritage Oak Poppy',
      juniorMale: 'Heritage Oak Forge',
    },
    shareGrandsireForLinebreeding: false,
    sanctionBody: '4-H / FFA',
    showTitle: 'Regional Heritage Swine Showcase',
    showLocation: 'Heritage Complex',
  },
  {
    species: 'Cattle',
    breed: 'Dexter',
    varietyA: 'Red Non-Chondro',
    varietyB: 'Dun',
    tagPrefix: 'DEX',
    breederName: 'Greenbrier Homestead',
    cagePrefix: 'Pasture C',
    avgAdultGrams: 340000, // ~750 lbs Dexter
    juniorGrams: 135000,
    firstBreedingDays: 420, // 14 months: heifers are not bred before that
    names: {
      pgs: 'Kerry Glen Fergus',
      pgd: 'Kerry Glen Fiona',
      mgs: 'Highland Brook Rowan',
      mgd: 'Highland Brook Maeve',
      sire: 'Greenbrier Cormac',
      dam: 'Greenbrier Brigid',
      juniorFemale: 'Greenbrier Saoirse',
      juniorMale: 'Greenbrier Declan',
    },
    shareGrandsireForLinebreeding: true,
    sanctionBody: 'Specialty Club',
    showTitle: 'American Dexter Homestead Gathering',
    showLocation: 'State Agricultural Park',
  },
  {
    species: 'Guinea Pig',
    breed: 'Abyssinian',
    varietyA: 'Agouti',
    varietyB: 'Brindle',
    secondBreedVariety: 'Red', // Teddy's ARBA variety
    tagPrefix: 'ABY',
    breederName: 'Clover Patch Caviary',
    cagePrefix: 'Cavy Loft CV',
    avgAdultGrams: 1050, // ~2 lb 5 oz
    juniorGrams: 580,
    firstBreedingDays: 90, // 3 months
    names: {
      pgs: 'Clover Patch Nutmeg',
      pgd: 'Clover Patch Ginger',
      mgs: 'Sunbeam Bramble',
      mgd: 'Sunbeam Cinnamon',
      sire: 'Clover Patch Rosette King',
      dam: 'Clover Patch Clementine',
      juniorFemale: 'Clover Patch Pippin',
      juniorMale: 'Clover Patch Acorn',
    },
    shareGrandsireForLinebreeding: false,
    sanctionBody: 'ARBA',
    showTitle: 'Cavy Breeders Specialty Show',
    showLocation: 'Civic Expo Hall',
  },
  {
    species: 'Chinchilla',
    breed: 'Standard Chinchilla',
    varietyA: 'Standard Gray',
    varietyB: 'Violet',
    tagPrefix: 'CHN',
    breederName: 'Andes Mist Chinchillas',
    cagePrefix: 'Tower CH',
    avgAdultGrams: 680,
    juniorGrams: 410,
    firstBreedingDays: 210, // 7 months
    names: {
      pgs: 'Andes Mist Sterling',
      pgd: 'Andes Mist Cloud',
      mgs: 'Silver Peak Zephyr',
      mgd: 'Silver Peak Lavender',
      sire: 'Andes Mist Slate',
      dam: 'Andes Mist Amethyst',
      juniorFemale: 'Andes Mist Whisper',
      juniorMale: 'Andes Mist Quartz',
    },
    shareGrandsireForLinebreeding: true,
    sanctionBody: 'Specialty Club',
    showTitle: 'Empress / Mutation Chinchilla Classic',
    showLocation: 'Mountain View Hall',
  },
  {
    species: 'Ferret',
    breed: 'Domestic Ferret',
    varietyA: 'Sable',
    varietyB: 'Cinnamon',
    tagPrefix: 'FRT',
    breederName: 'Woodland Hollow Ferretry',
    cagePrefix: 'Suite F',
    avgAdultGrams: 1250,
    juniorGrams: 690,
    firstBreedingDays: 240, // 8 months
    names: {
      pgs: 'Woodland Bandit',
      pgd: 'Woodland Willow',
      mgs: 'Pine Creek Jasper',
      mgd: 'Pine Creek Nutmeg',
      sire: 'Woodland Ranger',
      dam: 'Woodland Maple',
      juniorFemale: 'Woodland Cricket',
      juniorMale: 'Woodland Scout',
    },
    shareGrandsireForLinebreeding: false,
    sanctionBody: 'Specialty Club',
    showTitle: 'Autumn Ferret Championship',
    showLocation: 'County Event Center',
  },
  {
    species: 'Alpaca',
    breed: 'Huacaya',
    varietyA: 'Medium Fawn',
    varietyB: 'Light Brown',
    tagPrefix: 'ALP',
    breederName: 'Sierra Fiber Alpacas',
    cagePrefix: 'Paddock A',
    avgAdultGrams: 64000, // ~141 lbs
    juniorGrams: 28000,
    firstBreedingDays: 640, // 21 months: an alpaca bred younger than 18 months is a cri pregnancy
    names: {
      pgs: 'Sierra Gold Inca',
      pgd: 'Sierra Gold Sierra',
      mgs: 'Altiplano Santiago',
      mgd: 'Altiplano Paloma',
      sire: 'Sierra Fiber Cusco',
      dam: 'Sierra Fiber Marisol',
      juniorFemale: 'Sierra Fiber Luna',
      juniorMale: 'Sierra Fiber Mateo',
    },
    shareGrandsireForLinebreeding: false,
    sanctionBody: 'Specialty Club',
    showTitle: 'Western Fleece & Halter Futurity',
    showLocation: 'Regional Equine & Fiber Pavilion',
  },
  {
    species: 'Dog',
    breed: 'Golden Retriever',
    varietyA: 'Medium Golden',
    varietyB: 'Dark Golden',
    tagPrefix: 'DOG',
    breederName: 'Timberline Goldens',
    cagePrefix: 'Kennel D',
    avgAdultGrams: 29500, // ~65 lbs
    juniorGrams: 11500,
    firstBreedingDays: 365, // 12 months
    names: {
      pgs: 'Timberline Cedar Ridge',
      pgd: 'Timberline Honeybell',
      mgs: 'Suncrest Maverick',
      mgd: 'Suncrest Willow',
      sire: 'Timberline Copperfield',
      dam: 'Timberline Autumn Breeze',
      juniorFemale: 'Timberline Meadow',
      juniorMale: 'Timberline Tucker',
    },
    shareGrandsireForLinebreeding: false,
    sanctionBody: 'AKC / UKC',
    showTitle: 'Pacific Northwest All-Breed Kennel Classic',
    showLocation: 'Metro Exhibition Pavilion',
  },
  {
    species: 'Cat',
    breed: 'Maine Coon',
    varietyA: 'Brown Classic Tabby',
    varietyB: 'Silver Torbie & White',
    tagPrefix: 'CAT',
    breederName: 'Whispering Pines Cattery',
    cagePrefix: 'Suite C',
    avgAdultGrams: 6400, // ~14 lbs
    juniorGrams: 2800,
    firstBreedingDays: 300, // 10 months
    names: {
      pgs: 'Whispering Pines Magnus',
      pgd: 'Whispering Pines Freya',
      mgs: 'Nordic Crown Thorin',
      mgd: 'Nordic Crown Astrid',
      sire: 'Whispering Pines Lynx',
      dam: 'Whispering Pines Aurora',
      juniorFemale: 'Whispering Pines Willow',
      juniorMale: 'Whispering Pines Jasper',
    },
    shareGrandsireForLinebreeding: false,
    sanctionBody: 'CFA / TICA',
    showTitle: 'Cascade Feline Championship',
    showLocation: 'Harborview Convention Hall',
  },
];

/**
 * Generates deterministic, human-readable IDs per species so re-seeding a species updates
 * existing sample records cleanly without creating duplicate ghosts.
 */
function seedId(speciesSlug: string, suffix: string): string {
  return `seed-${speciesSlug}-${suffix}`;
}

export {
  purgeSpeciesTestingDataPure,
  purgeSpeciesNonTestingDataPure,
  purgeAllSpeciesRecordsPure,
  purgeAllSampleDataPure,
  purgeImportedSpeciesSamplesPure,
} from './sampleDataPurge';

/**
 * The seeded photo file: a 96×128 PNG of an empty photo slot, generated once and kept inline so the
 * sample set carries a real raster with no binary committed. `SAMPLE_PHOTO_BYTES` is its exact size.
 */
const SAMPLE_PHOTO_WIDTH = 96;
const SAMPLE_PHOTO_HEIGHT = 128;
const SAMPLE_PHOTO_BYTES = 313;
const SAMPLE_PHOTO_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAGAAAACACAIAAAB7vvvtAAABAElEQVR42u3dsQmAMBBAUffHwgnE0tpRHMAireAMDiBGRSWaPPgTvCLkrrkqTKMiVQgAAQIECBCg4oDqrikqQIBSAeX9xAACBAhQXkDLHH4dIECAAAECBAgQIECAAAECBAgQIECAAAECBCheP7TbAO3SvMf0M6BDnceNAGUEdFLnWSNAgAABAgQIkH8QILOYad4+CBAgQIAAAUoEdGmSuBkgQIAAAQIECBAgQIAAAQIEyLoDECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBA5QA5wAYIECBAXwJyyhgQoDeABAgQIECAAAHKvBVacYdFh4vDTQAAAABJRU5ErkJggg==';

interface SpeciesSeedBundle {
  speciesProfile: SpeciesProfile;
  animals: Animal[];
  cages: CageLocation[];
  breedings: BreedingRecord[];
  tasks: WorkspaceTask[];
  careLogs: CareLog[];
  shows: ShowEvent[];
  feedBatches: FeedBatch[];
  feedAllocations: FeedAllocation[];
  animalPhotos: AnimalPhoto[];
  woolHarvests: WoolHarvest[];
}

interface SampleAnimalParams {
  id: string;
  idx: string;
  name: string;
  sex: 'Male' | 'Female';
  status: 'Active' | 'Junior' | 'Retired';
  archived?: boolean;
  daysOld: number;
  weightGrams: number;
  variety: string;
  genoRaw?: string;
  breed?: string;
  sireId?: string;
  damId?: string;
  cage: string;
  legs: number;
  regSuffix: string;
  notes: string;
}

interface SampleAncestorParams {
  rootId: string;
  branchKey: string;
  branchCode: string;
  depth: number;
}

interface SampleAncestorDeps {
  animals: Animal[];
  animalById: Map<string, Animal>;
  makeAnimal: (params: SampleAnimalParams) => Animal;
  today: string;
  generationDays: number;
  slug: string;
  spec: SeedFamilySpec;
  herdPrefixes: string[];
  maleAncestorNames: string[];
  femaleAncestorNames: string[];
  rabbitAncestorGeno: string;
}

function attachSampleAncestors(deps: SampleAncestorDeps, params: SampleAncestorParams): void {
  const {
    animalById,
    animals,
    makeAnimal,
    today,
    generationDays,
    slug,
    spec,
    herdPrefixes,
    maleAncestorNames,
    femaleAncestorNames,
    rabbitAncestorGeno,
  } = deps;
  const root = animalById.get(params.rootId);
  if (!root || params.depth <= 0) return;

  // The root's own age, read back from its birth date, then one `generationDays` per level: an
  // ancestor can never be younger than its descendant plus a viable generation.
  const rootBirthDaysAgo = Math.round(
    (Date.parse(today) - Date.parse(root.birthDateIso)) / 86400000
  );

  let currentLevelIds: string[] = [root.id];

  for (let level = 1; level <= params.depth; level++) {
    const nextLevelIds: string[] = [];
    const levelDaysOld = rootBirthDaysAgo + level * generationDays;
    const ancNotes = `Archived pedigree ancestor (Gen +${level} from ${root.name}).`;

    for (let i = 0; i < currentLevelIds.length; i++) {
      const child = animalById.get(currentLevelIds[i]);
      if (!child) continue;
      const sireIdx = i * 2;
      const damIdx = i * 2 + 1;

      const ancSireId = seedId(slug, `anc-${params.branchKey}-l${level}-${sireIdx}`);
      const ancDamId = seedId(slug, `anc-${params.branchKey}-l${level}-${damIdx}`);
      const sireReg = `${params.branchCode}${level}${String(sireIdx + 1).padStart(2, '0')}`;
      const damReg = `${params.branchCode}${level}${String(damIdx + 1).padStart(2, '0')}`;

      const sirePrefix = herdPrefixes[(level * 3 + sireIdx) % herdPrefixes.length];
      const sireGiven = maleAncestorNames[(level * 5 + sireIdx) % maleAncestorNames.length];
      const damPrefix = herdPrefixes[(level * 3 + damIdx + 2) % herdPrefixes.length];
      const damGiven = femaleAncestorNames[(level * 5 + damIdx) % femaleAncestorNames.length];

      const ancSire = makeAnimal({
        id: ancSireId,
        idx: sireReg,
        name: `${sirePrefix} ${sireGiven} ${params.branchCode}${level}-${sireIdx + 1}`,
        sex: 'Male',
        status: 'Retired',
        archived: true,
        daysOld: levelDaysOld,
        weightGrams: spec.avgAdultGrams,
        variety: sireIdx % 4 === 0 ? spec.varietyB : spec.varietyA,
        genoRaw: rabbitAncestorGeno,
        cage: '',
        legs: level <= 2 && sireIdx === 0 ? 1 : 0,
        regSuffix: level <= 3 ? sireReg : '',
        notes: ancNotes,
      });

      const ancDam = makeAnimal({
        id: ancDamId,
        idx: damReg,
        name: `${damPrefix} ${damGiven} ${params.branchCode}${level}-${damIdx + 1}`,
        sex: 'Female',
        status: 'Retired',
        archived: true,
        daysOld: levelDaysOld - 15,
        weightGrams: Math.round(spec.avgAdultGrams * 1.02),
        variety: damIdx % 4 === 1 ? spec.varietyA : spec.varietyB,
        genoRaw: rabbitAncestorGeno,
        cage: '',
        legs: level === 1 ? 1 : 0,
        regSuffix: level <= 3 ? damReg : '',
        notes: ancNotes,
      });

      child.sireId = ancSireId;
      child.damId = ancDamId;

      animals.push(ancSire, ancDam);
      animalById.set(ancSireId, ancSire);
      animalById.set(ancDamId, ancDam);

      nextLevelIds.push(ancSireId, ancDamId);
    }

    currentLevelIds = nextLevelIds;
  }
}

/**
 * Makes a sample bundle safe to load over a workspace that already holds some of it: every seed
 * row whose id is already present is dropped, so reloading sample data can never overwrite an
 * edited sample animal (or any other edited seed row) through the newer-wins merge. A species
 * memo the keeper wrote is kept; only an empty or still-sample memo takes the sample memo.
 */
export function filterSampleBundleForReload(
  current: WorkspaceSnapshot,
  bundle: SpeciesSeedBundle
): SpeciesSeedBundle {
  const keys = Object.keys(bundle).filter((key) => key !== 'speciesProfile') as (keyof Omit<
    SpeciesSeedBundle,
    'speciesProfile'
  >)[];
  const existingProfile = current.speciesProfiles.find((sp) =>
    isSameSpecies(sp.name, bundle.speciesProfile.name)
  );
  const keeperMemo = (existingProfile?.memoText ?? '').trim();
  const keepMemo =
    keeperMemo !== '' && keeperMemo !== buildSampleSpeciesMemo(bundle.speciesProfile.name).trim();
  return {
    ...bundle,
    ...Object.fromEntries(
      keys.map((key) => {
        const present = new Set((current[key] ?? []).map((row) => row.id));
        return [key, bundle[key].filter((row) => !present.has(row.id))];
      })
    ),
    speciesProfile: keepMemo
      ? {
          ...bundle.speciesProfile,
          memoText: existingProfile?.memoText,
          memoUpdatedAt: existingProfile?.memoUpdatedAt,
        }
      : bundle.speciesProfile,
  } as SpeciesSeedBundle;
}

/**
 * Builds a complete 3-generation sample herd, cages, active breeding, cascaded Master Task List
 * chores, weight/show care logs, and upcoming show for any predefined or custom species.
 */
export function buildSampleDataForSpecies(
  speciesName: string,
  speciesProfileOverride?: SpeciesProfile,
  referenceTodayIso?: string
): SpeciesSeedBundle | null {
  const ts = nowIsoUtc();
  const today = referenceTodayIso || todayDateIso();
  const matchedSpec = SPECIES_SEED_SPECS.find((s) => isSameSpecies(s.species, speciesName));
  const matchedPreset = PREDEFINED_SPECIES_PRESETS.find((p) => isSameSpecies(p.name, speciesName));
  const speciesSlug = speciesName.trim().toLowerCase().replace(SLUG_NON_ALNUM_PATTERN, '-');
  const secondBreed =
    SECOND_BREED_BY_SPECIES[speciesSlug] ??
    matchedPreset?.exampleBreeds.find((breed) => !isSameSpecies(breed, matchedSpec?.breed ?? '')) ??
    `Heritage ${speciesName.trim()} Cross`;

  const speciesProfile: SpeciesProfile = speciesProfileOverride
    ? { ...speciesProfileOverride, updatedAt: ts }
    : matchedPreset
    ? { ...matchedPreset, createdAt: ts, updatedAt: ts }
    : resolveSpeciesProfile(speciesName, []);

  // The Memo Pad is an active screen. A short sample memo means it opens with something real to
  // read instead of a blank pad, and the text is plainly a sample note, not a claim about the herd.
  // `buildSampleSpeciesMemo` is shared with `hasNonTestingWorkspaceData`, which must not read this
  // seeded memo as the keeper's own data.
  speciesProfile.memoText = buildSampleSpeciesMemo(speciesProfile.name);
  speciesProfile.memoUpdatedAt = ts;

  const codePrefix = (speciesProfile.name.replace(/[^a-zA-Z0-9]/g, '').slice(0, 3) || 'SP').toUpperCase();
  const spec: SeedFamilySpec = matchedSpec ?? {
    species: speciesProfile.name,
    breed: speciesProfile.exampleBreeds[0] || `Heritage ${speciesProfile.name}`,
    varietyA: 'Chestnut',
    varietyB: 'Black',
    tagPrefix: codePrefix,
    breederName: 'Heritage',
    cagePrefix: `Pen ${codePrefix}`,
    avgAdultGrams: 5400,
    juniorGrams: 2200,
    firstBreedingDays: Math.max(150, Math.round((speciesProfile.gestationDays || 31) * 1.8)),
    names: {
      pgs: `Foundation ${speciesProfile.maleLabel} Atlas`,
      pgd: `Foundation ${speciesProfile.femaleLabel} Willow`,
      mgs: `Outcross ${speciesProfile.maleLabel} Rowan`,
      mgd: `Outcross ${speciesProfile.femaleLabel} Clover`,
      sire: `Herd ${speciesProfile.maleLabel} Cedar`,
      dam: `Herd ${speciesProfile.femaleLabel} Meadow`,
      juniorFemale: `Keeper ${speciesProfile.offspringLabel} Hazel`,
      juniorMale: `Prospect ${speciesProfile.offspringLabel} Birch`,
    },
    showTitle: `${speciesProfile.name} Specialty Club Show`,
    showLocation: 'County Fairgrounds',
    sanctionBody: 'Specialty Club',
    shareGrandsireForLinebreeding: false,
  };

  const secondBreedVariety = spec.secondBreedVariety ?? spec.varietyB;
  const slug = spec.species.toLowerCase().replace(SLUG_NON_ALNUM_PATTERN, '-');

  // Age ladder. Every mating in the set must be one a breeder would accept: a dam bred before her
  // first heat, or a cria calving at 70 days old, is a false record even when the dates add up.
  // The ages are derived from the species' own first-breeding age and gestation, so a 6-generation
  // alpaca pedigree is decades old while a rabbit one is a few years — which is how the two species
  // really read. `generationDays` is the least time between a parent's birth and its offspring's.
  const gestationDays = speciesProfile.gestationDays || 31;
  const generationDays = spec.firstBreedingDays + gestationDays;
  const jrDaysOld = 95; // the weaned litter behind the two juniors
  const crossLitterDaysOld = 88; // the crossbred pair's own litter
  const linebredDaysOld = 80; // the linebred prospect
  const damDaysOld = generationDays + jrDaysOld + 25;
  const crossFemaleDaysOld = generationDays + crossLitterDaysOld + 40;
  const linebredDamDaysOld = generationDays + linebredDaysOld + 40;
  const sireDaysOld = Math.max(damDaysOld, crossFemaleDaysOld + generationDays) + 20;
  const altDamDaysOld = Math.max(crossFemaleDaysOld, linebredDamDaysOld) + generationDays + 20;
  const altSireDaysOld = altDamDaysOld + 20;
  // Her own parents must have been old enough to conceive her: 60 days of margin, then a 40-day gap
  // between the pair so the sire and dam of one litter are not the same age to the day.
  const pgsDaysOld = sireDaysOld + generationDays + 60;
  const pgdDaysOld = pgsDaysOld - 40;
  const mgsDaysOld = damDaysOld + generationDays + 60;
  const mgdDaysOld = mgsDaysOld - 40;
  const altFoundationDaysOld = altSireDaysOld + generationDays + 60;

  const pgsId = seedId(slug, 'pgs');
  const pgdId = seedId(slug, 'pgd');
  const mgsId = spec.shareGrandsireForLinebreeding ? pgsId : seedId(slug, 'mgs');
  const mgdId = seedId(slug, 'mgd');
  const sireId = seedId(slug, 'sire');
  const damId = seedId(slug, 'dam');
  const jrFemaleId = seedId(slug, 'jr-female');
  const jrMaleId = seedId(slug, 'jr-male');

  const makeAnimal = (params: SampleAnimalParams): Animal => {
    const genoRaw = params.genoRaw || '';
    return {
      id: params.id,
      tattoo: `${spec.tagPrefix}-${params.idx}`,
      name: params.name.trim(),
      species: spec.species,
      breed: params.breed || spec.breed,
      variety: params.variety,
      sex: params.sex,
      status: params.status,
      archived: Boolean(params.archived),
      birthDateIso: addDaysIso(today, -params.daysOld),
      weightGrams: params.weightGrams,
      genotype: parseGenotypeString(genoRaw, spec.species),
      genotypeRaw: genoRaw,
      registrationNumber: params.regSuffix ? `REG-${spec.tagPrefix}-${params.regSuffix}` : '',
      grandChampionNumber: params.legs >= 3 ? `GC-${spec.tagPrefix}-${params.idx}` : '',
      legsCount: params.legs,
      cageLocation: params.cage,
      breederName: spec.breederName.trim(),
      ownerName: 'My Workspace',
      sireId: params.sireId || '',
      damId: params.damId || '',
      notes: params.notes,
      createdAt: ts,
      updatedAt: ts,
    };
  };

  const animals: Animal[] = [
    makeAnimal({
      id: pgsId,
      idx: '101',
      name: spec.names.pgs,
      sex: 'Male',
      status: 'Retired',
      archived: true,
      daysOld: pgsDaysOld,
      weightGrams: Math.round(spec.avgAdultGrams * 1.02),
      variety: spec.varietyA,
      genoRaw: spec.genoPgs,
      cage: `${spec.cagePrefix}-01`,
      legs: 4,
      regSuffix: '8810',
      notes: `Foundation ${speciesProfile.maleLabel.toLowerCase()} known for deep type, strong bone, and calm temperament.`,
    }),
    makeAnimal({
      id: pgdId,
      idx: '102',
      name: spec.names.pgd,
      sex: 'Female',
      status: 'Retired',
      archived: true,
      daysOld: pgdDaysOld,
      weightGrams: Math.round(spec.avgAdultGrams * 1.04),
      variety: spec.varietyA,
      genoRaw: spec.genoPgd,
      cage: `${spec.cagePrefix}-02`,
      legs: 3,
      regSuffix: '8814',
      notes: `Consistent maternal line with strong nursing instincts and even litter weights.`,
    }),
  ];

  if (!spec.shareGrandsireForLinebreeding) {
    animals.push(
      makeAnimal({
        id: mgsId,
        idx: '103',
        name: spec.names.mgs,
        sex: 'Male',
        status: 'Active',
        daysOld: mgsDaysOld,
        weightGrams: Math.round(spec.avgAdultGrams * 1.01),
        variety: spec.varietyB,
        genoRaw: spec.genoMgs,
        cage: `${spec.cagePrefix}-03`,
        legs: 2,
        regSuffix: '8902',
        notes: `Outcross maternal grandsire bringing vigor and topline balance.`,
      })
    );
  }

  animals.push(
    makeAnimal({
      id: mgdId,
      idx: '104',
      name: spec.names.mgd,
      sex: 'Female',
      status: 'Active',
      daysOld: mgdDaysOld,
      weightGrams: Math.round(spec.avgAdultGrams * 1.03),
      variety: spec.varietyB,
      genoRaw: spec.genoMgd,
      cage: `${spec.cagePrefix}-04`,
      legs: 2,
      regSuffix: '8919',
      notes: `Reliable dam line with steady growth curve.`,
    }),
    makeAnimal({
      id: sireId,
      idx: '201',
      name: spec.names.sire,
      sex: 'Male',
      status: 'Active',
      daysOld: sireDaysOld,
      weightGrams: spec.avgAdultGrams,
      variety: spec.varietyA,
      genoRaw: spec.genoSire,
      sireId: pgsId,
      damId: pgdId,
      cage: `${spec.cagePrefix}-05`,
      legs: 3,
      regSuffix: '9201',
      notes: `Primary herd ${speciesProfile.maleLabel.toLowerCase()} with rich coat and balanced shoulders.`,
    }),
    makeAnimal({
      id: damId,
      idx: '202',
      name: spec.names.dam,
      sex: 'Female',
      status: 'Active',
      daysOld: damDaysOld,
      weightGrams: Math.round(spec.avgAdultGrams * 1.05),
      variety: spec.varietyA,
      genoRaw: spec.genoDam,
      sireId: mgsId,
      damId: mgdId,
      cage: `${spec.cagePrefix}-06`,
      legs: 2,
      regSuffix: '9208',
      notes: `Attentive ${speciesProfile.femaleLabel.toLowerCase()} currently bred for upcoming ${speciesProfile.birthEventLabel.toLowerCase()}.`,
    }),
    makeAnimal({
      id: jrFemaleId,
      idx: '301',
      name: spec.names.juniorFemale,
      sex: 'Female',
      status: 'Junior',
      daysOld: 95,
      weightGrams: spec.juniorGrams,
      variety: spec.varietyA,
      genoRaw: spec.genoSubject,
      sireId: sireId,
      damId: damId,
      cage: `${spec.cagePrefix}-07`,
      legs: 1,
      regSuffix: '',
      notes: `Promising keeper ${speciesProfile.offspringLabel.toLowerCase()} retained for show string and replacement stock.`,
    }),
    makeAnimal({
      id: jrMaleId,
      idx: '302',
      name: spec.names.juniorMale,
      sex: 'Male',
      status: 'Junior',
      daysOld: 95,
      weightGrams: Math.round(spec.juniorGrams * 0.98),
      variety: spec.varietyB,
      genoRaw: spec.genoSubject,
      sireId: sireId,
      damId: damId,
      cage: `${spec.cagePrefix}-08`,
      legs: 0,
      regSuffix: '',
      notes: `Growing junior ${speciesProfile.maleLabel.toLowerCase()} prospect from previous litter.`,
    })
  );

  const cages: CageLocation[] = animals.map((a, idx) => ({
    id: seedId(slug, `cage-${idx + 1}`),
    species: spec.species,
    label: a.cageLocation,
    section: idx < 4 ? 'Foundation Row' : idx < 6 ? 'Breeding Row' : 'Grow-Out Row',
    capacity: idx >= 6 ? 2 : 1,
    notes: `Assigned to ${a.name} (${a.tattoo})`,
    createdAt: ts,
    updatedAt: ts,
  }));

  // Extend ancestral lineage with Retired/archived foundation animals so ~half of active
  // animals (jrFemale, jrMale, and sire) carry a complete 6-generation pedigree.
  const herdPrefixes = [
    'Oakridge',
    'Briarwood',
    'Suncrest',
    'Timberline',
    'Cloverdale',
    'Meadowlark',
    'Ironwood',
    'Redwood',
  ];
  const maleAncestorNames = [
    'Sovereign',
    'Cavalier',
    'Brigadier',
    'Vanguard',
    'Monarch',
    'Sterling',
    'Sentinel',
    'Marshal',
    'Ranger',
    'Noble',
    'Champion',
    'Warden',
    'Commodore',
    'Duke',
    'Major',
    'Baron',
  ];
  const femaleAncestorNames = [
    'Duchess',
    'Velvet',
    'Autumn',
    'Garnet',
    'Saffron',
    'Briar',
    'Celeste',
    'Dahlia',
    'Empress',
    'Magnolia',
    'Sorrel',
    'Camellia',
    'Heather',
    'Rosette',
    'Aurora',
    'Verbena',
  ];

  const animalById = new Map(animals.map((a) => [a.id, a]));
  const rabbitAncestorGeno = spec.genoPgs ? 'Aa Bb CC Dd ee ww' : '';

  const ancestorDeps: SampleAncestorDeps = {
    animals,
    animalById,
    makeAnimal,
    today,
    generationDays,
    slug,
    spec,
    herdPrefixes,
    maleAncestorNames,
    femaleAncestorNames,
    rabbitAncestorGeno,
  };

  attachSampleAncestors(ancestorDeps, { rootId: pgsId, branchKey: 'pgs', branchCode: 'P', depth: 5 });
  attachSampleAncestors(ancestorDeps, { rootId: pgdId, branchKey: 'pgd', branchCode: 'Q', depth: 5 });
  if (!spec.shareGrandsireForLinebreeding) {
    attachSampleAncestors(ancestorDeps, { rootId: mgsId, branchKey: 'mgs', branchCode: 'M', depth: 4 });
  }
  attachSampleAncestors(ancestorDeps, { rootId: mgdId, branchKey: 'mgd', branchCode: 'N', depth: 4 });

  // Second breed line, crossbred pair and a linebred pair. Together they give the sample herd
  // three breed groups, one animal whose pedigree repeats the same ancestors, and one animal bred
  // across two breeds — all without the owner editing a row. The second-breed foundations get five
  // generations of archived ancestors, so every added animal keeps a complete 6-generation pedigree.
  const crossBreed = `${spec.breed} × ${secondBreed}`;
  // A back-cross is not a first cross: the label keeps the pairing order in brackets, so
  // `B × (A × B)` cannot be read as the same `A × B` the crossbred doe already carries.
  const backCrossBreed = `${secondBreed} × (${spec.breed} × ${secondBreed})`;
  const crossGeno = slug === 'rabbit' ? 'Aa Bb CC Dd ee ww' : '';
  const altFoundationSireId = seedId(slug, 'alt-found-sire');
  const altFoundationDamId = seedId(slug, 'alt-found-dam');

  animals.push(
    makeAnimal({
      id: altFoundationSireId,
      idx: '401',
      name: `Foundation ${secondBreed} Atlas`,
      sex: 'Male',
      status: 'Retired',
      archived: true,
      daysOld: altFoundationDaysOld,
      weightGrams: Math.round(spec.avgAdultGrams * 1.01),
      variety: secondBreedVariety,
      cage: '',
      legs: 2,
      regSuffix: '9401',
      breed: secondBreed,
      notes: `Archived foundation sire of the ${secondBreed} line.`,
    }),
    makeAnimal({
      id: altFoundationDamId,
      idx: '402',
      name: `Foundation ${secondBreed} Willow`,
      sex: 'Female',
      status: 'Retired',
      archived: true,
      daysOld: altFoundationDaysOld - 30,
      weightGrams: Math.round(spec.avgAdultGrams * 1.02),
      variety: secondBreedVariety,
      cage: '',
      legs: 2,
      regSuffix: '9402',
      breed: secondBreed,
      notes: `Archived foundation dam of the ${secondBreed} line.`,
    })
  );
  animalById.set(altFoundationSireId, animals[animals.length - 2]);
  animalById.set(altFoundationDamId, animals[animals.length - 1]);

  attachSampleAncestors(ancestorDeps, {
    rootId: altFoundationSireId,
    branchKey: 'alt-sire',
    branchCode: 'S',
    depth: 5,
  });
  attachSampleAncestors(ancestorDeps, {
    rootId: altFoundationDamId,
    branchKey: 'alt-dam',
    branchCode: 'T',
    depth: 5,
  });

  const altSireId = seedId(slug, 'alt-sire');
  const altDamId = seedId(slug, 'alt-dam');
  const crossFemaleId = seedId(slug, 'cross-female');
  const crossMaleId = seedId(slug, 'cross-male');
  const linebredDamId = seedId(slug, 'linebred-dam');
  const linebredProspectId = seedId(slug, 'linebred-prospect');

  animals.push(
    makeAnimal({
      id: altSireId,
      idx: '403',
      name: `${spec.breederName.trim()} Regent`,
      sex: 'Male',
      status: 'Active',
      daysOld: altSireDaysOld,
      weightGrams: spec.avgAdultGrams,
      variety: secondBreedVariety,
      cage: `${spec.cagePrefix}-09`,
      legs: 2,
      regSuffix: '9410',
      breed: secondBreed,
      sireId: altFoundationSireId,
      damId: altFoundationDamId,
      notes: `Herd sire of the ${secondBreed} line; throws strong topline and steady growth.`,
    }),
    makeAnimal({
      id: altDamId,
      idx: '404',
      name: `${spec.breederName.trim()} Tansy`,
      sex: 'Female',
      status: 'Active',
      daysOld: altDamDaysOld,
      weightGrams: Math.round(spec.avgAdultGrams * 1.03),
      variety: secondBreedVariety,
      cage: `${spec.cagePrefix}-10`,
      legs: 1,
      regSuffix: '9411',
      breed: secondBreed,
      sireId: altFoundationSireId,
      damId: altFoundationDamId,
      notes: `Herd dam of the ${secondBreed} line and full sister to ${spec.breederName.trim()} Regent.`,
    }),
    makeAnimal({
      id: crossFemaleId,
      idx: '405',
      name: `${spec.breederName.trim()} Ember Cross`,
      sex: 'Female',
      status: 'Active',
      daysOld: crossFemaleDaysOld,
      weightGrams: Math.round(spec.avgAdultGrams * 0.98),
      variety: spec.varietyA,
      genoRaw: crossGeno,
      cage: `${spec.cagePrefix}-11`,
      legs: 1,
      regSuffix: '9418',
      breed: crossBreed,
      sireId,
      damId: altDamId,
      notes: `First-generation cross of ${spec.breed} and ${secondBreed}; tests the crossbred breed view and its genotype record.`,
    }),
    makeAnimal({
      id: crossMaleId,
      idx: '406',
      name: `${spec.breederName.trim()} Cinder Cross`,
      sex: 'Male',
      status: 'Junior',
      daysOld: 88,
      weightGrams: Math.round(spec.juniorGrams * 1.02),
      variety: secondBreedVariety,
      genoRaw: crossGeno,
      cage: `${spec.cagePrefix}-12`,
      legs: 0,
      regSuffix: '',
      // He is a back-cross, not a first cross: his sire is pure second breed and his dam is the
      // `A × B` cross, so naming him `A × B` would overstate his first-breed share.
      breed: backCrossBreed,
      sireId: altSireId,
      damId: crossFemaleId,
      notes: `Second-generation cross (back to ${secondBreed}) grown out from the crossbred litter.`,
    }),
    makeAnimal({
      id: linebredDamId,
      idx: '407',
      name: `${spec.breederName.trim()} Ivy`,
      sex: 'Female',
      status: 'Active',
      daysOld: linebredDamDaysOld,
      weightGrams: Math.round(spec.avgAdultGrams * 0.99),
      variety: secondBreedVariety,
      cage: `${spec.cagePrefix}-13`,
      legs: 1,
      regSuffix: '9426',
      breed: secondBreed,
      sireId: altSireId,
      damId: altDamId,
      notes: `Linebred ${secondBreed} dam from a full-sibling pairing; her two grandparents repeat.`,
    }),
    makeAnimal({
      id: linebredProspectId,
      idx: '408',
      name: `${spec.breederName.trim()} Onyx`,
      sex: 'Male',
      status: 'Junior',
      daysOld: 80,
      weightGrams: Math.round(spec.juniorGrams * 0.96),
      variety: secondBreedVariety,
      genoRaw: crossGeno,
      cage: `${spec.cagePrefix}-14`,
      legs: 0,
      regSuffix: '',
      breed: secondBreed,
      sireId: altSireId,
      damId: linebredDamId,
      notes: 'Linebred prospect: his sire is also his maternal grandsire, so an ancestor appears twice.',
    })
  );

  const extraAnimalIds = [
    altSireId,
    altDamId,
    crossFemaleId,
    crossMaleId,
    linebredDamId,
    linebredProspectId,
  ];
  extraAnimalIds.forEach((id, offset) => {
    // `animalById` was built before these six were pushed, so it cannot see them: read the herd list
    // instead, or every second-breed, crossbred and linebred animal keeps a pen it never gets.
    const animal = animals.find((a) => a.id === id);
    if (!animal) return;
    cages.push({
      id: seedId(slug, `cage-extra-${offset + 1}`),
      species: spec.species,
      label: animal.cageLocation,
      section: offset < 2 ? 'Second Breed Row' : offset < 4 ? 'Crossbred Row' : 'Linebred Row',
      capacity: offset >= 4 ? 2 : 1,
      notes: `Assigned to ${animal.name} (${animal.tattoo})`,
      createdAt: ts,
      updatedAt: ts,
    });
  });

  const herdMap = new Map(animals.map((a) => [a.id, a]));
  const sire = herdMap.get(sireId);
  const dam = herdMap.get(damId);
  if (!sire || !dam) {
    throw new Error('Sample data is missing the active breeding parents.');
  }
  const projectedCoi = calculatePairingCoi(sire.id, dam.id, herdMap).coiPercent;

  // Set bred date so expected due date lands within the arriving-babies alert window
  // (e.g. 2 days from today) whenever sample data is built or restored.
  const arrivalLeadDays = Math.min(2, Math.max(0, speciesProfile.gestationDays - 1));
  const bredDaysAgo = Math.max(1, speciesProfile.gestationDays - arrivalLeadDays);
  const bredDateIso = addDaysIso(today, -bredDaysAgo);
  const expectedDueDateIso = addDaysIso(bredDateIso, speciesProfile.gestationDays);

  const activeBreeding: BreedingRecord = {
    id: seedId(slug, 'breeding-active'),
    species: spec.species,
    sireId: sire.id,
    damId: dam.id,
    sireName: sire.name,
    damName: dam.name,
    bredDateIso,
    expectedDueDateIso,
    actualBirthDateIso: '',
    projectedCoiPercent: Math.round(projectedCoi * 100) / 100,
    liveCount: 0,
    stillbornCount: 0,
    fosteredCount: 0,
    weanedCount: 0,
    offspringCreated: false,
    status: 'Bred',
    notes: `Repeat pairing of ${sire.tattoo} × ${dam.tattoo} following strong prior ${speciesProfile.offspringLabel.toLowerCase()} litter.`,
    createdAt: ts,
    updatedAt: ts,
  };

  // One finished litter behind the two 95-day-old juniors, and one Born litter with no animal rows
  // yet. The second is the row that proves "add offspring from litter" on real sample data; its
  // weigh-ins give the growth views a litter with milestones to chart.
  const completedLitterBornIso = addDaysIso(today, -95);
  const completedLitter: BreedingRecord = {
    id: seedId(slug, 'litter-completed'),
    species: spec.species,
    sireId: sire.id,
    damId: dam.id,
    sireName: sire.name,
    damName: dam.name,
    bredDateIso: addDaysIso(completedLitterBornIso, -speciesProfile.gestationDays),
    expectedDueDateIso: completedLitterBornIso,
    actualBirthDateIso: completedLitterBornIso,
    projectedCoiPercent: activeBreeding.projectedCoiPercent,
    liveCount: 6,
    stillbornCount: 0,
    fosteredCount: 0,
    weanedCount: 5,
    offspringCreated: true,
    status: 'Weaned',
    litterWeightMilestones: [
      {
        id: seedId(slug, 'litter-completed-w21'),
        ageDays: 21,
        dateIso: addDaysIso(completedLitterBornIso, 21),
        label: '21-Day Weigh-In',
        liveCount: 6,
        totalWeightGrams: Math.round(spec.juniorGrams * 0.64),
        avgWeightGrams: Math.round((spec.juniorGrams * 0.64) / 6),
        notes: 'Even litter; all six still nursing well.',
      },
    ],
    // Six live, five weaned, two keepers in the herd: the note names the other three, so the litter
    // count and the herd rows do not read as a lost record.
    notes: `Completed litter behind ${spec.names.juniorFemale} and ${spec.names.juniorMale}; one of six was lost before weaning and three weaned kits went to pet homes, so the herd holds the two keepers.`,
    createdAt: ts,
    updatedAt: ts,
  };

  const bornLitterBirthIso = addDaysIso(today, -12);
  const bornSire = herdMap.get(altSireId);
  const bornDam = herdMap.get(crossFemaleId);
  if (!bornSire || !bornDam) {
    throw new Error('Sample data is missing the born-litter parents.');
  }
  const bornLitter: BreedingRecord = {
    id: seedId(slug, 'litter-born'),
    species: spec.species,
    sireId: bornSire.id,
    damId: bornDam.id,
    sireName: bornSire.name,
    damName: bornDam.name,
    bredDateIso: addDaysIso(bornLitterBirthIso, -speciesProfile.gestationDays),
    expectedDueDateIso: bornLitterBirthIso,
    actualBirthDateIso: bornLitterBirthIso,
    projectedCoiPercent: Math.round(calculatePairingCoi(altSireId, crossFemaleId, herdMap).coiPercent * 100) / 100,
    liveCount: 5,
    stillbornCount: 1,
    fosteredCount: 1,
    weanedCount: 0,
    offspringCreated: false,
    status: 'Born',
    litterWeightMilestones: [
      {
        id: seedId(slug, 'litter-born-w7'),
        ageDays: 7,
        dateIso: addDaysIso(bornLitterBirthIso, 7),
        label: '7-Day Weigh-In',
        liveCount: 5,
        totalWeightGrams: Math.round(spec.juniorGrams * 0.15),
        avgWeightGrams: Math.round((spec.juniorGrams * 0.15) / 5),
        notes: 'Five live kits weighed together.',
      },
      {
        id: seedId(slug, 'litter-born-w10'),
        ageDays: 10,
        dateIso: addDaysIso(bornLitterBirthIso, 10),
        label: '10-Day Weigh-In',
        liveCount: 5,
        totalWeightGrams: Math.round(spec.juniorGrams * 0.3),
        avgWeightGrams: Math.round((spec.juniorGrams * 0.3) / 5),
        notes: 'Eyes open; kits starting to sample feed.',
      },
    ],
    notes:
      'Born litter with no animal rows yet — one live kit was fostered onto a co-op dam. Open it and use Add kits to herd to test that flow.',
    createdAt: ts,
    updatedAt: ts,
  };

  const cascadedTasks = generateCascadedTasksForBreeding(activeBreeding, speciesProfile).map(
    (task, idx) => ({
      ...task,
      id: seedId(slug, `task-${idx + 1}`),
      completed: task.dueDateIso < today,
    })
  );

  const overdueTask: WorkspaceTask = {
    id: seedId(slug, 'task-overdue'),
    species: spec.species,
    title: `Pre-${speciesProfile.birthEventLabel} Health & Bedding Check: ${dam.name}`,
    category: 'Health',
    priority: 'High',
    dueDateIso: addDaysIso(today, -2),
    linkedAnimalId: dam.id,
    linkedAnimalName: dam.name,
    linkedBreedingId: activeBreeding.id,
    completed: false,
    createdAt: ts,
    updatedAt: ts,
  };

  const tasks: WorkspaceTask[] = [overdueTask, ...cascadedTasks];

  const careLogs: CareLog[] = [
    {
      id: seedId(slug, 'care-1'),
      species: spec.species,
      animalId: jrFemaleId,
      // Six weeks (42 days) after a birth 95 days ago: the title and the date agree.
      dateIso: addDaysIso(today, -53),
      type: 'Weight Check',
      title: '6-Week Weaning Weight',
      weightGrams: Math.round(spec.juniorGrams * 0.62),
      showLegEarned: false,
      notes: 'Clean transition onto grower ration.',
      createdAt: ts,
      updatedAt: ts,
    },
    {
      id: seedId(slug, 'care-2'),
      species: spec.species,
      animalId: jrFemaleId,
      // Ten weeks (70 days) old.
      dateIso: addDaysIso(today, -25),
      type: 'Weight Check',
      title: '10-Week Growth Check',
      weightGrams: Math.round(spec.juniorGrams * 0.84),
      showLegEarned: false,
      notes: 'Steady topline and rich coat development.',
      createdAt: ts,
      updatedAt: ts,
    },
    {
      id: seedId(slug, 'care-3'),
      species: spec.species,
      animalId: jrFemaleId,
      dateIso: addDaysIso(today, -3),
      type: 'Weight Check',
      title: 'Current Cage-Side Weight',
      weightGrams: spec.juniorGrams,
      showLegEarned: true,
      notes: 'Earned Best Junior Variety leg at club table show.',
      createdAt: ts,
      updatedAt: ts,
    },
    {
      id: seedId(slug, 'care-4'),
      species: spec.species,
      animalId: crossFemaleId,
      dateIso: addDaysIso(today, -14),
      type: 'Weight Check',
      title: 'Crossbred Doe Weight Check',
      weightGrams: Math.round(spec.avgAdultGrams * 0.97),
      showLegEarned: false,
      notes: `First-generation ${spec.breed} × ${secondBreed} doe; growth track starts here.`,
      createdAt: ts,
      updatedAt: ts,
    },
    {
      id: seedId(slug, 'care-5'),
      species: spec.species,
      animalId: jrMaleId,
      dateIso: addDaysIso(today, -60),
      type: 'Weight Check',
      title: '5-Week Weaning Weight',
      weightGrams: Math.round(spec.juniorGrams * 0.58),
      showLegEarned: false,
      notes: 'Weaned early onto the same grower ration as his sister.',
      createdAt: ts,
      updatedAt: ts,
    },
    {
      // The breeding dam and sire carry adult weigh-ins, so their animal pages show a weight
      // history and not an empty journal. The weight equals the stored weight on the row.
      id: seedId(slug, 'care-7'),
      species: spec.species,
      animalId: damId,
      dateIso: addDaysIso(today, -7),
      type: 'Weight Check',
      title: 'Adult Weight at Rebreed Check',
      weightGrams: Math.round(spec.avgAdultGrams * 1.05),
      showLegEarned: false,
      notes: 'Condition good ahead of the due date; weight held through gestation.',
      createdAt: ts,
      updatedAt: ts,
    },
    {
      id: seedId(slug, 'care-8'),
      species: spec.species,
      animalId: sireId,
      dateIso: addDaysIso(today, -19),
      type: 'Weight Check',
      title: 'Pre-Show Weight Check',
      weightGrams: spec.avgAdultGrams,
      showLegEarned: false,
      notes: 'Weighed before the last show of the season.',
      createdAt: ts,
      updatedAt: ts,
    },
    {
      id: seedId(slug, 'care-6'),
      species: spec.species,
      animalId: jrMaleId,
      dateIso: addDaysIso(today, -8),
      type: 'Weight Check',
      title: 'Current Cage-Side Weight',
      weightGrams: Math.round(spec.juniorGrams * 0.98),
      showLegEarned: false,
      notes: 'Holding steady and a hair behind his sister; a second growth line for the chart.',
      createdAt: ts,
      updatedAt: ts,
    },
  ];

  // Two shows, because one row cannot be both an entered show and a judged one. The past show
  // carries results against its own date (the legs the herd holds), and the upcoming show carries
  // entries with no placements yet. The judge is named after the sanctioning body, not ARBA for
  // every species.
  const shows: ShowEvent[] = [
    {
      id: seedId(slug, 'show-results'),
      species: spec.species,
      name: spec.showTitle,
      location: spec.showLocation,
      sanctioningBody: spec.sanctionBody,
      eventDateIso: addDaysIso(today, -21),
      entryDeadlineIso: addDaysIso(today, -35),
      enteredAnimalIds: [sireId, crossFemaleId],
      results: [
        {
          animalId: sireId,
          classPlacement: '1st',
          awards: ['BOB', 'BOV'],
          judgeName: `Sample ${spec.sanctionBody} Judge`,
          judgeNotes: 'Best of breed on type and shoulder.',
          legsEarned: 1,
          eLegAttachments: [],
        },
        {
          animalId: crossFemaleId,
          classPlacement: '2nd',
          awards: ['BOSV'],
          judgeName: `Sample ${spec.sanctionBody} Judge`,
          judgeNotes: 'Best opposite variety on coat and topline.',
          legsEarned: 1,
          eLegAttachments: [],
        },
      ],
      notes: 'Ribbons and the judge\'s sheet are filed in the show binder.',
      createdAt: ts,
      updatedAt: ts,
    },
    {
      id: seedId(slug, 'show-upcoming'),
      species: spec.species,
      name: spec.showTitle,
      location: spec.showLocation,
      sanctioningBody: spec.sanctionBody,
      eventDateIso: addDaysIso(today, 18),
      entryDeadlineIso: addDaysIso(today, 10),
      enteredAnimalIds: [sireId, jrFemaleId, crossFemaleId],
      results: [],
      notes: 'Entry filed; confirm tattoo legibility and travel carriers before the deadline.',
      createdAt: ts,
      updatedAt: ts,
    },
  ];

  const feedBatchId = seedId(slug, 'feed-1');
  const feedBatches: FeedBatch[] = [
    {
      id: feedBatchId,
      species: spec.species,
      brand: 'Purina Animal Nutrition',
      productName: `${spec.species} Complete Ration 16%`,
      lotNumber: `4291A-${codePrefix}01`,
      millCode: 'PLT-429',
      manufactureDateIso: addDaysIso(today, -18),
      purchaseDateIso: addDaysIso(today, -10),
      bagCount: 4,
      bagWeightValue: 50,
      bagWeightUnit: 'lbs',
      totalQuantity: 200,
      remainingQuantity: 150,
      lowStockThreshold: 50,
      totalCostCents: 9200,
      supplierName: 'Valley Farm & Feed Co-op',
      proteinPercent: 16,
      notes: 'Stored in airtight galvanized feed bin; sewn tag lot recorded.',
      createdAt: ts,
      updatedAt: ts,
    },
  ];

  const damCageRow = cages.find((c) => c.label === dam.cageLocation);
  const feedAllocations: FeedAllocation[] = [
    {
      id: seedId(slug, 'feed-alloc-1'),
      species: spec.species,
      feedBatchId,
      // The dam's pen, not the first pen in the list: the note names breeding stock, so the batch
      // must go where the breeding dam actually lives.
      targetType: 'cage',
      targetId: damCageRow?.id || cages[0]?.id || '',
      targetLabel: damCageRow?.label || `${spec.cagePrefix}-1`,
      dateIso: addDaysIso(today, -2),
      quantity: 50,
      unit: 'lbs',
      notes: 'Opened fresh bag for the breeding pen hopper.',
      createdAt: ts,
      updatedAt: ts,
    },
  ];

  // One photo per species, on the retained junior female, so the animal gallery, herd cards and
  // the pedigree photo slot all have a picture to render. The file is a 96×128 PNG held inline as
  // a data URL: no binary ships in the repo, and archive export still finds a real raster to write.
  const animalPhotos: AnimalPhoto[] = [
    {
      id: seedId(slug, 'photo-1'),
      species: spec.species,
      animalId: jrFemaleId,
      isPrimary: true,
      sortOrder: 0,
      caption: `${spec.names.juniorFemale} — sample photo (placeholder image)`,
      originalFileName: `${slug}-sample-photo.png`,
      mimeType: 'image/png',
      width: SAMPLE_PHOTO_WIDTH,
      height: SAMPLE_PHOTO_HEIGHT,
      originalBytes: SAMPLE_PHOTO_BYTES,
      storedBytes: SAMPLE_PHOTO_BYTES,
      thumbnailDataUrl: SAMPLE_PHOTO_DATA_URL,
      dataUrl: SAMPLE_PHOTO_DATA_URL,
      createdAt: ts,
      updatedAt: ts,
    },
  ];

  // A clipped fleece on the herd dam for the one fiber species, dated inside the 90-day cycle so
  // the interval and prime/grade yield read as a real second clip of the season.
  const woolHarvests: WoolHarvest[] =
    slug === 'alpaca'
      ? [
          {
            id: seedId(slug, 'wool-1'),
            species: spec.species,
            animalId: damId,
            harvestDateIso: addDaysIso(today, -30),
            shearingIntervalDays: 90,
            primeWeightGrams: 1420,
            gradeWeightGrams: 310,
            harvestMethod: 'Shear',
            stapleLengthMm: 96,
            notes: 'Second 90-day clip of the season; blanket and skirt weighed separately.',
            createdAt: ts,
            updatedAt: ts,
          },
        ]
      : [];

  return {
    speciesProfile,
    animals,
    cages,
    breedings: [activeBreeding, completedLitter, bornLitter],
    tasks,
    careLogs,
    shows,
    feedBatches,
    feedAllocations,
    animalPhotos,
    woolHarvests,
  };
}

/**
 * Builds a complete initial `WorkspaceSnapshot` seeded with ALL predefined species
 * so every species tab has rich, strictly isolated 3-generation test data out of the box.
 */
export function buildFullPredefinedSampleSnapshot(
  existingSettings?: Partial<WorkspaceSettings>,
  referenceTodayIso?: string,
  options?: { includeFeed?: boolean }
): WorkspaceSnapshot {
  const ts = nowIsoUtc();
  const settings: WorkspaceSettings = {
    id: 'workspace_settings',
    workspaceName: existingSettings?.workspaceName || 'Copper Creek',
    breederName: existingSettings?.breederName || '',
    preferredUnit: existingSettings?.preferredUnit || 'lbs_oz',
    defaultSpecies: existingSettings?.defaultSpecies || 'Rabbit',
    pinnedLandingSpecies: existingSettings?.pinnedLandingSpecies ?? '',
    defaultGenerations: existingSettings?.defaultGenerations || 3,
    pedigreePreviewGenerations: existingSettings?.pedigreePreviewGenerations,
    themeMode: existingSettings?.themeMode || 'dark',
    customColors: existingSettings?.customColors,
    imageOptimizationPreset: existingSettings?.imageOptimizationPreset || 'balanced',
    showHomeSummaryGrid: existingSettings?.showHomeSummaryGrid ?? true,
    workspaceNameOnboarded: existingSettings?.workspaceNameOnboarded ?? false,
    ignoredTaskIds: existingSettings?.ignoredTaskIds ?? [],
    dismissedTaskGroupKeys: existingSettings?.dismissedTaskGroupKeys ?? {},
    dismissedMemoAlertSignatures: existingSettings?.dismissedMemoAlertSignatures ?? {},
    allSpeciesMemoText: existingSettings?.allSpeciesMemoText ?? '',
    allSpeciesMemoUpdatedAt: existingSettings?.allSpeciesMemoUpdatedAt,
    includePhotoOnPedigree: existingSettings?.includePhotoOnPedigree ?? false,
    feedTagPurgeWindowDays: existingSettings?.feedTagPurgeWindowDays ?? 60,
    enableJudgeNotebook: existingSettings?.enableJudgeNotebook ?? false,
    updatedAt: ts,
  };

  const speciesProfiles: SpeciesProfile[] = [];
  const animals: Animal[] = [];
  const cages: CageLocation[] = [];
  const breedings: BreedingRecord[] = [];
  const tasks: WorkspaceTask[] = [];
  const careLogs: CareLog[] = [];
  const shows: ShowEvent[] = [];
  const feedBatches: FeedBatch[] = [];
  const feedAllocations: FeedAllocation[] = [];
  const animalPhotos: AnimalPhoto[] = [];
  const woolHarvests: WoolHarvest[] = [];

  PREDEFINED_SPECIES_PRESETS.forEach((preset, idx) => {
    const bundle = buildSampleDataForSpecies(preset.name, undefined, referenceTodayIso);
    if (bundle) {
      speciesProfiles.push({ ...bundle.speciesProfile, sortOrder: idx });
      animals.push(...bundle.animals);
      cages.push(...bundle.cages);
      breedings.push(...bundle.breedings);
      tasks.push(...bundle.tasks);
      careLogs.push(...bundle.careLogs);
      shows.push(...bundle.shows);
      animalPhotos.push(...bundle.animalPhotos);
      woolHarvests.push(...bundle.woolHarvests);
      // Feed records follow the module switch: the caller passes `includeFeed` from
      // `isAppRouteEnabled('feed')`, so a hidden feed screen never gets rows Home counts but nobody
      // can open. The domain layer does not read the module registry itself.
      if (options?.includeFeed) {
        feedBatches.push(...bundle.feedBatches);
        feedAllocations.push(...bundle.feedAllocations);
      }
    }
  });

  return {
    settings,
    speciesProfiles,
    animals,
    animalPhotos,
    cages,
    breedings,
    tasks,
    careLogs,
    shows,
    feedBatches,
    feedAllocations,
    ledgerEntries: [],
    processingLogs: [],
    youthProjectBooks: [],
    clientContacts: [],
    waitlistEntries: [],
    animalReservations: [],
    woolHarvests,
    mileageLogs: [],
    journalEntries: [],
    judgeClubs: [],
    judgeAssignments: [],
    judgeExpenses: [],
  };
}
