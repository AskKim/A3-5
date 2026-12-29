/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: the spreadsheet and JSON pedigree reader — the multi-generation CSV/TSV/pipe
 * sheets and generic JSON trees — and its registered importer.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * CSV / TSV / pipe and JSON reader (`src/domain/importers/csvPedigreeImporter.ts`).
 *
 * Owns everything only this format needs — the multi-generation column table, the row mapper, the
 * two-pass parent-link resolver and the JSON tree walk — so `MODULE_BUILD_STUBS` can redirect this
 * module and take the reader out of the app and worker bundles.
 *
 * CROSS-PLATFORM MIGRATION GUARDRAIL: 100% pure TypeScript, zero DOM dependencies.
 */

import {
  MAX_CSV_ROWS,
  sanitizePlainText,
  sanitizeSingleLineText,
} from '../inputSanitization';
import {
  Animal,
  BiologicalSex,
  ClearedCarrierRecord,
  WorkspaceSnapshot,
  assertSchemaNotFromFuture,
  isAnimalArchived,
  normalizeAnimalStatus,
  normalizeCullKind,
  normalizeOwnershipType,
  normalizeRufusLevel,
  readDeclaredSchemaVersion,
} from '../models';
import {
  extractVirtualEntries,
  normalizeColumnKey,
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
import type {
  CsvTargetFieldKey,
  ImporterRunOptions,
  PlatformImporter,
  PlatformImportPreview,
  RawArchiveInput,
  StagedImportedPhoto,
  VirtualArchiveEntry,
} from './importerTypes';
import {
  buildPedigreeImportPreview,
  createPedigreeImportState,
  pedigreeImportEntityId,
  normalizeSexLoose,
  parseAncestorTextLines,
  type PedigreeImportState,
} from './pedigreeImportEngine';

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
const MULTI_GEN_COLUMN_SPECS: MultiGenColumnSpec[] = [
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

function importJsonPedigreeEntry(
  state: PedigreeImportState,
  entry: ReturnType<typeof extractVirtualEntries>[number],
  trimmed: string
): void {
  const { warnings, ensurePedigreeImportSpecies, resolveOrInsertAnimal, linkParentSafe, diagnostics } = state;
  try {
    const parsed = JSON.parse(trimmed);
    const sp = ensurePedigreeImportSpecies(undefined, trimmed, entry.baseName);

      // One shared reader keeps the weight and blank-name rules the same on every import door.
      const readCounts = createImportReadCounts();
      let badDates = 0;
      let stringParents = 0;
      let truncatedDepth = 0;

      const ingestTreeNode = (
        node: unknown,
        fallbackSex: BiologicalSex,
        depth: number,
        seed: string
      ): Animal | null => {
        if (depth > 8) { truncatedDepth++; return null; }
        if (!node || typeof node !== 'object' || Array.isArray(node)) return null;
        const obj = node as Record<string, unknown>;
        const f: Record<string, unknown> = Object.create(null);
        for (const key of Object.keys(obj)) {
          const norm = normalizeColumnKey(key);
          if (norm) f[norm] = obj[key];
        }
        const t = (v: unknown) => (v == null ? '' : String(v));
        const rawName = sanitizeSingleLineText(
          t(f.name ?? f.animalname ?? f.registeredname ?? f.callname),
          200
        );
        const tagSource = f.tattoo ?? f.eartag ?? f.tag ?? f.id;
        const rawTag = sanitizeSingleLineText(t(tagSource), 80);
        if (!rawName && !rawTag) return null;
        const nodeSpecies = ensurePedigreeImportSpecies(
          typeof f.species === 'string' ? f.species : undefined,
          rawName,
          entry.baseName
        ).name;
        const birthRaw = t(f.birthdateiso ?? f.birthdate ?? f.dob).trim();
        const birthDateIso = normalizeFlexibleDateIso(birthRaw);
        if (birthRaw && !birthDateIso) badDates++;
        const animal = resolveOrInsertAnimal(
          nodeSpecies,
          {
            name: readImportAnimalName(rawName, rawTag, readCounts),
            tattoo: rawTag,
            variety: sanitizeSingleLineText(t(f.variety ?? f.color), 120),
            breed: sanitizeSingleLineText(t(f.breed), 120),
            weightGrams: readImportWeight(
              f.weightgrams ?? f.weight,
              typeof f.weightunit === 'string' ? f.weightunit : undefined,
              readCounts
            ),
            birthDateIso,
            registrationNumber: sanitizeSingleLineText(
              t(f.registrationnumber ?? f.regnumber ?? f.reg),
              100
            ),
            grandChampionNumber: sanitizeSingleLineText(t(f.grandchampionnumber ?? f.gc), 100),
            legsCount: readImportLegs(f.legscount ?? f.legs, readCounts),
            genotypeRaw: sanitizeSingleLineText(t(f.genotyperaw ?? f.genotype), 200),
            sex: normalizeSexLoose(t(f.sex ?? f.gender), fallbackSex),
            notes: sanitizePlainText(t(f.notes), 10_000),
            showName: '',
            showAward: '',
            isUnknown: false,
          },
          seed,
          '',
          false,
          true
        );

        if (typeof f.sire === 'string' && f.sire.trim()) stringParents++;
        if (typeof f.dam === 'string' && f.dam.trim()) stringParents++;
        if (f.sire && typeof f.sire === 'object') {
          const sireNode = ingestTreeNode(f.sire, 'Male', depth + 1, `${seed}-s`);
          if (sireNode) linkParentSafe(animal, 'sire', sireNode);
        }
        if (f.dam && typeof f.dam === 'object') {
          const damNode = ingestTreeNode(f.dam, 'Female', depth + 1, `${seed}-d`);
          if (damNode) linkParentSafe(animal, 'dam', damNode);
        }
        return animal;
      };

      const rootNodes: unknown[] = (
        Array.isArray(parsed)
          ? parsed
          : Array.isArray((parsed as Record<string, unknown>).animals)
          ? ((parsed as Record<string, unknown>).animals as unknown[])
          : [parsed]
      ).slice(0, MAX_CSV_ROWS);

      let jsonCount = 0;
      rootNodes.forEach((n, idx) => {
        if (ingestTreeNode(n, 'Unknown', 0, `${entry.entryPath}-${idx}`)) {
          jsonCount++;
        }
      });
      diagnostics.push({
        archiveName: entry.archiveName,
        entryPath: entry.entryPath,
        classification: 'animals',
        rowCount: jsonCount,
        headers: ['JSON Pedigree'],
        matchedColumns: ['JSON Pedigree'],
        unmappedColumns: [],
      });
      if (jsonCount === 0) {
        warnings.push(
          `JSON file "${entry.baseName}" contained no recognizable animal or pedigree objects. Use keys like name and earTag.`
        );
      }
      appendImportReadWarnings(warnings, readCounts);
      if (badDates > 0) {
        warnings.push(
          `${badDates} birth date(s) could not be read and were left blank. Fill them in later.`
        );
      }
      if (stringParents > 0) {
        warnings.push(
          `${stringParents} parent link(s) in "${entry.baseName}" named a sire/dam as plain text, which this reader cannot link; those parents were not imported. Use nested sire/dam objects or a CSV with Sire/Dam columns.`
        );
      }
      if (truncatedDepth > 0) {
        warnings.push(
          `Ancestors deeper than 8 generations in "${entry.baseName}" were truncated (${truncatedDepth} branch(es) left out).`
        );
      }
      void sp;
      return;
    } catch {
      // Reported via warnings array for malformed JSON import entry.
      warnings.push(
        `File "${entry.baseName}" could not be parsed as valid JSON (check for truncated download or stray text).`
      );
      return;
    }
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

function importCsvPedigreeEntryPass1(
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

    const pickField = (row: Record<string, string>, field: CsvTargetFieldKey): string => {
      const matchedHeaders = resolution.headersByField.get(field);
      if (!matchedHeaders || matchedHeaders.length === 0) return '';
      for (const hdr of matchedHeaders) {
        const val = (row[hdr] || '').trim();
        if (val) return val;
      }
      return '';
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

function resolveCsvParentLinksPass2(
  state: PedigreeImportState,
  options: ImporterRunOptions
): void {
  const {
    pendingCsvParentRows, animalsById, existingWorkspaceById, animalLookup, resolvedRealAnimalIds,
    registerToken, findExistingWorkspaceParent, resolveOrInsertAnimal,
    unresolvedParentLinks, linkParentSafe, warnings,
  } = state;
    const createPlaceholdersForUnlinked = options.createPlaceholderAncestorsForUnlinked !== false;
    for (const item of pendingCsvParentRows) {
      const pickItemField = (field: CsvTargetFieldKey): string => {
        const matchedHeaders = item.resolution.headersByField.get(field);
        if (!matchedHeaders || matchedHeaders.length === 0) return '';
        for (const hdr of matchedHeaders) {
          const val = (item.row[hdr] || '').trim();
          if (val) return val;
        }
        return '';
      };

      const roleAnimals: Record<
        'subject' | 'sire' | 'dam' | 'pgs' | 'pgd' | 'mgs' | 'mgd',
        Pick<Animal, 'id'> | undefined
      > = {
        subject: item.subject,
        sire: undefined,
        dam: undefined,
        pgs: undefined,
        pgd: undefined,
        mgs: undefined,
        mgd: undefined,
      };

      for (const spec of MULTI_GEN_COLUMN_SPECS) {
        const rawAncRef = pickItemField(spec.targetField);
        if (!rawAncRef || /^(?:unknown|none|n\/a|na|-|0)$/i.test(rawAncRef)) continue;
        const childTarget = roleAnimals[spec.childRole];
        if (!childTarget) continue;

        const childAnimal = animalsById.get(childTarget.id);
        if (!childAnimal) continue;

        const ancMeta = parseAncestorTextLines([rawAncRef], spec.sex);
        if (ancMeta.isUnknown || !ancMeta.name) continue;

        const spLower = item.species.trim().toLowerCase();
        const candidateTokens = [
          ancMeta.tattoo,
          ancMeta.registrationNumber,
          ancMeta.name,
          rawAncRef,
        ]
          .map((t) => (t || '').trim().toLowerCase())
          .filter((t) => t.length > 0 && t !== 'imported ancestor');

        let matchedRealAnimal: Animal | undefined;
        let matchedPlaceholderId: string | undefined;

        for (const tok of candidateTokens) {
          const hitId = animalLookup.get(`${spLower}::${tok}`);
          if (hitId) {
            if (resolvedRealAnimalIds.has(hitId)) {
              matchedRealAnimal = animalsById.get(hitId);
              break;
            }
            if (!matchedPlaceholderId) {
              matchedPlaceholderId = hitId;
            }
          }
        }

        if (!matchedRealAnimal) {
          matchedRealAnimal = findExistingWorkspaceParent(item.species, [
            ancMeta.tattoo,
            ancMeta.registrationNumber,
            ancMeta.name,
            rawAncRef,
          ]);
        }

        let resolvedParentTarget: Pick<Animal, 'id'> | undefined = matchedRealAnimal;

        if (!resolvedParentTarget) {
          if (createPlaceholdersForUnlinked) {
            const alreadyCount = animalsById.size;
            const placeholderAnimal = matchedPlaceholderId
              ? animalsById.get(matchedPlaceholderId)
              : resolveOrInsertAnimal(
                  item.species,
                  ancMeta,
                  `${item.entryPath}-r${item.rowNumber}-${spec.childRole}-${spec.linkSide}`,
                  item.breed,
                  false
                );
            if (animalsById.size > alreadyCount) {
              state.placeholderAncestorsCreated++;
            }
            if (placeholderAnimal) {
              registerToken(item.species, rawAncRef, placeholderAnimal.id);
              resolvedParentTarget = placeholderAnimal;
            }
          }

          if (spec.childRole === 'subject') {
            unresolvedParentLinks.push({
              entryPath: item.entryPath,
              rowNumber: item.rowNumber,
              childAnimalId: item.subject.id,
              childName: item.subject.name,
              childTattoo: item.subject.tattoo,
              species: item.species,
              role: spec.linkSide,
              rawReference: rawAncRef,
              placeholderCreated: Boolean(resolvedParentTarget),
              placeholderAnimalId: resolvedParentTarget?.id,
            });
          }
        }

        if (!resolvedParentTarget) continue;

        linkParentSafe(childAnimal, spec.linkSide, resolvedParentTarget);

        if (spec.childRole === 'subject' && spec.linkSide === 'sire') roleAnimals.sire = resolvedParentTarget;
        else if (spec.childRole === 'subject' && spec.linkSide === 'dam') roleAnimals.dam = resolvedParentTarget;
        else if (spec.childRole === 'sire' && spec.linkSide === 'sire') roleAnimals.pgs = resolvedParentTarget;
        else if (spec.childRole === 'sire' && spec.linkSide === 'dam') roleAnimals.pgd = resolvedParentTarget;
        else if (spec.childRole === 'dam' && spec.linkSide === 'sire') roleAnimals.mgs = resolvedParentTarget;
        else if (spec.childRole === 'dam' && spec.linkSide === 'dam') roleAnimals.mgd = resolvedParentTarget;
      }
    }

}

const UNIVERSAL_IMPORTER_META = {
  id: 'universal-pedigree',
  name: 'Spreadsheet or backup file',
} as const;

/**
 * Stages the photos that travelled in the same ZIP as a spreadsheet on the animal whose ear tag the
 * filename carries, and counts the rest so the preview can say they were left behind. A photo used to
 * be dropped here with no sentence at all.
 */
function stageZipPhotos(
  state: PedigreeImportState,
  images: VirtualArchiveEntry[],
  existingSnapshot: WorkspaceSnapshot
): StagedImportedPhoto[] {
  const byTag = new Map<string, Animal>();
  const ambiguousTags = new Set<string>();
  for (const animal of state.animalsById.values()) {
    const tag = animal.tattoo.replace(/[^a-z0-9]/gi, '').toLowerCase();
    if (!tag) continue;
    if (byTag.has(tag)) ambiguousTags.add(tag);
    else byTag.set(tag, animal);
  }
  for (const tag of ambiguousTags) byTag.delete(tag);
  const staged: StagedImportedPhoto[] = [];
  const counts = new Map<string, number>();
  const remaining = [...images];
  const stagePhoto = (owner: Animal, image: VirtualArchiveEntry) => {
    if (!image.imageBytes) return;
    const index = counts.get(owner.id) ?? 0;
    counts.set(owner.id, index + 1);
    const already = (existingSnapshot.animalPhotos ?? []).filter((p) => p.animalId === owner.id);
    staged.push({
      id: pedigreeImportEntityId('photo', owner.species, `${owner.id}-${index}-${image.baseName}`),
      species: owner.species,
      animalId: owner.id,
      animalName: owner.name,
      isPrimary: index === 0 && !already.some((p) => p.isPrimary),
      sortOrder: already.length + index,
      caption: '',
      originalFileName: image.baseName,
      entryPath: image.entryPath,
      mimeHint: image.mimeHint || 'image/jpeg',
      bytes: image.imageBytes,
    });
  };

  // The roster's Primary_Photo_File names a file that may carry no ear tag, so it is staged first.
  for (const [animalId, wantedFile] of state.csvPhotoRefs) {
    const owner = state.animalsById.get(animalId);
    const wanted = wantedFile.trim().toLowerCase();
    if (!owner || !wanted) continue;
    const matchIndex = remaining.findIndex(
      (image) =>
        image.imageBytes &&
        (image.baseName.toLowerCase() === wanted ||
          image.entryPath.toLowerCase() === wanted ||
          image.entryPath.toLowerCase().endsWith(`/${wanted}`))
    );
    if (matchIndex === -1) continue;
    const [image] = remaining.splice(matchIndex, 1);
    stagePhoto(owner, image);
  }

  let left = 0;
  for (const image of remaining) {
    const parts = image.baseName.replace(/\.[^.]+$/, '').split(/[_\s]+/);
    const owner = parts
      .map((part) => byTag.get(part.replace(/[^a-z0-9]/gi, '').toLowerCase()))
      .find((animal) => animal);
    if (!owner || !image.imageBytes) {
      left++;
      continue;
    }
    stagePhoto(owner, image);
  }
  if (left > 0) {
    state.warnings.push(
      `${left} photo(s) in "${images[0]?.archiveName || 'the ZIP'}" carry no ear tag the herd knows${ambiguousTags.size ? ' (or a tag two animals share)' : ''} and were left in the ZIP.`
    );
  }
  return staged;
}

/**
 * A backup file from a newer app version can carry fields this build never learned. The 2B door
 * reads a ZIP bundle's CSV/JSON as a spreadsheet, so refuse the whole preview when an unpacked
 * entry is an app backup stamped above this build's schema ceiling, before any row is read.
 */
function assertNoNewerBackupEntry(entries: VirtualArchiveEntry[]): void {
  for (const entry of entries) {
    if (entry.isMediaOrBinary || !entry.textContent) continue;
    const trimmed = entry.textContent.trim();
    if (!trimmed.startsWith('{')) continue;
    let parsed: unknown;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      // Absence is the answer: a non-JSON entry is read as text/CSV by the loop below.
      continue;
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) continue;
    const record = parsed as Record<string, unknown>;
    const isVaultEnvelope = record.format === 'pedigree-vault-backup';
    if (!isVaultEnvelope && record.format !== 'pedigree-backup') continue;
    const isEnvelopeRoot =
      isVaultEnvelope || (typeof record.snapshot === 'object' && record.snapshot !== null);
    const declared = readDeclaredSchemaVersion(record, { legacyVersionField: !isEnvelopeRoot });
    assertSchemaNotFromFuture(declared, 'backup file');
  }
}

function parseTablePedigreeFiles(
  inputs: RawArchiveInput[],
  existingSnapshot: WorkspaceSnapshot,
  options: ImporterRunOptions
): PlatformImportPreview {
  const archiveNames = inputs.map((i) => i.fileName);
  // One zero-byte file used to throw here and end the whole drop, so a keeper who added a stray
  // empty export lost the good sheets beside it (IMP-622). The refusal is now a warning naming
  // that file, and every other file is read as usual.
  const emptyFileNames: string[] = [];
  const entries = extractVirtualEntries(inputs, 2, {
    onEmptyFile: (fileName) => emptyFileNames.push(fileName),
  });
  assertNoNewerBackupEntry(entries);
  const state = createPedigreeImportState(existingSnapshot, options);
  const pendingImages: VirtualArchiveEntry[] = [];
  for (const emptyFileName of emptyFileNames) {
    state.warnings.push(
      entries.length === 0
        ? `Skipped the empty file "${emptyFileName}", and no other file was in the drop. Pick a file with animals.`
        : `Skipped the empty file "${emptyFileName}", and ${entries.length} other file${entries.length === 1 ? '' : 's'} did import. Check the other files.`
    );
  }

  for (const entry of entries) {
    if (entry.isMediaOrBinary) {
      if (entry.imageBytes) {
        // Only a ZIP puts photos beside the spreadsheet that names them; a lone image has no row to
        // sit on, and the export that dropped it is not what this reader reads.
        if (/\.zip$/i.test(entry.archiveName)) pendingImages.push(entry);
      } else {
        const renamedExt = entry.extension.toLowerCase();
        if (/^(?:csv|tsv|txt|json|zip)$/.test(renamedExt)) {
          // Another file type renamed as a spreadsheet or archive is refused, not left as an empty
          // preview that offers to merge zero animals.
          throw new Error(`Unsupported binary file renamed .${renamedExt}`);
        }
        state.binaryUnsupportedNames.push(entry.baseName);
      }
      continue;
    }

    const text = entry.textContent || '';
    const trimmed = text.trim();
    if (!trimmed) {
      state.warnings.push(`Skipped empty file "${entry.baseName}". Pick another file.`);
      continue;
    }

    if (
      entry.extension === 'htm' ||
      entry.extension === 'html' ||
      /<(?:html|table|tr|td)\b/i.test(trimmed.slice(0, 1200))
    ) {
      state.warnings.push(
        `Skipped "${entry.baseName}": this importer reads spreadsheets and JSON, not .HTM/.HTML pedigree charts. Pick a CSV file.`
      );
      continue;
    }

    if (entry.extension === 'json' || trimmed.startsWith('{') || trimmed.startsWith('[')) {
      importJsonPedigreeEntry(state, entry, trimmed);
      continue;
    }

    importCsvPedigreeEntryPass1(state, entry, text, options);
  }

  const appFormats = new Set(['pedigree-backup', 'pedigree-vault-backup']);
  const readAnimalsFrom = (archiveName: string, entryPath: string) =>
    state.diagnostics.some(
      (d) =>
        d.archiveName === archiveName &&
        d.entryPath === entryPath &&
        d.classification === 'animals' &&
        (d.animalsRead ?? d.rowCount) > 0
    );
  for (const entry of entries) {
    if (entry.isMediaOrBinary) continue;
    const trimmed = (entry.textContent || '').trim();
    if (!trimmed.startsWith('{')) continue;
    let record: Record<string, unknown>;
    try {
      const parsed = JSON.parse(trimmed);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) continue;
      record = parsed;
    } catch {
      // Malformed JSON is reported by the reader below, not by this source check.
      continue;
    }
    const format = typeof record.format === 'string' ? record.format : '';
    const product = typeof record.product === 'string' ? record.product.trim() : '';
    if (!((format && !appFormats.has(format)) || (!format && product))) continue;
    if (!readAnimalsFrom(entry.archiveName, entry.entryPath)) continue;
    state.warnings.push(
      `"${entry.baseName}" comes from another app: only the animal rows were read.`
    );
  }
  for (const input of inputs) {
    if (!/\.zip$/i.test(input.fileName)) continue;
    const zipPaths = entries
      .filter((entry) => entry.archiveName === input.fileName)
      .map((entry) => entry.entryPath.replace(/\\/g, '/'));
    if (
      !zipPaths.some((path) => /(^|\/)(?:records\/animals\.csv|photos\/manifest\.json)$/i.test(path)) ||
      zipPaths.some((path) => /(^|\/)pedigree-backup\.json$/i.test(path))
    ) {
      continue;
    }
    const files = Array.from(
      new Set(
        state.diagnostics
          .filter(
            (d) =>
              d.archiveName === input.fileName &&
              d.classification === 'animals' &&
              (d.animalsRead ?? d.rowCount) > 0
          )
          .map((d) => d.entryPath.replace(/\\/g, '/'))
      )
    );
    if (files.length === 0) continue;
    const named = files.map((file) => `"${file}"`);
    const list =
      named.length === 1 ? named[0] : `${named.slice(0, -1).join(', ')} and ${named[named.length - 1]}`;
    state.warnings.push(
      `"${input.fileName}" is a part of a backup: the app read only ${list}. A full backup carries more.`
    );
  }
  resolveCsvParentLinksPass2(state, options);
  // Staged before the preview is built, so the photo sentence sits among the other warnings in the
  // order the file raised them.
  const stagedPhotos = stageZipPhotos(state, pendingImages, existingSnapshot);
  const preview = buildPedigreeImportPreview(
    UNIVERSAL_IMPORTER_META,
    state,
    existingSnapshot,
    archiveNames
  );
  const finalPreview: PlatformImportPreview = stagedPhotos.length === 0
    ? preview
    : {
        ...preview,
        stagedPhotos,
        stagedPhotosRawBytes: stagedPhotos.reduce((sum, photo) => sum + photo.bytes.byteLength, 0),
      };
  // A standalone photo or an empty archive used to reach the 2B preview as a silent zero-row file,
  // which offered Merge 0 Animals. Refuse it in the same parse path as a newer backup; files that
  // already carry an actionable skip warning keep that warning as their preview explanation.
  if (
    finalPreview.animals.length === 0 &&
    finalPreview.stagedPhotos.length === 0 &&
    finalPreview.breedings.length === 0 &&
    finalPreview.careLogs.length === 0 &&
    finalPreview.cages.length === 0 &&
    finalPreview.tasks.length === 0 &&
    finalPreview.warnings.length === 0
  ) {
    throw new Error('Not a table, JSON pedigree or CSV file');
  }
  return finalPreview;
}

/**
 * Spreadsheets (CSV/TSV/pipe), generic JSON trees and ZIP bundles — never `.HTM` chart pages.
 */
export const UniversalPedigreeImporter: PlatformImporter = {
  ...UNIVERSAL_IMPORTER_META,
  badge: 'CSV, JSON or ZIP',
  supportsMultiZip: true,
  acceptedExtensions: ['.csv', '.tsv', '.txt', '.json', '.zip'],
  summary:
    'Imports another program’s spreadsheet (CSV, TSV or text), a JSON pedigree file, or a ZIP bundle. For the app’s own Herd (.CSV), use Import Herd (.CSV) in 2A above.',
  instructions:
    'Add another program’s CSV, TSV or text spreadsheet, a JSON file, or a ZIP bundle. A PDF or Excel .XLSX file cannot be imported here; the app shows what to do instead.',
  parse: (inputs, existingSnapshot, options) =>
    parseTablePedigreeFiles(inputs, existingSnapshot, options),
};
