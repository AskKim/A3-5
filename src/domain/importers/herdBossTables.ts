/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The three ordered passes that turn classified HerdBoss tables into animals, lineage, care records and photos.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The pass bodies of `src/domain/importers/herdBossImporter.ts`, moved verbatim: `importPrimaryTables`,
 * `resolveSireDamReferences`, `importSecondaryRecords` and `stagePhotosAndFinishImport`. Each takes the
 * run state `prepareHerdBossImport` builds and mutates it exactly as before; the state type is imported
 * type-only, so this module and the importer do not form a runtime cycle.
 */


import {
  addDaysIso,
  Animal,
  BreedingStatus,
  CareLogType,
  normalizeRufusLevel,
  resolveSpeciesProfile,
  todayDateIso,
  AnimalStatus,
  WorkspaceSnapshot,
  WorkspaceTask,
  BiologicalSex,
  BreedingRecord,
  CageLocation,
  CareLog,
  isSameSpecies,
  nowIsoUtc,
  PREDEFINED_SPECIES_PRESETS,
  ShowEvent,
  SpeciesProfile,
  createEmptyAnimal,
} from '../models';
import {
  normalizeFlexibleDateIso,
  parseFlexibleWeightToGrams,
  extractVirtualEntries,
  normalizeColumnKey,
  parseDelimitedTable,
} from '@engine/codecs/archiveAndCsvUtils';
import {
  AnimalImportConflict,
  buildAnimalContradictions,
  findPreexistingAnimalMatch,
  PreexistingAnimalMatch,
} from './conflictResolver';
import { parseGenotypeString } from '../geneticsEngine';
import {
  isSafeRecordKey,
  slugifySegment,
} from '../inputSanitization';
import {
  HERD_BOSS_PLATFORM_ID,
  HERD_BOSS_PLATFORM_NAME,
} from './herdBossPlatform';
import {
  type HerdBossEntryParseError,
  type NormalizedTable,
  buildNormalizedTablesFromEntry,
  classifyHerdBossTable,
  createMissingSpeciesProfile,
  deterministicEntityId,
  formatCustomSpeciesDisplayName,
  hasAnyColumn,
  normalizeSpeciesName,
  parseHerdBossAnimalStatus,
  parseHerdBossSex,
  pickCell,
} from './herdBossNormalization';
import {
  CustomSpeciesImportOverride,
  DetectedTableDiagnostic,
  ImportedTableClassification,
  ImporterRunOptions,
  PlatformImporter,
  PlatformImportPreview,
  RawArchiveInput,
  StagedImportedPhoto,
  VirtualArchiveEntry,
} from './importerTypes';

// PASS 1: process `cages_groups` and `animals` first so every primary animal is indexed.
export function importPrimaryTables(state: HerdBossImportRunState): void {
  const { animalLookup, animalsById, cagesByKey, careLogs, classifiedTables, ensureCageLocation, ensureSpecies, existingSnapshot, inlinePhotoRefs, matchedExistingByAnimalId, pendingLineage, registerLookupToken, ts } = state;
// PASS 1: Process `cages_groups` and `animals` tables first so all primary animals are indexed
    for (const item of classifiedTables) {
      if (item.classification !== 'cages_groups') continue;
      const { table, usedCols } = item;
      for (const row of table.rows) {
        const rawSpecies = pickCell(row, table.normHeaderMap, usedCols, [
          'species',
          'animaltype',
          'livestocktype',
        ]);
        const sp = ensureSpecies(rawSpecies, table.baseName);
        const label = pickCell(row, table.normHeaderMap, usedCols, [
          'name',
          'groupname',
          'group',
          'pasture',
          'pasturename',
          'pen',
          'location',
          'label',
        ]);
        const section =
          pickCell(row, table.normHeaderMap, usedCols, ['section', 'barn', 'type', 'category']) ||
          'HerdBoss Group';
        const notes = pickCell(row, table.normHeaderMap, usedCols, [
          'notes',
          'description',
          'comments',
        ]);
        if (label) {
          ensureCageLocation(sp.name, label, section);
          const created = cagesByKey.get(`${sp.name.toLowerCase()}::${label.toLowerCase()}`);
          if (created && notes) created.notes = notes;
        }
      }
    }
for (const item of classifiedTables) {
      if (item.classification !== 'animals') continue;
      const { table, usedCols } = item;

      table.rows.forEach((row, rowIdx) => {
        const rawSpecies = pickCell(row, table.normHeaderMap, usedCols, [
          'species',
          'animaltype',
          'livestocktype',
          'speciestype',
        ]);
        const sp = ensureSpecies(rawSpecies, table.baseName);

        const extId = pickCell(row, table.normHeaderMap, usedCols, [
          'id',
          'animalid',
          'herdbossid',
          'uuid',
          'recordid',
          'guid',
        ]);
        const primaryTag = pickCell(row, table.normHeaderMap, usedCols, [
          'primarytag',
          'visualtag',
          'tag',
          'tagnumber',
          'eartag',
          'animaltag',
          'number',
        ]);
        const tattooField = pickCell(row, table.normHeaderMap, usedCols, [
          'tattoo',
          'eartattoo',
          'lefttattoo',
          'lefteartattoo',
          'righttattoo',
          'righteartattoo',
          'herdmark',
          'brand',
        ]);
        const rightTattoo = pickCell(row, table.normHeaderMap, usedCols, [
          'righttattoo',
          'righteartattoo',
        ]);
        const eid = pickCell(row, table.normHeaderMap, usedCols, [
          'eid',
          'rfid',
          'rfidtag',
          'electronicid',
          'microchip',
        ]);
        const scrapie = pickCell(row, table.normHeaderMap, usedCols, [
          'scrapietag',
          'scrapie',
          'scrapieid',
          'flockid',
        ]);

        const combinedTattoo =
          tattooField && rightTattoo && tattooField !== rightTattoo
            ? `${tattooField} / ${rightTattoo}`
            : primaryTag || tattooField || scrapie || eid;

        const rawName = pickCell(row, table.normHeaderMap, usedCols, [
          'name',
          'animalname',
          'registeredname',
          'callname',
          'barnname',
        ]);
        const displayName = rawName || combinedTattoo || `Animal #${rowIdx + 1}`;

        const breed = pickCell(row, table.normHeaderMap, usedCols, [
          'breed',
          'primarybreed',
          'breedname',
          'breedcomposition',
          'crossbreed',
        ]);
        const variety = pickCell(row, table.normHeaderMap, usedCols, [
          'color',
          'variety',
          'coatcolor',
          'markings',
          'pattern',
          'coloration',
        ]);
        const rawSex = pickCell(row, table.normHeaderMap, usedCols, [
          'sex',
          'gender',
          'biologicalsex',
        ]);
        const { sex, castratedNote } = parseHerdBossSex(rawSex);

        const rawStatus = pickCell(row, table.normHeaderMap, usedCols, [
          'status',
          'herdstatus',
          'animalstatus',
          'state',
          'disposition',
        ]);
        const soldDate = pickCell(row, table.normHeaderMap, usedCols, ['solddate', 'datesold']);
        const deathDate = pickCell(row, table.normHeaderMap, usedCols, [
          'deathdate',
          'deceaseddate',
          'dieddate',
          'culldate',
        ]);
        const refFlag = pickCell(row, table.normHeaderMap, usedCols, [
          'isreference',
          'reference',
          'pedigreeonly',
        ]);
        const archivedFlag = pickCell(row, table.normHeaderMap, usedCols, ['archived', 'isarchived']);
        const activeFlag = pickCell(row, table.normHeaderMap, usedCols, ['active', 'isactive']);
        const status = parseHerdBossAnimalStatus(
          rawStatus,
          soldDate,
          deathDate,
          refFlag,
          archivedFlag,
          activeFlag
        );

        const birthDateIso = normalizeFlexibleDateIso(
          pickCell(row, table.normHeaderMap, usedCols, [
            'birthdate',
            'dob',
            'dateofbirth',
            'born',
            'borndate',
          ])
        );

        const weightUnitCol = pickCell(row, table.normHeaderMap, usedCols, [
          'weightunit',
          'unit',
          'units',
        ]);
        const currentWeightRaw = pickCell(row, table.normHeaderMap, usedCols, [
          'currentweight',
          'weight',
          'lastweight',
          'weightlbs',
          'weightkg',
        ]);
        const birthWeightRaw = pickCell(row, table.normHeaderMap, usedCols, [
          'birthweight',
          'bornweight',
        ]);
        const weanWeightRaw = pickCell(row, table.normHeaderMap, usedCols, [
          'weaningweight',
          'weanweight',
        ]);

        const currentGrams = parseFlexibleWeightToGrams(currentWeightRaw, weightUnitCol);
        const weanGrams = parseFlexibleWeightToGrams(weanWeightRaw, weightUnitCol);
        const birthGrams = parseFlexibleWeightToGrams(birthWeightRaw, weightUnitCol);
        const bestWeightGrams = currentGrams || weanGrams || birthGrams || 0;

        const regNum = pickCell(row, table.normHeaderMap, usedCols, [
          'registrationnumber',
          'registration',
          'regnumber',
          'regno',
          'registrynumber',
          'associationnumber',
        ]);
        const gcNum = pickCell(row, table.normHeaderMap, usedCols, [
          'grandchampionnumber',
          'gcnumber',
          'championnumber',
        ]);
        const genotypeRaw = pickCell(row, table.normHeaderMap, usedCols, [
          'genotype',
          'dna',
          'dnamarkers',
          'colorgenetics',
          'codon171',
          'scrapiegenotype',
        ]);
        const rufusRaw = pickCell(row, table.normHeaderMap, usedCols, [
          'rufus',
          'rufuslevel',
          'rufusintensity',
          'rufusfactor',
        ]);
        const rufusLevel = normalizeRufusLevel(rufusRaw);

        const location = pickCell(row, table.normHeaderMap, usedCols, [
          'group',
          'groupname',
          'subherd',
          'pasture',
          'pen',
          'cage',
          'cagelocation',
          'location',
          'barn',
        ]);
        if (location) {
          ensureCageLocation(sp.name, location);
        }

        const breederName = pickCell(row, table.normHeaderMap, usedCols, [
          'breeder',
          'breedername',
          'bredby',
          'origin',
          'purchasedfrom',
          'seller',
        ]);
        const rawOwner = pickCell(row, table.normHeaderMap, usedCols, ['owner', 'ownername']);

        const baseNotes = pickCell(row, table.normHeaderMap, usedCols, [
          'notes',
          'note',
          'comments',
          'comment',
          'description',
          'remarks',
        ]);

        const extraMetaParts: string[] = [];
        if (castratedNote) extraMetaParts.push(castratedNote);
        if (primaryTag && tattooField && primaryTag !== tattooField) {
          extraMetaParts.push(`Tag: ${primaryTag}, Tattoo: ${tattooField}`);
        }
        if (eid && eid !== combinedTattoo) extraMetaParts.push(`EID/RFID: ${eid}`);
        if (scrapie && scrapie !== combinedTattoo) extraMetaParts.push(`Scrapie: ${scrapie}`);
        if (baseNotes) extraMetaParts.push(baseNotes);

        const stableSeed = extId || combinedTattoo || regNum || `${displayName}-${birthDateIso || rowIdx}`;
        const candidateDeterministicId = deterministicEntityId('animal', sp.name, stableSeed);

        // Check if this animal already exists in the workspace within the same species!
        const preexistingMatch = findPreexistingAnimalMatch(existingSnapshot.animals, {
          species: sp.name,
          candidateDeterministicId,
          externalId: extId,
          tattoo: combinedTattoo,
          registrationNumber: regNum,
          name: rawName || combinedTattoo,
          birthDateIso,
        });

        const animalId = preexistingMatch ? preexistingMatch.animal.id : candidateDeterministicId;
        if (preexistingMatch) {
          matchedExistingByAnimalId.set(animalId, preexistingMatch);
        }

        const ownerName =
          rawOwner || (preexistingMatch ? '' : existingSnapshot.settings.workspaceName);

        const hasExplicitStatusSignal = Boolean(
          rawStatus || soldDate || deathDate || refFlag || archivedFlag || activeFlag
        );
        const resolvedStatus = hasExplicitStatusSignal
          ? status
          : preexistingMatch?.animal.status || status;
        const detectedArchived =
          resolvedStatus === 'Archived' ||
          resolvedStatus === 'Deceased' ||
          resolvedStatus === 'Sold' ||
          resolvedStatus === 'Retired' ||
          /^(?:1|true|yes|y|archived|inactive|ref|reference)$/i.test(refFlag) ||
          /^(?:1|true|yes|y|archived)$/i.test(archivedFlag) ||
          /^(?:0|false|no|n|inactive)$/i.test(activeFlag) ||
          /^(?:archived|inactive|culled|harvested|butchered|dead|died|sold|pet|gone|retired|reference)$/i.test(
            rawStatus
          );

        const animal: Animal = {
          id: animalId,
          tattoo: combinedTattoo,
          name: displayName,
          species: sp.name,
          breed,
          variety,
          sex,
          status: resolvedStatus,
          archived: hasExplicitStatusSignal
            ? detectedArchived
            : Boolean(preexistingMatch?.animal.archived),
          birthDateIso,
          weightGrams: bestWeightGrams,
          genotype: parseGenotypeString(genotypeRaw, sp.name),
          genotypeRaw,
          ...(rufusLevel ? { rufusLevel } : {}),
          registrationNumber: regNum,
          grandChampionNumber: gcNum,
          legsCount: preexistingMatch?.animal.legsCount || 0,
          cageLocation: location,
          breederName,
          ownerName,
          sireId: '',
          damId: '',
          notes: extraMetaParts.join(' · '),
          createdAt: preexistingMatch?.animal.createdAt || ts,
          updatedAt: ts,
        };

        animalsById.set(animalId, animal);

        // Index every identifier so Sire/Dam, Breeding, Weight, Treatment, and Photo rows resolve cleanly
        registerLookupToken(sp.name, extId, animalId, true);
        registerLookupToken(sp.name, primaryTag, animalId, true);
        registerLookupToken(sp.name, tattooField, animalId, true);
        registerLookupToken(sp.name, combinedTattoo, animalId, true);
        registerLookupToken(sp.name, eid, animalId, true);
        registerLookupToken(sp.name, scrapie, animalId, true);
        registerLookupToken(sp.name, regNum, animalId, true);
        registerLookupToken(sp.name, rawName, animalId, true);
        registerLookupToken(sp.name, displayName, animalId, true);

        // Detect inline single or multi-image columns (e.g. Photo, Photos, Image1, Image2, Attachments)
        const animalHintTokens = [extId, primaryTag, tattooField, combinedTattoo, rawName].filter(
          Boolean
        );
        for (const [normKey, actualHeader] of table.normHeaderMap.entries()) {
          if (
            /^(?:photo|photos|image|images|picture|pictures|pic|pics|avatar|profilephoto|primaryphoto|attachment|attachments)\d*(?:url|file|path|name)?$/.test(
              normKey
            )
          ) {
            usedCols.add(actualHeader);
            const rawCell = (row[actualHeader] || '').trim();
            if (rawCell && !/^(?:none|null|false|0|n\/a)$/i.test(rawCell)) {
              const isPrimaryCol = /^(?:avatar|profilephoto|primaryphoto|photo1|image1)$/.test(
                normKey
              );
              const refs = rawCell
                .split(/[;|\n]+|,\s*(?=(?:https?:\/\/|[\w./-]+\.[a-z0-9]{2,5}\b))/i)
                .map((t) => t.trim())
                .filter(Boolean);
              refs.forEach((refItem, refIdx) => {
                inlinePhotoRefs.push({
                  animalId,
                  tokens: animalHintTokens,
                  rawPhotoRef: refItem,
                  preferPrimary: isPrimaryCol && refIdx === 0,
                });
              });
            }
          }
        }

        // Record inline birth/weaning weights as CareLogs if present
        if (birthGrams > 0) {
          careLogs.push({
            id: deterministicEntityId('care', sp.name, `${stableSeed}-birth-wt`),
            species: sp.name,
            animalId,
            dateIso: birthDateIso || todayDateIso(),
            type: 'Weight Check',
            title: 'Birth Weight (HerdBoss)',
            weightGrams: birthGrams,
            showLegEarned: false,
            notes: '',
            createdAt: ts,
            updatedAt: ts,
          });
        }
        if (weanGrams > 0) {
          careLogs.push({
            id: deterministicEntityId('care', sp.name, `${stableSeed}-wean-wt`),
            species: sp.name,
            animalId,
            dateIso: birthDateIso ? addDaysIso(birthDateIso, sp.weanDaysAfterBirth) : todayDateIso(),
            type: 'Weight Check',
            title: 'Weaning Weight (HerdBoss)',
            weightGrams: weanGrams,
            showLegEarned: false,
            notes: '',
            createdAt: ts,
            updatedAt: ts,
          });
        }

        // Capture Sire & Dam + optional Grandsire/Granddam columns for Pass 2 resolution
        const sireRef = pickCell(row, table.normHeaderMap, usedCols, [
          'sireid',
          'sire',
          'siretag',
          'sirevisualtag',
          'sirename',
          'sireregistrationnumber',
          'father',
          'fatherid',
        ]);
        const damRef = pickCell(row, table.normHeaderMap, usedCols, [
          'damid',
          'dam',
          'damtag',
          'damvisualtag',
          'damname',
          'damregistrationnumber',
          'geneticdam',
          'birthdam',
          'mother',
          'motherid',
        ]);
        const patGrandsire = pickCell(row, table.normHeaderMap, usedCols, [
          'siresire',
          'siressire',
          'paternalgrandsire',
          'siresireid',
        ]);
        const patGranddam = pickCell(row, table.normHeaderMap, usedCols, [
          'siredam',
          'siresdam',
          'paternalgranddam',
          'siredamid',
        ]);
        const matGrandsire = pickCell(row, table.normHeaderMap, usedCols, [
          'damsire',
          'damssire',
          'maternalgrandsire',
          'damsireid',
        ]);
        const matGranddam = pickCell(row, table.normHeaderMap, usedCols, [
          'damdam',
          'damsdam',
          'maternalgranddam',
          'damdamid',
        ]);

        if (sireRef || damRef) {
          pendingLineage.push({
            animalId,
            species: sp.name,
            breed,
            sireRef,
            damRef,
            paternalGrandsireRef: patGrandsire,
            paternalGranddamRef: patGranddam,
            maternalGrandsireRef: matGrandsire,
            maternalGranddamRef: matGranddam,
          });
        }
      });
    }
// Also process standalone `pedigree_links` tables if HerdBoss exported one separately
    for (const item of classifiedTables) {
      if (item.classification !== 'pedigree_links') continue;
      const { table, usedCols } = item;
      for (const row of table.rows) {
        const rawSpecies = pickCell(row, table.normHeaderMap, usedCols, ['species', 'animaltype']);
        const sp = ensureSpecies(rawSpecies, table.baseName);
        const childRef = pickCell(row, table.normHeaderMap, usedCols, [
          'animalid',
          'id',
          'animal',
          'tag',
          'primarytag',
          'name',
        ]);
        const sireRef = pickCell(row, table.normHeaderMap, usedCols, [
          'sireid',
          'sire',
          'siretag',
          'sirename',
        ]);
        const damRef = pickCell(row, table.normHeaderMap, usedCols, [
          'damid',
          'dam',
          'damtag',
          'damname',
        ]);
        const childId = animalLookup.get(`${sp.name.toLowerCase()}::${childRef.trim().toLowerCase()}`);
        if (childId && (sireRef || damRef)) {
          const child = animalsById.get(childId);
          pendingLineage.push({
            animalId: childId,
            species: sp.name,
            breed: child?.breed || '',
            sireRef,
            damRef,
            paternalGrandsireRef: '',
            paternalGranddamRef: '',
            maternalGrandsireRef: '',
            maternalGranddamRef: '',
          });
        }
      }
    }
}

// PASS 2: resolve every Sire/Dam reference against the indexed animals.
export function resolveSireDamReferences(state: HerdBossImportRunState): void {
  const { animalsById, pendingLineage, resolveOrCreateAncestor } = state;
  let parentLinksResolved = state.parentLinksResolved;
for (const link of pendingLineage) {
      const subject = animalsById.get(link.animalId);
      if (!subject) continue;

      if (link.sireRef) {
        const resolvedSireId = resolveOrCreateAncestor(
          link.species,
          link.sireRef,
          'Male',
          link.breed,
          subject.id
        );
        if (resolvedSireId) {
          subject.sireId = resolvedSireId;
          parentLinksResolved++;

          const sireRecord = animalsById.get(resolvedSireId);
          if (sireRecord) {
            if (link.paternalGrandsireRef && !sireRecord.sireId) {
              const pgs = resolveOrCreateAncestor(
                link.species,
                link.paternalGrandsireRef,
                'Male',
                link.breed,
                sireRecord.id
              );
              if (pgs) {
                sireRecord.sireId = pgs;
                parentLinksResolved++;
              }
            }
            if (link.paternalGranddamRef && !sireRecord.damId) {
              const pgd = resolveOrCreateAncestor(
                link.species,
                link.paternalGranddamRef,
                'Female',
                link.breed,
                sireRecord.id
              );
              if (pgd) {
                sireRecord.damId = pgd;
                parentLinksResolved++;
              }
            }
          }
        }
      }

      if (link.damRef) {
        const resolvedDamId = resolveOrCreateAncestor(
          link.species,
          link.damRef,
          'Female',
          link.breed,
          subject.id
        );
        if (resolvedDamId) {
          subject.damId = resolvedDamId;
          parentLinksResolved++;

          const damRecord = animalsById.get(resolvedDamId);
          if (damRecord) {
            if (link.maternalGrandsireRef && !damRecord.sireId) {
              const mgs = resolveOrCreateAncestor(
                link.species,
                link.maternalGrandsireRef,
                'Male',
                link.breed,
                damRecord.id
              );
              if (mgs) {
                damRecord.sireId = mgs;
                parentLinksResolved++;
              }
            }
            if (link.maternalGranddamRef && !damRecord.damId) {
              const mgd = resolveOrCreateAncestor(
                link.species,
                link.maternalGranddamRef,
                'Female',
                link.breed,
                damRecord.id
              );
              if (mgd) {
                damRecord.damId = mgd;
                parentLinksResolved++;
              }
            }
          }
        }
      }
    }
  state.parentLinksResolved = parentLinksResolved;
}

// PASS 3: breedings, weights, treatments/care, notes/tasks and shows.
export function importSecondaryRecords(state: HerdBossImportRunState): void {
  const { animalsById, breedings, careLogs, classifiedTables, ensureSpecies, findAnimalByAnyToken, queueBinaryImageForAnimal, recordDeferredImageForAnimal, resolveImageEntry, resolveOrCreateAncestor, shows, tasks, ts, workingSpeciesProfiles } = state;
  let deferredManifestRowCount = state.deferredManifestRowCount;
  let missingPhotoZipRefsCount = state.missingPhotoZipRefsCount;
// PASS 3: Process Breedings, Weights, Treatments/Care, Notes/Tasks, and Shows across both ZIPs
    for (const item of classifiedTables) {
      const { table, classification, usedCols } = item;

      if (classification === 'weights') {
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
                'weighdate',
                'weightdate',
                'date',
                'recordedat',
                'createdat',
              ])
            ) || todayDateIso();
          const unitCol = pickCell(row, table.normHeaderMap, usedCols, ['unit', 'units', 'weightunit']);
          const weightVal = pickCell(row, table.normHeaderMap, usedCols, [
            'weight',
            'weightlbs',
            'weightkg',
            'value',
            'amount',
          ]);
          const grams = parseFlexibleWeightToGrams(weightVal, unitCol);
          if (grams <= 0) return;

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
            id: deterministicEntityId(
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

          // Keep the animal's primary weightGrams synced with latest weigh-in
          const mutableAnimal = animalsById.get(matchedAnimal.id);
          if (mutableAnimal) {
            mutableAnimal.weightGrams = grams;
          }
        });
      } else if (classification === 'treatments_care') {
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
            id: deterministicEntityId(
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
      } else if (classification === 'breedings') {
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
            ensureSpecies(rawSpecies, table.baseName).name;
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

          const liveCount =
            Number(
              pickCell(row, table.normHeaderMap, usedCols, [
                'livecount',
                'bornalive',
                'liveborn',
                'live',
                'offspringcount',
                'kidcount',
                'lambcount',
                'kitcount',
              ])
            ) || 0;
          const stillbornCount =
            Number(
              pickCell(row, table.normHeaderMap, usedCols, [
                'stillborncount',
                'stillborn',
                'borndead',
                'dead',
              ])
            ) || 0;
          const weanedCount =
            Number(pickCell(row, table.normHeaderMap, usedCols, ['weanedcount', 'weaned'])) || 0;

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
            id: deterministicEntityId(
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
      } else if (classification === 'notes_tasks') {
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
              id: deterministicEntityId(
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
            const sp = ensureSpecies(rawSpecies, table.baseName);
            const completedRaw = pickCell(row, table.normHeaderMap, usedCols, [
              'completed',
              'done',
              'status',
            ]).toLowerCase();
            tasks.push({
              id: deterministicEntityId('task', sp.name, `${title || body}-${dateIso}-${idx}`),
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
      } else if (classification === 'shows') {
        table.rows.forEach((row, idx) => {
          const rawSpecies = pickCell(row, table.normHeaderMap, usedCols, ['species', 'animaltype']);
          const sp = ensureSpecies(rawSpecies, table.baseName);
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
            id: deterministicEntityId('show', sp.name, `${showName}-${eventDateIso}-${idx}`),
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
      } else if (classification === 'media_manifest') {
        table.rows.forEach((row, idx) => {
          deferredManifestRowCount++;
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
              missingPhotoZipRefsCount++;
              recordDeferredImageForAnimal(matchedAnimal.id, fileLabel || `photo-${idx + 1}`);
            }
          }
        });
      }
    }
  state.deferredManifestRowCount = deferredManifestRowCount;
  state.missingPhotoZipRefsCount = missingPhotoZipRefsCount;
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
        const photoId = deterministicEntityId(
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
          ? `1 entry could not be read: ${where} — ${first.detail}. Every other entry was still imported.`
          : `${entryParseErrors.length} entries could not be read: ${where} — ${first.detail}. Every other entry was still imported.`
      );
    }
if (animalsById.size === 0 && breedings.length === 0 && careLogs.length === 0 && stagedPhotos.length === 0) {
      if (deferredMediaSampleNames.some((n) => /\.(?:xlsx?|docx?|pdf|sqlite3?|db)$/i.test(n))) {
        warnings.push(
          'Detected binary spreadsheet, document, or database files (.xlsx, .xls, .pdf, .docx, or .sqlite) with no CSV/JSON animal tables. Export your herd as CSV/UTF-8 CSV or switch to the "Universal Pedigree / Evans .HTM / Spreadsheets" importer.'
        );
      } else if (imageArchiveEntries.length > 0 || deferredMediaCount > 0 || deferredManifestRowCount > 0) {
        warnings.push(
          `Found ${imageArchiveEntries.length + deferredMediaCount} photo/media files in the staged archive(s), but the animal CSV spreadsheet hasn't been staged yet. Click "+ Add Companion .ZIP" above to add the HerdBoss data .ZIP so photos can link to each animal!`
        );
      } else {
        warnings.push(
          'No animal, breeding, or care rows matched yet. Expand "Inspect ZIP Manifest & Columns" below and copy the schema report if your HerdBoss export uses custom filenames or try "Universal Pedigree / Evans .HTM / Spreadsheets".'
        );
      }
    } else if (missingPhotoZipRefsCount > 0 && imageArchiveEntries.length === 0) {
      warnings.push(
        `Detected ${missingPhotoZipRefsCount} animal photo reference(s) in your CSV data, but no image files are staged yet. Add the companion HerdBoss Photos .ZIP above if you'd like to import & optimize those photos automatically.`
      );
    }
const reportLines: string[] = [
      `Importer: ${HERD_BOSS_PLATFORM_NAME}`,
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
      platformId: HERD_BOSS_PLATFORM_ID,
      platformName: HERD_BOSS_PLATFORM_NAME,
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
      parentLinksResolved,
      placeholderAncestorsCreated,
      cages: Array.from(cagesByKey.values()),
      breedings,
      tasks,
      careLogs,
      shows,
      schemaDiagnosticReport: reportLines.join('\n'),
    };
  state.deferredMediaBytes = deferredMediaBytes;
  state.deferredMediaCount = deferredMediaCount;
  state.missingPhotoZipRefsCount = missingPhotoZipRefsCount;
}

interface QueuedAnimalImage {
      entry: VirtualArchiveEntry;
      caption: string;
      preferPrimary: boolean;
    }

interface PendingLineageRef {
  animalId: string;
  species: string;
  breed: string;
  sireRef: string;
  damRef: string;
  paternalGrandsireRef: string;
  paternalGranddamRef: string;
  maternalGrandsireRef: string;
  maternalGranddamRef: string;
}

export type HerdBossImportRunState = ReturnType<typeof prepareHerdBossImport>;

/**
 * Index the archive and allocate every accumulator once, so each pass below works on the same
 * state instead of re-reading or re-indexing the export.
 */
export function prepareHerdBossImport(
  inputs: RawArchiveInput[],
  existingSnapshot: WorkspaceSnapshot,
  options: ImporterRunOptions
) {
const ts = nowIsoUtc();
const warnings: string[] = [];
const entryParseErrors: HerdBossEntryParseError[] = [];
const archiveNames = inputs.map((i) => i.fileName);
const entries = extractVirtualEntries(inputs);
let deferredMediaCount = 0;
let deferredMediaBytes = 0;
const deferredMediaSampleNames: string[] = [];
const imageArchiveEntries: VirtualArchiveEntry[] = [];
const imageByNormPath = new Map<string, VirtualArchiveEntry>();
const imagesByBaseName = new Map<string, VirtualArchiveEntry[]>();
let deferredManifestRowCount = 0;
let missingPhotoZipRefsCount = 0;
const perAnimalImages = new Map<string, Set<string>>();
const queuedImagesByAnimal = new Map<string, QueuedAnimalImage[]>();
const claimedImagePaths = new Set<string>();
const inlinePhotoRefs: Array<{
      animalId: string;
      tokens: string[];
      rawPhotoRef: string;
      preferPrimary: boolean;
    }> = [];
const recordDeferredImageForAnimal = (animalId: string, imageLabel: string) => {
      const clean = imageLabel.trim();
      if (!animalId || !clean) return;
      let set = perAnimalImages.get(animalId);
      if (!set) {
        set = new Set<string>();
        perAnimalImages.set(animalId, set);
      }
      set.add(clean);
    };
const queueBinaryImageForAnimal = (
      animalId: string,
      entry: VirtualArchiveEntry,
      caption = '',
      preferPrimary = false
    ) => {
      if (!animalId || !entry.imageBytes) return;
      let list = queuedImagesByAnimal.get(animalId);
      if (!list) {
        list = [];
        queuedImagesByAnimal.set(animalId, list);
      }
      const existing = list.find((q) => q.entry.entryPath === entry.entryPath);
      if (existing) {
        if (caption && !existing.caption) existing.caption = caption;
        if (preferPrimary) existing.preferPrimary = true;
        return;
      }
      list.push({ entry, caption, preferPrimary });
      claimedImagePaths.add(`${entry.archiveName}::${entry.entryPath}`);
      recordDeferredImageForAnimal(animalId, entry.baseName);
    };
/** An image another animal already claimed must not be handed to this one as well. */
    const claimedByOtherAnimal = (entry: VirtualArchiveEntry, forAnimalId: string): boolean => {
      const key = `${entry.archiveName}::${entry.entryPath}`;
      if (!claimedImagePaths.has(key)) return false;
      const own = queuedImagesByAnimal.get(forAnimalId);
      return !own?.some((q) => `${q.entry.archiveName}::${q.entry.entryPath}` === key);
    };
const resolveImageEntry = (
      rawRef: string,
      animalHintTokens: string[],
      forAnimalId: string
    ): VirtualArchiveEntry | undefined => {
      const cleaned = rawRef
        .trim()
        .split('?')[0]
        .replace(/\\/g, '/')
        .replace(/^\.?\/+/, '');
      if (!cleaned) return undefined;
      const lower = cleaned.toLowerCase();

      const exact = imageByNormPath.get(lower);
      if (exact && !claimedByOtherAnimal(exact, forAnimalId)) return exact;

      // Suffix match (e.g. CSV says `1042/front.jpg`, ZIP has `export/photos/1042/front.jpg`)
      for (const [pathKey, ent] of imageByNormPath.entries()) {
        if (pathKey.endsWith(`/${lower}`) && !claimedByOtherAnimal(ent, forAnimalId)) return ent;
      }

      const base = lower.split('/').pop() || lower;
      const allBaseMatches = imagesByBaseName.get(base);
      if (!allBaseMatches || allBaseMatches.length === 0) return undefined;
      const baseMatches = allBaseMatches.filter((ent) => !claimedByOtherAnimal(ent, forAnimalId));
      if (baseMatches.length === 0) return undefined;
      if (baseMatches.length === 1) return baseMatches[0];

      // Disambiguate shared filenames (`photo1.jpg`) using animal ID/tag folder tokens
      const cleanHints = animalHintTokens
        .map((t) => t.trim().toLowerCase())
        .filter((t) => t.length > 0);
      for (const ent of baseMatches) {
        const pLower = ent.entryPath.toLowerCase();
        if (cleanHints.some((tok) => pLower.includes(`/${tok}/`) || pLower.includes(tok))) {
          return ent;
        }
      }
      return baseMatches[0];
    };
const diagnostics: DetectedTableDiagnostic[] = [];
const classifiedTables: Array<{
      table: NormalizedTable;
      classification: ImportedTableClassification;
      usedCols: Set<string>;
    }> = [];
for (const entry of entries) {
      if (entry.isMediaOrBinary) {
        if (entry.imageBytes && entry.mimeHint) {
          imageArchiveEntries.push(entry);
          const normPath = entry.entryPath.replace(/\\/g, '/').replace(/^\.?\/+/, '').toLowerCase();
          if (!imageByNormPath.has(normPath)) {
            imageByNormPath.set(normPath, entry);
          }
          const baseLower = entry.baseName.toLowerCase();
          const bucket = imagesByBaseName.get(baseLower) || [];
          bucket.push(entry);
          imagesByBaseName.set(baseLower, bucket);
        } else {
          // Non-image binary attachments (.pdf, .doc, .mp4, etc.)
          deferredMediaCount++;
          deferredMediaBytes += entry.sizeBytes;
          if (deferredMediaSampleNames.length < 6) {
            deferredMediaSampleNames.push(entry.entryPath);
          }
        }
        continue;
      }
      const tables = buildNormalizedTablesFromEntry(entry, (error) => entryParseErrors.push(error));
      for (const table of tables) {
        const classification = classifyHerdBossTable(table);
        classifiedTables.push({
          table,
          classification,
          usedCols: new Set<string>(),
        });
      }
    }
// Track known + newly discovered species profiles
    const workingSpeciesProfiles: SpeciesProfile[] = [...existingSnapshot.speciesProfiles];
const newSpeciesProfiles: SpeciesProfile[] = [];
const speciesDetectedSet = new Set<string>();
const ensureSpecies = (rawSpecies: string | undefined, fileBaseName: string): SpeciesProfile => {
      const resolvedName = normalizeSpeciesName(
        rawSpecies,
        fileBaseName,
        workingSpeciesProfiles,
        options.fallbackSpeciesName
      );
      speciesDetectedSet.add(resolvedName);
      const found = workingSpeciesProfiles.find((p) => isSameSpecies(p.name, resolvedName));
      if (found) return found;

      const override = options.customSpeciesOverrides?.[resolvedName.trim().toLowerCase()];
      const created = createMissingSpeciesProfile(
        resolvedName,
        workingSpeciesProfiles.length,
        ts,
        override
      );
      workingSpeciesProfiles.push(created);
      newSpeciesProfiles.push(created);
      return created;
    };
// Entity accumulators
    const animalsById = new Map<string, Animal>();
const matchedExistingByAnimalId = new Map<string, PreexistingAnimalMatch>();
// Per-species lookup index: key = `${species.toLowerCase()}::${lookupToken.toLowerCase()}` -> animal.id
    const animalLookup = new Map<string, string>();
const pendingLineage: PendingLineageRef[] = [];
const cagesByKey = new Map<string, CageLocation>();
const breedings: BreedingRecord[] = [];
const careLogs: CareLog[] = [];
const tasks: WorkspaceTask[] = [];
const shows: ShowEvent[] = [];
const registerLookupToken = (
      species: string,
      token: string | undefined,
      animalId: string,
      overwrite = false
    ) => {
      const clean = (token || '').trim().toLowerCase();
      if (!clean) return;
      const key = `${species.trim().toLowerCase()}::${clean}`;
      if (overwrite || !animalLookup.has(key)) {
        animalLookup.set(key, animalId);
      }
    };
// Also index existing workspace animals so cross-archive or incremental imports can link to existing stock!
    for (const existingAnimal of existingSnapshot.animals) {
      registerLookupToken(existingAnimal.species, existingAnimal.id, existingAnimal.id);
      registerLookupToken(existingAnimal.species, existingAnimal.tattoo, existingAnimal.id);
      registerLookupToken(existingAnimal.species, existingAnimal.name, existingAnimal.id);
      registerLookupToken(
        existingAnimal.species,
        existingAnimal.registrationNumber,
        existingAnimal.id
      );
    }
const ensureCageLocation = (species: string, labelRaw: string, sectionRaw = 'Imported Group') => {
      const label = labelRaw.trim();
      if (!label) return;
      const key = `${species.toLowerCase()}::${label.toLowerCase()}`;
      if (cagesByKey.has(key)) return;
      const existingCage = existingSnapshot.cages.find(
        (c) => isSameSpecies(c.species, species) && c.label.toLowerCase() === label.toLowerCase()
      );
      if (existingCage) return;
      cagesByKey.set(key, {
        id: deterministicEntityId('cage', species, label),
        species,
        label,
        section: sectionRaw,
        capacity: 10,
        notes: 'Imported from HerdBoss',
        createdAt: ts,
        updatedAt: ts,
      });
    };
// PASS 2: Resolve all Sire/Dam references (synthesizing foundation/reference ancestors when external)
    let parentLinksResolved = 0;
let placeholderAncestorsCreated = 0;
const resolveOrCreateAncestor = (
      species: string,
      refRaw: string,
      expectedSex: 'Male' | 'Female',
      defaultBreed: string,
      disallowSelfId: string
    ): string => {
      const cleanRef = refRaw.trim();
      if (!cleanRef || /^(?:unknown|none|n\/a|na|null|-|0)$/i.test(cleanRef)) return '';

      const existingId = animalLookup.get(`${species.toLowerCase()}::${cleanRef.toLowerCase()}`);
      if (existingId && existingId !== disallowSelfId) {
        return existingId;
      }

      // Synthesize a clean Reference / Foundation Ancestor so zero pedigree history is lost
      const ancId = deterministicEntityId('ancestor', species, `${expectedSex}-${cleanRef}`);
      if (ancId === disallowSelfId) return '';

      if (!animalsById.has(ancId)) {
        const looksLikeCode = /^[A-Z0-9#-]{1,12}$/i.test(cleanRef) && /\d/.test(cleanRef);
        const anc: Animal = createEmptyAnimal({
          id: ancId,
          tattoo: looksLikeCode ? cleanRef : '',
          name: cleanRef,
          species,
          breed: defaultBreed,
          sex: expectedSex,
          status: 'Retired',
          archived: true,
          notes: 'Reference ancestor synthesized from HerdBoss pedigree link.',
          createdAt: ts,
          updatedAt: ts,
        });
        animalsById.set(ancId, anc);
        registerLookupToken(species, cleanRef, ancId);
        placeholderAncestorsCreated++;
      }
      return ancId;
    };
// Helper to resolve an animal across imported + existing workspace animals
    const findAnimalByAnyToken = (rawToken: string, preferredSpecies?: string): Animal | undefined => {
      const clean = rawToken.trim().toLowerCase();
      if (!clean) return undefined;

      if (preferredSpecies) {
        const id = animalLookup.get(`${preferredSpecies.toLowerCase()}::${clean}`);
        if (id) {
          return (
            animalsById.get(id) || existingSnapshot.animals.find((a) => a.id === id)
          );
        }
      }

      for (const [key, id] of animalLookup.entries()) {
        if (key.endsWith(`::${clean}`)) {
          return (
            animalsById.get(id) || existingSnapshot.animals.find((a) => a.id === id)
          );
        }
      }
      return undefined;
    };

  return {
    inputs,
    existingSnapshot,
    options,
    ts,
    warnings,
    entryParseErrors,
    archiveNames,
    entries,
    deferredMediaCount,
    deferredMediaBytes,
    deferredMediaSampleNames,
    imageArchiveEntries,
    imageByNormPath,
    imagesByBaseName,
    deferredManifestRowCount,
    missingPhotoZipRefsCount,
    perAnimalImages,
    queuedImagesByAnimal,
    claimedImagePaths,
    inlinePhotoRefs,
    recordDeferredImageForAnimal,
    queueBinaryImageForAnimal,
    claimedByOtherAnimal,
    resolveImageEntry,
    diagnostics,
    classifiedTables,
    workingSpeciesProfiles,
    newSpeciesProfiles,
    speciesDetectedSet,
    ensureSpecies,
    animalsById,
    matchedExistingByAnimalId,
    animalLookup,
    pendingLineage,
    cagesByKey,
    breedings,
    careLogs,
    tasks,
    shows,
    registerLookupToken,
    ensureCageLocation,
    get parentLinksResolved(): number {
      return parentLinksResolved;
    },
    set parentLinksResolved(value: number) {
      parentLinksResolved = value;
    },
    get placeholderAncestorsCreated(): number {
      return placeholderAncestorsCreated;
    },
    set placeholderAncestorsCreated(value: number) {
      placeholderAncestorsCreated = value;
    },
    resolveOrCreateAncestor,
    findAnimalByAnyToken,
  };
}
