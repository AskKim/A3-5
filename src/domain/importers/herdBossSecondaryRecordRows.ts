/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The HerdBoss care, breeding, weight, show and note record rows, split out of
 * the secondary-record and photo-staging pass file.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `importSecondaryRecords` and its row helpers from `herdBossSecondaryAndPhotos.ts`, moved unchanged.
 * The state type comes from `herdBossRunState.ts` (type-only), so this module imports nothing from
 * `herdBossTables.ts` or `herdBossImporter.ts` and forms no cycle.
 */

import {
  addDaysIso,
  BreedingStatus,
  CareLogType,
  resolveSpeciesProfile,
  todayDateIso,
} from '../models';
import {
  normalizeFlexibleDateIso,
  parseFlexibleWeightToGrams
} from '@engine/codecs/archiveAndCsvUtils';
import { herdBossEntityId, pickCell } from './herdBossNormalization';
import { type HerdBossImportRunState } from './herdBossRunState';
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

