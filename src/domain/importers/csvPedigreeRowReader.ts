/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Multi-generation CSV row reader and its cell parsers for `csvPedigreeImporter.ts`.
 *
 * PART 1 — FOR HUMANS: Multi-generation CSV row reader and its cell parsers for csvPedigreeImporter.ts.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Helper module; see the exported functions and types for exact contracts.
 */

import { sanitizePlainText, sanitizeSingleLineText } from '../inputSanitization';
import {
  Animal,
  BiologicalSex,
  ClearedCarrierRecord,
  isAnimalArchived,
  normalizeAnimalStatus,
  normalizeCullKind,
  normalizeOwnershipType,
  normalizeRufusLevel,
} from '../models';
import {
  extractVirtualEntries,
  normalizeFlexibleDateIso,
  parseBooleanCell,
  parseCurrencyToCents,
  parseDelimitedTable,
} from '@engine/codecs/archiveAndCsvUtils';
import {
  appendImportReadWarnings,
  createImportReadCounts,
  importDateWarning,
  readImportAnimalName,
  readImportBirthDate,
  readImportLegs,
  readImportWeight,
} from './sharedImportReaders';
import { resolveCsvColumnAssignments } from './csvColumnMapper';
import { isCsvBirthDateInWindow } from './csvDateWindow';
import type { CsvTargetFieldKey, ImporterRunOptions } from './importerTypes';
import { normalizeSexLoose, type PedigreeImportState } from './pedigreeImportEngine';

interface MultiGenColumnSpec {
  targetField: CsvTargetFieldKey;
  childRole: 'subject' | 'sire' | 'dam' | 'pgs' | 'pgd' | 'mgs' | 'mgd';
  linkSide: 'sire' | 'dam';
  sex: BiologicalSex;
}

/**
 * How a multi-generation cell becomes a parent link. The column's aliases live in
 * `csvColumnMapper.ts`, which matches headers to these same field keys, so they are not repeated
 * here: this table only says where a matched cell hangs.
 */
export const MULTI_GEN_COLUMN_SPECS: MultiGenColumnSpec[] = [
  { targetField: 'sire', childRole: 'subject', linkSide: 'sire', sex: 'Male' },
  { targetField: 'dam', childRole: 'subject', linkSide: 'dam', sex: 'Female' },
  // Gen 2
  { targetField: 'pgs', childRole: 'sire', linkSide: 'sire', sex: 'Male' },
  { targetField: 'pgd', childRole: 'sire', linkSide: 'dam', sex: 'Female' },
  { targetField: 'mgs', childRole: 'dam', linkSide: 'sire', sex: 'Male' },
  { targetField: 'mgd', childRole: 'dam', linkSide: 'dam', sex: 'Female' },
  // Gen 3 (great-grandparents)
  { targetField: 'sss', childRole: 'pgs', linkSide: 'sire', sex: 'Male' },
  { targetField: 'ssd', childRole: 'pgs', linkSide: 'dam', sex: 'Female' },
  { targetField: 'sds', childRole: 'pgd', linkSide: 'sire', sex: 'Male' },
  { targetField: 'sdd', childRole: 'pgd', linkSide: 'dam', sex: 'Female' },
  { targetField: 'dss', childRole: 'mgs', linkSide: 'sire', sex: 'Male' },
  { targetField: 'dsd', childRole: 'mgs', linkSide: 'dam', sex: 'Female' },
  { targetField: 'dds', childRole: 'mgd', linkSide: 'sire', sex: 'Male' },
  { targetField: 'ddd', childRole: 'mgd', linkSide: 'dam', sex: 'Female' },
];

export function pickCsvRowField(
  headersByField: Map<CsvTargetFieldKey, string[]>,
  row: Record<string, string>,
  field: CsvTargetFieldKey
): string {
  const matchedHeaders = headersByField.get(field);
  if (!matchedHeaders || matchedHeaders.length === 0) return '';
  for (const hdr of matchedHeaders) {
    const val = (row[hdr] || '').trim();
    if (val) return val;
  }
  return '';
}

/**
 * Reads the roster export's `Updated_At_UTC` cell into an ISO-8601 UTC stamp. The export writes the
 * animal's own stamp, so a round trip keeps it; a blank or malformed cell is ignored and the animal
 * falls back to the import time rather than storing a value that could beat a real edit in a
 * newer-wins sync merge.
 */
function parseUpdatedAtStamp(raw: string): string | undefined {
  const text = raw.trim();
  if (!text || !/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(text)) return undefined;
  const ms = Date.parse(text);
  if (!Number.isFinite(ms)) return undefined;
  return new Date(ms).toISOString();
}

/** A `;`-joined trait list the export writes, as the record stores it. */
function splitCarrierTraitList(raw: string): string[] {
  return raw
    .split(/[;|]/)
    .map((trait) => sanitizeSingleLineText(trait, 120))
    .filter((trait, i, all) => Boolean(trait) && all.indexOf(trait) === i);
}

/**
 * Reads the export's `Cleared_Carrier_Of` cell back into records. The export writes
 * `Trait (DNA Clear)`, `Trait (Test Bred 4x)` and, for a coat locus, `Trait (cc)`; only the first two
 * are stored record data. A locus pair is read from the `Genotype` column instead, so it is skipped
 * here rather than stored a second time as a proven clearance.
 */
function parseClearedCarrierCell(raw: string): ClearedCarrierRecord[] {
  const out: ClearedCarrierRecord[] = [];
  for (const part of raw.split(/[;|]/)) {
    const text = part.trim();
    if (!text) continue;
    const match = text.match(/^(.*?)\s*\(([^()]*)\)\s*$/);
    const trait = sanitizeSingleLineText(match ? match[1] : text, 120);
    if (!trait) continue;
    const badge = (match ? match[2] : '').trim();
    const testBred = badge.match(/^test bred(?:\s+(\d+)\s*x)?$/i);
    if (testBred) {
      out.push({
        trait,
        proofType: 'test_bred',
        ...(testBred[1] ? { testBreedingCount: Number(testBred[1]) } : {}),
      });
      continue;
    }
    if (/^dna (?:clear|tested)/i.test(badge)) {
      out.push({ trait, proofType: 'dna_tested' });
      continue;
    }
    if (/^homozygous locus$/i.test(badge)) {
      out.push({ trait, proofType: 'homozygous_locus' });
      continue;
    }
    if (/^verified clear$/i.test(badge)) {
      out.push({ trait, proofType: 'breeder_verified' });
      continue;
    }
    // A short letter pair is a locus (`cc`, `BB`), which the Genotype column already carries.
    if (/^[A-Za-z]{1,4}$/.test(badge)) continue;
    // Anything else is a clearance the keeper wrote without a proof label.
    out.push({ trait, proofType: 'breeder_verified' });
  }
  return out;
}

export function importCsvPedigreeEntryPass1(
  state: PedigreeImportState,
  entry: ReturnType<typeof extractVirtualEntries>[number],
  text: string,
  options: ImporterRunOptions
): void {
  const {
    warnings, ensurePedigreeImportSpecies, resolveOrInsertAnimal, pendingCsvParentRows,
    csvTables, diagnostics,
  } = state;
  try {
    const { headers, rows, warnings: tableWarnings, blankRowCount } = parseDelimitedTable(text);
    // A refused row is said in the app's own words, naming the file and the line, before anything
    // else in the file is reported (IMP-624).
    for (const tableWarning of tableWarnings) {
      warnings.push(`In "${entry.baseName}", ${tableWarning}.`);
    }
    if (headers.length === 0 || rows.length === 0) {
      warnings.push(`Spreadsheet "${entry.baseName}" has no rows. Pick a file with animals.`);
      return;
    }

    const resolution = resolveCsvColumnAssignments(
      headers,
      rows,
      options.csvColumnMapping,
      entry.entryPath
    );
    csvTables.push({
      archiveName: entry.archiveName,
      entryPath: entry.entryPath,
      rowCount: rows.length,
      columns: resolution.columns,
    });

    const pickField = (row: Record<string, string>, field: CsvTargetFieldKey): string =>
      pickCsvRowField(resolution.headersByField, row, field);
    const customFieldColumns = resolution.columns.filter((column) => column.customFieldId);
    const readCustomFields = (row: Record<string, string>): Record<string, string> | undefined => {
      let values: Record<string, string> | undefined;
      for (const column of customFieldColumns) {
        const raw = (row[column.header] || '').trim();
        if (!raw || !column.customFieldId) continue;
        values = values || {};
        values[column.customFieldId] = raw;
      }
      return values;
    };

    // A birth date the reader cannot take as written used to land as no date with nothing said, and
    // a cut one used to be completed into the first of the month. Both are counted here, and the two
    // counts become one sentence per file naming the file.
    // A date window set on the CSV reader leaves out rows outside the window, and rows with no
    // readable birth date, before they can become animals or parent links. The count is reported
    // in the review and the receipt.
    const dateWindow = options.csvDateWindow ?? null;
    // One shared reader keeps the weight and blank-name rules the same on every import door.
    const readCounts = createImportReadCounts();
    // A non-empty Sex cell the reader cannot match is kept as Unknown (like a bad weight or date),
    // but the keeper is told in one sentence per file so it is never a silent guess.
    let unreadableSexValues = 0;
    let unreadableOtherDates = 0;
    /** Rows that carried a name or a tag, so the preview can say whether a review list exists. */
    let animalsRead = 0;
    /** Rows that named nobody and were left behind, so the counts are not short by stealth. A
     *  comma-only line never reaches the row loop, so the reader's own blank-row count seeds it. */
    let rowsNamedNobody = blankRowCount;
    const badPhotoCountWarnings: string[] = [];
    const duplicatesBefore = state.duplicateRowCount;

    rows.forEach((row, rIdx) => {
      const spRaw = pickField(row, 'species');
      const sp = ensurePedigreeImportSpecies(spRaw, headers.join(' '), entry.baseName);

      const dobCell = pickField(row, 'birthDateIso');
      const birthDateIso = normalizeFlexibleDateIso(dobCell);
      if (dateWindow && !isCsvBirthDateInWindow(birthDateIso, dateWindow)) {
        state.csvDateWindowLeftOutCount += 1;
        return;
      }

      const name = pickField(row, 'name');
      const tattoo = pickField(row, 'tattoo');
      if (!name && !tattoo) {
        rowsNamedNobody++;
        return;
      }
      animalsRead++;
      const animalName = readImportAnimalName(
        name,
        tattoo,
        readCounts,
        resolution.headersByField.has('name')
      );

      const breed = pickField(row, 'breed');
      const variety = pickField(row, 'variety');
      const sexCell = pickField(row, 'sex');
      const sex = normalizeSexLoose(sexCell);
      if (sexCell && sex === 'Unknown' && sexCell.toLowerCase() !== 'unknown') {
        unreadableSexValues++;
      }
      readImportBirthDate(dobCell, readCounts);
      // A unit column wins when one is mapped; otherwise the weight header's own unit decides, so a
      // `Weight (kg)` column is converted instead of being read as pounds.
      const wtUnit = pickField(row, 'weightUnit') || resolution.weightUnitHint;
      // The app's own export writes both the human `Weight` ("10 lb 4 oz") and the exact
      // `Weight_Grams` the record stores; reading the rounded display text back would move the
      // weight by a gram or two on every round trip, so the exact column wins when it is there.
      const gramsCell = pickField(row, 'weightGrams');
      const weightGrams = readImportWeight(
        gramsCell || pickField(row, 'weight'),
        gramsCell ? 'g' : wtUnit,
        readCounts
      );
      const regNum = pickField(row, 'registrationNumber');
      const gcNum = pickField(row, 'grandChampionNumber');
      const legs = readImportLegs(pickField(row, 'legsCount'), readCounts);
      const genotypeRaw = pickField(row, 'genotypeRaw');
      const rawStatus = pickField(row, 'status');
      const status = rawStatus ? normalizeAnimalStatus(rawStatus) : 'Active';
      const rufusRaw = pickField(row, 'rufusLevel');
      const rufusLevel = rufusRaw ? normalizeRufusLevel(rufusRaw) : undefined;
      const ownershipRaw = pickField(row, 'ownershipType');
      const ownershipType = ownershipRaw ? normalizeOwnershipType(ownershipRaw, 'Owned') : undefined;
      const archivedCell = parseBooleanCell(pickField(row, 'archived'));
      const needsAttention = parseBooleanCell(pickField(row, 'needsAttention'));
      const culled = parseBooleanCell(pickField(row, 'culled'));
      const otherDate = (raw: string) => {
        const iso = normalizeFlexibleDateIso(raw);
        if (raw && !iso) unreadableOtherDates++;
        return iso;
      };
      const cullDateIso = otherDate(pickField(row, 'cullDateIso'));
      const cullReason = sanitizeSingleLineText(pickField(row, 'cullReason'), 200);
      const cullKindRaw = pickField(row, 'cullKind');
      const cullKind = cullKindRaw ? normalizeCullKind(cullKindRaw) : undefined;
      const forSale = parseBooleanCell(pickField(row, 'forSale'));
      const askingPriceCents = parseCurrencyToCents(pickField(row, 'askingPriceCents'));
      const saleNotes = sanitizePlainText(pickField(row, 'saleNotes'), 2000);
      const photoCountRaw = pickField(row, 'photoCount');
      const photoCountIsUnreadable = photoCountRaw !== '' && !/^\d+$/.test(photoCountRaw);
      const photoCount = /^\d+$/.test(photoCountRaw) ? Number(photoCountRaw) : 0;
      const primaryPhotoFile = sanitizeSingleLineText(pickField(row, 'primaryPhotoFile'), 260);
      if (photoCountIsUnreadable) {
        const shownCount = sanitizeSingleLineText(photoCountRaw, 60);
        const shownAnimal = sanitizeSingleLineText(animalName || tattoo, 80);
        badPhotoCountWarnings.push(
          `In "${entry.baseName}", row ${rIdx + 2}, Photo_Count "${shownCount}" for "${shownAnimal}" is not a number and was set to 0.` +
            (primaryPhotoFile
              ? ` The photo named in Primary_Photo_File, "${primaryPhotoFile}", will still be added to this animal if the image is in the ZIP.`
              : '')
        );
      }
      const soldDateIso = otherDate(pickField(row, 'soldDateIso'));
      const salePriceCents = parseCurrencyToCents(pickField(row, 'salePriceCents'));
      const buyerName = sanitizeSingleLineText(pickField(row, 'buyerName'), 140);
      const deceasedDateIso = otherDate(pickField(row, 'deceasedDateIso'));
      const deathCause = sanitizeSingleLineText(pickField(row, 'deathCause'), 200);
      const cageLocation = sanitizeSingleLineText(pickField(row, 'cageLocation'), 100);
      const breederName = sanitizeSingleLineText(pickField(row, 'breederName'), 160);
      const ownerName = sanitizeSingleLineText(pickField(row, 'ownerName'), 140);
      const notes = pickField(row, 'notes');
      const updatedAt = parseUpdatedAtStamp(pickField(row, 'updatedAt'));
      // Record data the export writes, read back by this same reader: a herd that leaves and returns
      // keeps its carrier flags.
      const confirmedCarrierOf = splitCarrierTraitList(pickField(row, 'confirmedCarrierOf'));
      const suspectedCarrierOf = splitCarrierTraitList(pickField(row, 'suspectedCarrierOf'));
      const clearedCarrierOf = parseClearedCarrierCell(pickField(row, 'clearedCarrierOf'));
      const customFields = readCustomFields(row);

      const subject = resolveOrInsertAnimal(
        sp.name,
        {
          name: animalName,
          tattoo,
          variety,
          breed,
          weightGrams,
          birthDateIso,
          registrationNumber: regNum,
          grandChampionNumber: gcNum,
          legsCount: legs,
          genotypeRaw,
          sex,
          status,
          archived: archivedCell ?? isAnimalArchived({ status }),
          cageLocation,
          breederName,
          ownerName,
          notes,
          ...(updatedAt ? { updatedAt } : {}),
          showName: '',
          showAward: '',
          rufusLevel,
          needsAttention,
          ownershipType,
          culled,
          cullDateIso,
          cullReason,
          ...(cullKind ? { cullKind } : {}),
          ...(forSale !== undefined ? { forSale } : {}),
          ...(askingPriceCents ? { askingPriceCents } : {}),
          ...(saleNotes ? { saleNotes } : {}),
          soldDateIso,
          salePriceCents,
          buyerName,
          deceasedDateIso,
          deathCause,
          ...(confirmedCarrierOf.length ? { confirmedCarrierOf } : {}),
          ...(suspectedCarrierOf.length ? { suspectedCarrierOf } : {}),
          ...(clearedCarrierOf.length ? { clearedCarrierOf } : {}),
          ...(customFields ? { customFields } : {}),
          isUnknown: false,
        },
        `${entry.entryPath}-r${rIdx}`,
        '',
        true,
        true
      );

      if ((photoCount > 0 || photoCountIsUnreadable) && primaryPhotoFile) {
        state.csvPhotoRefs.set(subject.id, primaryPhotoFile);
      }

      pendingCsvParentRows.push({
        entryPath: entry.entryPath,
        rowNumber: rIdx + 1,
        row,
        resolution,
        subject,
        species: sp.name,
        breed,
      });
    });

    animalsRead -= state.duplicateRowCount - duplicatesBefore;
    diagnostics.push({
      archiveName: entry.archiveName,
      entryPath: entry.entryPath,
      classification: 'animals',
      rowCount: rows.length,
      animalsRead,
      refusedRowCount: tableWarnings.length,
      headers,
      matchedColumns: resolution.matchedColumns,
      unmappedColumns: resolution.unmappedColumns,
    });

    // A table with no name column and no tag column reads no animal at all, and the preview already
    // says so in one sentence; counting every row on top of it would only repeat that. Every other
    // table that leaves rows behind gets the count (IMP-623).
    const hasNameOrTagColumn =
      resolution.headersByField.has('name') || resolution.headersByField.has('tattoo');
    if (rowsNamedNobody > 0 && (hasNameOrTagColumn || animalsRead > 0)) {
      warnings.push(
        rowsNamedNobody === 1
          ? `In "${entry.baseName}", 1 row named no animal and was skipped.`
          : `In "${entry.baseName}", ${rowsNamedNobody} rows named no animal and were skipped.`
      );
    }

    if (readCounts.blankedDates || readCounts.guessedDates) {
      warnings.push(importDateWarning(entry.baseName, readCounts.blankedDates, readCounts.guessedDates));
    }
    if (unreadableOtherDates > 0) {
      warnings.push(
        `In "${entry.baseName}", ${unreadableOtherDates} cull/sold/deceased date(s) could not be read and were left blank.`
      );
    }

    if (unreadableSexValues > 0) {
      const was = unreadableSexValues === 1 ? 'was' : 'were';
      warnings.push(
        `In "${entry.baseName}", ${unreadableSexValues} sex value${unreadableSexValues === 1 ? '' : 's'} could not be read and ${was} saved as Unknown. Set sex in Edit.`
      );
    }

    warnings.push(...badPhotoCountWarnings);
    appendImportReadWarnings(warnings, readCounts);
  } catch (err) {
    // A broken data row keeps the reader's row number and names the field that is wrong, so the
    // keeper can find the row to fix instead of being told the header is wrong.
    const quotedFieldRow =
      err instanceof Error
        ? err.message.match(/ends inside a quoted field opened on row (\d+)/)
        : null;
    if (quotedFieldRow) {
      warnings.push(
        `In "${entry.baseName}", a quoted field starts on row ${quotedFieldRow[1]} and is never closed. Add the closing quote or remove it, then try again.`
      );
      return;
    }
    // Reported via warnings array for malformed table import entry. The sentence is ours, so no
    // parser message, stack or code reaches a keeper.
    warnings.push(
      `Could not read "${entry.baseName}" as a table. Check that it is a spreadsheet with a header row, then try again.`
    );
  }
}

