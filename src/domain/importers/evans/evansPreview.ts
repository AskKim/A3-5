/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Turns the Evans XML animals into the review the keeper sees before anything
 * is written. Each animal carries the fields the file has; the reader's problems come back as plain
 * warnings, and a record with no ear number and no name is left out and named.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Evans XML preview (`src/domain/importers/evans/evansPreview.ts`), EVANS-READER-1 part 2 row 2.
 *
 * Uses the shared pedigree import engine (`createPedigreeImportState`, `resolveOrInsertAnimal`,
 * `buildPedigreeImportPreview`) so the Evans path produces the same preview shape as every other
 * reader: mapped `Animal` records, conflicts against the workspace, warnings and a diagnostic row.
 * Nothing is written here; `applyPlatformImportPreview` installs the preview after the keeper
 * confirms. Parent links (`SireKey`/`DamKey`) are resolved in row 3.
 */
import type { Animal, WorkspaceSnapshot } from '../../models';
import type {
  ImporterRunOptions,
  PlatformImportPreview,
  RawArchiveInput,
} from '../importerTypes';
import {
  buildPedigreeImportPreview,
  createPedigreeImportState,
  type ParsedCellMeta,
} from '../pedigreeImportEngine';
import type { EvansAnimal } from './evansReader';
import { parseEvansXml } from './evansReader';
import { MAX_CSV_ROWS } from '../../inputSanitization';

export const EVANS_XML_PLATFORM_ID = 'evans-xml';
export const EVANS_XML_PLATFORM_NAME = 'Evans XML export';

type EvansCellMeta = ParsedCellMeta & {
  status?: 'Active' | 'Archived';
  archived?: boolean;
  cageLocation?: string;
  breederName?: string;
  soldDateIso?: string;
  deceasedDateIso?: string;
  salePriceCents?: number;
  askingPriceCents?: number;
  buyerName?: string;
};

function decodeXmlBytes(bytes: Uint8Array): string {
  return new TextDecoder('utf-8').decode(bytes);
}

/** One Evans animal as the shared engine's cell shape. Absent values use the app's empty values. */
function toCellMeta(animal: EvansAnimal): EvansCellMeta {
  const archived = animal.archived;
  const meta: EvansCellMeta = {
    name: animal.name ?? '',
    tattoo: animal.earNumber ?? '',
    variety: animal.variety ?? '',
    breed: animal.breed ?? '',
    weightGrams: animal.weightGrams ?? 0,
    birthDateIso: animal.birthDateIso ?? '',
    registrationNumber: animal.registrationNumber ?? '',
    grandChampionNumber: animal.grandChampionNumber ?? '',
    legsCount: animal.legsCount ?? 0,
    genotypeRaw: '',
    sex: animal.sex ?? 'Unknown',
    notes: animal.notes ?? '',
    showName: '',
    showAward: '',
    isUnknown: false,
    status: archived === true ? 'Archived' : 'Active',
  };
  if (archived !== undefined) meta.archived = archived;
  if (animal.cageLocation !== undefined) meta.cageLocation = animal.cageLocation;
  if (animal.breederName !== undefined) meta.breederName = animal.breederName;
  if (animal.soldDateIso !== undefined) meta.soldDateIso = animal.soldDateIso;
  if (animal.deceasedDateIso !== undefined) meta.deceasedDateIso = animal.deceasedDateIso;
  if (animal.salePriceCents !== undefined) meta.salePriceCents = animal.salePriceCents;
  if (animal.askingPriceCents !== undefined) meta.askingPriceCents = animal.askingPriceCents;
  if (animal.buyerName !== undefined) meta.buyerName = animal.buyerName;
  return meta;
}

/**
 * Reads the staged Evans XML files into the shared import preview. Never throws on a bad file: the
 * reader's problems are plain warnings and nothing is written.
 */
export function buildEvansImportPreview(
  inputs: RawArchiveInput[],
  existingSnapshot: WorkspaceSnapshot,
  options: ImporterRunOptions
): PlatformImportPreview {
  const archiveNames = inputs.map((input) => input.fileName);
  const state = createPedigreeImportState(existingSnapshot, options);

  for (const input of inputs) {
    const result = parseEvansXml(decodeXmlBytes(input.bytes));
    for (const problem of result.problems) {
      state.warnings.push(`In \"${input.fileName}\": ${problem.message}`);
    }
    const identityMissing = new Set(
      result.problems
        .filter((problem) => problem.code === 'missing-identity' && problem.recordKey)
        .map((problem) => problem.recordKey as string)
    );
    const kept = result.animals.filter((animal) => !identityMissing.has(animal.key));
    const limited = kept.length > MAX_CSV_ROWS ? kept.slice(0, MAX_CSV_ROWS) : kept;
    if (kept.length > MAX_CSV_ROWS) {
      state.warnings.push(`Only the first ${MAX_CSV_ROWS} animals were read from ${kept.length}.`);
    }
    const speciesRaw =
      result.header?.species?.trim() || options.fallbackSpeciesName || 'Rabbit';
    const speciesProfile = state.ensurePedigreeImportSpecies(speciesRaw, '', input.fileName);
    const keyToAnimal = new Map<string, Animal>();
    const mapped: Array<{ animal: EvansAnimal; created: Animal }> = [];
    for (const animal of limited) {
      const created = state.resolveOrInsertAnimal(
        speciesProfile.name,
        toCellMeta(animal),
        `${input.fileName}#${animal.key}`
      );
      if (!keyToAnimal.has(animal.key)) keyToAnimal.set(animal.key, created);
      mapped.push({ animal, created });
    }
    // Row 3: SireKey and DamKey resolve against CID in this file; the link is stored as the herd id
    // the parent was saved under (its existing herd id when it matched an animal already here).
    for (const { animal, created } of mapped) {
      if (animal.sireKey !== undefined) {
        const sire = keyToAnimal.get(animal.sireKey);
        if (sire !== undefined) state.linkParentSafe(created, 'sire', sire);
      }
      if (animal.damKey !== undefined) {
        const dam = keyToAnimal.get(animal.damKey);
        if (dam !== undefined) state.linkParentSafe(created, 'dam', dam);
      }
    }
    const refused = result.problems.filter(
      (problem) => problem.code === 'missing-key' || problem.code === 'missing-identity'
    ).length;
    state.diagnostics.push({
      archiveName: input.fileName,
      entryPath: input.fileName,
      classification: 'animals',
      rowCount: result.counts.animals,
      animalsRead: limited.length,
      refusedRowCount: refused,
      headers: ['Animals'],
      matchedColumns: ['Animals'],
      unmappedColumns: [],
    });
  }

  return buildPedigreeImportPreview(
    { id: EVANS_XML_PLATFORM_ID, name: EVANS_XML_PLATFORM_NAME },
    state,
    existingSnapshot,
    archiveNames
  );
}
