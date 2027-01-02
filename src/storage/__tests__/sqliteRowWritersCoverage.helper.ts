/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Shared SQLite fixture setup and module re-exports for the row-writer coverage tests.
 * No jsdom directive and no render setup.
 */

import path from 'node:path';
import initSqlJs, { type Database, type SqlJsStatic } from 'sql.js';
import { vi } from 'vitest';

vi.mock('sql.js/dist/sql-wasm.wasm?url', () => ({
  default: path.resolve(process.cwd(), 'node_modules/sql.js/dist/sql-wasm.wasm'),
}));

import type {
  Animal,
  AnimalPhoto,
  AnimalReservation,
  BreedingRecord,
  CageLocation,
  CareLog,
  ClientContact,
  FeedAllocation,
  FeedBatch,
  JournalEntry,
  JudgeAssignment,
  JudgeClubContact,
  JudgeExpense,
  LedgerEntry,
  MileageLog,
  ProcessingLog,
  ShowEvent,
  SpeciesProfile,
  WaitlistEntry,
  WoolHarvest,
  WorkspaceSettings,
  WorkspaceTask,
  YouthProjectBook,
} from '../../domain/models';
import { makeAnimal, makeSettings, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import { PEDIGREE_SQLITE_SCHEMA } from '../sqliteSchema';
import {
  upsertAnimalPhotoRow,
  upsertAnimalReservationRow,
  upsertAnimalRow,
  upsertBreedingRow,
  upsertCageRow,
  upsertCareLogRow,
  upsertClientContactRow,
  upsertFeedAllocationRow,
  upsertFeedBatchRow,
  upsertJournalEntryRow,
  upsertJudgeAssignmentRow,
  upsertJudgeClubRow,
  upsertJudgeExpenseRow,
  upsertLedgerEntryRow,
  upsertMileageLogRow,
  upsertProcessingLogRow,
  upsertSettingsRow,
  upsertShowRow,
  upsertSpeciesRow,
  upsertTaskRow,
  upsertWaitlistEntryRow,
  upsertWoolHarvestRow,
  upsertYouthProjectBookRow,
} from '../sqliteRowWriters';
import {
  FULL,
  THUMB,
  TS,
  makeAllocation,
  makeBreeding,
  makeCage,
  makeCareLog,
  makeClient,
  makeFeedBatch,
  makeJournal,
  makeJudgeAssignment,
  makeJudgeClub,
  makeJudgeExpense,
  makeLedgerEntry,
  makeMileage,
  makePhoto,
  makeProcessingLog,
  makeReservation,
  makeShow,
  makeTask,
  makeWaitlist,
  makeWool,
  makeYouthBook,
} from './support/collectionFixtures';

const BAD_TEXT = 'not-a-number' as unknown as number;

let SQL: SqlJsStatic;
export let db!: Database;
let schemaTemplate: Uint8Array | undefined;

/** Load sql.js once per worker and build the schema seed database once. */
async function initSqliteTestDb(): Promise<void> {
  SQL = await initSqlJs({
    locateFile: (file: string) => path.resolve(process.cwd(), 'node_modules/sql.js/dist', file),
  });
  const template = new SQL.Database();
  template.run(PEDIGREE_SQLITE_SCHEMA);
  schemaTemplate = template.export();
  template.close();
}

/** Clone the schema seed database for one test instead of running the schema again. */
function freshDb(): Database {
  if (!SQL || !schemaTemplate) throw new Error('SQLite test database was not initialized');
  db?.close();
  db = new SQL.Database(schemaTemplate);
  return db;
}

function closeTestDb(): void {
  db?.close();
  db = undefined as unknown as Database;
}

function readRow(table: string, id: string): Record<string, unknown> {
  if (!db) throw new Error('SQLite test database was not opened');
  const stmt = db.prepare(`SELECT * FROM ${table} WHERE id = ? LIMIT 1`);
  try {
    stmt.bind([id]);
    if (!stmt.step()) return {};
    return stmt.getAsObject() as Record<string, unknown>;
  } finally {
    stmt.free();
  }
}

export {
  BAD_TEXT,
  FULL,
  THUMB,
  TS,
  closeTestDb,
  freshDb,
  initSqliteTestDb,
  makeAllocation,
  makeAnimal,
  makeBreeding,
  makeCage,
  makeCareLog,
  makeClient,
  makeFeedBatch,
  makeJournal,
  makeJudgeAssignment,
  makeJudgeClub,
  makeJudgeExpense,
  makeLedgerEntry,
  makeMileage,
  makePhoto,
  makeProcessingLog,
  makeReservation,
  makeSettings,
  makeShow,
  makeSpeciesProfile,
  makeTask,
  makeWaitlist,
  makeWool,
  makeYouthBook,
  readRow,
  upsertAnimalPhotoRow,
  upsertAnimalReservationRow,
  upsertAnimalRow,
  upsertBreedingRow,
  upsertCageRow,
  upsertCareLogRow,
  upsertClientContactRow,
  upsertFeedAllocationRow,
  upsertFeedBatchRow,
  upsertJournalEntryRow,
  upsertJudgeAssignmentRow,
  upsertJudgeClubRow,
  upsertJudgeExpenseRow,
  upsertLedgerEntryRow,
  upsertMileageLogRow,
  upsertProcessingLogRow,
  upsertSettingsRow,
  upsertShowRow,
  upsertSpeciesRow,
  upsertTaskRow,
  upsertWaitlistEntryRow,
  upsertWoolHarvestRow,
  upsertYouthProjectBookRow,
};
export type { Animal, AnimalPhoto, AnimalReservation, BreedingRecord, CageLocation, CareLog, ClientContact, FeedAllocation, FeedBatch, JournalEntry, JudgeAssignment, JudgeClubContact, JudgeExpense, LedgerEntry, MileageLog, ProcessingLog, ShowEvent, SpeciesProfile, WaitlistEntry, WoolHarvest, WorkspaceSettings, WorkspaceTask, YouthProjectBook };
