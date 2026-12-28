/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Focused checks for audit 295: unknown fields survive parse, SQLite save and load for every
 * fixed-column table, and a current-version database missing a table or column is repaired on
 * open without losing rows.
 */
import path from 'node:path';
import initSqlJs, { type Database, type SqlJsStatic } from 'sql.js';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import {
  exportWorkspaceBackupJson,
  parseWorkspaceBackupJsonWithStamp,
} from '../../domain/syncAndExports';
import { makeAnimal, makeEmptySnapshot, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import {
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

vi.mock('sql.js/dist/sql-wasm.wasm?url', () => ({
  default: path.resolve(process.cwd(), 'node_modules/sql.js/dist/sql-wasm.wasm'),
}));

const logDiagnosticEventMock = vi.hoisted(() => vi.fn());
vi.mock('../crashLogger', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../crashLogger')>()),
  logDiagnosticEvent: logDiagnosticEventMock,
}));

import { PEDIGREE_SQLITE_SCHEMA } from '../sqliteSchema';
import { applySchemaMigrations, repairSchemaGaps, SQLITE_SCHEMA_VERSION } from '../webSqliteSchema';
import { readSnapshotFromDatabase } from '../sqliteSnapshotReaders';
import type { SafeParseSqliteJsonFn } from '../sqliteRowMappers';
import {
  upsertAnimalPhotoRow,
  upsertAnimalReservationRow,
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
  upsertShowRow,
  upsertSpeciesRow,
  upsertTaskRow,
  upsertWaitlistEntryRow,
  upsertWoolHarvestRow,
  upsertYouthProjectBookRow,
} from '../sqliteRowWriters';
import { WebSqliteAdapter } from '../webSqliteAdapter';

let SQL: SqlJsStatic;

beforeAll(async () => {
  SQL = await initSqlJs({
    locateFile: () => path.resolve(process.cwd(), 'node_modules/sql.js/dist/sql-wasm.wasm'),
  });
});

afterEach(() => {
  logDiagnosticEventMock.mockClear();
});

const FUTURE_FIELDS = { futureProbe: { note: 'keep' }, futureFlag: true };
const first = <T,>(list: T[] | undefined): T => list![0];

const safeParseJson: SafeParseSqliteJsonFn = <T,>(raw: unknown, fallback: T): T => {
  if (raw === null || raw === undefined || raw === '') return fallback;
  try {
    return JSON.parse(String(raw)) as T;
  } catch {
    return fallback;
  }
};

function tableColumns(db: Database, table: string): string[] {
  const stmt = db.prepare(`PRAGMA table_info(${table});`);
  const names: string[] = [];
  try {
    while (stmt.step()) names.push(String((stmt.getAsObject() as { name?: unknown }).name));
  } finally {
    stmt.free();
  }
  return names;
}

describe('unknown fields on fixed-column tables', () => {
  it('survive backup parse, SQLite save and load for every fixed-column collection', () => {
    const base = makeEmptySnapshot({
      animals: [makeAnimal('animal-1')],
      speciesProfiles: [makeSpeciesProfile('Rabbit')],
      animalPhotos: [makePhoto('photo-1')],
      cages: [makeCage('cage-1')],
      breedings: [makeBreeding('breeding-1')],
      tasks: [makeTask('task-1')],
      careLogs: [makeCareLog('care-1')],
      shows: [makeShow('show-1')],
      feedBatches: [makeFeedBatch('feed-1')],
      feedAllocations: [makeAllocation('alloc-1')],
      ledgerEntries: [makeLedgerEntry('ledger-1')],
      processingLogs: [makeProcessingLog('processing-1')],
      youthProjectBooks: [makeYouthBook('youth-1')],
      clientContacts: [makeClient('client-1')],
      waitlistEntries: [makeWaitlist('waitlist-1')],
      animalReservations: [makeReservation('reservation-1')],
      woolHarvests: [makeWool('wool-1')],
      mileageLogs: [makeMileage('mileage-1')],
      journalEntries: [makeJournal('journal-1')],
      judgeClubs: [makeJudgeClub('club-1')],
      judgeAssignments: [makeJudgeAssignment('assignment-1')],
      judgeExpenses: [makeJudgeExpense('expense-1')],
    });

    const rawBackup = JSON.parse(exportWorkspaceBackupJson(base)) as Record<string, unknown>;
    delete rawBackup._backupByteLength;
    delete rawBackup._backupSha256;
    for (const collection of Object.values(rawBackup)) {
      if (!Array.isArray(collection)) continue;
      for (const row of collection) {
        if (row && typeof row === 'object') Object.assign(row, FUTURE_FIELDS);
      }
    }

    const { snapshot: parsed, readWarnings } = parseWorkspaceBackupJsonWithStamp(
      JSON.stringify(rawBackup),
      base.settings
    );
    expect(readWarnings.join('\n')).not.toContain('not kept');

    const db = new SQL.Database();
    try {
      applySchemaMigrations(db);
      upsertSpeciesRow(db, first(parsed.speciesProfiles));
      upsertAnimalPhotoRow(db, first(parsed.animalPhotos));
      upsertCageRow(db, first(parsed.cages));
      upsertBreedingRow(db, first(parsed.breedings));
      upsertTaskRow(db, first(parsed.tasks));
      upsertCareLogRow(db, first(parsed.careLogs));
      upsertShowRow(db, first(parsed.shows));
      upsertFeedBatchRow(db, first(parsed.feedBatches));
      upsertFeedAllocationRow(db, first(parsed.feedAllocations));
      upsertLedgerEntryRow(db, first(parsed.ledgerEntries));
      upsertProcessingLogRow(db, first(parsed.processingLogs));
      upsertYouthProjectBookRow(db, first(parsed.youthProjectBooks));
      upsertClientContactRow(db, first(parsed.clientContacts));
      upsertWaitlistEntryRow(db, first(parsed.waitlistEntries));
      upsertAnimalReservationRow(db, first(parsed.animalReservations));
      upsertWoolHarvestRow(db, first(parsed.woolHarvests));
      upsertMileageLogRow(db, first(parsed.mileageLogs));
      upsertJournalEntryRow(db, first(parsed.journalEntries));
      upsertJudgeClubRow(db, first(parsed.judgeClubs));
      upsertJudgeAssignmentRow(db, first(parsed.judgeAssignments));
      upsertJudgeExpenseRow(db, first(parsed.judgeExpenses));

      const loaded = readSnapshotFromDatabase(db, undefined, { safeParseJson });
      const mapped = [
        first(loaded.speciesProfiles),
        first(loaded.animalPhotos),
        first(loaded.cages),
        first(loaded.breedings),
        first(loaded.tasks),
        first(loaded.careLogs),
        first(loaded.shows),
        first(loaded.feedBatches),
        first(loaded.feedAllocations),
        first(loaded.ledgerEntries),
        first(loaded.processingLogs),
        first(loaded.youthProjectBooks),
        first(loaded.clientContacts),
        first(loaded.waitlistEntries),
        first(loaded.animalReservations),
        first(loaded.woolHarvests),
        first(loaded.mileageLogs),
        first(loaded.journalEntries),
        first(loaded.judgeClubs),
        first(loaded.judgeAssignments),
        first(loaded.judgeExpenses),
      ];
      for (const record of mapped) expect(record).toMatchObject(FUTURE_FIELDS);
    } finally {
      db.close();
    }
  });
});

describe('current-version schema repair', () => {
  function damagedCurrentDb(): Database {
    const db = new SQL.Database();
    db.run(PEDIGREE_SQLITE_SCHEMA);
    db.run(
      `INSERT INTO cages (id, species, label, section, capacity, notes, created_at, updated_at)
       VALUES ('cage-1', 'Rabbit', 'R-1', 'Barn', 2, 'keep me', '2026-01-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z');`
    );
    db.run('ALTER TABLE cages DROP COLUMN notes;');
    db.run('DROP TABLE judge_expenses;');
    db.run(`PRAGMA user_version = ${SQLITE_SCHEMA_VERSION};`);
    return db;
  }

  it('adds missing tables and columns with existing rows intact', () => {
    const db = damagedCurrentDb();
    try {
      const repaired = repairSchemaGaps(db);
      expect(repaired).toContain('judge_expenses');
      expect(repaired).toContain('cages.notes');
      expect(tableColumns(db, 'judge_expenses').length).toBeGreaterThan(0);
      expect(tableColumns(db, 'cages')).toContain('notes');
      const row = db.exec("SELECT id, label, notes FROM cages WHERE id = 'cage-1';")[0].values[0];
      expect(row).toEqual(['cage-1', 'R-1', '']);
      expect(repairSchemaGaps(db)).toBeNull();
    } finally {
      db.close();
    }
  });

  it('repairs during open and logs one line', async () => {
    const damaged = damagedCurrentDb();
    const bytes = damaged.export();
    damaged.close();

    const adapter = new WebSqliteAdapter('schema-repair-open');
    const inspected = await adapter.inspectRawSqliteBytes(bytes);
    expect(inspected.cages[0].label).toBe('R-1');
    expect(inspected.judgeExpenses).toEqual([]);
    expect(
      logDiagnosticEventMock.mock.calls.filter(([entry]) =>
        String((entry as { message?: unknown }).message ?? '').includes(
          'Repaired incomplete SQLite schema'
        )
      )
    ).toHaveLength(1);
  });

  it('migrates a v20 database that lacks the new reserved columns', () => {
    const db = new SQL.Database();
    try {
      db.run(PEDIGREE_SQLITE_SCHEMA);
      db.run('ALTER TABLE cages DROP COLUMN unknown_json;');
      db.run('PRAGMA user_version = 20;');
      expect(applySchemaMigrations(db)).toBe(true);
      expect(tableColumns(db, 'cages')).toContain('unknown_json');
      expect(db.exec('PRAGMA user_version;')[0].values[0][0]).toBe(SQLITE_SCHEMA_VERSION);
    } finally {
      db.close();
    }
  });
});
