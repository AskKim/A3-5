/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Spreadsheet and JSON pedigree reader. Pure TypeScript, zero DOM dependencies.
 *
 * PART 1 — FOR HUMANS: Spreadsheet and JSON pedigree importer: reads multi-generation rows and cell values into animal records, pure TypeScript.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Helper module; see the exported functions and types for exact contracts.
 */

import {
  isZipMagicBytes,
  MAX_CSV_ROWS,
  sanitizePlainText,
  sanitizeSingleLineText,
} from '../inputSanitization';
import {
  Animal,
  BiologicalSex,
  WorkspaceSnapshot,
  assertSchemaNotFromFuture,
  readDeclaredSchemaVersion,
} from '../models';
import {
  extractVirtualEntries,
  normalizeColumnKey,
  normalizeFlexibleDateIso,
} from '@engine/codecs/archiveAndCsvUtils';
import {
  appendImportReadWarnings,
  createImportReadCounts,
  readImportAnimalName,
  readImportLegs,
  readImportWeight,
} from './sharedImportReaders';
import {
  importCsvPedigreeEntryPass1,
  MULTI_GEN_COLUMN_SPECS,
  pickCsvRowField,
} from './csvPedigreeRowReader';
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
          `${stringParents} parent link(s) in "${entry.baseName}" named a sire or dam as plain text, which this reader cannot link; those parents were not imported. Use a CSV with Sire and Dam columns, or a JSON file with a sire object and a dam object for each parent.`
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
      const pickItemField = (field: CsvTargetFieldKey): string =>
        pickCsvRowField(item.resolution.headersByField, item.row, field);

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
    const base = image.baseName.replace(/\.[^.]+$/, '');
    // A tag can carry a hyphen (`C-9`, `AB4-01`) and a file can separate it with one (`T12-side`),
    // so try the whole name, the underscore/space tokens (keeping a hyphenated tag whole), then
    // each token split on underscores, spaces and hyphens.
    const candidates = Array.from(
      new Set([base, ...base.split(/[_\s]+/), ...base.split(/[_\s-]+/)])
    );
    const owner = candidates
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
  let entries: VirtualArchiveEntry[];
  try {
    entries = extractVirtualEntries(inputs, 2, {
      onEmptyFile: (fileName) => emptyFileNames.push(fileName),
    });
  } catch (err) {
    const failure = err as Error;
    if (inputs.some((input) => isZipMagicBytes(input.bytes) && failure.message.includes(input.fileName))) {
      failure.message += '!';
    }
    throw err;
  }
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
