/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Species coat-colour locus tables, phenotype classifiers, and variety presets.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Genetics engine step 1: species-scoped locus specs and variety presets.
 */

import { Animal, BiologicalSex } from '../models';
import { getSpeciesPack } from '../models/speciesPack.interface';

/** How a locus is inherited. */
export type InheritanceMode = 'autosomal' | 'x_linked' | 'incomplete_dominant' | 'codominant';

/** One coat-colour locus and the alleles it accepts. */
export interface LocusDefinition {
  locus: string;
  name: string;
  alleles: string[]; // Ordered from most dominant to most recessive
  inheritanceMode?: InheritanceMode;
  description: string;
}

/** One selectable option inside a variety preset. */
export interface VarietyPresetOption {
  locus: string;
  suggestedAlleles: string;
  label: string;
  explanation: string;
}

/** A named variety preset with its allele pattern. */
export interface VarietyPresetDefinition {
  variety: string;
  conservativeGenotype: string;
  optionalConfirmations?: VarietyPresetOption[];
  note?: string;
}

/** Genetic warning raised for a pairing. */
export interface LocusOutcomeEntry {
  genotype: string;
  probabilityPercent: number;
  hasUnknownCarrier: boolean;
  displayLabel?: string;
}

export interface LocusPunnettOutcome {
  locus: string;
  locusName: string;
  inheritanceMode?: InheritanceMode;
  sirePair: string;
  damPair: string;
  outcomes: LocusOutcomeEntry[];
  sexSplitOutcomes?: {
    male: LocusOutcomeEntry[];
    female: LocusOutcomeEntry[];
  };
  uncertaintyNote?: string;
}

export interface BreedingGeneticAlert {
  severity: 'danger' | 'warning' | 'info';
  title: string;
  detail: string;
  locus?: string;
}

/** Genetics configuration for one species. */
export interface SpeciesGeneticsSpec {
  speciesKey: string;
  displayName: string;
  aliases: string[];
  loci: LocusDefinition[];
  corePhenotypeLoci: string[];
  varietyPresets: VarietyPresetDefinition[];
  supportsRufusIntensity?: boolean;
  classifyPhenotype: (loci: Record<string, string>, sex?: BiologicalSex) => string;
  evaluatePairingAlerts?: (
    breakdownsByLocus: Map<string, LocusPunnettOutcome>,
    sire: Animal,
    dam: Animal
  ) => BreedingGeneticAlert[];
}

// ─── 1. RABBIT (ARBA Coat Color Genetics) ──────────────────────────────────────

/** ARBA rabbit coat-colour loci. */
const RABBIT_COLOR_LOCI: LocusDefinition[] = [
  {
    locus: 'A',
    name: 'Agouti',
    alleles: ['A', 'at', 'a'],
    description: 'A = Agouti/Red/Chestnut, at = Tan/Otter/Silver Marten, a = Self (Black/Blue/Chocolate)',
  },
  {
    locus: 'B',
    name: 'Black / Brown',
    alleles: ['B', 'b'],
    description: 'B = Black pigment base, b = Chocolate/Brown pigment base',
  },
  {
    locus: 'C',
    name: 'Color / Fullness',
    alleles: ['C', 'chd', 'chl', 'ch', 'c'],
    description: 'C = Full color, chd = Chinchilla, chl = Sable/Seal, ch = Himalayan/Pointed, c = REW',
  },
  {
    locus: 'D',
    name: 'Dense / Dilute',
    alleles: ['D', 'd'],
    description: 'D = Dense pigment (Red/Black/Chocolate), d = Dilute (Fawn/Blue/Lilac)',
  },
  {
    locus: 'E',
    name: 'Extension',
    alleles: ['Es', 'E', 'ej', 'e'],
    description:
      'Es = Steel, E = Normal extension, ej = Harlequin/Japanese, e = Non-extension red/orange/tort',
  },
  {
    locus: 'W',
    name: 'Wide Band',
    alleles: ['W', 'w'],
    description:
      'W = Normal agouti band, w = Wide-band red belly/undercolor (ww verified separately from Rufus depth)',
  },
  {
    locus: 'En',
    name: 'English / Broken',
    alleles: ['En', 'en'],
    inheritanceMode: 'incomplete_dominant',
    description: 'Enen = Broken pattern, EnEn = Charlie (megacolon risk), enen = Solid coat',
  },
  {
    locus: 'V',
    name: 'Vienna',
    alleles: ['V', 'v'],
    description: 'VV = Non-Vienna, Vv = Vienna carrier (blue-eyed marks), vv = Blue-Eyed White (BEW)',
  },
  {
    locus: 'Du',
    name: 'Dutch',
    alleles: ['Du', 'du'],
    description: 'Du = Non-Dutch solid, du = Dutch belted markings',
  },
];

const WIDE_BAND_CONFIRM_OPTION: VarietyPresetOption = {
  locus: 'W',
  suggestedAlleles: 'ww',
  label: 'Confirm Wide-Band (ww)',
  explanation:
    'Many show Reds are Ww or WW with Rufus polygenes rather than true ww. Only check if Wide-Band (ww) is proven by pedigree or test breeding.',
};

/** Rabbit variety presets and their allele patterns. */
const RABBIT_VARIETY_PRESET_DEFS: VarietyPresetDefinition[] = [
  {
    variety: 'Red',
    conservativeGenotype: 'A_ B_ C_ D_ ee __',
    optionalConfirmations: [WIDE_BAND_CONFIRM_OPTION],
    note: 'Rufus intensity is tracked separately on the profile selector.',
  },
  {
    variety: 'New Zealand Red',
    conservativeGenotype: 'A_ B_ C_ D_ ee __',
    optionalConfirmations: [WIDE_BAND_CONFIRM_OPTION],
    note: 'Leaves Wide-Band (__ / W) open unless confirmed ww.',
  },
  {
    variety: 'Broken Red',
    conservativeGenotype: 'A_ B_ C_ D_ ee __ Enen',
    optionalConfirmations: [WIDE_BAND_CONFIRM_OPTION],
  },
  {
    variety: 'White',
    conservativeGenotype: '__ __ cc __ __',
  },
  {
    variety: 'Ruby-Eyed White (REW)',
    conservativeGenotype: '__ __ cc __ __',
  },
  {
    variety: 'Blue-Eyed White (BEW)',
    conservativeGenotype: '__ __ __ __ __ vv',
  },
  {
    variety: 'Black',
    conservativeGenotype: 'aa B_ C_ D_ E_',
  },
  {
    variety: 'Broken',
    conservativeGenotype: 'A_ B_ C_ D_ E_ Enen',
  },
  {
    variety: 'Chestnut',
    conservativeGenotype: 'A_ B_ C_ D_ E_ W_',
  },
  {
    variety: 'Chocolate',
    conservativeGenotype: 'aa bb C_ D_ E_',
  },
  {
    variety: 'Blue',
    conservativeGenotype: 'aa B_ C_ dd E_',
  },
  {
    variety: 'Fawn',
    conservativeGenotype: 'A_ B_ C_ dd ee __',
    optionalConfirmations: [WIDE_BAND_CONFIRM_OPTION],
  },
  {
    variety: 'Chinchilla',
    conservativeGenotype: 'A_ B_ chd_ D_ E_',
  },
  {
    variety: 'Black Otter',
    conservativeGenotype: 'at_ B_ C_ D_ E_',
  },
  {
    variety: 'Siamese Sable',
    conservativeGenotype: 'aa B_ chl_ D_ E_',
  },
  {
    variety: 'Californian / Himalayan',
    conservativeGenotype: 'aa B_ chch D_ E_',
  },
  {
    variety: 'Dutch',
    conservativeGenotype: 'aa B_ C_ D_ E_ dudu',
  },
  {
    variety: 'Harlequin',
    conservativeGenotype: 'A_ B_ C_ D_ ej_',
  },
];

/**
 * Backward-compatible flat map of conservative baseline presets (never assumes unverified `ww`).
 */
const RABBIT_VARIETY_GENOTYPE_PRESETS: Record<string, string> = Object.fromEntries(
  RABBIT_VARIETY_PRESET_DEFS.map((d) => [d.variety, d.conservativeGenotype])
);

function classifyRabbitPhenotype(loci: Record<string, string>): string {
  const c = loci['C'] || 'C_';
  const v = loci['V'] || 'V_';
  if (v === 'vv') return 'Blue-Eyed White (BEW)';
  if (c === 'cc') return 'Ruby-Eyed White (REW)';

  const a = loci['A'] || 'A_';
  const b = loci['B'] || 'B_';
  const d = loci['D'] || 'D_';
  const e = loci['E'] || 'E_';
  const w = loci['W'] || '__';
  const en = loci['En'] || 'enen';
  const du = loci['Du'] || 'Du_';

  const patternParts: string[] = [];
  if (en === 'EnEn') patternParts.push('Charlie');
  else if (en.startsWith('En')) patternParts.push('Broken');
  if (du === 'dudu') patternParts.push('Dutch');
  const patternPrefix = patternParts.length > 0 ? `${patternParts.join(' ')} ` : '';

  const isSelf = a === 'aa';
  const isTan = a === 'at_' || a === 'atat' || a === 'ata';
  const isChocolate = b === 'bb';
  const isDilute = d === 'dd';
  const isNonExtension = e === 'ee';
  const isHarlequin = e === 'ejej' || e === 'eje' || e === 'ej_';
  const isSteel = e.startsWith('Es');
  const isConfirmedWideBand = w === 'ww';
  const isConfirmedNormalBand = w.startsWith('W') && w !== 'W_';
  const hasUnknownWideBand = w.includes('_');

  if (c === 'chch' || c === 'chc' || c === 'ch_') {
    if (isChocolate && isDilute) return `${patternPrefix}Lilac Himalayan / Pointed White`;
    if (isChocolate) return `${patternPrefix}Chocolate Himalayan / Pointed White`;
    if (isDilute) return `${patternPrefix}Blue Himalayan / Pointed White`;
    return `${patternPrefix}Black Himalayan / Californian Pointed`;
  }

  if (c.startsWith('chl')) {
    if (isDilute && isSelf) return `${patternPrefix}Smoke Pearl`;
    if (isSelf) return `${patternPrefix}${c === 'chlchl' ? 'Seal / ' : ''}Siamese Sable`;
    if (isTan) return `${patternPrefix}Sable Marten`;
    if (isNonExtension) return `${patternPrefix}Sable Point`;
    return `${patternPrefix}Sable Chinchilla`;
  }

  if (isHarlequin) {
    return `${patternPrefix}${en.startsWith('En') ? 'Tricolor' : 'Harlequin'}`;
  }

  if (isNonExtension) {
    if (isSelf) {
      if (isChocolate && isDilute) return `${patternPrefix}Lilac Tortoise`;
      if (isChocolate) return `${patternPrefix}Chocolate Tortoise`;
      if (isDilute) return `${patternPrefix}Blue Tortoise`;
      return `${patternPrefix}Black Tortoise`;
    }
    if (isDilute) return `${patternPrefix}Fawn / Cream`;
    if (isChocolate) return `${patternPrefix}Chocolate Orange / Amber`;
    if (isConfirmedWideBand) return `${patternPrefix}New Zealand Red (Wide-Band ww)`;
    if (hasUnknownWideBand) return `${patternPrefix}Red / Orange (Wide-Band Unverified)`;
    if (isConfirmedNormalBand || w === 'W_') {
      return `${patternPrefix}Orange / Non-Wide-Band Red (W_)`;
    }
    return `${patternPrefix}Red / Orange`;
  }

  if (isSteel) {
    if (c.startsWith('chd')) return `${patternPrefix}Silver-Tipped Steel`;
    if (isDilute) return `${patternPrefix}Blue Steel`;
    return `${patternPrefix}Gold-Tipped Steel`;
  }

  if (isSelf) {
    if (c.startsWith('chd')) return `${patternPrefix}${isDilute ? 'Blue' : 'Black'} Self Chinchilla`;
    if (isChocolate && isDilute) return `${patternPrefix}Lilac`;
    if (isChocolate) return `${patternPrefix}Chocolate`;
    if (isDilute) return `${patternPrefix}Blue`;
    return `${patternPrefix}Black`;
  }

  if (isTan) {
    const colorName = isChocolate && isDilute ? 'Lilac' : isChocolate ? 'Chocolate' : isDilute ? 'Blue' : 'Black';
    if (c.startsWith('chd')) return `${patternPrefix}${colorName} Silver Marten`;
    return `${patternPrefix}${colorName} Otter / Tan`;
  }

  if (c.startsWith('chd')) {
    if (isDilute) return `${patternPrefix}Squirrel (Blue Chinchilla)`;
    return `${patternPrefix}Chinchilla`;
  }

  if (isChocolate && isDilute) return `${patternPrefix}Lynx`;
  if (isChocolate) return `${patternPrefix}Chocolate Agouti`;
  if (isDilute) return `${patternPrefix}Opal`;
  return `${patternPrefix}Chestnut Agouti`;
}

// ─── 2. CAT (X-Linked Orange O/o & Feline Loci) ───────────────────────────────

const CAT_COLOR_LOCI: LocusDefinition[] = [
  { locus: 'A', name: 'Agouti / Tabby', alleles: ['A', 'a'], description: 'A = Tabby expressed, a = Solid non-agouti' },
  { locus: 'B', name: 'Black / Chocolate / Cinnamon', alleles: ['B', 'b', 'b1'], description: 'B = Black, b = Chocolate, b1 = Cinnamon' },
  { locus: 'C', name: 'Colorpoint / Albino', alleles: ['C', 'cb', 'cs', 'c'], description: 'C = Full, cb = Burmese sepia, cs = Siamese point, cbcs = Mink, c = Albino' },
  { locus: 'D', name: 'Dense / Dilute', alleles: ['D', 'd'], description: 'D = Dense, d = Dilute (Blue, Lilac, Fawn, Cream)' },
  {
    locus: 'O',
    name: 'Red / Orange (X-Linked)',
    alleles: ['O', 'o'],
    inheritanceMode: 'x_linked',
    description: 'X-linked: O = Red/Orange, o = Non-Red. Oo females produce Tortoiseshell / Calico; males carry 1 allele (OY / oY).',
  },
  { locus: 'W', name: 'White / Spotting', alleles: ['W', 'Ws', 'w'], description: 'W = Dominant White, Ws = White Spotting / Bicolor, w = Solid' },
  { locus: 'Ta', name: 'Tabby Pattern', alleles: ['Ta', 'Mc', 'mc'], description: 'Ta = Ticked, Mc = Mackerel, mc = Classic blotched' },
  { locus: 'I', name: 'Inhibitor (Silver / Smoke)', alleles: ['I', 'i'], description: 'I = Silver/Smoke undercoat, i = Non-silver' },
];

function classifyCatPhenotype(loci: Record<string, string>, sex?: BiologicalSex): string {
  const w = loci['W'] || 'w_';
  if (w.startsWith('W') && !w.startsWith('Ws')) return 'Dominant White';
  const c = loci['C'] || 'C_';
  if (c === 'c' || c === 'cc') return 'Albino (Pink-Eyed White)';

  const b = loci['B'] || 'B_';
  const d = loci['D'] || 'D_';
  const a = loci['A'] || 'A_';
  const o = loci['O'] || 'o_';
  const i = loci['I'] || 'i_';

  const isDilute = d === 'dd';
  const hasSilver = i.startsWith('I');
  const hasBicolor = w.startsWith('Ws');
  const pointSuffix =
    c === 'cbcs' || c === 'cscb'
      ? ' Mink'
      : c === 'cscs' || c === 'csc' || c === 'cs_'
      ? ' Point'
      : c === 'cbcb' || c === 'cbc' || c === 'cb_'
      ? ' Sepia'
      : '';

  const baseDark =
    b === 'b1b1'
      ? isDilute
        ? 'Fawn'
        : 'Cinnamon'
      : b.startsWith('b') && b !== 'Bb1' && !b.startsWith('B')
      ? isDilute
        ? 'Lilac'
        : 'Chocolate'
      : isDilute
      ? 'Blue'
      : 'Black';

  const orangeColor = isDilute ? 'Cream' : 'Red / Orange';
  const cleanO = o.replace(/Y/gi, '');
  const isAllOrange = cleanO === 'O' || cleanO === 'OO';
  const isTortie = cleanO === 'Oo' || cleanO === 'oO';

  const sexTag = sex === 'Male' ? 'Male ' : sex === 'Female' ? 'Female ' : '';
  const bicolorTag = hasBicolor ? (isTortie ? ' Calico' : ' & White Bicolor') : '';
  const silverTag = hasSilver ? (a === 'aa' ? ' Smoke' : ' Silver') : '';

  if (isTortie) {
    return `${sexTag}${isDilute ? 'Dilute ' : ''}${hasBicolor ? 'Calico' : 'Tortoiseshell'}${pointSuffix}`;
  }
  if (isAllOrange) {
    return `${sexTag}${orangeColor}${silverTag} Tabby${pointSuffix}${hasBicolor ? ' & White' : ''}`;
  }
  const tabbyTag = a === 'aa' ? '' : ' Tabby';
  return `${sexTag}${baseDark}${silverTag}${tabbyTag}${pointSuffix}${bicolorTag}`;
}

// ─── 3. DOG (K / A / E Epistasis & Double Merle Alert) ─────────────────────────

const DOG_COLOR_LOCI: LocusDefinition[] = [
  { locus: 'A', name: 'Agouti', alleles: ['ay', 'aw', 'at', 'a'], description: 'ay = Sable/Fawn, aw = Wolf Sable, at = Tan Points, a = Recessive Black' },
  { locus: 'K', name: 'Dominant Black / Brindle', alleles: ['KB', 'kbr', 'ky'], description: 'KB = Dominant Black, kbr = Brindle, kyky = Expresses A locus' },
  { locus: 'E', name: 'Extension', alleles: ['Em', 'Eg', 'E', 'e'], description: 'Em = Mask, E = Normal, ee = Recessive Red/Cream (epistatic over K/A)' },
  { locus: 'B', name: 'Black / Liver (Brown)', alleles: ['B', 'b'], description: 'B = Black nose/coat pigment, b = Liver/Chocolate' },
  { locus: 'D', name: 'Dense / Dilute', alleles: ['D', 'd'], description: 'D = Dense, d = Dilute (Blue / Isabella)' },
  { locus: 'M', name: 'Merle', alleles: ['M', 'm'], inheritanceMode: 'incomplete_dominant', description: 'Mm = Merle pattern, MM = Double Merle (deafness/eye risk), mm = Non-merle' },
  { locus: 'S', name: 'White Spotting', alleles: ['S', 'si', 'sp'], description: 'S = Solid, si = Irish Spotting, sp = Piebald' },
  { locus: 'H', name: 'Harlequin (Merle Mod.)', alleles: ['H', 'h'], description: 'Hh on Merle lightens background to white' },
  { locus: 'I', name: 'Phaeomelanin Intensity', alleles: ['I', 'i'], description: 'I = Rich Red/Fawn, ii = Cream/White' },
];

function classifyDogPhenotype(loci: Record<string, string>): string {
  const e = loci['E'] || 'E_';
  const k = loci['K'] || 'kyky';
  const a = loci['A'] || 'at_';
  const b = loci['B'] || 'B_';
  const d = loci['D'] || 'D_';
  const m = loci['M'] || 'mm';
  const s = loci['S'] || 'S_';
  const intensity = loci['I'] || 'I_';

  const isLiver = b === 'bb';
  const isDilute = d === 'dd';
  const whiteNote = s === 'spsp' ? ' Piebald' : s === 'sisi' ? ' (Irish Trim)' : '';
  const merlePrefix = m === 'MM' ? 'Double Merle ' : m.startsWith('M') ? 'Merle ' : '';

  if (e === 'ee') {
    const shade = intensity === 'ii' ? 'Cream' : 'Red / Gold';
    return `${merlePrefix}${shade}${isLiver ? ' (Liver Nose)' : ''}${whiteNote}`;
  }

  const baseColor =
    isLiver && isDilute
      ? 'Isabella / Lilac'
      : isLiver
      ? 'Chocolate / Liver'
      : isDilute
      ? 'Blue'
      : 'Black';

  if (k.startsWith('KB')) return `${merlePrefix}Solid ${baseColor}${whiteNote}`;
  if (k.startsWith('kbr')) return `${merlePrefix}${baseColor} Brindle${whiteNote}`;

  if (a === 'aa') return `${merlePrefix}Recessive ${baseColor}${whiteNote}`;
  if (a === 'at_' || a === 'atat' || a === 'ata') return `${merlePrefix}${baseColor} & Tan Point${whiteNote}`;
  if (a.startsWith('aw')) return `${merlePrefix}${baseColor} Wolf Sable / Agouti${whiteNote}`;
  return `${merlePrefix}${intensity === 'ii' ? 'Cream' : 'Fawn / Red'} Sable${whiteNote}`;
}

// ─── 4. GOAT (Caprine Codominant Agouti Series) ────────────────────────────────

const GOAT_COLOR_LOCI: LocusDefinition[] = [
  {
    locus: 'A',
    name: 'Agouti (Codominant)',
    alleles: ['Awt', 'Ab', 'As', 'At', 'A', 'a'],
    inheritanceMode: 'codominant',
    description: 'Awt = White/Tan, Ab = Badgerface, As = Swiss Markings, At = Black & Tan, A = Bezoar, a = Recessive Black',
  },
  { locus: 'B', name: 'Brown / Black', alleles: ['B', 'b'], description: 'B = Black pigment, b = Chocolate/Brown' },
  { locus: 'E', name: 'Extension', alleles: ['ED', 'E+', 'e'], description: 'ED = Dominant Black, E+ = Wild-type (allows Agouti), e = Recessive Red' },
  { locus: 'Sp', name: 'White Spotting', alleles: ['Sp', 'sp'], description: 'Sp = Spotted / Piebald, sp = Solid' },
  { locus: 'Ms', name: 'Moonspots', alleles: ['Ms', 'ms'], description: 'Ms = Moonspots present, ms = None' },
  { locus: 'Rn', name: 'Roan', alleles: ['Rn', 'rn'], description: 'Rn = Roaning, rn = Solid pigment' },
];

function classifyGoatPhenotype(loci: Record<string, string>): string {
  const e = loci['E'] || 'E+_';
  const a = loci['A'] || 'Awt_';
  const b = loci['B'] || 'B_';
  const sp = loci['Sp'] || 'sp_';
  const ms = loci['Ms'] || 'ms_';
  const rn = loci['Rn'] || 'rn_';

  const modSuffix = [
    ms.startsWith('Ms') ? 'with Moonspots' : '',
    rn.startsWith('Rn') ? 'Roan' : '',
    sp.startsWith('Sp') ? 'Spotted' : '',
  ]
    .filter(Boolean)
    .join(' ');
  const tail = modSuffix ? ` (${modSuffix})` : '';
  const baseDark = b === 'bb' ? 'Chocolate / Brown' : 'Black';

  if (e === 'ee') return `Red / Tan Goat${tail}`;
  if (e.startsWith('ED')) return `Dominant ${baseDark}${tail}`;
  if (a === 'aa') return `Recessive Solid ${baseDark}${tail}`;
  if (a.includes('Awt') && !a.startsWith('a')) return `White / Buckskin Tan${tail}`;
  if (a.includes('Ab') && a.includes('As')) return `Codominant Badgerface + Swiss Markings${tail}`;
  if (a.includes('Ab')) return `Badgerface (${baseDark})${tail}`;
  if (a.includes('As')) return `Swiss Marked / Sundgau (${baseDark})${tail}`;
  if (a.includes('At')) return `${baseDark} & Tan${tail}`;
  return `Wild Bezoar / Chamoisee${tail}`;
}

// ─── 5. SHEEP ──────────────────────────────────────────────────────────────────

const SHEEP_COLOR_LOCI: LocusDefinition[] = [
  { locus: 'A', name: 'Agouti', alleles: ['Awt', 'Ab', 'At', 'Aa'], inheritanceMode: 'codominant', description: 'Awt = White/Tan, Ab = Badgerface, At = Black & Tan / Mouflon, Aa = Self Black' },
  { locus: 'B', name: 'Black / Moorit', alleles: ['B', 'b'], description: 'B = Black pigment, b = Moorit / Brown' },
  { locus: 'E', name: 'Extension', alleles: ['ED', 'E+'], description: 'ED = Dominant Black, E+ = Normal (Agouti expressed)' },
  { locus: 'S', name: 'Spotting', alleles: ['S', 's'], description: 'S = Solid fleece, s = Piebald / Spotted' },
];

function classifySheepPhenotype(loci: Record<string, string>): string {
  const e = loci['E'] || 'E+_';
  const a = loci['A'] || 'Awt_';
  const b = loci['B'] || 'B_';
  const s = loci['S'] || 'S_';
  const base = b === 'bb' ? 'Moorit Brown' : 'Black';
  const spot = s === 'ss' ? ' Piebald / Spotted' : '';

  if (e.startsWith('ED')) return `Dominant ${base}${spot}`;
  if (a.includes('Awt')) return `White / Tan Fleece${spot}`;
  if (a.includes('Ab')) return `Badgerface (${base})${spot}`;
  if (a.includes('At')) return `Mouflon / ${base} & Tan${spot}`;
  return `Solid ${base}${spot}`;
}

// ─── 6. CATTLE ─────────────────────────────────────────────────────────────────

const CATTLE_COLOR_LOCI: LocusDefinition[] = [
  { locus: 'E', name: 'Extension', alleles: ['ED', 'E+', 'e'], description: 'ED = Dominant Black, E+ = Wild/Agouti, e = Recessive Red' },
  { locus: 'D', name: 'Dun Dilution', alleles: ['D', 'd'], inheritanceMode: 'incomplete_dominant', description: 'DD/Dd = Dun/Diluted coat, dd = Non-dilute (wild pigment)' },
  { locus: 'R', name: 'Roan', alleles: ['R', 'r'], inheritanceMode: 'codominant', description: 'RR = White, Rr = Roan (Blue/Red Roan), rr = Solid' },
  { locus: 'S', name: 'Spotting / Belt', alleles: ['SH', 'SB', 'S', 's'], description: 'SH = Hereford Whiteface, SB = Belted, S = Solid, s = Recessive Spotted' },
];

function classifyCattlePhenotype(loci: Record<string, string>): string {
  const e = loci['E'] || 'E_';
  const d = loci['D'] || 'dd';
  const r = loci['R'] || 'rr';
  const s = loci['S'] || 'S_';

  const whiteMark = s.startsWith('SH')
    ? ' Whiteface'
    : s.startsWith('SB')
    ? ' Belted'
    : s === 'ss'
    ? ' Spotted'
    : '';
  const base = e === 'ee' ? 'Red' : e.startsWith('ED') ? 'Black' : 'Wild Red/Brown';
  if (r === 'RR') return `Roan-White${whiteMark}`;
  if (r.startsWith('R')) return `${base} Roan${whiteMark}`;
  if (d.startsWith('D')) return `${base === 'Red' ? 'Yellow / Palomino' : 'Dun'}${whiteMark}`;
  return `${base}${whiteMark}`;
}

// ─── 7. SWINE / PIG ────────────────────────────────────────────────────────────

const SWINE_COLOR_LOCI: LocusDefinition[] = [
  { locus: 'E', name: 'Extension', alleles: ['ED', 'E+', 'ep', 'e'], description: 'ED = Dominant Black, E+ = Wild, ep = Spotted-Red, e = Red (Duroc)' },
  { locus: 'I', name: 'Dominant White', alleles: ['I', 'i'], description: 'I = Dominant White (Yorkshire/Landrace), ii = Colored' },
  { locus: 'Be', name: 'Belt', alleles: ['Be', 'be'], description: 'Be = Hampshire White Belt, bebe = Unbelted' },
  { locus: 'Rn', name: 'Roan', alleles: ['Rn', 'rn'], description: 'Rn = Blue/Red Roan' },
];

function classifySwinePhenotype(loci: Record<string, string>): string {
  const i = loci['I'] || 'ii';
  if (i.startsWith('I')) return 'Dominant White';
  const e = loci['E'] || 'E+_';
  const be = loci['Be'] || 'bebe';
  const rn = loci['Rn'] || 'rnrn';
  const belt = be.startsWith('Be') ? ' Hampshire Belted' : '';
  const roan = rn.startsWith('Rn') ? ' Roan' : '';
  if (e === 'ee') return `Red${belt}${roan}`;
  if (e.startsWith('ep')) return `Black-Spotted Red${belt}${roan}`;
  if (e.startsWith('ED')) return `Black${belt}${roan}`;
  return `Agouti / Wild Pattern${belt}${roan}`;
}

// ─── 8. ALPACA ─────────────────────────────────────────────────────────────────

const ALPACA_COLOR_LOCI: LocusDefinition[] = [
  { locus: 'E', name: 'Extension', alleles: ['E', 'e'], description: 'E = Eumelanin pigment allowed, ee = Light Fawn / White (pheomelanin)' },
  { locus: 'A', name: 'Agouti', alleles: ['A', 'at', 'a'], description: 'A = Bay / Fawn-Brown, at = Black & Tan / Brown, aa = True Black' },
  { locus: 'G', name: 'Grey', alleles: ['G', 'g'], description: 'G = Classic Silver/Rose Grey' },
  { locus: 'S', name: 'Spotting / Tuxedo', alleles: ['S', 's'], description: 's = Appaloosa / Pinto / Tuxedo pattern' },
];

function classifyAlpacaPhenotype(loci: Record<string, string>): string {
  const e = loci['E'] || 'E_';
  const a = loci['A'] || 'A_';
  const g = loci['G'] || 'gg';
  const s = loci['S'] || 'S_';
  const mod = [g.startsWith('G') ? 'Grey' : '', s === 'ss' ? 'Pinto/Appaloosa' : ''].filter(Boolean).join(' ');
  const tail = mod ? ` (${mod})` : '';
  if (e === 'ee') return `White / Light Fawn${tail}`;
  if (a === 'aa') return `True Black${tail}`;
  if (a.startsWith('at')) return `Dark Brown / Bay Black${tail}`;
  return `Medium / Dark Fawn${tail}`;
}

// ─── 9. GUINEA PIG (Cavy) ──────────────────────────────────────────────────────

const GUINEA_PIG_COLOR_LOCI: LocusDefinition[] = [
  { locus: 'A', name: 'Agouti', alleles: ['A', 'ar', 'a'], description: 'A = Agouti, ar = Solid ticked, a = Self' },
  { locus: 'B', name: 'Black / Chocolate', alleles: ['B', 'b'], description: 'B = Black pigment, b = Chocolate' },
  { locus: 'C', name: 'Color / Dilution', alleles: ['C', 'ck', 'cd', 'cr', 'ca'], description: 'C = Full, ck = Dark-dilute, cd = Cream/Buff, cr = Red-eyed Himalayan, ca = Albino (PEW)' },
  { locus: 'E', name: 'Extension', alleles: ['E', 'ep', 'e'], description: 'E = Normal, ep = Tortoiseshell/Brindle, e = Red/Gold/White' },
  { locus: 'P', name: 'Pink-Eyed Dilution', alleles: ['P', 'p'], description: 'P = Dark eye, p = Pink-eye (Lilac, Beige, Saffron)' },
  { locus: 'S', name: 'Dutch / White Spotting', alleles: ['S', 's'], description: 'S = Solid, ss = Dutch / Broken white' },
  { locus: 'Rn', name: 'Roan / Dalmatian', alleles: ['Rn', 'rn'], inheritanceMode: 'incomplete_dominant', description: 'Rn = Roan/Dalmatian (RnRn Lethal White risk!)' },
];

function classifyGuineaPigPhenotype(loci: Record<string, string>): string {
  const c = loci['C'] || 'C_';
  if (c === 'ca' || c === 'caca') return 'Pink-Eyed White (Albino)';
  const a = loci['A'] || 'A_';
  const b = loci['B'] || 'B_';
  const e = loci['E'] || 'E_';
  const p = loci['P'] || 'P_';
  const rn = loci['Rn'] || 'rnrn';
  const s = loci['S'] || 'S_';

  const roan = rn === 'RnRn' ? 'Lethal White (RnRn) ' : rn.startsWith('Rn') ? 'Roan / Dalmatian ' : '';
  const white = s === 'ss' ? ' & White' : '';
  const pinkEye = p === 'pp';

  if (c === 'cr' || c === 'crcr' || c === 'crca' || c === 'cr_') return `${roan}Himalayan / California Pointed${white}`;
  if (e === 'ee') return `${roan}${pinkEye ? 'Saffron / Gold (Pink-Eyed)' : c.startsWith('cd') ? 'Cream' : 'Red / Golden'}${white}`;
  if (e.startsWith('ep')) return `${roan}Tortoiseshell / Brindle${white}`;

  const base =
    b === 'bb'
      ? pinkEye
        ? 'Beige'
        : 'Chocolate'
      : pinkEye
      ? 'Lilac'
      : 'Black';
  if (a === 'aa') return `${roan}Self ${base}${white}`;
  if (a.startsWith('ar')) return `${roan}${base} Solid Ticked Agouti${white}`;
  return `${roan}${base} Agouti${white}`;
}

// ─── 10. CHINCHILLA (Lethal Wh / TO tracking) ─────────────────────────────────

const CHINCHILLA_COLOR_LOCI: LocusDefinition[] = [
  { locus: 'Wh', name: 'Wilson White (Lethal)', alleles: ['Wh', 'wh'], inheritanceMode: 'incomplete_dominant', description: 'Whwh = Wilson White / Mosaic; WhWh = Embryonic Lethal' },
  { locus: 'TO', name: 'Black Velvet / TOV (Lethal)', alleles: ['TO', 'to'], inheritanceMode: 'incomplete_dominant', description: 'TOto = Black Velvet; TOTO = Embryonic Lethal' },
  { locus: 'Bg', name: 'Beige', alleles: ['Bg', 'bg'], inheritanceMode: 'incomplete_dominant', description: 'Bgbg = Hetero Beige, BgBg = Homo Beige' },
  { locus: 'V', name: 'Violet', alleles: ['V', 'v'], description: 'vv = Afro/Deutsch Violet' },
  { locus: 'S', name: 'Sapphire', alleles: ['S', 's'], description: 'ss = Sapphire' },
  { locus: 'Eb', name: 'Ebony / Charcoal', alleles: ['Eb', 'eb'], inheritanceMode: 'incomplete_dominant', description: 'eb = Ebony / Extra Dark Charcoal' },
  { locus: 'Al', name: 'Albino', alleles: ['Al', 'al'], description: 'alal = Recessive Albino' },
];

function classifyChinchillaPhenotype(loci: Record<string, string>): string {
  const wh = loci['Wh'] || 'whwh';
  const to = loci['TO'] || 'toto';
  if (wh === 'WhWh') return 'Embryonic Lethal (WhWh)';
  if (to === 'TOTO') return 'Embryonic Lethal (TOTO)';

  const al = loci['Al'] || 'Al_';
  if (al === 'alal') return 'Pink-Eyed White / Albino';

  const bg = loci['Bg'] || 'bgbg';
  const v = loci['V'] || 'V_';
  const s = loci['S'] || 'S_';
  const eb = loci['Eb'] || 'Eb_';

  const mods: string[] = [];
  if (wh.startsWith('Wh')) mods.push('White');
  if (to.startsWith('TO')) mods.push('Velvet / TOV');
  if (bg === 'BgBg') mods.push('Homozygous Beige');
  else if (bg.startsWith('Bg')) mods.push('Beige');
  if (v === 'vv') mods.push('Violet');
  if (s === 'ss') mods.push('Sapphire');
  if (eb === 'ebeb') mods.push('Ebony');

  return mods.length > 0 ? mods.join(' ') : 'Standard Grey';
}

// ─── 11. FERRET (Waardenburg Blaze/Panda Deafness Tracking) ─────────────────────

const FERRET_COLOR_LOCI: LocusDefinition[] = [
  { locus: 'B', name: 'Sable / Chocolate', alleles: ['B', 'b'], description: 'B = Sable base, bb = Chocolate / Champagne' },
  { locus: 'C', name: 'Albino', alleles: ['C', 'c'], description: 'cc = Albino (Ruby-Eyed White)' },
  { locus: 'Pa', name: 'Panda', alleles: ['Pa', 'pa'], description: 'Pa = Panda head/bib white (Waardenburg deafness risk)' },
  { locus: 'Bl', name: 'Blaze', alleles: ['Bl', 'bl'], description: 'Bl = White head blaze (Waardenburg deafness risk)' },
  { locus: 'Ro', name: 'Roan / Silver', alleles: ['Ro', 'ro'], description: 'Ro = Silver / Roan guard hairs' },
  { locus: 'Mt', name: 'Mitts', alleles: ['Mt', 'mt'], description: 'Mt = White paws / mitts' },
];

function classifyFerretPhenotype(loci: Record<string, string>): string {
  const c = loci['C'] || 'C_';
  if (c === 'cc') return 'Albino (REW)';
  const b = loci['B'] || 'B_';
  const pa = loci['Pa'] || 'papa';
  const bl = loci['Bl'] || 'blbl';
  const ro = loci['Ro'] || 'roro';
  const mt = loci['Mt'] || 'mtmt';

  const base = b === 'bb' ? 'Chocolate / Champagne' : 'Sable';
  const pattern = [
    pa.startsWith('Pa') ? 'Panda' : '',
    bl.startsWith('Bl') ? 'Blaze' : '',
    ro.startsWith('Ro') ? 'Silver / Roan' : '',
    mt.startsWith('Mt') ? 'Mitts' : '',
  ]
    .filter(Boolean)
    .join(' ');
  return pattern ? `${base} (${pattern})` : base;
}

// ─── SPECIES REGISTRY ──────────────────────────────────────────────────────────

/** Genetics specs for each built-in species. */
const SPECIES_GENETICS_SPECS: SpeciesGeneticsSpec[] = [
  {
    speciesKey: 'rabbit',
    displayName: 'Rabbit',
    aliases: ['rabbit', 'rabbits', 'oryctolagus'],
    loci: RABBIT_COLOR_LOCI,
    corePhenotypeLoci: ['A', 'B', 'C', 'D', 'E', 'W', 'En', 'V', 'Du'],
    varietyPresets: RABBIT_VARIETY_PRESET_DEFS,
    supportsRufusIntensity: true,
    classifyPhenotype: classifyRabbitPhenotype,
    evaluatePairingAlerts: (byLocus) => {
      const alerts: BreedingGeneticAlert[] = [];
      const en = byLocus.get('En');
      const enEn = en?.outcomes.find((o) => o.genotype === 'EnEn');
      if (enEn && enEn.probabilityPercent > 0) {
        alerts.push({
          severity: 'danger',
          locus: 'En',
          title: `Charlie / Megacolon Risk (${enEn.probabilityPercent}% EnEn)`,
          detail:
            'Crossing two Broken/English carriers (En_) can produce EnEn Charlie kits predisposed to megacolon digestive syndrome.',
        });
      }
      const w = byLocus.get('W');
      if (w && (w.sirePair.includes('_') || w.damPair.includes('_'))) {
        alerts.push({
          severity: 'info',
          locus: 'W',
          title: 'Wide-Band (W/w) Unverified on One or Both Parents',
          detail:
            'Because W_ / __ leaves Wide-Band open, Red crosses may produce non-wideband (W_) or variable undercolor offspring until ww is verified.',
        });
      }
      return alerts;
    },
  },
  {
    speciesKey: 'cat',
    displayName: 'Cat',
    aliases: ['cat', 'cats', 'feline'],
    loci: CAT_COLOR_LOCI,
    corePhenotypeLoci: ['A', 'B', 'C', 'D', 'O', 'W', 'I'],
    varietyPresets: [
      { variety: 'Black / Solid', conservativeGenotype: 'aa B_ C_ D_ oo ww ii' },
      { variety: 'Blue / Russian Blue', conservativeGenotype: 'aa B_ C_ dd oo ww ii' },
      { variety: 'Red Tabby (Male)', conservativeGenotype: 'A_ B_ C_ D_ OY ww ii' },
      { variety: 'Tortoiseshell (Female)', conservativeGenotype: 'A_ B_ C_ D_ Oo ww ii' },
      { variety: 'Siamese Seal Point', conservativeGenotype: 'aa B_ cscs D_ oo ww ii' },
    ],
    classifyPhenotype: classifyCatPhenotype,
    evaluatePairingAlerts: (byLocus) => {
      const alerts: BreedingGeneticAlert[] = [];
      const w = byLocus.get('W');
      if (w && w.outcomes.some((o) => o.genotype.startsWith('W') && !o.genotype.startsWith('Ws'))) {
        alerts.push({
          severity: 'warning',
          locus: 'W',
          title: 'Dominant White (W) Sensory Screening Note',
          detail:
            'Dominant White cats (especially blue-eyed kittens) carry elevated congenital deafness screening needs (BAER testing recommended).',
        });
      }
      return alerts;
    },
  },
  {
    speciesKey: 'dog',
    displayName: 'Dog',
    aliases: ['dog', 'dogs', 'canine'],
    loci: DOG_COLOR_LOCI,
    corePhenotypeLoci: ['A', 'K', 'E', 'B', 'D', 'M', 'S', 'I'],
    varietyPresets: [
      { variety: 'Black & Tan', conservativeGenotype: 'atat kyky E_ B_ D_ mm S_' },
      { variety: 'Recessive Red / Yellow', conservativeGenotype: 'A_ K_ ee B_ D_ mm S_' },
      { variety: 'Blue Merle', conservativeGenotype: 'A_ KB_ E_ B_ D_ Mm S_' },
      { variety: 'Solid Black', conservativeGenotype: 'A_ KB_ E_ B_ D_ mm S_' },
    ],
    classifyPhenotype: classifyDogPhenotype,
    evaluatePairingAlerts: (byLocus) => {
      const alerts: BreedingGeneticAlert[] = [];
      const m = byLocus.get('M');
      const mm = m?.outcomes.find((o) => o.genotype === 'MM');
      if (mm && mm.probabilityPercent > 0) {
        alerts.push({
          severity: 'danger',
          locus: 'M',
          title: `Double Merle Alert (${mm.probabilityPercent}% MM)`,
          detail:
            'Merle × Merle pairings carry a high risk of Double Merle (MM) puppies with congenital deafness and microphthalmia / blindness.',
        });
      }
      return alerts;
    },
  },
  {
    speciesKey: 'goat',
    displayName: 'Goat',
    aliases: ['goat', 'goats', 'caprine'],
    loci: GOAT_COLOR_LOCI,
    corePhenotypeLoci: ['A', 'B', 'E', 'Sp', 'Ms', 'Rn'],
    varietyPresets: [
      { variety: 'Swiss / Oberhasli Markings', conservativeGenotype: 'As_ B_ E+_ spsp' },
      { variety: 'Badgerface / Chamoisee', conservativeGenotype: 'Ab_ B_ E+_ spsp' },
      { variety: 'Solid Black', conservativeGenotype: 'aa B_ E+_ spsp' },
      { variety: 'Gold / Red', conservativeGenotype: 'A_ B_ ee spsp' },
    ],
    classifyPhenotype: classifyGoatPhenotype,
  },
  {
    speciesKey: 'sheep',
    displayName: 'Sheep',
    aliases: ['sheep', 'ovine'],
    loci: SHEEP_COLOR_LOCI,
    corePhenotypeLoci: ['A', 'B', 'E', 'S'],
    varietyPresets: [
      { variety: 'White Wool', conservativeGenotype: 'Awt_ B_ E+_ S_' },
      { variety: 'Black Self', conservativeGenotype: 'AaAa B_ E+_ S_' },
      { variety: 'Moorit Brown', conservativeGenotype: 'AaAa bb E+_ S_' },
      { variety: 'Badgerface', conservativeGenotype: 'Ab_ B_ E+_ S_' },
    ],
    classifyPhenotype: classifySheepPhenotype,
  },
  {
    speciesKey: 'cattle',
    displayName: 'Cattle',
    aliases: ['cattle', 'cow', 'bovine'],
    loci: CATTLE_COLOR_LOCI,
    corePhenotypeLoci: ['E', 'D', 'R', 'S'],
    varietyPresets: [
      { variety: 'Black Angus', conservativeGenotype: 'ED_ dd rr S_' },
      { variety: 'Red', conservativeGenotype: 'ee dd rr S_' },
      { variety: 'Blue Roan', conservativeGenotype: 'ED_ dd Rr S_' },
      { variety: 'Hereford Whiteface', conservativeGenotype: 'ee dd rr SH_' },
    ],
    classifyPhenotype: classifyCattlePhenotype,
  },
  {
    speciesKey: 'swine',
    displayName: 'Swine / Pig',
    aliases: ['swine / pig', 'swine', 'pig', 'pigs', 'porcine'],
    loci: SWINE_COLOR_LOCI,
    corePhenotypeLoci: ['E', 'I', 'Be', 'Rn'],
    varietyPresets: [
      { variety: 'Duroc Red', conservativeGenotype: 'ee ii bebe' },
      { variety: 'Hampshire Belted', conservativeGenotype: 'ED_ ii Be_' },
      { variety: 'Yorkshire White', conservativeGenotype: 'E+_ I_ bebe' },
    ],
    classifyPhenotype: classifySwinePhenotype,
  },
  {
    speciesKey: 'alpaca',
    displayName: 'Alpaca',
    aliases: ['alpaca', 'alpacas'],
    loci: ALPACA_COLOR_LOCI,
    corePhenotypeLoci: ['E', 'A', 'G', 'S'],
    varietyPresets: [
      { variety: 'White / Light Fawn', conservativeGenotype: 'ee A_ gg S_' },
      { variety: 'True Black', conservativeGenotype: 'E_ aa gg S_' },
      { variety: 'Silver / Rose Grey', conservativeGenotype: 'E_ A_ G_ S_' },
    ],
    classifyPhenotype: classifyAlpacaPhenotype,
  },
  {
    speciesKey: 'guinea_pig',
    displayName: 'Guinea Pig',
    aliases: ['guinea pig', 'guinea pigs', 'cavy', 'cavies'],
    loci: GUINEA_PIG_COLOR_LOCI,
    corePhenotypeLoci: ['A', 'B', 'C', 'E', 'P', 'S', 'Rn'],
    varietyPresets: [
      { variety: 'Golden Agouti', conservativeGenotype: 'A_ B_ C_ E_ P_ S_ rnrn' },
      { variety: 'Self Black', conservativeGenotype: 'aa B_ C_ E_ P_ S_ rnrn' },
      { variety: 'Roan / Dalmatian', conservativeGenotype: 'aa B_ C_ E_ P_ S_ Rnrn' },
    ],
    classifyPhenotype: classifyGuineaPigPhenotype,
    evaluatePairingAlerts: (byLocus) => {
      const alerts: BreedingGeneticAlert[] = [];
      const rn = byLocus.get('Rn');
      const rnrn = rn?.outcomes.find((o) => o.genotype === 'RnRn');
      if (rnrn && rnrn.probabilityPercent > 0) {
        alerts.push({
          severity: 'danger',
          locus: 'Rn',
          title: `Lethal White Risk (${rnrn.probabilityPercent}% RnRn)`,
          detail:
            'Roan × Roan or Dalmatian crosses carry a 25%+ risk of Lethal White (RnRn) pups with severe eye/ear/dental defects.',
        });
      }
      return alerts;
    },
  },
  {
    speciesKey: 'chinchilla',
    displayName: 'Chinchilla',
    aliases: ['chinchilla', 'chinchillas'],
    loci: CHINCHILLA_COLOR_LOCI,
    corePhenotypeLoci: ['Wh', 'TO', 'Bg', 'V', 'S', 'Eb', 'Al'],
    varietyPresets: [
      { variety: 'Standard Grey', conservativeGenotype: 'whwh toto bgbg V_ S_ Eb_ Al_' },
      { variety: 'Wilson White', conservativeGenotype: 'Whwh toto bgbg V_ S_ Eb_ Al_' },
      { variety: 'Black Velvet', conservativeGenotype: 'whwh TOto bgbg V_ S_ Eb_ Al_' },
      { variety: 'Afro Violet', conservativeGenotype: 'whwh toto bgbg vv S_ Eb_ Al_' },
    ],
    classifyPhenotype: classifyChinchillaPhenotype,
    evaluatePairingAlerts: (byLocus) => {
      const alerts: BreedingGeneticAlert[] = [];
      const wh = byLocus.get('Wh');
      const whWh = wh?.outcomes.find((o) => o.genotype === 'WhWh');
      if (whWh && whWh.probabilityPercent > 0) {
        alerts.push({
          severity: 'danger',
          locus: 'Wh',
          title: `Wilson White Lethal Factor (${whWh.probabilityPercent}% WhWh)`,
          detail:
            'Wilson White × Wilson White produces ~25% homozygous WhWh embryonic lethal kits (reduced litter size / resorption risk).',
        });
      }
      const to = byLocus.get('TO');
      const toTo = to?.outcomes.find((o) => o.genotype === 'TOTO');
      if (toTo && toTo.probabilityPercent > 0) {
        alerts.push({
          severity: 'danger',
          locus: 'TO',
          title: `Black Velvet / TOV Lethal Factor (${toTo.probabilityPercent}% TOTO)`,
          detail:
            'Velvet × Velvet pairings carry ~25% homozygous TOTO embryonic lethality.',
        });
      }
      return alerts;
    },
  },
  {
    speciesKey: 'ferret',
    displayName: 'Ferret',
    aliases: ['ferret', 'ferrets'],
    loci: FERRET_COLOR_LOCI,
    corePhenotypeLoci: ['B', 'C', 'Pa', 'Bl', 'Ro', 'Mt'],
    varietyPresets: [
      { variety: 'Sable', conservativeGenotype: 'B_ C_ papa blbl roro mtmt' },
      { variety: 'Albino (REW)', conservativeGenotype: 'B_ cc papa blbl roro mtmt' },
      { variety: 'Blaze', conservativeGenotype: 'B_ C_ papa Blbl roro mtmt' },
      { variety: 'Panda', conservativeGenotype: 'B_ C_ Papa blbl roro mtmt' },
    ],
    classifyPhenotype: classifyFerretPhenotype,
    evaluatePairingAlerts: (byLocus) => {
      const alerts: BreedingGeneticAlert[] = [];
      const pa = byLocus.get('Pa');
      const bl = byLocus.get('Bl');
      const paRisk =
        pa &&
        pa.sirePair.toLowerCase().includes('pa') &&
        !pa.sirePair.includes('papa') &&
        pa.damPair.toLowerCase().includes('pa') &&
        !pa.damPair.includes('papa');
      const blRisk =
        bl &&
        bl.sirePair.toLowerCase().includes('bl') &&
        !bl.sirePair.includes('blbl') &&
        bl.damPair.toLowerCase().includes('bl') &&
        !bl.damPair.includes('blbl');
      const crossPatternRisk =
        ((pa && !pa.sirePair.includes('papa')) || (bl && !bl.sirePair.includes('blbl'))) &&
        ((pa && !pa.damPair.includes('papa')) || (bl && !bl.damPair.includes('blbl')));

      if (paRisk || blRisk || crossPatternRisk) {
        alerts.push({
          severity: 'warning',
          title: 'Waardenburg Syndrome / Deafness Risk (Blaze / Panda Cross)',
          detail:
            'Pairing Blaze or Panda patterned ferrets elevates neural-crest Waardenburg deafness risk in kits.',
        });
      }
      return alerts;
    },
  },
];

/**
 * Looks up the coat color genetics ruleset for any species name.
 * Returns `null` for manually created / custom species so Rabbit rules never leak into custom livestock.
 */
export function getGeneticsSpecForSpecies(speciesName?: string): SpeciesGeneticsSpec | null {
  const clean = (speciesName || '').trim().toLowerCase();
  if (!clean) return SPECIES_GENETICS_SPECS[0]; // Default legacy calls without species param to Rabbit
  for (const spec of SPECIES_GENETICS_SPECS) {
    if (spec.speciesKey === clean || spec.aliases.includes(clean)) {
      return spec;
    }
  }
  return null;
}

/**
 * Returns conservative variety presets + optional confirmation prompts for the requested species.
 */
export function getSpeciesVarietyPresets(speciesName?: string): VarietyPresetDefinition[] {
  const spec = getGeneticsSpecForSpecies(speciesName);
  if (spec) return spec.varietyPresets;
  if (!speciesName) return [];
  const pack = getSpeciesPack(speciesName);
  if (!pack) return [];
  return pack.getVarietyPresets().map((preset) => ({
    variety: preset.variety,
    conservativeGenotype: preset.conservativeGenotype,
    optionalConfirmations: preset.optionalConfirmations
      ? preset.optionalConfirmations.map((opt) => ({ ...opt }))
      : undefined,
    note: preset.note,
  }));
}
