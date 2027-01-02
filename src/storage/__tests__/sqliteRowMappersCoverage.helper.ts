/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Shared row-mapper imports and harness for the SQLite row mapper coverage tests.
 * No jsdom directive and no render setup.
 */

import {
  createSqliteRowMapperContext,
  mapAnimalPhotoRow,
  mapAnimalReservationRow,
  mapBreedingRow,
  mapCageRow,
  mapCareLogRow,
  mapClientContactRow,
  mapFeedAllocationRow,
  mapFeedBatchRow,
  mapJournalEntryRow,
  mapJudgeAssignmentRow,
  mapJudgeClubRow,
  mapJudgeExpenseRow,
  mapLedgerEntryRow,
  mapMileageLogRow,
  mapProcessingLogRow,
  mapSettingsRow,
  mapShowRow,
  mapSpeciesProfileRow,
  mapSqliteAnimalRow,
  mapTaskRow,
  mapWaitlistEntryRow,
  mapWoolHarvestRow,
  mapYouthProjectBookRow,
  type SafeParseSqliteJsonFn,
} from '../sqliteRowMappers';

const VALID_PHOTO = 'data:image/png;base64,AQID';

interface ParseCall {
  raw: unknown;
  fallback: unknown;
  contextLabel: string;
}

function makeHarness() {
  const calls: ParseCall[] = [];
  const safeParseJson: SafeParseSqliteJsonFn = <T,>(
    raw: unknown,
    fallback: T,
    contextLabel: string
  ): T => {
    calls.push({ raw, fallback, contextLabel });
    if (raw === null || raw === undefined || raw === '') return fallback;
    try {
      const parsed = JSON.parse(String(raw));
      return parsed === null || parsed === undefined ? fallback : (parsed as T);
    } catch {
      return fallback;
    }
  };
  const ctx = createSqliteRowMapperContext(safeParseJson);
  return { calls, safeParseJson, ctx };
}

export {
  createSqliteRowMapperContext,
  mapAnimalPhotoRow,
  mapAnimalReservationRow,
  mapBreedingRow,
  mapCageRow,
  mapCareLogRow,
  mapClientContactRow,
  mapFeedAllocationRow,
  mapFeedBatchRow,
  mapJournalEntryRow,
  mapJudgeAssignmentRow,
  mapJudgeClubRow,
  mapJudgeExpenseRow,
  mapLedgerEntryRow,
  mapMileageLogRow,
  mapProcessingLogRow,
  mapSettingsRow,
  mapShowRow,
  mapSpeciesProfileRow,
  mapSqliteAnimalRow,
  mapTaskRow,
  mapWaitlistEntryRow,
  mapWoolHarvestRow,
  mapYouthProjectBookRow,
};
export type { SafeParseSqliteJsonFn };

export { VALID_PHOTO, makeHarness };
export type { ParseCall };
