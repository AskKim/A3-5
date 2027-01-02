/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Pure domain helpers: IDs, dates, weights, species resolution, snapshots, and carrier traits.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Re-export barrel. The helper bodies live under `./helpers/` by concern (R10(a)); every public
 * export name of the former single module is re-exported here so all importers stay unchanged.
 */

export {
  ADAPTER_NOT_READY_MESSAGE,
  buildQuickParentAnimal,
  chunkArray,
  countOpenTasks,
  formatCountNoun,
  isPlainMoneyInput,
  isTaskOpen,
  stripTrailingSpeciesTag,
  MONEY_INPUT_ERROR,
  moneyInputError,
  nonNegInt,
  normalizeBreedKey,
  parseDollarsToCents,
  requireAdapter,
  safeNonNegNumber,
  selectOpenTasks,
  chartXAt,
} from './helpers/smallHelpers';
export type { OpenTaskQuery } from './helpers/smallHelpers';

export {
  generateUuid,
  getCoreClockSkewMs,
  normalizeRecordStamps,
  nowEpochMs,
  nowIsoUtc,
  setCoreClockSkewMs,
} from './helpers/clockAndIds';

export {
  addDaysIso,
  calendarDateWindowPreset,
  calendarMonthsBetweenIso,
  collectPreBirthDateWarnings,
  diffCalendarDaysIso,
  isValidYmdIso,
  kindlingBeforeParentBirthMessage,
  localDateOfTimestamp,
  localDayIso,
  millisToDateIso,
  parseIsoDateParts,
  parseIsoUtcMs,
  recordDateRefusalMessage,
  shiftIsoDateByMonths,
  recordDateUpperBoundIso,
  todayDateIso,
} from './helpers/dates';

export {
  ACTIVE_PREBIRTH_AND_BORN_STATUSES,
  ACTIVE_PREBIRTH_STATUSES,
  ANIMAL_STATUSES,
  BREEDING_STATUSES,
  CARE_LOG_TYPES,
  SHOW_SANCTIONS,
  TASK_CATEGORIES,
  TASK_PRIORITIES,
} from './helpers/statusEnums';

export {
  countAllSpeciesRecords,
  countSpeciesNonTestingRecords,
  countSpeciesRecordBreakdown,
  countSpeciesTestingAnimals,
  countSpeciesTestingRecords,
} from './helpers/speciesRecordCounts';
export type {
  SpeciesRecordBreakdown,
  SpeciesRecordBreakdownMode,
} from './helpers/speciesRecordCounts';

export {
  getSpeciesIdentifierLabels,
  applyAnimalNamePrefix,
  formatAncestorLabel,
  formatBreedVariety,
  formatBreedingStatusForSpecies,
  formatIsoDateForDisplay,
  formatReadableDate,
  formatWithdrawalHoldLabel,
  MISSING_CLEAR_DATE_HOLD,
  formatSexForSpecies,
  isSameSpecies,
  normalizeBiologicalSex,
  pluralizeSpeciesLabel,
  stripAnimalNamePrefix,
} from './helpers/displayText';

export {
  doesAnimalNeedAttention,
  isAnimalNonAdult,
  juniorAgeMonthsForSpecies,
  promoteAgedKits,
  resolveAgeStatus,
  resolveSpeciesProfile,
} from './helpers/species';

export {
  formatPedigreeWeight,
  formatWeight,
  formatWeightArbaLbsOzDot,
  latestWeighInWeightGrams,
  resolveSpeciesWeightUnit,
} from './helpers/weights';

export {
  canRestoreToHerd,
  formatAnimalCountsByHerd,
  getCullKind,
  isAnimalActive,
  isAnimalArchived,
  isAnimalAvailableForBreeding,
  isAnimalAvailableForSale,
  isAnimalCullPending,
  isAnimalInHerd,
  isDeletedAnimalStub,
  linkedAnimalStatusLabel,
  normalizeAnimalStatus,
  normalizeCullKind,
  selectDefaultPedigreeSubjectId,
} from './helpers/animalStatusQueries';

export {
  APP_SCHEMA_BUILD_TAG,
  BACKUP_ENVELOPE_FORMAT_VERSION,
  CURRENT_BACKUP_SCHEMA_VERSION,
  NEWER_DATABASE_RELOAD_SENTENCE,
  assertSchemaNotFromBefore,
  assertSchemaNotFromFuture,
  buildEmptyFallbackSettings,
  buildEmptyShellSnapshot,
  createEmptyAnimal,
  readDeclaredSchemaVersion,
} from './helpers/schemaAndSnapshots';

export {
  cleanWorkspacePersonName,
  collectSampleManagedAnimalIds,
  countEditedSampleAnimals,
  editedSampleAnimalsSentence,
  isSampleRecordAnimal,
  isSampleTestingId,
} from './helpers/sampleData';

export {
  normalizeCarrierTraitList,
  reconcileCarrierTraitLists,
} from './helpers/carrierTraits';

export {
  animalEditorDraftKey,
  clearFormDraft,
  defaultStorage,
  listFormDrafts,
  readFormDraft,
  setFormDraftStorageFullHandler,
  sweepExpiredFormDrafts,
  writeFormDraft,
} from './helpers/formDrafts';
