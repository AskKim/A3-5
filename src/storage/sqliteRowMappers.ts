/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Converts database rows back into app records, tidying numbers and fixed choices on the way.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * SQLite Row-to-Domain Mappers & Numeric/Enum Sanitizers (`src/storage/sqliteRowMappers.ts`).
 *
 * Re-export barrel. The mapper bodies live under `./sqliteRowMappers/` by concern (R10(a)); every
 * public export name of the former single module is re-exported here so all importers stay unchanged.
 */

export type { SafeParseSqliteJsonFn } from './sqliteRowMappers/context';
export { createSqliteRowMapperContext } from './sqliteRowMappers/context';

export {
  mapSettingsRow,
  mapSpeciesProfileRow,
} from './sqliteRowMappers/settingsRows';

export {
  mapSqliteAnimalRow,
  mapAnimalPhotoRow,
  mapCageRow,
  mapBreedingRow,
  mapCareLogRow,
  mapShowRow,
} from './sqliteRowMappers/animalRows';

export {
  mapFeedBatchRow,
  mapFeedAllocationRow,
  mapLedgerEntryRow,
  mapProcessingLogRow,
} from './sqliteRowMappers/feedAndLedgerRows';

export {
  mapYouthProjectBookRow,
  mapWoolHarvestRow,
  mapMileageLogRow,
  mapJournalEntryRow,
  mapTaskRow,
} from './sqliteRowMappers/recordRows';

export {
  mapClientContactRow,
  mapWaitlistEntryRow,
  mapAnimalReservationRow,
} from './sqliteRowMappers/crmRows';

export {
  mapJudgeClubRow,
  mapJudgeAssignmentRow,
  mapJudgeExpenseRow,
} from './sqliteRowMappers/judgeRows';
