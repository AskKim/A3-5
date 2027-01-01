/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Reads an Evans XML export (not a `.XPEDX` file) into plain data: the header,
 * every animal, counts for the other sections, and a list of problems instead of guesses. A record
 * with no ear number and no name, an animal whose sire or dam key points at nothing, a missing CID,
 * an unknown section or a broken file is reported in plain words.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure Evans XML reader (`src/domain/importers/evans/evansReader.ts`), EVANS-READER-1 part 1 of 2.
 *
 * Format (`SampleRabbit.XML` from Evans support is the reference; never committed):
 *   <ExportedData>
 *     <Header> ExportTarget, Species, Non-ASCII, ExportDate, XMLExportVersion, ProgramVersion </>
 *     nine sections, each holding <Record> rows:
 *     Animals, Contacts, Winnings, Litters, CritterWeights, LitterWeights, Mileage, PictureMap, Wool
 *   </ExportedData>
 *
 * Tables and fields are sparse: a missing element is an absent value, never a zero or empty string.
 * Links are keys: `SireKey` and `DamKey` resolve against `CID` in Animals. PictureMap holds file names
 * only; no image bytes are in the XML. `Storage_Area` values look like `Active_I:Active` and
 * `Arch._I:Archive`; only those prefixes set `archived`, so an unfamiliar storage area leaves it
 * absent. `Weight` is written in grams with decimals; the app stores whole grams, so it is rounded
 * once here. `Legs` is mapped only when the record carries it (Kim's rule: never invent a value).
 *
 * Part 1 stops at parsed animals plus a mapper into the app's CSV import field names. The
 * Import/Export entry, preview, keeper confirm and Evans writer are part 2 and are not built here.
 */
import {
  normalizeFlexibleDateIso,
  parseCurrencyToCents,
  parseFlexibleWeightToGrams,
} from '@engine/codecs/archiveAndCsvUtils';
import { isIdentifiableImportedAnimal } from '../../importedAnimalCompleteness';
import type { BiologicalSex } from '../../models/primitives';
import { EvansXmlError, parseXmlTree } from './evansXml';
import type { EvansXmlElement } from './evansXml';

/** The nine record sections an Evans XML export carries, in file order. */
const EVANS_SECTIONS = [
  'Animals',
  'Contacts',
  'Winnings',
  'Litters',
  'CritterWeights',
  'LitterWeights',
  'Mileage',
  'PictureMap',
  'Wool',
] as const;

type EvansSectionName = (typeof EVANS_SECTIONS)[number];

/** Header values from `<Header>`, plus every header child as exported. */
interface EvansHeader {
  exportTarget?: string;
  species?: string;
  nonAscii?: string;
  exportDate?: string;
  xmlExportVersion?: string;
  programVersion?: string;
  values: Readonly<Record<string, string>>;
}

/** One animal from `<Animals><Record>`. Every optional field is absent when the file omits it. */
export interface EvansAnimal {
  /** `CID`, the key other sections use for links. */
  key: string;
  earNumber?: string;
  name?: string;
  registrationNumber?: string;
  birthDateIso?: string;
  sex?: BiologicalSex;
  breed?: string;
  variety?: string;
  /** `Weight` in whole grams, rounded from the file's decimal grams. */
  weightGrams?: number;
  /** Raw `Storage_Area`, such as `Active_I:Active` or `Arch._I:Archive`. */
  storageArea?: string;
  /** True for an `Arch.` / `:Archive` storage area, false for `Active` / `:Active`; absent otherwise. */
  archived?: boolean;
  legsCount?: number;
  grandChampionNumber?: string;
  soldDateIso?: string;
  cageLocation?: string;
  breederName?: string;
  notes?: string;
  /** `SireKey` as written, resolved or not. */
  sireKey?: string;
  /** The sire record's `Name` when the key resolves and that record has a name. */
  sireName?: string;
  /** `DamKey` as written, resolved or not. */
  damKey?: string;
  /** The dam record's `Name` when the key resolves and that record has a name. */
  damName?: string;
  /** `DOD`, the death date, normalized to ISO the way `DOB` is. */
  deceasedDateIso?: string;
  /** `SoldFor`, the sale price the file writes in plain dollars, in whole cents. */
  salePriceCents?: number;
  /** `ForSalePrice`, the asking price in plain dollars, in whole cents. */
  askingPriceCents?: number;
  /** `BuyerKey` as written, resolved or not. */
  buyerKey?: string;
  /** The `Contacts` record's name that `BuyerKey` points at, when both resolve. */
  buyerName?: string;
  /** Every non-empty field on the record, for fields this reader does not type yet. */
  fields: Readonly<Record<string, string>>;
}

/** Counts of `<Record>` rows in each section; `animals` counts every Animals record, key or not. */
interface EvansSectionCounts {
  animals: number;
  contacts: number;
  winnings: number;
  litters: number;
  critterWeights: number;
  litterWeights: number;
  mileage: number;
  pictureMap: number;
  wool: number;
}

type EvansProblemCode =
  | 'malformed-xml'
  | 'unknown-section'
  | 'missing-key'
  | 'unresolved-sire'
  | 'unresolved-dam'
  | 'missing-identity'
  | 'duplicate-key'
  | 'duplicate-field'
  | 'invalid-field'
  | 'same-parent'
  | 'unresolved-buyer';

/** One refusal or warning; `message` is a plain sentence naming the record and what is missing. */
interface EvansParseProblem {
  code: EvansProblemCode;
  message: string;
  section?: string;
  /** 1-based position of the `<Record>` inside its section. */
  recordNumber?: number;
  /** `CID` of the record that has the problem, when it has one. */
  recordKey?: string;
  /** The field or key that is missing or unresolved. */
  field?: string;
  /** The unresolved `SireKey` or `DamKey` value. */
  key?: string;
}

interface EvansParseResult {
  /** True only when `problems` is empty. Known sections still parse when another section is bad. */
  ok: boolean;
  header: EvansHeader | null;
  animals: EvansAnimal[];
  counts: EvansSectionCounts;
  problems: EvansParseProblem[];
}

/**
 * The app's CSV import field names, with every field optional so an absent Evans value stays
 * absent. `key`, parent keys/names and `storageArea` travel beside the CSV fields for part 2 linking.
 */
interface EvansImportAnimal {
  key: string;
  name?: string;
  tattoo?: string;
  sex?: BiologicalSex;
  birthDateIso?: string;
  breed?: string;
  variety?: string;
  weightGrams?: number;
  registrationNumber?: string;
  grandChampionNumber?: string;
  legsCount?: number;
  archived?: boolean;
  cageLocation?: string;
  breederName?: string;
  notes?: string;
  soldDateIso?: string;
  sire?: string;
  dam?: string;
  deceasedDateIso?: string;
  salePriceCents?: number;
  askingPriceCents?: number;
  buyerName?: string;
  sireKey?: string;
  sireName?: string;
  damKey?: string;
  damName?: string;
  storageArea?: string;
}

const SECTION_COUNT_KEYS: Record<EvansSectionName, keyof EvansSectionCounts> = {
  Animals: 'animals',
  Contacts: 'contacts',
  Winnings: 'winnings',
  Litters: 'litters',
  CritterWeights: 'critterWeights',
  LitterWeights: 'litterWeights',
  Mileage: 'mileage',
  PictureMap: 'pictureMap',
  Wool: 'wool',
};

function emptyCounts(): EvansSectionCounts {
  return {
    animals: 0,
    contacts: 0,
    winnings: 0,
    litters: 0,
    critterWeights: 0,
    litterWeights: 0,
    mileage: 0,
    pictureMap: 0,
    wool: 0,
  };
}

function isKnownSection(name: string): name is EvansSectionName {
  return (EVANS_SECTIONS as readonly string[]).includes(name);
}

/** Reads direct leaf children into trimmed non-empty strings; first value wins, repeats named. */
function readFields(element: EvansXmlElement): { fields: Record<string, string>; duplicates: string[] } {
  const fields: Record<string, string> = Object.create(null);
  const duplicates: string[] = [];
  for (const child of element.children) {
    if (child.children.length > 0) continue;
    const value = child.text.trim();
    if (value.length === 0) continue;
    if (Object.prototype.hasOwnProperty.call(fields, child.name)) {
      if (!duplicates.includes(child.name)) duplicates.push(child.name);
      continue;
    }
    fields[child.name] = value;
  }
  return { fields, duplicates };
}

function parseSex(raw: string | undefined): BiologicalSex | undefined {
  if (raw === undefined) return undefined;
  const value = raw.trim().toLowerCase();
  if (value === 'buck' || value === 'male') return 'Male';
  if (value === 'doe' || value === 'female') return 'Female';
  if (value === 'unknown') return 'Unknown';
  return undefined;
}

function parseWholeNumber(raw: string | undefined): number | undefined {
  if (raw === undefined || !/^\d+$/.test(raw)) return undefined;
  const value = Number(raw);
  return Number.isFinite(value) && value <= 999 ? value : undefined;
}

function parseWeightGrams(raw: string | undefined): number | undefined {
  if (raw === undefined) return undefined;
  const grams = parseFlexibleWeightToGrams(raw, 'g');
  return grams > 0 && grams <= 5_000_000 ? grams : undefined;
}

function parseDateIso(raw: string | undefined): string | undefined {
  if (raw === undefined) return undefined;
  const iso = normalizeFlexibleDateIso(raw);
  return iso.length > 0 ? iso : undefined;
}

function parseArchived(storageArea: string | undefined): boolean | undefined {
  if (storageArea === undefined) return undefined;
  if (/^Arch\./i.test(storageArea) || /:Archive$/i.test(storageArea)) return true;
  if (/^Active/i.test(storageArea) || /:Active$/i.test(storageArea)) return false;
  return undefined;
}

/**
 * Reads the `Contacts` section as `ID` to a display name. A contact has no single name element:
 * `FirstName` and `LastName` are separate, and a rabbitry name stands alone. Blank parts are left
 * out rather than joined as empty strings.
 */
function readContactNames(root: EvansXmlElement): Map<string, string> {
  const names = new Map<string, string>();
  const contacts = root.children.find((child) => child.name === 'Contacts');
  if (contacts === undefined) return names;
  for (const record of contacts.children) {
    if (record.name !== 'Record') continue;
    const { fields } = readFields(record);
    const id = fields.ID;
    if (id === undefined) continue;
    const parts = [fields.FirstName, fields.LastName].filter(
      (part): part is string => part !== undefined && part.length > 0
    );
    const name = parts.length > 0 ? parts.join(' ') : fields.Rabbitry;
    if (name !== undefined && name.length > 0 && !names.has(id)) names.set(id, name);
  }
  return names;
}

function evansAnimalRecordLabel(recordNumber: number, animal: EvansAnimal): string {
  const details = [`CID ${animal.key}`];
  if (animal.name !== undefined) details.push(`name \"${animal.name}\"`);
  if (animal.earNumber !== undefined) details.push(`ear number \"${animal.earNumber}\"`);
  return `Animals record ${recordNumber} (${details.join(', ')})`;
}

function buildHeader(root: EvansXmlElement): EvansHeader {
  const headerElement = root.children.find((child) => child.name === 'Header');
  const values = headerElement ? readFields(headerElement).fields : {};
  const header: EvansHeader = { values };
  if (values.ExportTarget !== undefined) header.exportTarget = values.ExportTarget;
  if (values.Species !== undefined) header.species = values.Species;
  if (values['Non-ASCII'] !== undefined) header.nonAscii = values['Non-ASCII'];
  if (values.ExportDate !== undefined) header.exportDate = values.ExportDate;
  if (values.XMLExportVersion !== undefined) header.xmlExportVersion = values.XMLExportVersion;
  if (values.ProgramVersion !== undefined) header.programVersion = values.ProgramVersion;
  return header;
}

interface AnimalDraft {
  animal: EvansAnimal;
  recordNumber: number;
}

/** Parses an Evans XML export. Never throws on bad input; the failure is returned in `problems`. */
export function parseEvansXml(source: string): EvansParseResult {
  let root: EvansXmlElement;
  try {
    root = parseXmlTree(source);
  } catch (error) {
    // Not silent: the XML failure is returned below as a plain `malformed-xml` problem.
    const detail =
      error instanceof EvansXmlError
        ? `${error.message} (line ${error.line})`
        : error instanceof Error
          ? error.message
          : 'unknown XML error';
    return {
      ok: false,
      header: null,
      animals: [],
      counts: emptyCounts(),
      problems: [
        {
          code: 'malformed-xml',
          message: `The file is not well-formed XML: ${detail}.`,
        },
      ],
    };
  }

  if (root.name !== 'ExportedData') {
    return {
      ok: false,
      header: null,
      animals: [],
      counts: emptyCounts(),
      problems: [
        {
          code: 'malformed-xml',
          message: `The file is not well-formed XML: root element is <${root.name}>, expected <ExportedData> (line ${root.line}).`,
        },
      ],
    };
  }

  const problems: EvansParseProblem[] = [];
  const counts = emptyCounts();
  const header = buildHeader(root);
  const drafts: AnimalDraft[] = [];
  // Contacts is read first because a `BuyerKey` points into it by `ID`, whatever order the file
  // writes its sections in.
  const contactNames = readContactNames(root);

  for (const child of root.children) {
    if (child.name === 'Header') continue;
    if (!isKnownSection(child.name)) {
      problems.push({
        code: 'unknown-section',
        section: child.name,
        message: `Unknown section \"${child.name}\". An Evans export has Header and nine sections: Animals, Contacts, Winnings, Litters, CritterWeights, LitterWeights, Mileage, PictureMap and Wool.`,
      });
      continue;
    }

    const records = child.children.filter((record) => record.name === 'Record');
    counts[SECTION_COUNT_KEYS[child.name]] += records.length;
    if (child.name !== 'Animals') continue;

    records.forEach((record, index) => {
      const recordNumber = index + 1;
      const { fields, duplicates } = readFields(record);
      const key = fields.CID;
      if (key === undefined) {
        problems.push({
          code: 'missing-key',
          section: 'Animals',
          recordNumber,
          field: 'CID',
          message: `Animals record ${recordNumber} has no CID key. The record was skipped.`,
        });
        return;
      }

      const animal: EvansAnimal = { key, fields };
      const earNumber = fields.Ear_Num;
      const name = fields.Name;
      if (earNumber !== undefined) animal.earNumber = earNumber;
      if (name !== undefined) animal.name = name;

      const registrationNumber = fields.Reg_;
      if (registrationNumber !== undefined) animal.registrationNumber = registrationNumber;
      const birthDateIso = parseDateIso(fields.DOB);
      if (birthDateIso !== undefined) animal.birthDateIso = birthDateIso;
      const sex = parseSex(fields.Sex);
      if (sex !== undefined) animal.sex = sex;
      const breed = fields.Breed;
      if (breed !== undefined) animal.breed = breed;
      const variety = fields.Variety;
      if (variety !== undefined) animal.variety = variety;
      const weightGrams = parseWeightGrams(fields.Weight);
      if (weightGrams !== undefined) animal.weightGrams = weightGrams;
      const storageArea = fields.Storage_Area;
      if (storageArea !== undefined) animal.storageArea = storageArea;
      const archived = parseArchived(storageArea);
      if (archived !== undefined) animal.archived = archived;
      const legsCount = parseWholeNumber(fields.Legs);
      if (legsCount !== undefined) animal.legsCount = legsCount;
      const grandChampionNumber = fields['Grand_Ch.__Num'];
      if (grandChampionNumber !== undefined) animal.grandChampionNumber = grandChampionNumber;
      const soldDateIso = parseDateIso(fields.DateSold);
      if (soldDateIso !== undefined) animal.soldDateIso = soldDateIso;
      const cageLocation = fields.Cage;
      if (cageLocation !== undefined) animal.cageLocation = cageLocation;
      const breederName = fields.Breeder1;
      if (breederName !== undefined) animal.breederName = breederName;
      const notes = fields.Comments;
      if (notes !== undefined) animal.notes = notes;
      const deceasedDateIso = parseDateIso(fields.DOD);
      if (deceasedDateIso !== undefined) animal.deceasedDateIso = deceasedDateIso;
      const salePriceCents = parseCurrencyToCents(fields.SoldFor);
      if (salePriceCents > 0) animal.salePriceCents = salePriceCents;
      const askingPriceCents = parseCurrencyToCents(fields.ForSalePrice);
      if (askingPriceCents > 0) animal.askingPriceCents = askingPriceCents;
      const buyerKey = fields.BuyerKey;
      if (buyerKey !== undefined) animal.buyerKey = buyerKey;
      const sireKey = fields.SireKey;
      if (sireKey !== undefined) animal.sireKey = sireKey;
      const damKey = fields.DamKey;
      if (damKey !== undefined) animal.damKey = damKey;

      for (const dupField of duplicates) {
        problems.push({
          code: 'duplicate-field', section: 'Animals', recordNumber, recordKey: key, field: dupField,
          message: `${evansAnimalRecordLabel(recordNumber, animal)} repeats the ${dupField} field (duplicate); the first value was kept and the repeat ignored.`,
        });
      }
      const invalid = (field: string, raw: string | undefined, parsed: unknown, what: string) => {
        if (raw !== undefined && parsed === undefined) {
          problems.push({
            code: 'invalid-field', section: 'Animals', recordNumber, recordKey: key, field,
            message: `${evansAnimalRecordLabel(recordNumber, animal)} has a ${field} value \"${raw}\" that is not a readable ${what}; it was left blank.`,
          });
        }
      };
      invalid('Sex', fields.Sex, sex, 'sex');
      invalid('DOB', fields.DOB, birthDateIso, 'birth date');
      invalid('DateSold', fields.DateSold, soldDateIso, 'date');
      invalid('DOD', fields.DOD, deceasedDateIso, 'date');
      if (fields.SoldFor !== undefined && salePriceCents === 0) {
        problems.push({
          code: 'invalid-field', section: 'Animals', recordNumber, recordKey: key, field: 'SoldFor',
          message: `${evansAnimalRecordLabel(recordNumber, animal)} has a SoldFor value \"${fields.SoldFor}\" that is not a readable price; it was left blank.`,
        });
      }
      if (fields.ForSalePrice !== undefined && askingPriceCents === 0) {
        problems.push({
          code: 'invalid-field', section: 'Animals', recordNumber, recordKey: key, field: 'ForSalePrice',
          message: `${evansAnimalRecordLabel(recordNumber, animal)} has a ForSalePrice value \"${fields.ForSalePrice}\" that is not a readable price; it was left blank.`,
        });
      }
      invalid('Weight', fields.Weight, weightGrams, 'weight');
      invalid('Legs', fields.Legs, legsCount, 'legs count');
      if (sireKey !== undefined && sireKey === damKey) {
        problems.push({
          code: 'same-parent', section: 'Animals', recordNumber, recordKey: key, field: 'SireKey/DamKey', key: sireKey,
          message: `${evansAnimalRecordLabel(recordNumber, animal)} names the same animal as sire and dam; check the parent keys.`,
        });
      }
      if (sireKey === key || damKey === key) {
        problems.push({
          code: 'same-parent', section: 'Animals', recordNumber, recordKey: key, field: 'SireKey/DamKey', key,
          message: `${evansAnimalRecordLabel(recordNumber, animal)} names itself as a parent; check the parent keys.`,
        });
      }
      if (!isIdentifiableImportedAnimal({ name, tattoo: earNumber })) {
        problems.push({
          code: 'missing-identity',
          section: 'Animals',
          recordNumber,
          recordKey: key,
          field: 'Ear_Num/Name',
          message: `${evansAnimalRecordLabel(recordNumber, animal)} has no ear number and no name.`,
        });
      }
      drafts.push({ animal, recordNumber });
    });
  }

  // Resolve parent links after the whole Animals section is read, so order never matters.
  const byKey = new Map<string, EvansAnimal>();
  for (const draft of drafts) {
    const first = byKey.get(draft.animal.key);
    if (first) {
      problems.push({
        code: 'duplicate-key', section: 'Animals', recordNumber: draft.recordNumber, recordKey: draft.animal.key, field: 'CID',
        message: `Animals record ${draft.recordNumber} repeats CID ${draft.animal.key} (duplicate) already used by \"${first.name ?? first.earNumber ?? 'an earlier record'}\"; both records are kept, and parent keys naming CID ${draft.animal.key} resolve to the first.`,
      });
    } else byKey.set(draft.animal.key, draft.animal);
  }
  for (const draft of drafts) {
    const { animal, recordNumber } = draft;
    if (animal.sireKey !== undefined) {
      const sire = byKey.get(animal.sireKey);
      if (sire === undefined) {
        problems.push({
          code: 'unresolved-sire',
          section: 'Animals',
          recordNumber,
          recordKey: animal.key,
          field: 'SireKey',
          key: animal.sireKey,
          message: `${evansAnimalRecordLabel(recordNumber, animal)} has a SireKey \"${animal.sireKey}\" that resolves to no animal in this file.`,
        });
      } else if (sire.name !== undefined) {
        animal.sireName = sire.name;
      }
    }
    if (animal.damKey !== undefined) {
      const dam = byKey.get(animal.damKey);
      if (dam === undefined) {
        problems.push({
          code: 'unresolved-dam',
          section: 'Animals',
          recordNumber,
          recordKey: animal.key,
          field: 'DamKey',
          key: animal.damKey,
          message: `${evansAnimalRecordLabel(recordNumber, animal)} has a DamKey \"${animal.damKey}\" that resolves to no animal in this file.`,
        });
      } else if (dam.name !== undefined) {
        animal.damName = dam.name;
      }
    }
    if (animal.buyerKey !== undefined) {
      const buyer = contactNames.get(animal.buyerKey);
      if (buyer === undefined) {
        problems.push({
          code: 'unresolved-buyer',
          section: 'Animals',
          recordNumber,
          recordKey: animal.key,
          field: 'BuyerKey',
          key: animal.buyerKey,
          message: `${evansAnimalRecordLabel(recordNumber, animal)} has a BuyerKey \"${animal.buyerKey}\" that resolves to no contact in this file.`,
        });
      } else {
        animal.buyerName = buyer;
      }
    }
  }

  return {
    ok: problems.length === 0,
    header,
    animals: drafts.map((draft) => draft.animal),
    counts,
    problems,
  };
}

function setIfPresent<T extends object, K extends keyof T>(
  target: T,
  key: K,
  value: T[K] | undefined,
): void {
  if (value !== undefined) target[key] = value;
}

/** Maps parsed Evans animals to the app's CSV import field names without filling absent fields. */
export function mapEvansAnimalsToImportRows(
  animals: readonly EvansAnimal[],
): EvansImportAnimal[] {
  return animals.map((animal) => {
    const row: EvansImportAnimal = { key: animal.key };
    setIfPresent(row, 'name', animal.name);
    setIfPresent(row, 'tattoo', animal.earNumber);
    setIfPresent(row, 'sex', animal.sex);
    setIfPresent(row, 'birthDateIso', animal.birthDateIso);
    setIfPresent(row, 'breed', animal.breed);
    setIfPresent(row, 'variety', animal.variety);
    setIfPresent(row, 'weightGrams', animal.weightGrams);
    setIfPresent(row, 'registrationNumber', animal.registrationNumber);
    setIfPresent(row, 'grandChampionNumber', animal.grandChampionNumber);
    setIfPresent(row, 'legsCount', animal.legsCount);
    setIfPresent(row, 'archived', animal.archived);
    setIfPresent(row, 'cageLocation', animal.cageLocation);
    setIfPresent(row, 'breederName', animal.breederName);
    setIfPresent(row, 'notes', animal.notes);
    setIfPresent(row, 'soldDateIso', animal.soldDateIso);
    setIfPresent(row, 'deceasedDateIso', animal.deceasedDateIso);
    setIfPresent(row, 'salePriceCents', animal.salePriceCents);
    setIfPresent(row, 'askingPriceCents', animal.askingPriceCents);
    setIfPresent(row, 'buyerName', animal.buyerName);
    setIfPresent(row, 'sire', animal.sireName);
    setIfPresent(row, 'dam', animal.damName);
    setIfPresent(row, 'sireKey', animal.sireKey);
    setIfPresent(row, 'sireName', animal.sireName);
    setIfPresent(row, 'damKey', animal.damKey);
    setIfPresent(row, 'damName', animal.damName);
    setIfPresent(row, 'storageArea', animal.storageArea);
    return row;
  });
}
