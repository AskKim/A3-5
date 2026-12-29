/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Writes domain records into their SQLite rows.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Facade re-exporting the row upsert writers from `sqliteRowWriters/` by record family.
 */

export { upsertSettingsRow, upsertSpeciesRow, upsertAnimalRow, upsertAnimalPhotoRow, upsertCageRow } from './sqliteRowWriters/herdRows';
export { upsertBreedingRow, upsertTaskRow, upsertCareLogRow, upsertShowRow, upsertJournalEntryRow } from './sqliteRowWriters/breedingAndCareRows';
export { upsertFeedBatchRow, upsertFeedAllocationRow, upsertLedgerEntryRow, upsertProcessingLogRow, upsertYouthProjectBookRow } from './sqliteRowWriters/feedRows';
export { upsertClientContactRow, upsertWaitlistEntryRow, upsertAnimalReservationRow, upsertWoolHarvestRow, upsertMileageLogRow } from './sqliteRowWriters/clientsRows';
export { upsertJudgeClubRow, upsertJudgeAssignmentRow, upsertJudgeExpenseRow, isKnownAnimalField, isKnownSettingsField, knownFieldsFromColumns, extractUnknownFields, attachUnknownFields } from './sqliteRowWriters/judgeRows';
