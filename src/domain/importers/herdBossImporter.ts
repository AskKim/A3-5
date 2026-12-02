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
  HERDBOSS_PLATFORM_ID,
  HERDBOSS_PLATFORM_NAME,
  prepareHerdBossImport,
} from './herdBossRunState';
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


export const HerdBossImporter: PlatformImporter = {
  id: HERDBOSS_PLATFORM_ID,
  name: HERDBOSS_PLATFORM_NAME,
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



/**
 * Index the archive and allocate every accumulator once, so each pass below works on the same
 * state instead of re-reading or re-indexing the export.
 */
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
