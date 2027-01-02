/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Lists the spreadsheet columns an animal record can use, and how each one maps to a field in the app.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Animal CSV Field Definitions & Schema Mapping Config (`@app/animalCsvConfig.ts`).
 */

import { parseFlexibleWeightToGrams } from '@engine/codecs/index';
import { isUnsettledDotDate } from '@engine/codecs/archiveAndCsvUtils';
import { type Animal, formatWeight, normalizeAnimalStatus, type WeightUnit } from '../domain/models';
import type { CsvExportSchema } from '@features/csv-exporter';
import {
  type CsvFieldDefinition,
  type CsvSchemaConfig,
  normalizeDateStringIso,
} from '@features/csv-importer';
import { parseDollarsToCents } from '../domain/models';
import type { AnimalCustomFieldsMap } from '../domain/customSpeciesFields';

/** Reads a stored custom-field map back from its JSON cell, and drops a cell it cannot read. */
const readCustomFieldsCell = (raw: unknown): AnimalCustomFieldsMap | undefined => {
  if (typeof raw !== 'string' || !raw.trim()) return undefined;
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return undefined;
    const map = parsed as AnimalCustomFieldsMap;
    return Object.keys(map).length ? map : undefined;
  } catch {
    return undefined;
  }
};
import {
  normalizeAnimalSex,
  validateAnimalProfile,
} from './animalProfileSchema';

export type AnimalCsvFieldKey =
  | 'name'
  | 'tattoo'
  | 'species'
  | 'breed'
  | 'variety'
  | 'sex'
  | 'status'
  | 'birthDateIso'
  | 'weight'
  | 'weightUnit'
  | 'sireId'
  | 'damId'
  | 'registrationNumber'
  | 'grandChampionNumber'
  | 'legsCount'
  | 'genotypeRaw'
  | 'cageLocation'
  | 'breederName'
  | 'ownerName'
  | 'notes'
  | 'soldDateIso'
  | 'salePrice'
  | 'buyerName'
  | 'purchaseCost'
  | 'forSale'
  | 'askingPrice'
  | 'saleNotes'
  | 'deceasedDateIso'
  | 'deathCause'
  | 'culled'
  | 'cullKind'
  | 'cullDateIso'
  | 'cullReason'
  | 'customFields';

const INVALID_BIRTH_DATE = '__invalid_date__';
const UNSETTLED_BIRTH_DATE = '__unsettled_date__';

/** Reads a date cell, keeping only a date the app can store. */
const readDateCell = (raw: unknown): string =>
  typeof raw === 'string' && raw.trim() ? normalizeDateStringIso(raw.trim()) || '' : '';

/** Reads a yes/no cell, so a boolean field survives a round trip. */
const readFlagCell = (raw: unknown): boolean | undefined => {
  if (typeof raw !== 'string') return undefined;
  const clean = raw.trim().toLowerCase();
  if (!clean) return undefined;
  if (['yes', 'y', 'true', '1'].includes(clean)) return true;
  if (['no', 'n', 'false', '0'].includes(clean)) return false;
  return undefined;
};

/** Writes a boolean field as a spreadsheet yes/no cell. */
const writeFlagCell = (value: boolean | undefined): string =>
  value === undefined ? '' : value ? 'yes' : 'no';

/** Writes cents as a plain dollar cell so no rounding happens on the way out. */
const writeMoneyCell = (cents: number | undefined): string =>
  typeof cents === 'number' && Number.isFinite(cents) ? (cents / 100).toFixed(2) : '';

const ANIMAL_CSV_FIELDS: readonly CsvFieldDefinition<AnimalCsvFieldKey>[] = [
  {
    key: 'name',
    label: 'Animal Name',
    aliases: ['name', 'animalname', 'registeredname', 'callname', 'rabbitname', 'goatname'],
  },
  {
    key: 'tattoo',
    label: 'ID',
    aliases: [
      'tattoo',
      'eartattoo',
      'earid',
      'earnumber',
      'tattooid',
      'eartag',
      'tag',
      'tagnumber',
      'primarytag',
      'animalid',
      'eid',
    ],
  },
  {
    key: 'species',
    label: 'Species',
    aliases: ['species', 'animaltype', 'type', 'livestock'],
  },
  {
    key: 'breed',
    label: 'Breed',
    aliases: ['breed', 'primarybreed'],
  },
  {
    key: 'variety',
    label: 'Variety / Color',
    aliases: ['variety', 'color', 'coatcolor', 'coat', 'markings'],
  },
  {
    key: 'sex',
    label: 'Sex',
    aliases: ['sex', 'gender'],
    normalize: (raw) => normalizeAnimalSex(raw),
  },
  {
    key: 'status',
    label: 'Status',
    aliases: ['status', 'animalstatus', 'state'],
    normalize: (raw) => normalizeAnimalStatus(raw),
  },
  {
    key: 'birthDateIso',
    label: 'Birth Date',
    aliases: [
      'dob',
      'birthdate',
      'birthdatedob',
      'dateofbirth',
      'born',
      'kindled',
      'kidded',
      'whelped',
      'lambed',
      'farrowed',
      'foaled',
      'calved',
      'hatched',
    ],
    normalize: (raw) => {
      const trimmed = raw.trim();
      if (!trimmed) return '';
      const iso = normalizeDateStringIso(trimmed);
      if (iso) return iso;
      return isUnsettledDotDate(trimmed) ? UNSETTLED_BIRTH_DATE : INVALID_BIRTH_DATE;
    },
    validate: (val) => {
      if (val === UNSETTLED_BIRTH_DATE) return 'A date the file does not settle is not read.';
      return val === INVALID_BIRTH_DATE ? 'Unrecognized birth date format' : null;
    },
  },
  // The exit, sale, death and cull columns keep a Full All-Fields CSV lossless (FIX-162).
  { key: 'soldDateIso', label: 'Sold Date', aliases: ['solddate', 'saledate', 'dateofsale', 'sold'] },
  { key: 'salePrice', label: 'Sale Price', aliases: ['saleprice', 'soldprice', 'saleamount'] },
  { key: 'buyerName', label: 'Buyer Name', aliases: ['buyer', 'buyername', 'soldto'] },
  { key: 'purchaseCost', label: 'Purchase Cost', aliases: ['purchasecost', 'cost', 'purchaseprice'] },
  { key: 'forSale', label: 'For Sale', aliases: ['forsale', 'listed'] },
  { key: 'askingPrice', label: 'Asking Price', aliases: ['askingprice', 'listprice'] },
  { key: 'saleNotes', label: 'Sale Notes', aliases: ['salenotes', 'salenote'] },
  { key: 'deceasedDateIso', label: 'Deceased Date', aliases: ['deceaseddate', 'died', 'deathdate', 'dateofdeath'] },
  { key: 'deathCause', label: 'Death Cause', aliases: ['deathcause', 'causeofdeath'] },
  { key: 'culled', label: 'Culled', aliases: ['culled', 'cull'] },
  { key: 'cullKind', label: 'Cull Kind', aliases: ['cullkind', 'culltype'] },
  { key: 'cullDateIso', label: 'Cull Date', aliases: ['culldate', 'dateofcull'] },
  { key: 'cullReason', label: 'Cull Reason', aliases: ['cullreason', 'reasonforcull'] },
  { key: 'customFields', label: 'Custom Fields', aliases: ['customfields', 'custom'] },
  {
    key: 'weight',
    label: 'Weight',
    aliases: ['weight', 'wt', 'weightlbs', 'weightkg', 'currentweight', 'lbs'],
  },
  {
    key: 'weightUnit',
    label: 'Weight Unit',
    aliases: ['weightunit', 'wtunit', 'unit'],
  },
  {
    key: 'sireId',
    label: 'Sire',
    aliases: [
      'sireid',
      'sire',
      'sirename',
      'siretag',
      'father',
      'buck',
      'ram',
      'bull',
      'stallion',
      'boar',
      'rooster',
      'billy',
    ],
  },
  {
    key: 'damId',
    label: 'Dam',
    aliases: [
      'damid',
      'dam',
      'damname',
      'damtag',
      'mother',
      'doe',
      'ewe',
      'cow',
      'mare',
      'sow',
      'hen',
      'nanny',
    ],
  },
  {
    key: 'registrationNumber',
    label: 'Registration No.',
    aliases: ['registrationnumber', 'regnumber', 'regno', 'reg', 'arbareg'],
  },
  {
    key: 'grandChampionNumber',
    label: 'Grand Champion No.',
    aliases: ['grandchampionnumber', 'grandchampionno', 'gcnumber', 'gcno', 'gc'],
  },
  {
    key: 'legsCount',
    label: 'Show Legs',
    aliases: ['legscount', 'legs', 'showlegs'],
    type: 'integer',
    defaultValue: 0,
  },
  {
    key: 'genotypeRaw',
    label: 'Genotype',
    aliases: ['genotyperaw', 'genotype', 'colorcode'],
  },
  {
    key: 'cageLocation',
    label: 'Cage / Pen Location',
    aliases: ['cagelocation', 'cage', 'pen', 'hutch', 'location', 'stall'],
  },
  {
    key: 'breederName',
    label: 'Breeder Name',
    aliases: ['breedername', 'breeder'],
  },
  {
    key: 'ownerName',
    label: 'Owner Name',
    aliases: ['ownername', 'owner'],
  },
  {
    key: 'notes',
    label: 'Notes',
    aliases: ['notes', 'comments', 'remarks', 'memo'],
  },
];

export interface AnimalCsvConfigOptions {
  fallbackSpecies?: string;
  defaultWeightUnit?: string;
}

export function createAnimalCsvSchemaConfig(
  options: AnimalCsvConfigOptions = {}
): CsvSchemaConfig<Animal, AnimalCsvFieldKey> {
  const fallbackSpecies = (options.fallbackSpecies || '').trim() || 'Rabbit';

  return {
    schemaId: 'pedigree-animal-profile-v1',
    fields: ANIMAL_CSV_FIELDS,
    mapRecord(mappedValues) {
      const rawWeight = typeof mappedValues.weight === 'string' ? mappedValues.weight : '';
      const rawUnit =
        typeof mappedValues.weightUnit === 'string' && mappedValues.weightUnit.trim()
          ? mappedValues.weightUnit
          : options.defaultWeightUnit;
      const weightGrams = rawWeight ? parseFlexibleWeightToGrams(rawWeight, rawUnit) : 0;

      const species =
        typeof mappedValues.species === 'string' && mappedValues.species.trim()
          ? mappedValues.species.trim()
          : fallbackSpecies;

      const rawName = typeof mappedValues.name === 'string' ? mappedValues.name.trim() : '';
      const rawTattoo = typeof mappedValues.tattoo === 'string' ? mappedValues.tattoo.trim() : '';

      const validated = validateAnimalProfile(
        {
          // The same fallback the hub reader gives a row (`pedigreeImportEngine.ts`: name, else
          // tattoo), so a tag-only row reads the same through both import doors (IMP-625). Its
          // third level, `Imported Animal`, is never reached from a CSV row: a row with neither a
          // name nor a tag is skipped by both doors, and naming it here would invent an animal the
          // hub reader leaves behind.
          name: rawName || rawTattoo,
          tattoo: rawTattoo,
          species,
          breed: typeof mappedValues.breed === 'string' ? mappedValues.breed : '',
          variety: typeof mappedValues.variety === 'string' ? mappedValues.variety : '',
          sex: mappedValues.sex as Animal['sex'],
          status: mappedValues.status as Animal['status'],
          birthDateIso:
            typeof mappedValues.birthDateIso === 'string' &&
            mappedValues.birthDateIso !== INVALID_BIRTH_DATE &&
            mappedValues.birthDateIso !== UNSETTLED_BIRTH_DATE
              ? mappedValues.birthDateIso
              : '',
          weightGrams,
          sireId: typeof mappedValues.sireId === 'string' ? mappedValues.sireId : '',
          damId: typeof mappedValues.damId === 'string' ? mappedValues.damId : '',
          registrationNumber:
            typeof mappedValues.registrationNumber === 'string'
              ? mappedValues.registrationNumber
              : '',
          grandChampionNumber:
            typeof mappedValues.grandChampionNumber === 'string'
              ? mappedValues.grandChampionNumber
              : '',
          legsCount: typeof mappedValues.legsCount === 'number' ? mappedValues.legsCount : 0,
          genotypeRaw:
            typeof mappedValues.genotypeRaw === 'string' ? mappedValues.genotypeRaw : '',
          cageLocation:
            typeof mappedValues.cageLocation === 'string' ? mappedValues.cageLocation : '',
          breederName:
            typeof mappedValues.breederName === 'string' ? mappedValues.breederName : '',
          ownerName:
            typeof mappedValues.ownerName === 'string' ? mappedValues.ownerName : '',
          notes: typeof mappedValues.notes === 'string' ? mappedValues.notes : '',
          soldDateIso: readDateCell(mappedValues.soldDateIso),
          salePriceCents: parseDollarsToCents(
            typeof mappedValues.salePrice === 'string' ? mappedValues.salePrice : ''
          ),
          buyerName: typeof mappedValues.buyerName === 'string' ? mappedValues.buyerName : '',
          purchaseCostCents: parseDollarsToCents(
            typeof mappedValues.purchaseCost === 'string' ? mappedValues.purchaseCost : ''
          ),
          forSale: readFlagCell(mappedValues.forSale),
          askingPriceCents: parseDollarsToCents(
            typeof mappedValues.askingPrice === 'string' ? mappedValues.askingPrice : ''
          ),
          saleNotes: typeof mappedValues.saleNotes === 'string' ? mappedValues.saleNotes : '',
          deceasedDateIso: readDateCell(mappedValues.deceasedDateIso),
          deathCause: typeof mappedValues.deathCause === 'string' ? mappedValues.deathCause : '',
          culled: readFlagCell(mappedValues.culled),
          cullKind:
            typeof mappedValues.cullKind === 'string' && mappedValues.cullKind.trim()
              ? (mappedValues.cullKind.trim().toLowerCase() === 'hard' ? 'Hard' : 'Soft')
              : undefined,
          cullDateIso: readDateCell(mappedValues.cullDateIso),
          cullReason: typeof mappedValues.cullReason === 'string' ? mappedValues.cullReason : '',
          customFields: readCustomFieldsCell(mappedValues.customFields),
        },
        fallbackSpecies
      );
      return validated.record;
    },
    validateRecord(record) {
      return validateAnimalProfile(record, fallbackSpecies).errors;
    },
  };
}

export function createAnimalCsvExportSchema(options: {
  animalById?: ReadonlyMap<string, Animal>;
  weightUnit?: WeightUnit;
} = {}): CsvExportSchema<Animal> {
  const unit = options.weightUnit || 'lbs_oz';
  const formatParent = (rawId: string) => {
    const clean = (rawId || '').trim();
    if (!clean) return '';
    const parent = options.animalById?.get(clean);
    if (!parent) return clean;
    return parent.tattoo ? `${parent.name} (${parent.tattoo})` : parent.name;
  };

  return {
    schemaId: 'pedigree-animal-profile-export-v1',
    includeBom: true,
    lineEnding: '\r\n',
    columns: [
      { key: 'name', header: 'Animal Name', format: (a) => a.name },
      { key: 'tattoo', header: 'ID', format: (a) => a.tattoo },
      { key: 'species', header: 'Species', format: (a) => a.species },
      { key: 'breed', header: 'Breed', format: (a) => a.breed },
      { key: 'variety', header: 'Variety / Color', format: (a) => a.variety },
      { key: 'sex', header: 'Sex', format: (a) => a.sex },
      { key: 'status', header: 'Status', format: (a) => a.status },
      { key: 'birthDateIso', header: 'Birth Date', format: (a) => a.birthDateIso },
      { key: 'weight', header: 'Weight', format: (a) => (a.weightGrams > 0 ? formatWeight(a.weightGrams, unit) : '') },
      { key: 'weightUnit', header: 'Weight Unit', format: () => unit },
      { key: 'sireId', header: 'Sire', format: (a) => formatParent(a.sireId) },
      { key: 'damId', header: 'Dam', format: (a) => formatParent(a.damId) },
      { key: 'registrationNumber', header: 'Registration No.', format: (a) => a.registrationNumber },
      { key: 'grandChampionNumber', header: 'Grand Champion No.', format: (a) => a.grandChampionNumber },
      { key: 'legsCount', header: 'Show Legs', format: (a) => a.legsCount },
      { key: 'genotypeRaw', header: 'Genotype', format: (a) => a.genotypeRaw },
      { key: 'cageLocation', header: 'Cage / Pen Location', format: (a) => a.cageLocation },
      { key: 'breederName', header: 'Breeder Name', format: (a) => a.breederName },
      { key: 'ownerName', header: 'Owner Name', format: (a) => a.ownerName },
      { key: 'notes', header: 'Notes', format: (a) => a.notes },
      { key: 'soldDateIso', header: 'Sold Date', format: (a) => a.soldDateIso || '' },
      { key: 'salePrice', header: 'Sale Price', format: (a) => writeMoneyCell(a.salePriceCents) },
      { key: 'buyerName', header: 'Buyer Name', format: (a) => a.buyerName || '' },
      { key: 'purchaseCost', header: 'Purchase Cost', format: (a) => writeMoneyCell(a.purchaseCostCents) },
      { key: 'forSale', header: 'For Sale', format: (a) => writeFlagCell(a.forSale) },
      { key: 'askingPrice', header: 'Asking Price', format: (a) => writeMoneyCell(a.askingPriceCents) },
      { key: 'saleNotes', header: 'Sale Notes', format: (a) => a.saleNotes || '' },
      { key: 'deceasedDateIso', header: 'Deceased Date', format: (a) => a.deceasedDateIso || '' },
      { key: 'deathCause', header: 'Death Cause', format: (a) => a.deathCause || '' },
      { key: 'culled', header: 'Culled', format: (a) => writeFlagCell(a.culled) },
      { key: 'cullKind', header: 'Cull Kind', format: (a) => a.cullKind || '' },
      { key: 'cullDateIso', header: 'Cull Date', format: (a) => a.cullDateIso || '' },
      { key: 'cullReason', header: 'Cull Reason', format: (a) => a.cullReason || '' },
      {
        key: 'customFields',
        header: 'Custom Fields',
        format: (a) => (a.customFields && Object.keys(a.customFields).length ? JSON.stringify(a.customFields) : ''),
      },
    ],
  };
}
