/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The three ordered passes that turn classified HerdBoss tables into animals, lineage, care records and photos.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The pass bodies of `src/domain/importers/herdBossImporter.ts`, moved verbatim: `importPrimaryTables`
 * and `resolveSireDamReferences` here, with `importSecondaryRecords` and `stagePhotosAndFinishImport`
 * beside it in `herdBossSecondaryAndPhotos.ts` and re-exported at the foot of this file. Each takes the
 * run state `prepareHerdBossImport` builds and mutates it exactly as before; the state type is imported
 * type-only, so this module and the importer do not form a runtime cycle, and the secondary module
 * imports nothing from here.
 */
import {
  addDaysIso,
  Animal,
  normalizeRufusLevel,
  todayDateIso,
} from '../models';
import { findPreexistingAnimalMatch } from './conflictResolver';
import {
  appendImportReadWarnings,
  createImportReadCounts,
  importDateWarning,
  importDuplicateRowWarning,
  readImportAnimalName,
  readImportBirthDate,
  readImportWeight,
} from './sharedImportReaders';
import { deterministicEntityId, parseHerdBossAnimalStatus, parseHerdBossSex, pickCell } from './herdBossNormalization';
import { parseGenotypeString } from '../geneticsEngine';
import { type HerdBossImportRunState } from './herdBossRunState';

function importCageGroupRows(state: HerdBossImportRunState): void {
  const { cagesByKey, classifiedTables, ensureCageLocation, ensureSpecies } = state;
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
}

type ClassifiedHerdBossTable = HerdBossImportRunState['classifiedTables'][number];
type HerdBossTableRow = ClassifiedHerdBossTable['table']['rows'][number];

interface PrimaryAnimalFields {
  speciesName: string;
  extId: string;
  primaryTag: string;
  tattooField: string;
  combinedTattoo: string;
  eid: string;
  scrapie: string;
  rawName: string;
  displayName: string;
  breed: string;
  variety: string;
  sex: Animal['sex'];
  castratedNote: string | undefined;
  rawStatus: string;
  soldDate: string;
  deathDate: string;
  refFlag: string;
  archivedFlag: string;
  activeFlag: string;
  status: Animal['status'];
  birthDateIso: string;
  bestWeightGrams: number;
  regNum: string;
  gcNum: string;
  genotypeRaw: string;
  rufusLevel: ReturnType<typeof normalizeRufusLevel>;
  location: string;
  breederName: string;
  rawOwner: string;
  baseNotes: string;
  stableSeed: string;
}

function buildPrimaryAnimalRecord(
  state: HerdBossImportRunState,
  fields: PrimaryAnimalFields
): { animalId: string; animal: Animal } {
  const { existingSnapshot, matchedExistingByAnimalId, ts } = state;
  const {
    speciesName,
    extId,
    primaryTag,
    tattooField,
    combinedTattoo,
    eid,
    scrapie,
    rawName,
    displayName,
    breed,
    variety,
    sex,
    castratedNote,
    rawStatus,
    soldDate,
    deathDate,
    refFlag,
    archivedFlag,
    activeFlag,
    status,
    birthDateIso,
    bestWeightGrams,
    regNum,
    gcNum,
    genotypeRaw,
    rufusLevel,
    location,
    breederName,
    rawOwner,
    baseNotes,
    stableSeed,
  } = fields;

  const extraMetaParts: string[] = [];
  if (castratedNote) extraMetaParts.push(castratedNote);
  if (primaryTag && tattooField && primaryTag !== tattooField) {
    extraMetaParts.push(`Tag: ${primaryTag}, Tattoo: ${tattooField}`);
  }
  if (eid && eid !== combinedTattoo) extraMetaParts.push(`EID/RFID: ${eid}`);
  if (scrapie && scrapie !== combinedTattoo) extraMetaParts.push(`Scrapie: ${scrapie}`);
  if (baseNotes) extraMetaParts.push(baseNotes);

  const candidateDeterministicId = deterministicEntityId('animal', speciesName, stableSeed);

  // Check if this animal already exists in the workspace within the same species!
  const preexistingMatch = findPreexistingAnimalMatch(existingSnapshot.animals, {
    species: speciesName,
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

  const ownerName = rawOwner || (preexistingMatch ? '' : existingSnapshot.settings.workspaceName);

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
    species: speciesName,
    breed,
    variety,
    sex,
    status: resolvedStatus,
    archived: hasExplicitStatusSignal
      ? detectedArchived
      : Boolean(preexistingMatch?.animal.archived),
    birthDateIso,
    weightGrams: bestWeightGrams,
    genotype: parseGenotypeString(genotypeRaw, speciesName),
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
  return { animalId, animal };
}

function collectInlinePhotoRefs(
  table: ClassifiedHerdBossTable['table'],
  usedCols: Set<string>,
  row: HerdBossTableRow,
  animalId: string,
  animalHintTokens: string[],
  inlinePhotoRefs: HerdBossImportRunState['inlinePhotoRefs']
): void {
  for (const [normKey, actualHeader] of table.normHeaderMap.entries()) {
    if (
      /^(?:photo|photos|image|images|picture|pictures|pic|pics|avatar|profilephoto|primaryphoto|attachment|attachments)\d*(?:url|file|path|name)?$/.test(
        normKey
      )
    ) {
      usedCols.add(actualHeader);
      const rawCell = (row[actualHeader] || '').trim();
      if (rawCell && !/^(?:none|null|false|0|n\/a)$/i.test(rawCell)) {
        const isPrimaryCol = /^(?:avatar|profilephoto|primaryphoto|photo1|image1)$/.test(normKey);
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
}

function pushInlineWeightCareLogs(
  careLogs: HerdBossImportRunState['careLogs'],
  speciesName: string,
  animalId: string,
  stableSeed: string,
  birthDateIso: string,
  weanDaysAfterBirth: number,
  birthGrams: number,
  weanGrams: number,
  ts: string
): void {
  if (birthGrams > 0) {
    careLogs.push({
      id: deterministicEntityId('care', speciesName, `${stableSeed}-birth-wt`),
      species: speciesName,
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
      id: deterministicEntityId('care', speciesName, `${stableSeed}-wean-wt`),
      species: speciesName,
      animalId,
      dateIso: birthDateIso ? addDaysIso(birthDateIso, weanDaysAfterBirth) : todayDateIso(),
      type: 'Weight Check',
      title: 'Weaning Weight (HerdBoss)',
      weightGrams: weanGrams,
      showLegEarned: false,
      notes: '',
      createdAt: ts,
      updatedAt: ts,
    });
  }
}

function queuePrimaryLineageRefs(
  table: ClassifiedHerdBossTable['table'],
  usedCols: Set<string>,
  row: HerdBossTableRow,
  pendingLineage: HerdBossImportRunState['pendingLineage'],
  ctx: { animalId: string; species: string; breed: string }
): void {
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
      animalId: ctx.animalId,
      species: ctx.species,
      breed: ctx.breed,
      sireRef,
      damRef,
      paternalGrandsireRef: patGrandsire,
      paternalGranddamRef: patGranddam,
      maternalGrandsireRef: matGrandsire,
      maternalGranddamRef: matGranddam,
    });
  }
}

function importPrimaryAnimalRows(
  state: HerdBossImportRunState,
  readCounts: ReturnType<typeof createImportReadCounts>
): void {
  const { animalsById, careLogs, classifiedTables, ensureCageLocation, ensureSpecies, inlinePhotoRefs, pendingLineage, registerLookupToken, ts } = state;
for (const item of classifiedTables) {
      if (item.classification !== 'animals') continue;
      const { table, usedCols } = item;
      const dateCounts = createImportReadCounts();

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
        const displayName =
          readImportAnimalName(rawName, combinedTattoo, readCounts) || `Animal #${rowIdx + 1}`;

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

        const birthDateIso = readImportBirthDate(
          pickCell(row, table.normHeaderMap, usedCols, [
            'birthdate',
            'dob',
            'dateofbirth',
            'born',
            'borndate',
          ]),
          dateCounts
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

        const currentGrams = readImportWeight(currentWeightRaw, weightUnitCol, readCounts);
        const weanGrams = readImportWeight(weanWeightRaw, weightUnitCol, readCounts);
        const birthGrams = readImportWeight(birthWeightRaw, weightUnitCol, readCounts);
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

        const stableSeed = extId || combinedTattoo || regNum || `${displayName}-${birthDateIso || rowIdx}`;
        const { animalId, animal } = buildPrimaryAnimalRecord(state, {
          speciesName: sp.name,
          extId,
          primaryTag,
          tattooField,
          combinedTattoo,
          eid,
          scrapie,
          rawName,
          displayName,
          breed,
          variety,
          sex,
          castratedNote,
          rawStatus,
          soldDate,
          deathDate,
          refFlag,
          archivedFlag,
          activeFlag,
          status,
          birthDateIso,
          bestWeightGrams,
          regNum,
          gcNum,
          genotypeRaw,
          rufusLevel,
          location,
          breederName,
          rawOwner,
          baseNotes,
          stableSeed,
        });

        if (animalsById.has(animalId)) {
          state.warnings.push(importDuplicateRowWarning(combinedTattoo || extId));
        }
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
        collectInlinePhotoRefs(table, usedCols, row, animalId, animalHintTokens, inlinePhotoRefs);

        // Record inline birth/weaning weights as CareLogs if present
        pushInlineWeightCareLogs(
          careLogs,
          sp.name,
          animalId,
          stableSeed,
          birthDateIso,
          sp.weanDaysAfterBirth,
          birthGrams,
          weanGrams,
          ts
        );

        // Capture Sire & Dam + optional Grandsire/Granddam columns for Pass 2 resolution
        queuePrimaryLineageRefs(table, usedCols, row, pendingLineage, {
          animalId,
          species: sp.name,
          breed,
        });
      });
      if (dateCounts.blankedDates || dateCounts.guessedDates) {
        state.warnings.push(importDateWarning(table.baseName, dateCounts.blankedDates, dateCounts.guessedDates));
      }
    }
}

function importPedigreeLinkRows(state: HerdBossImportRunState): void {
  const { animalLookup, animalsById, classifiedTables, ensureSpecies, pendingLineage } = state;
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

// PASS 1: process `cages_groups` and `animals` first so every primary animal is indexed.
export function importPrimaryTables(state: HerdBossImportRunState): void {
  const readCounts = createImportReadCounts();
  importCageGroupRows(state);
  importPrimaryAnimalRows(state, readCounts);
  importPedigreeLinkRows(state);
  appendImportReadWarnings(state.warnings, readCounts);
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


// PASS 3 and photo staging live in `herdBossSecondaryAndPhotos.ts`, re-exported here so existing
// callers of this module keep working without an edit.
export { importSecondaryRecords, stagePhotosAndFinishImport } from './herdBossSecondaryAndPhotos';
