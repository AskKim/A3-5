/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The last two HerdBoss passes: the care, breeding, weight, show and note records, then the photos and the import summary you review.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The secondary-record and photo-staging pass bodies of `src/domain/importers/herdBossImporter.ts`,
 * moved unchanged out of `herdBossTables.ts`: `importSecondaryRecords` and
 * `stagePhotosAndFinishImport`. Both take the run state `prepareHerdBossImport` builds and mutate it
 * exactly as before.
 *
 * The state type comes from `herdBossRunState.ts` (type-only), so this module imports nothing from
 * `herdBossTables.ts` or `herdBossImporter.ts` and forms no cycle; `herdBossTables.ts` re-exports both
 * functions so every existing import keeps working.
 */

import {
  addDaysIso,
  Animal,
  BreedingStatus,
  CareLogType,
  resolveSpeciesProfile,
  todayDateIso,
} from '../models';
import {
  normalizeFlexibleDateIso,
  parseFlexibleWeightToGrams
} from '@engine/codecs/archiveAndCsvUtils';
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
import { herdBossEntityId, pickCell } from './herdBossNormalization';
import {
  HERDBOSS_PLATFORM_ID,
  HERDBOSS_PLATFORM_NAME,
  type HerdBossImportRunState,
} from './herdBossRunState';
// PASS 3: breedings, weights, treatments/care, notes/tasks and shows.
export function importSecondaryRecords(state: HerdBossImportRunState): void {
  const mediaCounters = {
    deferredManifestRowCount: state.deferredManifestRowCount,
    missingPhotoZipRefsCount: state.missingPhotoZipRefsCount,
  };
// PASS 3: Process Breedings, Weights, Treatments/Care, Notes/Tasks, and Shows across both ZIPs
  for (const item of state.classifiedTables) {
    const { table, classification, usedCols } = item;

    if (classification === 'weights') importWeightRows(state, table, usedCols);
    else if (classification === 'treatments_care') importTreatmentRows(state, table, usedCols);
    else if (classification === 'breedings') importBreedingRows(state, table, usedCols);
    else if (classification === 'notes_tasks') importNotesTaskRows(state, table, usedCols);
    else if (classification === 'shows') importShowRows(state, table, usedCols);
    else if (classification === 'media_manifest') {
      importMediaManifestRows(state, table, usedCols, mediaCounters);
    }
  }
  state.deferredManifestRowCount = mediaCounters.deferredManifestRowCount;
  state.missingPhotoZipRefsCount = mediaCounters.missingPhotoZipRefsCount;
}

function importWeightRows(
  state: HerdBossImportRunState,
  table: HerdBossImportRunState['classifiedTables'][number]['table'],
  usedCols: Set<string>
): void {
  const { animalsById, careLogs, findAnimalByAnyToken, ts, warnings } = state;
  let skippedWeightRows = 0;
  const latestWeightDateByAnimal = new Map<string, string>();
        table.rows.forEach((row, idx) => {
          const rawSpecies = pickCell(row, table.normHeaderMap, usedCols, ['species', 'animaltype']);
          const animalToken = pickCell(row, table.normHeaderMap, usedCols, [
            'animalid',
            'animal',
            'tag',
            'primarytag',
            'visualtag',
            'eartag',
            'tattoo',
            'name',
            'animalname',
          ]);
          const matchedAnimal = findAnimalByAnyToken(animalToken, rawSpecies);
          if (!matchedAnimal) { skippedWeightRows++; return; }

          const rawDate = pickCell(row, table.normHeaderMap, usedCols, [
            'weighdate', 'weightdate', 'date', 'recordedat', 'createdat',
          ]);
          const dateIso = normalizeFlexibleDateIso(rawDate) || (rawDate ? '' : todayDateIso());
          if (!dateIso) { skippedWeightRows++; return; }
          const unitCol = pickCell(row, table.normHeaderMap, usedCols, ['unit', 'units', 'weightunit']);
          const weightVal = pickCell(row, table.normHeaderMap, usedCols, [
            'weight',
            'weightlbs',
            'weightkg',
            'value',
            'amount',
          ]);
          const grams = parseFlexibleWeightToGrams(weightVal, unitCol);
          if (grams <= 0) { skippedWeightRows++; return; }

          const label =
            pickCell(row, table.normHeaderMap, usedCols, ['type', 'stage', 'label', 'title']) ||
            'Weight Check';
          const notes = pickCell(row, table.normHeaderMap, usedCols, [
            'notes',
            'note',
            'comments',
            'adg',
          ]);

          careLogs.push({
            id: herdBossEntityId(
              'weight',
              matchedAnimal.species,
              `${matchedAnimal.id}-${dateIso}-${grams}-${idx}`
            ),
            species: matchedAnimal.species,
            animalId: matchedAnimal.id,
            dateIso,
            type: 'Weight Check',
            title: label,
            weightGrams: grams,
            showLegEarned: false,
            notes,
            createdAt: ts,
            updatedAt: ts,
          });

          // Keep the animal's primary weightGrams synced with the latest
          // weigh-in by date, not whichever row the file listed last.
          const mutableAnimal = animalsById.get(matchedAnimal.id);
          if (mutableAnimal && dateIso >= (latestWeightDateByAnimal.get(matchedAnimal.id) ?? '')) {
            latestWeightDateByAnimal.set(matchedAnimal.id, dateIso);
            mutableAnimal.weightGrams = grams;
          }
        });
  if (skippedWeightRows > 0) {
    warnings.push(
      `${skippedWeightRows} weight row(s) in "${table.baseName}" named no animal the herd knows, or carried an unreadable date/weight, and were left out.`
    );
  }
}

function importTreatmentRows(
  state: HerdBossImportRunState,
  table: HerdBossImportRunState['classifiedTables'][number]['table'],
  usedCols: Set<string>
): void {
  const { careLogs, findAnimalByAnyToken, ts } = state;
        table.rows.forEach((row, idx) => {
          const rawSpecies = pickCell(row, table.normHeaderMap, usedCols, ['species', 'animaltype']);
          const animalToken = pickCell(row, table.normHeaderMap, usedCols, [
            'animalid',
            'animal',
            'tag',
            'primarytag',
            'visualtag',
            'eartag',
            'tattoo',
            'name',
            'animalname',
          ]);
          const matchedAnimal = findAnimalByAnyToken(animalToken, rawSpecies);
          if (!matchedAnimal) return;

          const dateIso =
            normalizeFlexibleDateIso(
              pickCell(row, table.normHeaderMap, usedCols, [
                'treatmentdate',
                'date',
                'administereddate',
                'givenon',
                'recordedat',
              ])
            ) || todayDateIso();

          const medName = pickCell(row, table.normHeaderMap, usedCols, [
            'medication',
            'medicine',
            'product',
            'drug',
            'vaccine',
            'treatment',
            'treatmenttype',
            'procedure',
            'title',
          ]);
          const dosage = pickCell(row, table.normHeaderMap, usedCols, [
            'dosage',
            'dose',
            'amount',
          ]);
          const route = pickCell(row, table.normHeaderMap, usedCols, ['route', 'method', 'site']);
          const withdrawal = pickCell(row, table.normHeaderMap, usedCols, [
            'withdrawaldate',
            'meatwithdrawal',
            'milkwithdrawal',
            'withdrawal',
          ]);
          const famacha = pickCell(row, table.normHeaderMap, usedCols, ['famacha', 'bcs', 'score']);
          const notes = pickCell(row, table.normHeaderMap, usedCols, [
            'notes',
            'note',
            'comments',
            'reason',
          ]);

          const detailParts: string[] = [];
          if (dosage) detailParts.push(`Dose: ${dosage}`);
          if (route) detailParts.push(`Route: ${route}`);
          if (withdrawal) detailParts.push(`Withdrawal: ${withdrawal}`);
          if (famacha) detailParts.push(`Score: ${famacha}`);
          if (notes) detailParts.push(notes);

          const isHoofOrShear = /hoof|trim|shear|groom/i.test(`${table.baseName} ${medName}`);
          const logType: CareLogType = isHoofOrShear ? 'Grooming & Hoof' : 'Health / Vet';

          careLogs.push({
            id: herdBossEntityId(
              'treat',
              matchedAnimal.species,
              `${matchedAnimal.id}-${dateIso}-${medName || idx}`
            ),
            species: matchedAnimal.species,
            animalId: matchedAnimal.id,
            dateIso,
            type: logType,
            title: medName || 'Health / Treatment',
            weightGrams: 0,
            showLegEarned: false,
            notes: detailParts.join(' · '),
            createdAt: ts,
            updatedAt: ts,
          });
        });
}

function importBreedingRows(
  state: HerdBossImportRunState,
  table: HerdBossImportRunState['classifiedTables'][number]['table'],
  usedCols: Set<string>
): void {
  const { breedings, ensureHerdBossSpecies, findAnimalByAnyToken, resolveOrCreateAncestor, ts, workingSpeciesProfiles } = state;
        table.rows.forEach((row, idx) => {
          const rawSpecies = pickCell(row, table.normHeaderMap, usedCols, ['species', 'animaltype']);
          const sireToken = pickCell(row, table.normHeaderMap, usedCols, [
            'sireid',
            'sire',
            'siretag',
            'sirename',
            'male',
            'buck',
            'ram',
            'bull',
            'boar',
          ]);
          const damToken = pickCell(row, table.normHeaderMap, usedCols, [
            'damid',
            'dam',
            'damtag',
            'damname',
            'female',
            'doe',
            'ewe',
            'cow',
            'sow',
          ]);

          const matchedDam = findAnimalByAnyToken(damToken, rawSpecies);
          const matchedSire = findAnimalByAnyToken(
            sireToken,
            matchedDam?.species || rawSpecies
          );

          const spName =
            matchedDam?.species ||
            matchedSire?.species ||
            ensureHerdBossSpecies(rawSpecies, table.baseName).name;
          const spProfile = resolveSpeciesProfile(spName, workingSpeciesProfiles);

          const bredDateIso = normalizeFlexibleDateIso(
            pickCell(row, table.normHeaderMap, usedCols, [
              'breddate',
              'breedingdate',
              'matingdate',
              'exposurestart',
              'startdate',
              'aidate',
              'servicedate',
              'date',
            ])
          );
          const actualBirthIso = normalizeFlexibleDateIso(
            pickCell(row, table.normHeaderMap, usedCols, [
              'birthdate',
              'actualbirthdate',
              'kiddingdate',
              'lambingdate',
              'calvingdate',
              'kindlingdate',
              'farrowingdate',
              'whelpingdate',
              'deliverydate',
            ])
          );
          const dueDateRaw = normalizeFlexibleDateIso(
            pickCell(row, table.normHeaderMap, usedCols, [
              'duedate',
              'expectedduedate',
              'estimatedduedate',
            ])
          );

          const effectiveBredIso =
            bredDateIso ||
            (actualBirthIso ? addDaysIso(actualBirthIso, -spProfile.gestationDays) : todayDateIso());
          const effectiveDueIso =
            dueDateRaw || addDaysIso(effectiveBredIso, spProfile.gestationDays);

          const countCell = (names: string[]) => {
            const raw = pickCell(row, table.normHeaderMap, usedCols, names);
            if (!raw) return 0;
            const n = Number(raw);
            return Number.isInteger(n) && n >= 0 && n <= 1000 ? n : null;
          };
          const liveCount = countCell([
            'livecount', 'bornalive', 'liveborn', 'live', 'offspringcount', 'kidcount', 'lambcount', 'kitcount',
          ]);
          const stillbornCount = countCell(['stillborncount', 'stillborn', 'borndead', 'dead']);
          const weanedCount = countCell(['weanedcount', 'weaned']);
          if (liveCount === null || stillbornCount === null || weanedCount === null) {
            state.warnings.push(
              `A breeding row in "${table.baseName}" carried a count that is not a small whole number and was left out.`
            );
            return;
          }

          const rawStatus = pickCell(row, table.normHeaderMap, usedCols, [
            'status',
            'outcome',
            'result',
            'pregnancycheck',
          ]).toLowerCase();

          let bStatus: BreedingStatus = 'Bred';
          if (weanedCount > 0 || /wean/.test(rawStatus)) bStatus = 'Weaned';
          else if (actualBirthIso || liveCount > 0 || /born|kid|lamb|calv|kindl|deliver/.test(rawStatus))
            bStatus = 'Born';
          else if (/open|miss|fail|aborted|empty/.test(rawStatus)) bStatus = 'Missed';
          else if (/preg|confirm|positive/.test(rawStatus)) bStatus = 'Palpated Positive';
          else if (/plan/.test(rawStatus)) bStatus = 'Planned';

          const notes = pickCell(row, table.normHeaderMap, usedCols, [
            'notes',
            'note',
            'comments',
            'method',
            'breedingtype',
          ]);

          if (!matchedDam && !matchedSire && !damToken && !sireToken) return;
          if (matchedDam && matchedSire && matchedDam.id === matchedSire.id) {
            state.warnings.push(
              `A breeding row in "${table.baseName}" names the same animal as sire and dam and was left out.`
            );
            return;
          }
          if (matchedDam && matchedSire &&
              matchedDam.species.trim().toLowerCase() !== matchedSire.species.trim().toLowerCase()) {
            state.warnings.push(
              `A breeding row in "${table.baseName}" pairs a ${matchedSire.species} sire with a ${matchedDam.species} dam and was left out.`
            );
            return;
          }

          const damId =
            matchedDam?.id ||
            (damToken
              ? resolveOrCreateAncestor(spName, damToken, 'Female', '', '')
              : '');
          const sireId =
            matchedSire?.id ||
            (sireToken
              ? resolveOrCreateAncestor(spName, sireToken, 'Male', '', damId)
              : '');

          breedings.push({
            id: herdBossEntityId(
              'breeding',
              spName,
              `${sireId || sireToken}-${damId || damToken}-${effectiveBredIso}-${idx}`
            ),
            species: spName,
            sireId,
            damId,
            sireName: matchedSire?.name || sireToken || 'Unknown Sire',
            damName: matchedDam?.name || damToken || 'Unknown Dam',
            bredDateIso: effectiveBredIso,
            expectedDueDateIso: effectiveDueIso,
            actualBirthDateIso: actualBirthIso,
            projectedCoiPercent: 0,
            liveCount,
            stillbornCount,
            fosteredCount: 0,
            weanedCount,
            offspringCreated: false,
            status: bStatus,
            notes,
            createdAt: ts,
            updatedAt: ts,
          });
        });
}

function importNotesTaskRows(
  state: HerdBossImportRunState,
  table: HerdBossImportRunState['classifiedTables'][number]['table'],
  usedCols: Set<string>
): void {
  const { careLogs, ensureHerdBossSpecies, findAnimalByAnyToken, tasks, ts } = state;
        table.rows.forEach((row, idx) => {
          const rawSpecies = pickCell(row, table.normHeaderMap, usedCols, ['species', 'animaltype']);
          const animalToken = pickCell(row, table.normHeaderMap, usedCols, [
            'animalid',
            'animal',
            'tag',
            'primarytag',
            'name',
          ]);
          const matchedAnimal = findAnimalByAnyToken(animalToken, rawSpecies);
          const dateIso =
            normalizeFlexibleDateIso(
              pickCell(row, table.normHeaderMap, usedCols, ['duedate', 'date', 'createdat'])
            ) || todayDateIso();
          const title = pickCell(row, table.normHeaderMap, usedCols, [
            'title',
            'task',
            'subject',
            'summary',
          ]);
          const body = pickCell(row, table.normHeaderMap, usedCols, [
            'notes',
            'note',
            'comment',
            'comments',
            'description',
            'body',
          ]);

          if (matchedAnimal && (body || title)) {
            careLogs.push({
              id: herdBossEntityId(
                'note',
                matchedAnimal.species,
                `${matchedAnimal.id}-${dateIso}-${idx}`
              ),
              species: matchedAnimal.species,
              animalId: matchedAnimal.id,
              dateIso,
              type: 'Journal Note',
              title: title || 'Imported HerdBoss Note',
              weightGrams: 0,
              showLegEarned: false,
              notes: body,
              createdAt: ts,
              updatedAt: ts,
            });
          } else if (title || body) {
            const sp = ensureHerdBossSpecies(rawSpecies, table.baseName);
            const completedRaw = pickCell(row, table.normHeaderMap, usedCols, [
              'completed',
              'done',
              'status',
            ]).toLowerCase();
            tasks.push({
              id: herdBossEntityId('task', sp.name, `${title || body}-${dateIso}-${idx}`),
              species: sp.name,
              title: title || body.slice(0, 80),
              category: 'Other',
              priority: 'Normal',
              dueDateIso: dateIso,
              linkedAnimalId: '',
              linkedAnimalName: '',
              linkedBreedingId: '',
              completed: completedRaw === 'true' || completedRaw === '1' || completedRaw === 'done',
              createdAt: ts,
              updatedAt: ts,
            });
          }
        });
}

function importShowRows(
  state: HerdBossImportRunState,
  table: HerdBossImportRunState['classifiedTables'][number]['table'],
  usedCols: Set<string>
): void {
  const { ensureHerdBossSpecies, shows, ts } = state;
        table.rows.forEach((row, idx) => {
          const rawSpecies = pickCell(row, table.normHeaderMap, usedCols, ['species', 'animaltype']);
          const sp = ensureHerdBossSpecies(rawSpecies, table.baseName);
          const showName =
            pickCell(row, table.normHeaderMap, usedCols, ['showname', 'name', 'event', 'fair']) ||
            'Imported Show';
          const eventDateIso =
            normalizeFlexibleDateIso(
              pickCell(row, table.normHeaderMap, usedCols, ['showdate', 'eventdate', 'date'])
            ) || todayDateIso();
          const location = pickCell(row, table.normHeaderMap, usedCols, ['location', 'city', 'venue']);
          const notes = pickCell(row, table.normHeaderMap, usedCols, [
            'placing',
            'award',
            'judge',
            'notes',
          ]);
          shows.push({
            id: herdBossEntityId('show', sp.name, `${showName}-${eventDateIso}-${idx}`),
            species: sp.name,
            name: showName,
            location,
            sanctioningBody: 'Imported',
            eventDateIso,
            entryDeadlineIso: '',
            enteredAnimalIds: [],
            notes,
            createdAt: ts,
            updatedAt: ts,
          });
        });
}

function importMediaManifestRows(
  state: HerdBossImportRunState,
  table: HerdBossImportRunState['classifiedTables'][number]['table'],
  usedCols: Set<string>,
  counters: { deferredManifestRowCount: number; missingPhotoZipRefsCount: number }
): void {
  const { findAnimalByAnyToken, queueBinaryImageForAnimal, recordDeferredImageForAnimal, resolveImageEntry } = state;
        table.rows.forEach((row, idx) => {
          counters.deferredManifestRowCount++;
          const rawSpecies = pickCell(row, table.normHeaderMap, usedCols, ['species', 'animaltype']);
          const animalToken = pickCell(row, table.normHeaderMap, usedCols, [
            'animalid',
            'animal',
            'tag',
            'primarytag',
            'visualtag',
            'eartag',
            'tattoo',
            'name',
            'animalname',
            'recordid',
          ]);
          const fileLabel = pickCell(row, table.normHeaderMap, usedCols, [
            'filename',
            'filepath',
            'photofile',
            'imagefile',
            'file',
            'path',
            'photo',
            'image',
            'photourl',
            'imageurl',
            'url',
            'title',
          ]);
          const caption = pickCell(row, table.normHeaderMap, usedCols, [
            'caption',
            'notes',
            'note',
            'description',
          ]);
          const primaryRaw = pickCell(row, table.normHeaderMap, usedCols, [
            'isprimary',
            'primary',
            'default',
            'cover',
          ]).toLowerCase();
          const preferPrimary =
            primaryRaw === 'true' || primaryRaw === '1' || primaryRaw === 'yes';

          // Mark remaining metadata columns as recognized so QA unmapped list stays clean
          pickCell(row, table.normHeaderMap, usedCols, [
            'id',
            'photoid',
            'imageid',
            'sortorder',
            'position',
            'mimetype',
            'contenttype',
            'filesize',
            'createdat',
            'date',
          ]);

          const matchedAnimal = findAnimalByAnyToken(animalToken, rawSpecies);
          if (matchedAnimal) {
            const matchedEntry = fileLabel
              ? resolveImageEntry(
                  fileLabel,
                  [animalToken, matchedAnimal.tattoo, matchedAnimal.name],
                  matchedAnimal.id
                )
              : undefined;
            if (matchedEntry) {
              queueBinaryImageForAnimal(matchedAnimal.id, matchedEntry, caption, preferPrimary);
            } else {
              counters.missingPhotoZipRefsCount++;
              recordDeferredImageForAnimal(matchedAnimal.id, fileLabel || `photo-${idx + 1}`);
            }
          }
        });
}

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