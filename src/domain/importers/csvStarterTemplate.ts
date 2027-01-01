/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Generates a blank spreadsheet with the right headings, so an import has something correct to start from.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure TypeScript Starter CSV Template Generator (`src/domain/importers/csvStarterTemplate.ts`).
 *
 * CROSS-PLATFORM MIGRATION GUARDRAIL:
 * 100% pure TypeScript with ZERO browser DOM dependencies.
 */

import { slugifySegment } from '@engine/primitives/sanitization';
import { escapeCsvCell, UTF8_BOM } from '../csvExport';
import { resolveSpeciesProfile, SpeciesProfile } from '../models';

export const STARTER_CSV_REAL_ANIMALS_SENTENCE =
  'The example animals are real records; delete them before you import.';

export const STARTER_CSV_TEMPLATE_HEADERS = [
  'Name',
  'Ear_ID',
  'Sex',
  'DOB',
  'Breed',
  'Variety',
  'Weight',
  'Sire_ID',
  'Dam_ID',
  'Reg_No',
  'GC_No',
  'Species',
  'Genotype',
  'Legs',
  'Notes',
] as const;

/**
 * True when a spreadsheet's first-row headers are this app's own 15-column starter template.
 * Content decides, so a renamed starter file is still recognised and a renamed table from another
 * program is not.
 */
export function matchesStarterCsvHeaders(headers: readonly string[]): boolean {
  if (headers.length !== STARTER_CSV_TEMPLATE_HEADERS.length) return false;
  const normalize = (value: string) => value.trim().toLowerCase();
  return STARTER_CSV_TEMPLATE_HEADERS.every(
    (expected, index) => normalize(headers[index] ?? '') === normalize(expected)
  );
}

interface StarterCsvTemplateResult {
  filename: string;
  content: string;
  headers: readonly string[];
}


/**
 * Generates an RFC-4180 UTF-8 BOM starter CSV template with standard pedigree headers
 * (`Name, Ear_ID, Sex, DOB, Breed, Variety, Weight, Sire_ID, Dam_ID, Reg_No, GC_No`, plus
 * `Species, Genotype, Legs, Notes`) and 3 linked example rows ready for Excel or Google Sheets.
 */
export function buildStarterCsvTemplate(
  speciesName?: string,
  speciesProfiles: SpeciesProfile[] = []
): StarterCsvTemplateResult {
  const cleanSpecies = (speciesName || '').trim() || 'Rabbit';
  const profile = resolveSpeciesProfile(cleanSpecies, speciesProfiles);
  const sampleBreed = profile.exampleBreeds[0] || 'Heritage Line';
  const maleSex = profile.maleLabel || 'Male';
  const femaleSex = profile.femaleLabel || 'Female';

  const isRabbit = profile.name.toLowerCase() === 'rabbit';
  const isCavy = profile.name.toLowerCase() === 'guinea pig';
  const sampleWeightSire = isRabbit ? '9 lb 4 oz' : isCavy ? '2.4 lbs' : '145 lbs';
  const sampleWeightDam = isRabbit ? '8 lb 12 oz' : isCavy ? '2.1 lbs' : '128 lbs';
  const sampleWeightOffspring = isRabbit ? '6 lb 8 oz' : isCavy ? '1.6 lbs' : '64 lbs';
  const sampleGeno = isRabbit ? 'Aa B_ C_ Dd Ee' : '';

  const rows: string[][] = [
    [
      'Oakridge Thunder',
      'OR-101',
      maleSex,
      '2023-04-12',
      sampleBreed,
      'Chestnut',
      sampleWeightSire,
      '',
      '',
      'REG-1042',
      'GC-881',
      profile.name,
      sampleGeno,
      '3',
      'Example sire row (overwrite or delete before final import)',
    ],
    [
      'Oakridge Clover',
      'OR-102',
      femaleSex,
      '2023-06-05',
      sampleBreed,
      'Broken Black',
      sampleWeightDam,
      '',
      '',
      'REG-1098',
      '',
      profile.name,
      sampleGeno,
      '1',
      'Example dam row (overwrite or delete before final import)',
    ],
    [
      'Oakridge Willow',
      'OR-205',
      femaleSex,
      '2025-02-18',
      sampleBreed,
      'Chestnut',
      sampleWeightOffspring,
      'OR-101',
      'OR-102',
      '',
      '',
      profile.name,
      sampleGeno,
      '0',
      'Example offspring referencing Sire_ID OR-101 and Dam_ID OR-102',
    ],
  ];

  const lines = [
    STARTER_CSV_TEMPLATE_HEADERS.join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];

  const filename =
    cleanSpecies.toLowerCase() === 'rabbit'
      ? 'free-pedigree-starter-template.csv'
      : `free-pedigree-${slugifySegment(cleanSpecies, 'livestock')}-template.csv`;

  return {
    filename,
    content: `${UTF8_BOM}${lines.join('\r\n')}`,
    headers: STARTER_CSV_TEMPLATE_HEADERS,
  };
}


// ---------------------------------------------------------------------------------------------
// Community species starter packs (T5-07b). A small local JSON file somebody shares: read it
// strictly, show what it would add, never run code and never fetch anything from the network.
// The pack itself is plain data, so this lives beside the starter CSV template, the other file a
// keeper hands to a friend to start from.

export const COMMUNITY_STARTER_PACK_FORMAT = 'pedigree-community-starter-pack';
export const COMMUNITY_STARTER_PACK_VERSION = 1;
export const COMMUNITY_STARTER_PACK_MAX_BYTES = 64 * 1024;
export const COMMUNITY_STARTER_PACK_MAX_SPECIES = 12;
const COMMUNITY_PACK_MAX_BREEDS = 20;

export interface CommunityStarterPackSpecies {
  readonly name: string;
  readonly exampleBreeds: readonly string[];
  readonly gestationDays: number;
  readonly rebreedDaysAfterBirth: number;
  readonly weanDaysAfterBirth: number;
  readonly birthEventLabel: string;
  readonly maleLabel: string;
  readonly femaleLabel: string;
  readonly offspringLabel: string;
}

export interface CommunityStarterPack {
  readonly format: typeof COMMUNITY_STARTER_PACK_FORMAT;
  readonly version: typeof COMMUNITY_STARTER_PACK_VERSION;
  readonly name: string;
  readonly description: string;
  readonly species: readonly CommunityStarterPackSpecies[];
}

export interface CommunityStarterPackIssue {
  readonly path: string;
  readonly message: string;
}

export type CommunityStarterPackValidation =
  | { readonly ok: true; readonly pack: CommunityStarterPack }
  | { readonly ok: false; readonly issues: readonly CommunityStarterPackIssue[] };

export interface CommunityStarterPackPlan {
  readonly additions: readonly CommunityStarterPackSpecies[];
  readonly alreadyPresent: readonly string[];
  readonly previewLines: readonly string[];
}

const COMMUNITY_PACK_TOP_KEYS: ReadonlySet<string> = new Set([
  'format',
  'version',
  'name',
  'description',
  'species',
]);
const COMMUNITY_PACK_SPECIES_KEYS: ReadonlySet<string> = new Set([
  'name',
  'exampleBreeds',
  'gestationDays',
  'rebreedDaysAfterBirth',
  'weanDaysAfterBirth',
  'birthEventLabel',
  'maleLabel',
  'femaleLabel',
  'offspringLabel',
]);
const COMMUNITY_PACK_FORBIDDEN_VALUE = /(:\/\/|data:|javascript:|<script|<\/)/i;
const COMMUNITY_PACK_CONTROL_CHARACTER = /[\u0000-\u001f\u007f]/;

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readPackText(
  value: unknown,
  path: string,
  cap: number,
  issues: CommunityStarterPackIssue[]
): string | null {
  if (typeof value !== 'string') {
    issues.push({ path, message: 'This should be text.' });
    return null;
  }
  const text = value.trim();
  if (!text) {
    issues.push({ path, message: 'This cannot be empty.' });
    return null;
  }
  if (text.length > cap) {
    issues.push({ path, message: `Keep this under ${cap} characters.` });
    return null;
  }
  if (COMMUNITY_PACK_CONTROL_CHARACTER.test(text)) {
    issues.push({ path, message: 'This holds hidden control characters.' });
    return null;
  }
  if (COMMUNITY_PACK_FORBIDDEN_VALUE.test(text)) {
    issues.push({
      path,
      message: 'This holds a link or code. A starter pack may only hold plain text.',
    });
    return null;
  }
  return text;
}

function readPackWholeNumber(
  value: unknown,
  path: string,
  minimum: number,
  maximum: number,
  issues: CommunityStarterPackIssue[]
): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value) || !Number.isInteger(value)) {
    issues.push({ path, message: 'This should be a whole number.' });
    return null;
  }
  if (value < minimum || value > maximum) {
    issues.push({ path, message: `Use a number from ${minimum} to ${maximum}.` });
    return null;
  }
  return value;
}

function readPackBreeds(
  value: unknown,
  path: string,
  issues: CommunityStarterPackIssue[]
): readonly string[] {
  if (!Array.isArray(value)) {
    issues.push({ path, message: 'This should be a list of breed names.' });
    return [];
  }
  if (value.length > COMMUNITY_PACK_MAX_BREEDS) {
    issues.push({ path, message: `Keep this list to ${COMMUNITY_PACK_MAX_BREEDS} names or fewer.` });
    return [];
  }
  const breeds: string[] = [];
  for (let index = 0; index < value.length; index += 1) {
    const breed = readPackText(value[index], `${path}[${index}]`, 60, issues);
    if (breed && !breeds.includes(breed)) breeds.push(breed);
  }
  return breeds;
}

function readPackSpecies(
  value: unknown,
  path: string,
  issues: CommunityStarterPackIssue[]
): CommunityStarterPackSpecies | null {
  if (!isPlainRecord(value)) {
    issues.push({ path, message: 'This should be one species entry.' });
    return null;
  }
  for (const key of Object.keys(value)) {
    if (!COMMUNITY_PACK_SPECIES_KEYS.has(key)) {
      issues.push({ path: `${path}.${key}`, message: 'This entry does not use that field.' });
    }
  }
  const name = readPackText(value.name, `${path}.name`, 60, issues);
  const birthEventLabel = readPackText(value.birthEventLabel, `${path}.birthEventLabel`, 40, issues);
  const maleLabel = readPackText(value.maleLabel, `${path}.maleLabel`, 40, issues);
  const femaleLabel = readPackText(value.femaleLabel, `${path}.femaleLabel`, 40, issues);
  const offspringLabel = readPackText(value.offspringLabel, `${path}.offspringLabel`, 40, issues);
  const gestationDays = readPackWholeNumber(value.gestationDays, `${path}.gestationDays`, 1, 500, issues);
  const rebreedDaysAfterBirth = readPackWholeNumber(
    value.rebreedDaysAfterBirth,
    `${path}.rebreedDaysAfterBirth`,
    0,
    500,
    issues
  );
  const weanDaysAfterBirth = readPackWholeNumber(
    value.weanDaysAfterBirth,
    `${path}.weanDaysAfterBirth`,
    0,
    500,
    issues
  );
  const exampleBreeds = readPackBreeds(value.exampleBreeds, `${path}.exampleBreeds`, issues);
  if (
    !name ||
    !birthEventLabel ||
    !maleLabel ||
    !femaleLabel ||
    !offspringLabel ||
    gestationDays === null ||
    rebreedDaysAfterBirth === null ||
    weanDaysAfterBirth === null
  ) {
    return null;
  }
  return {
    name,
    exampleBreeds,
    gestationDays,
    rebreedDaysAfterBirth,
    weanDaysAfterBirth,
    birthEventLabel,
    maleLabel,
    femaleLabel,
    offspringLabel,
  };
}

/**
 * Checks one starter pack JSON text. A refusal returns every reason it found, so the preview can
 * show them all at once. Nothing is thrown, nothing is fetched and nothing is saved.
 */
export function validateCommunityStarterPackText(text: string): CommunityStarterPackValidation {
  const issues: CommunityStarterPackIssue[] = [];
  const trimmed = text.trim();
  if (!trimmed) {
    return { ok: false, issues: [{ path: 'file', message: 'This file is empty.' }] };
  }
  if (new TextEncoder().encode(trimmed).byteLength > COMMUNITY_STARTER_PACK_MAX_BYTES) {
    return {
      ok: false,
      issues: [{ path: 'file', message: 'This file is larger than 64 KB, which is too big.' }],
    };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed) as unknown;
  } catch {
    // A damaged file is the whole answer here: the refusal below names it for the keeper, and the
    // parser's own message would only repeat that, so nothing is logged.
    return {
      ok: false,
      issues: [{ path: 'file', message: 'This file is not valid JSON. It may be damaged.' }],
    };
  }
  if (!isPlainRecord(parsed)) {
    return {
      ok: false,
      issues: [{ path: 'file', message: 'A starter pack should be one JSON object.' }],
    };
  }
  for (const key of Object.keys(parsed)) {
    if (!COMMUNITY_PACK_TOP_KEYS.has(key)) {
      issues.push({ path: key, message: 'A starter pack does not use that field.' });
    }
  }
  if (parsed.format !== COMMUNITY_STARTER_PACK_FORMAT) {
    issues.push({ path: 'format', message: 'This file is not a Pedigree starter pack.' });
  }
  if (parsed.version !== COMMUNITY_STARTER_PACK_VERSION) {
    issues.push({
      path: 'version',
      message: 'This starter pack uses a version this app does not read.',
    });
  }
  const name = readPackText(parsed.name, 'name', 60, issues);
  const description = readPackText(parsed.description, 'description', 400, issues);
  const rawSpecies = parsed.species;
  const species: CommunityStarterPackSpecies[] = [];
  if (!Array.isArray(rawSpecies)) {
    issues.push({ path: 'species', message: 'This should be a list of species.' });
  } else if (rawSpecies.length === 0) {
    issues.push({ path: 'species', message: 'A starter pack needs at least one species.' });
  } else if (rawSpecies.length > COMMUNITY_STARTER_PACK_MAX_SPECIES) {
    issues.push({
      path: 'species',
      message: `Keep this to ${COMMUNITY_STARTER_PACK_MAX_SPECIES} species or fewer.`,
    });
  } else {
    for (let index = 0; index < rawSpecies.length; index += 1) {
      const entry = readPackSpecies(rawSpecies[index], `species[${index}]`, issues);
      if (!entry) continue;
      if (species.some((existing) => existing.name.toLowerCase() === entry.name.toLowerCase())) {
        issues.push({
          path: `species[${index}].name`,
          message: 'This pack lists that species twice.',
        });
      } else {
        species.push(entry);
      }
    }
  }
  if (!name || !description || issues.length > 0) {
    return {
      ok: false,
      issues:
        issues.length > 0
          ? issues
          : [{ path: 'file', message: 'This starter pack is missing something it needs.' }],
    };
  }
  return {
    ok: true,
    pack: {
      format: COMMUNITY_STARTER_PACK_FORMAT,
      version: COMMUNITY_STARTER_PACK_VERSION,
      name,
      description,
      species,
    },
  };
}

/**
 * Builds the preview and the import plan for an accepted pack. A species the workspace already has
 * is listed as present and never added, so an import cannot overwrite the keeper's own profile.
 */
export function planCommunityStarterPackImport(
  existingSpeciesNames: readonly string[],
  pack: CommunityStarterPack
): CommunityStarterPackPlan {
  const existing = new Set(existingSpeciesNames.map((entry) => entry.trim().toLowerCase()));
  const additions: CommunityStarterPackSpecies[] = [];
  const alreadyPresent: string[] = [];
  for (const entry of pack.species) {
    if (existing.has(entry.name.toLowerCase())) alreadyPresent.push(entry.name);
    else additions.push(entry);
  }
  const previewLines: string[] = [
    `${pack.name}: ${pack.species.length} species.`,
    additions.length > 0
      ? `This would add ${additions.map((entry) => entry.name).join(', ')}.`
      : 'This would add no species.',
    alreadyPresent.length > 0
      ? `These are already in your workspace and would stay as they are: ${alreadyPresent.join(', ')}.`
      : 'Every species in this pack is new to your workspace.',
    'Nothing is saved until you choose to add it.',
  ];
  return { additions, alreadyPresent, previewLines };
}
