/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The HerdBoss importer's pure vocabulary — species names, sexes, statuses, table classification and the species profile it invents for an unknown species.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The stateless half of `src/domain/importers/herdBossImporter.ts`, moved verbatim: the normalized
 * table shape, the species synonym table and custom-species defaults, and the pure helpers the import
 * passes call (deterministic ids/display names, species normalization, sex and status parsing, table
 * building/classification/picking, and missing-profile creation). Nothing here reads or writes the
 * run state; `herdBossImporter.ts` re-exports the functions so no call site moved.
 */
import { isSafeRecordKey, MAX_CSV_ROWS, slugifySegment } from '../inputSanitization';
import {
  AnimalStatus,
  BiologicalSex,
  isSameSpecies,
  PREDEFINED_SPECIES_PRESETS,
  SpeciesProfile
} from '../models';
import {
  normalizeColumnKey,
  parseDelimitedTable
} from '@engine/codecs/archiveAndCsvUtils';
import {
  CustomSpeciesImportOverride,
  ImportedTableClassification,
  VirtualArchiveEntry
} from './importerTypes';

export interface NormalizedTable {
  archiveName: string;
  entryPath: string;
  baseName: string;
  headers: string[];
  normHeaderMap: Map<string, string>; // normalizedKey -> actualHeader
  rows: Array<Record<string, string>>;
}
const SPECIES_SYNONYMS: Record<string, string> = {
  rabbit: 'Rabbit',
  rabbits: 'Rabbit',
  goat: 'Goat',
  goats: 'Goat',
  caprine: 'Goat',
  sheep: 'Sheep',
  ovine: 'Sheep',
  lamb: 'Sheep',
  lambs: 'Sheep',
  cattle: 'Cattle',
  cow: 'Cattle',
  cows: 'Cattle',
  bovine: 'Cattle',
  beef: 'Cattle',
  dairy: 'Cattle',
  pig: 'Swine / Pig',
  pigs: 'Swine / Pig',
  swine: 'Swine / Pig',
  hog: 'Swine / Pig',
  hogs: 'Swine / Pig',
  porcine: 'Swine / Pig',
  guineapig: 'Guinea Pig',
  guineapigs: 'Guinea Pig',
  cavy: 'Guinea Pig',
  cavies: 'Guinea Pig',
  chinchilla: 'Chinchilla',
  chinchillas: 'Chinchilla',
  ferret: 'Ferret',
  ferrets: 'Ferret',
  alpaca: 'Alpaca',
  alpacas: 'Alpaca',
  llama: 'Llama',
  llamas: 'Llama',
  dog: 'Dog',
  dogs: 'Dog',
  canine: 'Dog',
  horse: 'Horse',
  horses: 'Horse',
  equine: 'Horse',
  donkey: 'Donkey',
  donkeys: 'Donkey',
  chicken: 'Chicken',
  chickens: 'Chicken',
  poultry: 'Chicken',
  duck: 'Duck',
  ducks: 'Duck',
  waterfowl: 'Duck',
  goose: 'Goose',
  geese: 'Goose',
  turkey: 'Turkey',
  turkeys: 'Turkey',
  quail: 'Quail',
  quails: 'Quail',
  yak: 'Yak',
  yaks: 'Yak',
  bison: 'Bison',
  buffalo: 'Water Buffalo',
  waterbuffalo: 'Water Buffalo',
  deer: 'Deer',
  cervid: 'Deer',
  elk: 'Elk',
  camel: 'Camel',
  camels: 'Camel',
  cat: 'Cat',
  cats: 'Cat',
  feline: 'Cat',
  hedgehog: 'Hedgehog',
  hedgehogs: 'Hedgehog',
  emu: 'Emu',
  emus: 'Emu',
};

const CUSTOM_SPECIES_DEFAULTS: Record<
  string,
  {
    gestationDays: number;
    weanDays: number;
    rebreedDays: number;
    birthLabel: string;
    maleLabel: string;
    femaleLabel: string;
    offspringLabel: string;
  }
> = {
  Dog: {
    gestationDays: 63,
    weanDays: 56,
    rebreedDays: 180,
    birthLabel: 'Whelping',
    maleLabel: 'Sire / Dog',
    femaleLabel: 'Dam / Bitch',
    offspringLabel: 'Puppy',
  },
  Cat: {
    gestationDays: 65,
    weanDays: 56,
    rebreedDays: 120,
    birthLabel: 'Queening',
    maleLabel: 'Tom / Sire',
    femaleLabel: 'Queen / Dam',
    offspringLabel: 'Kitten',
  },
  Horse: {
    gestationDays: 340,
    weanDays: 150,
    rebreedDays: 30,
    birthLabel: 'Foaling',
    maleLabel: 'Stallion',
    femaleLabel: 'Mare',
    offspringLabel: 'Foal',
  },
  Donkey: {
    gestationDays: 365,
    weanDays: 150,
    rebreedDays: 45,
    birthLabel: 'Foaling',
    maleLabel: 'Jack',
    femaleLabel: 'Jenny',
    offspringLabel: 'Foal',
  },
  Llama: {
    gestationDays: 350,
    weanDays: 180,
    rebreedDays: 21,
    birthLabel: 'Unpacking',
    maleLabel: 'Male',
    femaleLabel: 'Female',
    offspringLabel: 'Cria',
  },
  Yak: {
    gestationDays: 258,
    weanDays: 180,
    rebreedDays: 60,
    birthLabel: 'Calving',
    maleLabel: 'Bull',
    femaleLabel: 'Cow',
    offspringLabel: 'Calf',
  },
  Bison: {
    gestationDays: 283,
    weanDays: 210,
    rebreedDays: 60,
    birthLabel: 'Calving',
    maleLabel: 'Bull',
    femaleLabel: 'Cow',
    offspringLabel: 'Calf',
  },
  'Water Buffalo': {
    gestationDays: 310,
    weanDays: 210,
    rebreedDays: 60,
    birthLabel: 'Calving',
    maleLabel: 'Bull',
    femaleLabel: 'Cow',
    offspringLabel: 'Calf',
  },
  Deer: {
    gestationDays: 201,
    weanDays: 100,
    rebreedDays: 140,
    birthLabel: 'Fawning',
    maleLabel: 'Buck / Stag',
    femaleLabel: 'Doe / Hind',
    offspringLabel: 'Fawn',
  },
  Elk: {
    gestationDays: 250,
    weanDays: 120,
    rebreedDays: 115,
    birthLabel: 'Calving',
    maleLabel: 'Bull',
    femaleLabel: 'Cow',
    offspringLabel: 'Calf',
  },
  Camel: {
    gestationDays: 390,
    weanDays: 270,
    rebreedDays: 90,
    birthLabel: 'Calving',
    maleLabel: 'Bull',
    femaleLabel: 'Cow',
    offspringLabel: 'Calf',
  },
  Chicken: {
    gestationDays: 21,
    weanDays: 42,
    rebreedDays: 14,
    birthLabel: 'Hatching',
    maleLabel: 'Rooster / Cock',
    femaleLabel: 'Hen',
    offspringLabel: 'Chick',
  },
  Duck: {
    gestationDays: 28,
    weanDays: 49,
    rebreedDays: 14,
    birthLabel: 'Hatching',
    maleLabel: 'Drake',
    femaleLabel: 'Hen / Duck',
    offspringLabel: 'Duckling',
  },
  Goose: {
    gestationDays: 30,
    weanDays: 56,
    rebreedDays: 21,
    birthLabel: 'Hatching',
    maleLabel: 'Gander',
    femaleLabel: 'Goose',
    offspringLabel: 'Gosling',
  },
  Turkey: {
    gestationDays: 28,
    weanDays: 56,
    rebreedDays: 14,
    birthLabel: 'Hatching',
    maleLabel: 'Tom',
    femaleLabel: 'Hen',
    offspringLabel: 'Poult',
  },
  Quail: {
    gestationDays: 18,
    weanDays: 28,
    rebreedDays: 7,
    birthLabel: 'Hatching',
    maleLabel: 'Cock / Male',
    femaleLabel: 'Hen',
    offspringLabel: 'Chick',
  },
  Emu: {
    gestationDays: 52,
    weanDays: 90,
    rebreedDays: 30,
    birthLabel: 'Hatching',
    maleLabel: 'Male',
    femaleLabel: 'Female',
    offspringLabel: 'Chick',
  },
  Hedgehog: {
    gestationDays: 35,
    weanDays: 42,
    rebreedDays: 60,
    birthLabel: 'Birth',
    maleLabel: 'Boar',
    femaleLabel: 'Sow',
    offspringLabel: 'Hoglet',
  },
};
export function deterministicEntityId(prefix: string, species: string, rawKey: string): string {
  return `hb-${prefix}-${slugifySegment(species, '')}-${slugifySegment(rawKey, '')}`;
}

export function formatCustomSpeciesDisplayName(raw: string): string {
  const clean = raw.trim().replace(/\s+/g, ' ');
  if (!clean) return 'Rabbit';
  // If user already typed mixed capitalization (e.g. "McNab Dog"), preserve it; otherwise Title Case words
  const isAllLowerOrAllUpper =
    clean === clean.toLowerCase() || (clean.length > 3 && clean === clean.toUpperCase());
  if (!isAllLowerOrAllUpper) {
    return clean.charAt(0).toUpperCase() + clean.slice(1);
  }
  return clean
    .toLowerCase()
    .split(' ')
    .map((word) => (word ? word.charAt(0).toUpperCase() + word.slice(1) : ''))
    .join(' ');
}

export function normalizeSpeciesName(
  rawSpecies: string | undefined,
  fileBaseName: string,
  existingProfiles: SpeciesProfile[],
  fallbackSpecies: string
): string {
  const tryMatch = (candidate: string): string | null => {
    const trimmed = candidate.trim();
    if (!trimmed) return null;
    const existingDirect = existingProfiles.find((p) => isSameSpecies(p.name, trimmed));
    if (existingDirect) return existingDirect.name;

    const presetDirect = PREDEFINED_SPECIES_PRESETS.find((p) => isSameSpecies(p.name, trimmed));
    if (presetDirect) return presetDirect.name;

    const key = trimmed.toLowerCase().replace(/[^a-z]/g, '');
    if (SPECIES_SYNONYMS[key]) {
      const mapped = SPECIES_SYNONYMS[key];
      const existing = existingProfiles.find((p) => isSameSpecies(p.name, mapped));
      return existing ? existing.name : mapped;
    }
    return formatCustomSpeciesDisplayName(trimmed);
  };

  if (rawSpecies && rawSpecies.trim()) {
    const direct = tryMatch(rawSpecies);
    if (direct) return direct;
  }

  // Check filename tokens (e.g. "goats.csv", "sheep_animals.csv", "cattle_export.csv")
  const fileTokens = fileBaseName
    .toLowerCase()
    .replace(/\.[^.]+$/, '')
    .split(/[^a-z]+/);
  for (const tok of fileTokens) {
    if (SPECIES_SYNONYMS[tok]) {
      const mapped = SPECIES_SYNONYMS[tok];
      const existing = existingProfiles.find((p) => isSameSpecies(p.name, mapped));
      return existing ? existing.name : mapped;
    }
  }

  const resolvedFallback = tryMatch(fallbackSpecies);
  return resolvedFallback || 'Rabbit';
}

export function parseHerdBossSex(raw: string | undefined): { sex: BiologicalSex; castratedNote?: string } {
  const s = (raw || '').trim().toLowerCase();
  if (!s) return { sex: 'Unknown' };

  if (/\b(?:steer|wether|barrow|gelding|neuter|neutered|castrated)\b/.test(s)) {
    return { sex: 'Male', castratedNote: `Recorded sex/status in HerdBoss: ${raw!.trim()}` };
  }
  if (/\b(?:spayed|freemartin)\b/.test(s)) {
    return { sex: 'Female', castratedNote: `Recorded sex/status in HerdBoss: ${raw!.trim()}` };
  }
  if (
    s === 'm' ||
    s === 'male' ||
    /\b(?:bull|buck|buckling|ram|boar|sire|stallion|jack|cock|rooster|macho|hob|dog|intact male)\b/.test(
      s
    )
  ) {
    return { sex: 'Male' };
  }
  if (
    s === 'f' ||
    s === 'female' ||
    /\b(?:cow|heifer|doe|doeling|ewe|ewes|sow|gilt|dam|mare|jenny|hen|hembra|jill|bitch|intact female)\b/.test(
      s
    )
  ) {
    return { sex: 'Female' };
  }
  return { sex: 'Unknown' };
}

export function parseHerdBossAnimalStatus(
  rawStatus: string | undefined,
  rawSoldDate?: string,
  rawDeathDate?: string,
  rawReferenceFlag?: string,
  rawArchivedFlag?: string,
  rawActiveFlag?: string
): AnimalStatus {
  if (rawDeathDate && rawDeathDate.trim()) return 'Deceased';
  if (rawSoldDate && rawSoldDate.trim()) return 'Sold';

  const arch = (rawArchivedFlag || '').trim().toLowerCase();
  if (arch === 'true' || arch === '1' || arch === 'yes' || arch === 'y' || arch === 'archived') {
    return 'Archived';
  }

  const act = (rawActiveFlag || '').trim().toLowerCase();
  if (act === 'false' || act === '0' || act === 'no' || act === 'n' || act === 'inactive') {
    return 'Archived';
  }

  const s = (rawStatus || '').trim().toLowerCase();
  if (!s) return 'Active';
  if (/\b(?:dead|deceased|died|culled|cull|butchered|harvested|euthanized|lost)\b/.test(s)) {
    return 'Deceased';
  }
  if (/\b(?:sold|sale|transferred|marketed)\b/.test(s)) {
    return 'Sold';
  }
  // Only an explicit retired status maps to Retired; a reference flag or a pedigree/ancestor
  // word is not a keeper's status choice.
  if (/\bretired\b/.test(s)) {
    return 'Retired';
  }
  if (/\b(?:archived|inactive|not active|non-active)\b/.test(s)) {
    return 'Archived';
  }
  if (/\b(?:kit|pup|puppy|chick)\b/.test(s)) {
    return 'Kit';
  }
  if (/\b(?:junior|weanling|nursing|kid|calf|lamb|cria|foal|feeder)\b/.test(s)) {
    return 'Junior';
  }
  return 'Active';
}

/** One archive entry whose table could not be parsed at all; never aborts the rest of the import. */
/** Where an entry that could not be read lives. It carries no parser text: none is ever shown. */
export interface HerdBossEntryParseError {
  archiveName: string;
  entryPath: string;
}

export function buildNormalizedTablesFromEntry(
  entry: VirtualArchiveEntry,
  onParseError: (error: HerdBossEntryParseError) => void
): NormalizedTable[] {
  if (entry.isMediaOrBinary || !entry.textContent) return [];

  if (entry.extension === 'json') {
    try {
      const parsed = JSON.parse(entry.textContent);
      const out: NormalizedTable[] = [];

      const convertObjArray = (nameSuffix: string, arr: unknown[]) => {
        if (arr.length > MAX_CSV_ROWS) {
          throw new Error(
            `JSON table has more than ${MAX_CSV_ROWS.toLocaleString('en-US')} rows.`
          );
        }
        const validObjs = arr.filter((x) => x && typeof x === 'object' && !Array.isArray(x)) as Array<
          Record<string, unknown>
        >;
        if (validObjs.length === 0) return;
        const headerSet = new Set<string>();
        for (const item of validObjs) {
          for (const k of Object.keys(item)) headerSet.add(k);
        }
        const headers = Array.from(headerSet).filter((h) => isSafeRecordKey(h));
        const normHeaderMap = new Map<string, string>();
        for (const h of headers) normHeaderMap.set(normalizeColumnKey(h), h);
        const rows = validObjs.map((item) => {
          const r: Record<string, string> = Object.create(null);
          for (const h of headers) {
            if (!isSafeRecordKey(h)) continue;
            const v = item[h];
            r[h] =
              v === null || v === undefined
                ? ''
                : typeof v === 'object'
                ? JSON.stringify(v)
                : String(v).trim();
          }
          return r;
        });
        out.push({
          archiveName: entry.archiveName,
          entryPath: nameSuffix ? `${entry.entryPath}#${nameSuffix}` : entry.entryPath,
          baseName: nameSuffix || entry.baseName,
          headers,
          normHeaderMap,
          rows,
        });
      };

      if (Array.isArray(parsed)) {
        convertObjArray('', parsed);
      } else if (parsed && typeof parsed === 'object') {
        for (const [key, val] of Object.entries(parsed)) {
          if (Array.isArray(val)) {
            convertObjArray(key, val);
          }
        }
      }
      return out;
    } catch {
      // `return []` alone made a malformed entry indistinguishable from an empty table, so the
      // import reported success with fewer animals. The caller collects the entry and warns; the
      // parser's own message is dropped here, because a keeper never reads it.
      onParseError({ archiveName: entry.archiveName, entryPath: entry.entryPath });
      return [];
    }
  }

  if (entry.extension === 'csv' || entry.extension === 'tsv' || entry.extension === 'txt') {
    const { headers, rows } = parseDelimitedTable(entry.textContent);
    if (headers.length === 0) return [];
    const normHeaderMap = new Map<string, string>();
    for (const h of headers) {
      const nk = normalizeColumnKey(h);
      if (nk && !normHeaderMap.has(nk)) normHeaderMap.set(nk, h);
    }
    return [
      {
        archiveName: entry.archiveName,
        entryPath: entry.entryPath,
        baseName: entry.baseName,
        headers,
        normHeaderMap,
        rows,
      },
    ];
  }

  return [];
}

export function pickCell(
  row: Record<string, string>,
  normHeaderMap: Map<string, string>,
  usedCols: Set<string>,
  candidates: string[]
): string {
  for (const cand of candidates) {
    const actual = normHeaderMap.get(cand);
    if (actual !== undefined) {
      usedCols.add(actual);
      const val = row[actual];
      if (val !== undefined && val !== '') return val;
    }
  }
  return '';
}

export function hasAnyColumn(normHeaderMap: Map<string, string>, candidates: string[]): boolean {
  return candidates.some((c) => normHeaderMap.has(c));
}

export function classifyHerdBossTable(table: NormalizedTable): ImportedTableClassification {
  const fname = table.baseName.toLowerCase();
  const h = table.normHeaderMap;

  // 0. Photo / Image / Attachment Manifest tables (often 1-to-many rows per animal with captions/notes)
  // Must run BEFORE `notes_tasks` so multi-photo manifests aren't misclassified as CareLogs!
  if (
    (/\b(?:photo|photos|image|images|picture|pictures|media|attachment|attachments|gallery)\b/.test(
      fname
    ) &&
      !hasAnyColumn(h, ['sex', 'gender', 'birthdate', 'dob', 'sire', 'dam'])) ||
    (hasAnyColumn(h, [
      'filename',
      'filepath',
      'photofile',
      'imagefile',
      'photourl',
      'imageurl',
      'mimetype',
      'contenttype',
    ]) &&
      !hasAnyColumn(h, ['sex', 'gender', 'birthdate', 'dob', 'sire', 'dam']))
  ) {
    return 'media_manifest';
  }

  // 1. Weight logs
  if (
    /\b(?:weight|weights|weigh|weighin|weighins)\b/.test(fname) ||
    (hasAnyColumn(h, ['weight', 'weightlbs', 'weightkg', 'weightvalue']) &&
      hasAnyColumn(h, ['weighdate', 'weightdate', 'date', 'recordedat']) &&
      !hasAnyColumn(h, ['sex', 'gender', 'birthdate', 'dob']))
  ) {
    return 'weights';
  }

  // 2. Treatments / Medications / Health / Hoof / Breeding Soundness
  if (
    /\b(?:treatment|treatments|medication|medications|medicine|health|vaccine|vaccination|vaccinations|deworm|parasite|hoof|shearing|vet|medical)\b/.test(
      fname
    ) ||
    hasAnyColumn(h, [
      'medication',
      'medicine',
      'drug',
      'dosage',
      'dose',
      'withdrawaldate',
      'meatwithdrawal',
      'milkwithdrawal',
      'treatment',
      'treatmenttype',
      'vaccine',
      'famacha',
    ])
  ) {
    return 'treatments_care';
  }

  // 3. Breedings / Matings / Exposures / Pregnancies / Birthing
  if (
    /\b(?:breeding|breedings|mating|matings|exposure|exposures|pregnancy|pregnancies|kidding|lambing|calving|kindling|farrowing|whelping|litter|litters|birth|births)\b/.test(
      fname
    ) ||
    (hasAnyColumn(h, [
      'breddate',
      'breedingdate',
      'matingdate',
      'exposurestart',
      'startdate',
      'duedate',
      'expectedduedate',
      'kiddingdate',
      'lambingdate',
      'calvingdate',
      'kindlingdate',
    ]) &&
      hasAnyColumn(h, [
        'sire',
        'sireid',
        'siretag',
        'sirename',
        'male',
        'buck',
        'ram',
        'bull',
        'dam',
        'damid',
        'damtag',
        'damname',
        'female',
        'doe',
        'ewe',
        'cow',
      ]))
  ) {
    return 'breedings';
  }

  // 4. Dedicated Pedigree / Parent Link table (without full animal demographics)
  // The separators are spelled out instead of using \b: `_` is a word character to JS, so
  // `\bpedigree\b` never matched `pedigree_links.csv` and that link table fell through to the
  // animals rule below, where its sex-less rows overwrote the full animal records it pointed at.
  if (
    /(?:^|[^a-z0-9])(?:pedigree|lineage|parent|ancestor)s?(?:[^a-z0-9]|$)/.test(fname) &&
    !hasAnyColumn(h, ['sex', 'gender', 'birthdate', 'dob'])
  ) {
    return 'pedigree_links';
  }

  // 5. Groups / Herds / Pastures / Pens / Locations
  if (
    /\b(?:group|groups|pasture|pastures|pen|pens|paddock|location|locations|cage|cages)\b/.test(
      fname
    ) &&
    !hasAnyColumn(h, ['sex', 'gender', 'birthdate', 'dob', 'sire', 'dam'])
  ) {
    return 'cages_groups';
  }

  // 6. Shows / Exhibitions
  if (
    /\b(?:show|shows|exhibition|fair|award|awards|leg|legs)\b/.test(fname) &&
    hasAnyColumn(h, ['showdate', 'eventdate', 'showname', 'judge', 'placing', 'class'])
  ) {
    return 'shows';
  }

  // 7. Animals / Herd / Stock / Reference Ancestors
  if (
    /\b(?:animal|animals|herd|flock|livestock|stock|goat|goats|sheep|cattle|cow|cows|rabbit|rabbits|pig|pigs|swine|dog|dogs|alpaca|alpacas|reference)\b/.test(
      fname
    ) ||
    (hasAnyColumn(h, [
      'name',
      'animalname',
      'tag',
      'primarytag',
      'visualtag',
      'eartag',
      'tattoo',
      'eid',
      'registrationnumber',
    ]) &&
      hasAnyColumn(h, [
        'sex',
        'gender',
        'birthdate',
        'dob',
        'breed',
        'sire',
        'dam',
        'sireid',
        'damid',
      ]))
  ) {
    return 'animals';
  }

  // 8. Notes / Tasks / Reminders
  if (
    /\b(?:note|notes|journal|task|tasks|reminder|reminders|todo|chore|observation)\b/.test(
      fname
    ) ||
    hasAnyColumn(h, ['note', 'notes', 'comment', 'comments', 'duedate', 'task', 'title'])
  ) {
    return 'notes_tasks';
  }

  return 'metadata_other';
}

export function createMissingSpeciesProfile(
  speciesName: string,
  sortOrder: number,
  ts: string,
  override?: CustomSpeciesImportOverride
): SpeciesProfile {
  const preset = PREDEFINED_SPECIES_PRESETS.find((p) => isSameSpecies(p.name, speciesName));
  if (preset && !override) {
    return {
      ...preset,
      sortOrder,
      createdAt: ts,
      updatedAt: ts,
    };
  }
  const customBase = preset
    ? {
        gestationDays: preset.gestationDays,
        weanDays: preset.weanDaysAfterBirth,
        rebreedDays: preset.rebreedDaysAfterBirth,
        birthLabel: preset.birthEventLabel,
        maleLabel: preset.maleLabel,
        femaleLabel: preset.femaleLabel,
        offspringLabel: preset.offspringLabel,
      }
    : CUSTOM_SPECIES_DEFAULTS[speciesName] || {
        gestationDays: 145,
        weanDays: 60,
        rebreedDays: 45,
        birthLabel: 'Birth',
        maleLabel: 'Sire',
        femaleLabel: 'Dam',
        offspringLabel: 'Offspring',
      };

  const gestationDays = Math.max(
    1,
    Math.round(override?.gestationDays ?? customBase.gestationDays)
  );
  const weanDays = Math.max(1, Math.round(override?.weanDaysAfterBirth ?? customBase.weanDays));
  const rebreedDays = Math.max(
    1,
    Math.round(override?.rebreedDaysAfterBirth ?? customBase.rebreedDays)
  );
  const birthLabel = (override?.birthEventLabel || '').trim() || customBase.birthLabel;
  const maleLabel = (override?.maleLabel || '').trim() || customBase.maleLabel;
  const femaleLabel = (override?.femaleLabel || '').trim() || customBase.femaleLabel;
  const offspringLabel = (override?.offspringLabel || '').trim() || customBase.offspringLabel;

  return {
    id: preset?.id || `species-${slugifySegment(speciesName, '')}`,
    name: speciesName,
    sortOrder,
    gestationDays,
    rebreedDaysAfterBirth: rebreedDays,
    weanDaysAfterBirth: weanDays,
    birthEventLabel: birthLabel,
    maleLabel,
    femaleLabel,
    offspringLabel,
    exampleBreeds: preset?.exampleBreeds || [],
    milestones: preset?.milestones || [
      {
        label: 'Pregnancy / Fertility Check',
        relativeTo: 'AFTER_BRED',
        daysOffset: Math.max(5, Math.round(gestationDays * 0.25)),
        category: 'Palpation',
        priority: 'Normal',
      },
      {
        label: `Prepare ${birthLabel} Pen`,
        relativeTo: 'BEFORE_BIRTH',
        daysOffset: Math.min(7, Math.max(2, Math.round(gestationDays * 0.08))),
        category: 'Nestbox',
        priority: 'High',
      },
      {
        label: `Wean ${offspringLabel}s`,
        relativeTo: 'AFTER_BIRTH',
        daysOffset: weanDays,
        category: 'Weaning',
        priority: 'High',
      },
    ],
    createdAt: ts,
    updatedAt: ts,
  };
}
