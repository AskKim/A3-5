/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The last two HerdBoss passes: the care, breeding, weight, show and note records, then the photos and the import summary you review.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The secondary-record and photo-staging pass bodies of `src/domain/importers/herdBossImporter.ts`,
 * moved unchanged out of `herdBossTables.ts`: `importSecondaryRecords` (from
 * `herdBossSecondaryRecordRows.ts`) and `stagePhotosAndFinishImport`. Both take the run state
 * `prepareHerdBossImport` builds and mutate it exactly as before.
 *
 * The state type comes from `herdBossRunState.ts` (type-only), so this module imports nothing from
 * `herdBossTables.ts` or `herdBossImporter.ts` and forms no cycle; `herdBossTables.ts` re-exports both
 * functions so every existing import keeps working.
 */

import { Animal } from '../models';
import {
  AnimalImportConflict,
  buildAnimalContradictions,
  sampleParentImpactFor,
  sanitizeImportedPedigreeLinks,
} from './conflictResolver';
import {
  PlatformImportPreview,
  StagedImportedPhoto
} from './importerTypes';
import { herdBossEntityId } from './herdBossNormalization';
import {
  HERDBOSS_PLATFORM_ID,
  HERDBOSS_PLATFORM_NAME,
  type HerdBossImportRunState,
} from './herdBossRunState';
export { importSecondaryRecords } from './herdBossSecondaryRecordRows';
// Photo staging, the QA diagnostics and the preview handed back to the caller.
export function stagePhotosAndFinishImport(state: HerdBossImportRunState): PlatformImportPreview {
  const { animalsById, archiveNames, breedings, cagesByKey, careLogs, claimedImagePaths, classifiedTables, deferredManifestRowCount, deferredMediaSampleNames, diagnostics, entryParseErrors, existingSnapshot, findAnimalByAnyToken, imageArchiveEntries, inlinePhotoRefs, matchedExistingByAnimalId, newSpeciesProfiles, options, parentLinksResolved, perAnimalImages, placeholderAncestorsCreated, queueBinaryImageForAnimal, queuedImagesByAnimal, recordDeferredImageForAnimal, resolveImageEntry, shows, speciesDetectedSet, tasks, warnings, workingSpeciesProfiles } = state;
  let deferredMediaBytes = state.deferredMediaBytes;
  let deferredMediaCount = state.deferredMediaCount;
  let missingPhotoZipRefsCount = state.missingPhotoZipRefsCount;
// Resolve inline photo columns collected during Pass 1
    for (const inlineRef of inlinePhotoRefs) {
      const matchedEntry = resolveImageEntry(
        inlineRef.rawPhotoRef,
        inlineRef.tokens,
        inlineRef.animalId
      );
      if (matchedEntry) {
        queueBinaryImageForAnimal(
          inlineRef.animalId,
          matchedEntry,
          '',
          inlineRef.preferPrimary
        );
      } else {
        missingPhotoZipRefsCount++;
        recordDeferredImageForAnimal(inlineRef.animalId, inlineRef.rawPhotoRef);
      }
    }
// Match any remaining binary ZIP image entries (e.g. `photos/1042/side.jpg` or `OR-101_2.jpg`)
    // directly to animals so multi-image folders/prefixes import even without a CSV manifest.
    for (const imgEntry of imageArchiveEntries) {
      const entryKey = `${imgEntry.archiveName}::${imgEntry.entryPath}`;
      if (claimedImagePaths.has(entryKey)) continue;

      const segments = imgEntry.entryPath.replace(/\\/g, '/').split('/').filter(Boolean);
      let matched: Animal | undefined;

      // 1. Check parent folder names (`photos/<animalId>/img1.jpg`)
      for (let i = segments.length - 2; i >= 0; i--) {
        const folderToken = segments[i];
        if (
          folderToken &&
          !/^(?:photo|photos|image|images|media|attachment|attachments|files|export|animals|herd)$/i.test(
            folderToken
          )
        ) {
          matched = findAnimalByAnyToken(folderToken);
          if (matched) break;
        }
      }

      // 2. Check filename stem or prefix before `_` / `-` sequence index (`OR-101_2.jpg`, `OR-101-front.jpg`)
      if (!matched) {
        const stem = imgEntry.baseName.replace(/\.[^.]+$/, '');
        matched = findAnimalByAnyToken(stem);
        if (!matched) {
          const strippedIndex = stem.replace(
            /[_\-\s]+(?:\d+|front|side|rear|left|right|head|profile|ear|tattoo)$/i,
            ''
          );
          if (strippedIndex && strippedIndex !== stem) {
            matched = findAnimalByAnyToken(strippedIndex);
          }
        }
      }

      if (matched) {
        queueBinaryImageForAnimal(matched.id, imgEntry, '', false);
      } else {
        // Unmatched orphan image in ZIP
        deferredMediaCount++;
        deferredMediaBytes += imgEntry.sizeBytes;
        if (deferredMediaSampleNames.length < 6) {
          deferredMediaSampleNames.push(imgEntry.entryPath);
        }
      }
    }
// Materialize `stagedPhotos` ordered per animal with deterministic IDs
    const stagedPhotos: StagedImportedPhoto[] = [];
let stagedPhotosRawBytes = 0;
const existingPhotosList = existingSnapshot.animalPhotos ?? [];
for (const [animalId, queuedList] of queuedImagesByAnimal.entries()) {
      const ownerAnimal =
        animalsById.get(animalId) || existingSnapshot.animals.find((a) => a.id === animalId);
      if (!ownerAnimal || queuedList.length === 0) continue;

      const existingForAnimal = existingPhotosList.filter((p) => p.animalId === ownerAnimal.id);
      const alreadyHasPrimary = existingForAnimal.some((p) => p.isPrimary);

      const ordered = [...queuedList].sort((a, b) => {
        if (a.preferPrimary !== b.preferPrimary) return a.preferPrimary ? -1 : 1;
        return 0;
      });

      ordered.forEach((q, idx) => {
        if (!q.entry.imageBytes) return;
        const photoId = herdBossEntityId(
          'photo',
          ownerAnimal.species,
          `${ownerAnimal.id}-${idx}-${q.entry.baseName}`
        );
        const existingSamePhoto = existingForAnimal.find((p) => p.id === photoId);
        stagedPhotosRawBytes += q.entry.sizeBytes;
        stagedPhotos.push({
          id: photoId,
          species: ownerAnimal.species,
          animalId: ownerAnimal.id,
          animalName: ownerAnimal.name,
          isPrimary: existingSamePhoto
            ? existingSamePhoto.isPrimary
            : !alreadyHasPrimary && idx === 0,
          sortOrder: existingSamePhoto ? existingSamePhoto.sortOrder : existingForAnimal.length + idx,
          caption: q.caption,
          originalFileName: q.entry.baseName,
          entryPath: q.entry.entryPath,
          mimeHint: q.entry.mimeHint || 'image/jpeg',
          bytes: q.entry.imageBytes,
        });
      });
    }
let animalsWithMultipleImagesCount = 0;
for (const [animalId, imgSet] of perAnimalImages.entries()) {
      if (imgSet.size >= 2) {
        animalsWithMultipleImagesCount++;
      }
      if (options.appendDeferredImageFilenamesToNotes && imgSet.size > 0) {
        const target = animalsById.get(animalId);
        if (target) {
          const allNames = Array.from(imgSet);
          const shown = allNames.slice(0, 5).join(', ');
          const overflow = allNames.length > 5 ? ` (+${allNames.length - 5} more)` : '';
          const noteSuffix = `Original HerdBoss photo files (${allNames.length}): ${shown}${overflow}`;
          target.notes = target.notes ? `${target.notes} · ${noteSuffix}` : noteSuffix;
        }
      }
    }
// Build preexisting animal contradiction items now that all Sire/Dam, Weight, and Note fields are resolved!
    const allKnownAnimalsById = new Map<string, Animal>();
for (const ex of existingSnapshot.animals) {
      allKnownAnimalsById.set(ex.id, ex);
    }
for (const inc of animalsById.values()) {
      if (!allKnownAnimalsById.has(inc.id)) {
        allKnownAnimalsById.set(inc.id, inc);
      }
    }
const conflicts: AnimalImportConflict[] = [];
for (const [animalId, match] of matchedExistingByAnimalId.entries()) {
      const incomingAnimal = animalsById.get(animalId);
      if (!incomingAnimal) continue;
      const contradictions = buildAnimalContradictions(match.animal, incomingAnimal, {
        preferredUnit: existingSnapshot.settings.preferredUnit,
        speciesProfiles: workingSpeciesProfiles,
        allKnownAnimalsById,
      });
      if (contradictions.length > 0) {
        conflicts.push({
          animalId,
          species: match.animal.species,
          displayName: match.animal.name || incomingAnimal.name,
          displayTag: match.animal.tattoo || incomingAnimal.tattoo,
          matchedBy: match.matchedBy,
          existingAnimal: match.animal,
          incomingAnimal,
          contradictions,
        });
      }
    }
// Build table diagnostics & QA schema report (privacy-safe: filenames, row counts, and column headers only!)
    for (const { table, classification, usedCols } of classifiedTables) {
      const matchedColumns = table.headers.filter((h) => usedCols.has(h));
      const unmappedColumns = table.headers.filter((h) => !usedCols.has(h));
      diagnostics.push({
        archiveName: table.archiveName,
        entryPath: table.entryPath,
        classification,
        rowCount: table.rows.length,
        headers: table.headers,
        matchedColumns,
        unmappedColumns,
      });
    }
if (entryParseErrors.length > 0) {
      const first = entryParseErrors[0];
      const where = `${first.entryPath} (${first.archiveName})`;
      warnings.push(
        entryParseErrors.length === 1
          ? `1 entry could not be read: ${where}. Every other entry was still imported.`
          : `${entryParseErrors.length} entries could not be read: ${where}. Every other entry was still imported.`
      );
    }
if (animalsById.size === 0 && breedings.length === 0 && careLogs.length === 0 && stagedPhotos.length === 0) {
      if (deferredMediaSampleNames.some((n) => /\.(?:xlsx?|docx?|pdf|sqlite3?|db)$/i.test(n))) {
        warnings.push(
          'Detected binary spreadsheet, document, or database files (.xlsx, .xls, .pdf, .docx, or .sqlite) with no CSV/JSON animal tables. Export your herd as CSV/UTF-8 CSV or switch to the "Spreadsheet or backup file".'
        );
      } else if (imageArchiveEntries.length > 0 || deferredMediaCount > 0 || deferredManifestRowCount > 0) {
        warnings.push(
          `Found ${imageArchiveEntries.length + deferredMediaCount} photo/media files in the staged archive(s), but the animal CSV spreadsheet hasn't been staged yet. Click "+ Add Companion .ZIP" above to add the HerdBoss data .ZIP so photos can link to each animal!`
        );
      } else {
        warnings.push(
          'No animal, breeding, or care rows matched yet. Expand "Inspect ZIP Manifest & Columns" below and copy the schema report if your HerdBoss export uses custom filenames or try "Spreadsheet or backup file".'
        );
      }
    } else if (missingPhotoZipRefsCount > 0 && imageArchiveEntries.length === 0) {
      warnings.push(
        `Detected ${missingPhotoZipRefsCount} animal photo reference(s) in your CSV data, but no image files are staged yet. Add the companion HerdBoss Photos .ZIP above if you'd like to import & optimize those photos automatically.`
      );
    }
warnings.push(
      ...sanitizeImportedPedigreeLinks(Array.from(animalsById.values()), existingSnapshot.animals)
    );
    const actualParentLinks = Array.from(animalsById.values()).reduce(
      (n, a) => n + (a.sireId ? 1 : 0) + (a.damId ? 1 : 0),
      0
    );
    void parentLinksResolved;
const sampleParentImpact = sampleParentImpactFor(
      existingSnapshot.animals,
      animalsById.values(),
      speciesDetectedSet,
      breedings
    );
    if (sampleParentImpact) warnings.push(sampleParentImpact.warning);
const reportLines: string[] = [
      `Importer: ${HERDBOSS_PLATFORM_NAME}`,
      `Archives (${archiveNames.length}): ${archiveNames.join(', ')}`,
      `Existing Animals Matched: ${matchedExistingByAnimalId.size} (${conflicts.length} with data contradictions)`,
      `Matched Animal Photos Staged for Optimization: ${stagedPhotos.length} (${stagedPhotosRawBytes} raw bytes)`,
      `Animals With Detected Photos: ${perAnimalImages.size} (${animalsWithMultipleImagesCount} with 2+ photos)`,
      `Missing Companion Photo ZIP References: ${missingPhotoZipRefsCount}`,
      `Unmatched/Non-Image Media Skipped: ${deferredMediaCount} (${deferredMediaBytes} bytes)`,
      `Tables Detected (${diagnostics.length}):`,
      ...diagnostics.map(
        (d) =>
          `- [${d.classification}] ${d.archiveName} :: ${d.entryPath} (${d.rowCount} rows)\n  Headers: ${d.headers.join(', ')}${
            d.unmappedColumns.length > 0 ? `\n  Unmapped: ${d.unmappedColumns.join(', ')}` : ''
          }`
      ),
    ];
return {
      platformId: HERDBOSS_PLATFORM_ID,
      platformName: HERDBOSS_PLATFORM_NAME,
      archiveNames,
      diagnostics,
      stagedPhotos,
      stagedPhotosRawBytes,
      missingPhotoZipRefsCount,
      deferredMediaCount,
      deferredMediaBytes,
      deferredMediaSampleNames,
      deferredManifestRowCount,
      animalsWithMultipleImagesCount,
      warnings,
      speciesDetected: Array.from(speciesDetectedSet),
      newSpeciesProfiles,
      animals: Array.from(animalsById.values()),
      matchedExistingAnimalsCount: matchedExistingByAnimalId.size,
      conflicts,
      parentLinksResolved: actualParentLinks,
      placeholderAncestorsCreated,
      cages: Array.from(cagesByKey.values()),
      breedings,
      tasks,
      careLogs,
      shows,
      sampleParentImpact,
      schemaDiagnosticReport: reportLines.join('\n'),
    };
}