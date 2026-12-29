/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Names the sample species, breeds, varieties, animal names and fixed seed IDs used to build the example herds.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Sample herd seed specifications: species, breeds, varieties, names and deterministic seed IDs.
 */

export interface SeedFamilySpec {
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
export const SECOND_BREED_BY_SPECIES: Readonly<Record<string, string>> = Object.freeze({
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

export const SPECIES_SEED_SPECS: SeedFamilySpec[] = [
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
export function seedId(speciesSlug: string, suffix: string): string {
  return `seed-${speciesSlug}-${suffix}`;
}
