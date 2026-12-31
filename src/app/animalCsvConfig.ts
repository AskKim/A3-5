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
import {
  type Animal,
  formatWeight,
  getCullKind,
  normalizeAnimalStatus,
  normalizeOwnershipType,
  type WeightUnit,
} from '../domain/models';
import type { CsvExportSchema } from '@features/csv-exporter';
import {
  type CsvFieldDefinition,
  type CsvSchemaConfig,
  normalizeDateStringIso,
} from '@features/csv-importer';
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
  | 'archived'
  | 'needsAttention'
  | 'ownershipType'
  | 'weanedDateIso'
  | 'culled'
  | 'cullKind'
  | 'cullDateIso'
  | 'cullReason'
  | 'deceasedDateIso'
  | 'deathCause'
  | 'soldDateIso'
  | 'salePriceCents'
  | 'purchaseCostCents'
  | 'buyerName'
  | 'forSale'
  | 'askingPriceCents'
  | 'saleNotes';

const INVALID_BIRTH_DATE = '__invalid_date__';
const UNSETTLED_BIRTH_DATE = '__unsettled_date__';

/** Reads a yes/no cell: true, false, or undefined when the cell is blank or unreadable. */
function parseCsvBoolean(raw: string): boolean | undefined {
  const clean = raw.trim().toLowerCase();
  if (!clean) return undefined;
  if (clean === 'yes' || clean === 'true' || clean === '1' || clean === 'y') return true;
  if (clean === 'no' || clean === 'false' || clean === '0' || clean === 'n') return false;
  return undefined;
}

/** Reads a money cell in dollars ("250", "$250.00", "1,299.50") into cents. Blank gives undefined, bad text gives -1. */
function parseCsvMoneyCents(raw: string): number | undefined {
  const cleaned = raw.replace(/[$,\s]/g, '');
  if (!cleaned) return undefined;
  const value = Number(cleaned);
  if (!Number.isFinite(value) || value < 0) return -1;
  return Math.round(value * 100);
}

/** Formats cents back to a plain dollar string for export so a re-import lands on the same cents. */
function formatCsvMoneyCents(cents: number | undefined): string {
  if (typeof cents !== 'number' || !Number.isFinite(cents) || cents <= 0) return '';
  return (cents / 100).toFixed(2);
}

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
      'whelped',
      'kidded',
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
  {
    key: 'archived',
    label: 'Archived',
    aliases: ['archived', 'isarchived'],
    normalize: (raw) => parseCsvBoolean(raw),
  },
  {
    key: 'needsAttention',
    label: 'Needs Attention',
    aliases: ['needsattention', 'flagged'],
    normalize: (raw) => parseCsvBoolean(raw),
  },
  {
    key: 'ownershipType',
    label: 'Ownership',
    aliases: ['ownership', 'ownershiptype', 'ownershipstatus'],
  },
  {
    key: 'weanedDateIso',
    label: 'Weaned Date',
    aliases: ['weaneddate', 'weaned', 'weaneddateiso', 'weaningdate'],
    normalize: (raw) => normalizeDateStringIso(raw.trim()),
  },
  {
    key: 'culled',
    label: 'Culled',
    aliases: ['culled', 'cull'],
    normalize: (raw) => parseCsvBoolean(raw),
  },
  {
    key: 'cullKind',
    label: 'Cull Kind',
    aliases: ['cullkind'],
    normalize: (raw) => {
      const clean = raw.trim().toLowerCase();
      if (clean === 'soft') return 'Soft';
      if (clean === 'hard') return 'Hard';
      return '';
    },
  },
  {
    key: 'cullDateIso',
    label: 'Cull Date',
    aliases: ['culldate', 'culldateiso'],
    normalize: (raw) => normalizeDateStringIso(raw.trim()),
  },
  {
    key: 'cullReason',
    label: 'Cull Reason',
    aliases: ['cullreason'],
  },
  {
    key: 'deceasedDateIso',
    label: 'Deceased Date',
    aliases: ['deceaseddate', 'deceased', 'deathdate', 'datedied', 'died'],
    normalize: (raw) => normalizeDateStringIso(raw.trim()),
  },
  {
    key: 'deathCause',
    label: 'Death Cause',
    aliases: ['deathcause', 'causeofdeath'],
  },
  {
    key: 'soldDateIso',
    label: 'Sold Date',
    aliases: ['solddate', 'sold', 'saledate'],
    normalize: (raw) => normalizeDateStringIso(raw.trim()),
  },
  {
    key: 'salePriceCents',
    label: 'Sale Price',
    aliases: ['saleprice', 'salepricecents'],
    normalize: (raw) => parseCsvMoneyCents(raw),
    validate: (val) => (val === -1 ? 'Sale price must be a number.' : null),
  },
  {
    key: 'purchaseCostCents',
    label: 'Purchase Cost',
    aliases: ['purchasecost', 'purchasecostcents', 'cost'],
    normalize: (raw) => parseCsvMoneyCents(raw),
    validate: (val) => (val === -1 ? 'Purchase cost must be a number.' : null),
  },
  {
    key: 'buyerName',
    label: 'Buyer',
    aliases: ['buyer', 'buyername'],
  },
  {
    key: 'forSale',
    label: 'For Sale',
    aliases: ['forsale', 'listed'],
    normalize: (raw) => parseCsvBoolean(raw),
  },
  {
    key: 'askingPriceCents',
    label: 'Asking Price',
    aliases: ['askingprice', 'askingpricecents'],
    normalize: (raw) => parseCsvMoneyCents(raw),
    validate: (val) => (val === -1 ? 'Asking price must be a number.' : null),
  },
  {
    key: 'saleNotes',
    label: 'Sale Notes',
    aliases: ['salenotes', 'salenote'],
  },
];

export interface AnimalCsvConfigOptions {
  fallbackSpecies?: string;
  defaultWeightUnit?: string;
}

export function createAnimalCsvSchemaConfig(
  options: AnimalCsvConfigOptions = {}
): CsvSchemaConfig<Animal, AnimalCsvFieldKey> {
  const fallbackSpecies = (options.fallbackSpecies || '').trim();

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
          ownerName: typeof mappedValues.ownerName === 'string' ? mappedValues.ownerName : '',
          notes: typeof mappedValues.notes === 'string' ? mappedValues.notes : '',
          ...(typeof mappedValues.archived === 'boolean' ? { archived: mappedValues.archived } : {}),
          ...(typeof mappedValues.needsAttention === 'boolean'
            ? { needsAttention: mappedValues.needsAttention }
            : {}),
          ...(typeof mappedValues.ownershipType === 'string' && mappedValues.ownershipType.trim()
            ? { ownershipType: normalizeOwnershipType(mappedValues.ownershipType, 'Owned') }
            : {}),
          ...(typeof mappedValues.weanedDateIso === 'string' && mappedValues.weanedDateIso
            ? { weanedDateIso: mappedValues.weanedDateIso }
            : {}),
          ...(typeof mappedValues.culled === 'boolean' ? { culled: mappedValues.culled } : {}),
          ...(mappedValues.cullKind === 'Soft' || mappedValues.cullKind === 'Hard'
            ? { cullKind: mappedValues.cullKind }
            : {}),
          ...(typeof mappedValues.cullDateIso === 'string' && mappedValues.cullDateIso
            ? { cullDateIso: mappedValues.cullDateIso }
            : {}),
          ...(typeof mappedValues.cullReason === 'string' && mappedValues.cullReason.trim()
            ? { cullReason: mappedValues.cullReason.trim() }
            : {}),
          ...(typeof mappedValues.deceasedDateIso === 'string' && mappedValues.deceasedDateIso
            ? { deceasedDateIso: mappedValues.deceasedDateIso }
            : {}),
          ...(typeof mappedValues.deathCause === 'string' && mappedValues.deathCause.trim()
            ? { deathCause: mappedValues.deathCause.trim() }
            : {}),
          ...(typeof mappedValues.soldDateIso === 'string' && mappedValues.soldDateIso
            ? { soldDateIso: mappedValues.soldDateIso }
            : {}),
          ...(typeof mappedValues.salePriceCents === 'number' && mappedValues.salePriceCents >= 0
            ? { salePriceCents: mappedValues.salePriceCents }
            : {}),
          ...(typeof mappedValues.purchaseCostCents === 'number' && mappedValues.purchaseCostCents >= 0
            ? { purchaseCostCents: mappedValues.purchaseCostCents }
            : {}),
          ...(typeof mappedValues.buyerName === 'string' && mappedValues.buyerName.trim()
            ? { buyerName: mappedValues.buyerName.trim() }
            : {}),
          ...(typeof mappedValues.forSale === 'boolean' ? { forSale: mappedValues.forSale } : {}),
          ...(typeof mappedValues.askingPriceCents === 'number' && mappedValues.askingPriceCents >= 0
            ? { askingPriceCents: mappedValues.askingPriceCents }
            : {}),
          ...(typeof mappedValues.saleNotes === 'string' && mappedValues.saleNotes.trim()
            ? { saleNotes: mappedValues.saleNotes.trim() }
            : {}),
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
      { key: 'archived', header: 'Archived', format: (a) => (a.archived === undefined ? '' : a.archived ? 'Yes' : 'No') },
      { key: 'needsAttention', header: 'Needs Attention', format: (a) => (a.needsAttention === undefined ? '' : a.needsAttention ? 'Yes' : 'No') },
      { key: 'ownershipType', header: 'Ownership', format: (a) => a.ownershipType || '' },
      { key: 'weanedDateIso', header: 'Weaned Date', format: (a) => a.weanedDateIso || '' },
      { key: 'culled', header: 'Culled', format: (a) => (a.culled === undefined ? '' : a.culled ? 'Yes' : 'No') },
      { key: 'cullKind', header: 'Cull Kind', format: (a) => getCullKind(a) || a.cullKind || '' },
      { key: 'cullDateIso', header: 'Cull Date', format: (a) => a.cullDateIso || '' },
      { key: 'cullReason', header: 'Cull Reason', format: (a) => a.cullReason || '' },
      { key: 'deceasedDateIso', header: 'Deceased Date', format: (a) => a.deceasedDateIso || '' },
      { key: 'deathCause', header: 'Death Cause', format: (a) => a.deathCause || '' },
      { key: 'soldDateIso', header: 'Sold Date', format: (a) => a.soldDateIso || '' },
      { key: 'salePriceCents', header: 'Sale Price', format: (a) => formatCsvMoneyCents(a.salePriceCents) },
      { key: 'purchaseCostCents', header: 'Purchase Cost', format: (a) => formatCsvMoneyCents(a.purchaseCostCents) },
      { key: 'buyerName', header: 'Buyer', format: (a) => a.buyerName || '' },
      { key: 'forSale', header: 'For Sale', format: (a) => (a.forSale === undefined ? '' : a.forSale ? 'Yes' : 'No') },
      { key: 'askingPriceCents', header: 'Asking Price', format: (a) => formatCsvMoneyCents(a.askingPriceCents) },
      { key: 'saleNotes', header: 'Sale Notes', format: (a) => a.saleNotes || '' },
    ],
  };
}
