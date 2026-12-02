/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Reads the files another pedigree program exports, and turns them into records here.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * HerdBoss Two-Zip / Multi-Archive Importer (`src/domain/importers/herdBossImporter.ts`).
 *
 * Unpacks 1, 2, or more HerdBoss `.zip` (or `.csv`/`.json`) export files simultaneously into a
 * unified workspace, resolves cross-archive Animal / Pedigree / Breeding / Weight / Treatment /
 * Group relationships, auto-creates missing custom `SpeciesProfile` schedules, skips binary
 * photos per Phase 1 guardrails, and generates a privacy-safe QA column diagnostic report.
 */

import { parseGenotypeString } from '../geneticsEngine';
import { isSafeRecordKey, slugifySegment } from '../inputSanitization';
import {
  addDaysIso,
  Animal,
  AnimalStatus,
  WorkspaceSnapshot,
  WorkspaceTask,
  BiologicalSex,
  BreedingRecord,
  BreedingStatus,
  CageLocation,
  CareLog,
  CareLogType,
  isSameSpecies,
  normalizeRufusLevel,
  nowIsoUtc,
  PREDEFINED_SPECIES_PRESETS,
  resolveSpeciesProfile,
  ShowEvent,
  SpeciesProfile,
  todayDateIso,
  createEmptyAnimal,
} from '../models';
import {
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
  type HerdBossEntryParseError,
  type NormalizedTable,
} from './herdBossNormalization';
import {
  importPrimaryTables,
  importSecondaryRecords,
  resolveSireDamReferences,
  stagePhotosAndFinishImport,
} from './herdBossTables';
import {
  extractVirtualEntries,
  normalizeColumnKey,
  normalizeFlexibleDateIso,
  parseDelimitedTable,
  parseFlexibleWeightToGrams,
} from '@engine/codecs/archiveAndCsvUtils';
import {
  AnimalImportConflict,
  buildAnimalContradictions,
  findPreexistingAnimalMatch,
  PreexistingAnimalMatch,
} from './conflictResolver';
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

export const HerdBossImporter: PlatformImporter = {
  id: 'herdboss',
  name: 'HerdBoss (2-ZIP / CSV Export)',
  badge: 'Multi-ZIP Supported',
  supportsMultiZip: true,
  acceptedExtensions: ['.zip', '.csv', '.tsv', '.json'],
  summary:
    'Imports HerdBoss multi-ZIP exports (animals, multi-generation Sire/Dam pedigrees, tags/EID/tattoos, breedings, weights, treatments, herd locations, and multi-photo animal galleries with automatic storage optimization).',
  instructions:
    'Stage both HerdBoss export .ZIP files together (either select both at once or click "+ Add Companion .ZIP" for Part 1 and Part 2), review the detected records & auto-optimized photo preview below, then click Merge Into Workspace.',

  parse(
    inputs: RawArchiveInput[],
    existingSnapshot: WorkspaceSnapshot,
    options: ImporterRunOptions
  ): PlatformImportPreview {
    return runHerdBossImport(inputs, existingSnapshot, options);
  },
};

interface QueuedAnimalImage {
      entry: VirtualArchiveEntry;
      caption: string;
      preferPrimary: boolean;
    }

export type HerdBossImportRunState = ReturnType<typeof prepareHerdBossImport>;

/**
 * Index the archive and allocate every accumulator once, so each pass below works on the same
 * state instead of re-reading or re-indexing the export.
 */
function prepareHerdBossImport(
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
/** Runs one HerdBoss import: index, the three ordered passes, then photos and QA. */
function runHerdBossImport(
  inputs: RawArchiveInput[],
  existingSnapshot: WorkspaceSnapshot,
  options: ImporterRunOptions
): PlatformImportPreview {
  const state = prepareHerdBossImport(inputs, existingSnapshot, options);
  importPrimaryTables(state);
  resolveSireDamReferences(state);
  importSecondaryRecords(state);
  return stagePhotosAndFinishImport(state);
}
