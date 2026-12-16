/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Regression for the OPFS vault restore: a snapshot saved by this build and written back through
 * `upsert*Row` + `readSnapshotFromDatabase` must pass the check `restoreOrchestrator` makes.
 *
 * The SQLite reader fills a writer default for every column the file left out
 * (`ownershipType: 'Owned'`, `askingPriceCents: 0`, `earNumberUniqueness: 'Sex'`, `[]`, `''`), and
 * an animal or species row in a saved snapshot leaves most of those out. Comparing two checksums
 * therefore rejected every restore with "Restore checksum verification failed" and rolled it back
 * to 2,999 animals. `snapshotStatedValuesSurvived` compares on the values the file states instead,
 * and this test fails on the old checksum-equality comparison.
 */
import initSqlJs, { type Database, type SqlJsStatic } from 'sql.js';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { WorkspaceSnapshot } from '../../domain/models';
import { buildFullPredefinedSampleSnapshot } from '../../domain/sampleData';
import { computeSnapshotChecksum, snapshotStatedValuesSurvived } from '../../domain/snapshotChecksum';
import type { SafeParseSqliteJsonFn } from '../sqliteRowMappers';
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
import { readSnapshotFromDatabase } from '../sqliteSnapshotReaders';
import { PEDIGREE_SQLITE_SCHEMA } from '../sqliteSchema';

const safeParseJson: SafeParseSqliteJsonFn = <T,>(raw: unknown, fallback: T): T => {
  if (raw === null || raw === undefined || raw === '') return fallback;
  try {
    const parsed = JSON.parse(String(raw));
    return parsed === null || parsed === undefined ? fallback : (parsed as T);
  } catch {
    return fallback;
  }
};

describe('snapshot round trip through the restore check', () => {
  let SQL: SqlJsStatic;
  let db: Database | null = null;

  beforeAll(async () => {
    SQL = await initSqlJs();
  });

  afterEach(() => {
    db?.close();
    db = null;
  });

  const writeAndReadBack = (): { loaded: WorkspaceSnapshot; committed: WorkspaceSnapshot } => {
    db = new SQL.Database();
    db.run(PEDIGREE_SQLITE_SCHEMA);
    const loaded = buildFullPredefinedSampleSnapshot() as WorkspaceSnapshot;
    upsertSettingsRow(db, loaded.settings);
    for (const row of loaded.speciesProfiles) upsertSpeciesRow(db, row);
    for (const row of loaded.animals) upsertAnimalRow(db, row);
    for (const row of loaded.animalPhotos ?? []) upsertAnimalPhotoRow(db, row);
    for (const row of loaded.cages) upsertCageRow(db, row);
    for (const row of loaded.breedings) upsertBreedingRow(db, row);
    for (const row of loaded.tasks) upsertTaskRow(db, row);
    for (const row of loaded.careLogs) upsertCareLogRow(db, row);
    for (const row of loaded.shows) upsertShowRow(db, row);
    for (const row of loaded.feedBatches ?? []) upsertFeedBatchRow(db, row);
    for (const row of loaded.feedAllocations ?? []) upsertFeedAllocationRow(db, row);
    for (const row of loaded.ledgerEntries ?? []) upsertLedgerEntryRow(db, row);
    for (const row of loaded.processingLogs ?? []) upsertProcessingLogRow(db, row);
    for (const row of loaded.youthProjectBooks ?? []) upsertYouthProjectBookRow(db, row);
    for (const row of loaded.clientContacts ?? []) upsertClientContactRow(db, row);
    for (const row of loaded.waitlistEntries ?? []) upsertWaitlistEntryRow(db, row);
    for (const row of loaded.animalReservations ?? []) upsertAnimalReservationRow(db, row);
    for (const row of loaded.woolHarvests ?? []) upsertWoolHarvestRow(db, row);
    for (const row of loaded.mileageLogs ?? []) upsertMileageLogRow(db, row);
    for (const row of loaded.journalEntries ?? []) upsertJournalEntryRow(db, row);
    for (const row of loaded.judgeClubs ?? []) upsertJudgeClubRow(db, row);
    for (const row of loaded.judgeAssignments ?? []) upsertJudgeAssignmentRow(db, row);
    for (const row of loaded.judgeExpenses ?? []) upsertJudgeExpenseRow(db, row);
    const committed = readSnapshotFromDatabase(db, undefined, { safeParseJson });
    return { loaded, committed };
  };

  it('keeps every stated value, so the restore check passes', () => {
    const { loaded, committed } = writeAndReadBack();
    expect(committed.animals).toHaveLength(loaded.animals.length);
    expect(snapshotStatedValuesSurvived(loaded, committed)).toBe(true);
    // Documents the defect: the hashes differ only by writer defaults, which is why the
    // equality comparison used before this fix rolled every OPFS restore back.
    expect(computeSnapshotChecksum(committed)).not.toBe(computeSnapshotChecksum(loaded));
  });

  it('still fails when the committed read landed a different value', () => {
    const { loaded, committed } = writeAndReadBack();
    const target = committed.animals[0];
    const tampered: WorkspaceSnapshot = {
      ...committed,
      animals: committed.animals.map((animal) =>
        animal.id === target.id ? { ...animal, name: `${animal.name} (wrong)` } : animal
      ),
    };
    expect(snapshotStatedValuesSurvived(loaded, tampered)).toBe(false);
  });

  it('fails when a row is missing from the committed read', () => {
    const { loaded, committed } = writeAndReadBack();
    expect(
      snapshotStatedValuesSurvived(loaded, {
        ...committed,
        animals: committed.animals.slice(1),
      })
    ).toBe(false);
  });

  it('keeps the stillborn record setting through SQLite', () => {
    db = new SQL.Database();
    db.run(PEDIGREE_SQLITE_SCHEMA);
    const loaded = buildFullPredefinedSampleSnapshot() as WorkspaceSnapshot;
    const base = loaded.speciesProfiles[0];
    if (!base) throw new Error('sample has no species profile');
    const target = { ...base, recordStillbornOffspring: true };
    upsertSettingsRow(db, loaded.settings);
    for (const row of loaded.speciesProfiles) upsertSpeciesRow(db, row);
    upsertSpeciesRow(db, target);
    const committed = readSnapshotFromDatabase(db, undefined, { safeParseJson });
    const read = committed.speciesProfiles.find((sp) => sp.id === target.id);
    expect(read?.recordStillbornOffspring).toBe(true);
  });

  it('keeps a breeding palpation result and date through SQLite', () => {
    db = new SQL.Database();
    db.run(PEDIGREE_SQLITE_SCHEMA);
    const loaded = buildFullPredefinedSampleSnapshot() as WorkspaceSnapshot;
    const base = loaded.breedings[0];
    if (!base) throw new Error('sample has no breeding');
    const target = {
      ...base,
      palpationResult: 'Probably not' as const,
      palpationDateIso: '2026-12-15',
    };
    upsertSettingsRow(db, loaded.settings);
    for (const row of loaded.speciesProfiles) upsertSpeciesRow(db, row);
    for (const row of loaded.animals) upsertAnimalRow(db, row);
    upsertBreedingRow(db, target);
    const committed = readSnapshotFromDatabase(db, undefined, { safeParseJson });
    const read = committed.breedings.find((b) => b.id === target.id);
    expect(read?.palpationResult).toBe('Probably not');
    expect(read?.palpationDateIso).toBe('2026-12-15');
  });

  it('stores a new BCS scale tag and leaves an old untagged score as 3', () => {
    db = new SQL.Database();
    db.run(PEDIGREE_SQLITE_SCHEMA);
    const loaded = buildFullPredefinedSampleSnapshot() as WorkspaceSnapshot;
    const animal = loaded.animals[0];
    const baseLog = loaded.careLogs[0];
    if (!animal || !baseLog) throw new Error('sample has no animal or care log');
    const oldLog = {
      ...baseLog,
      id: 'cl-old-bcs',
      species: animal.species,
      animalId: animal.id,
      dateIso: '2026-11-01',
      type: 'Health Score / BCS' as const,
      title: 'Body Condition Score (3)',
      weightGrams: 0,
      bodyConditionScore: 3,
      bodyConditionScale: undefined,
    };
    const newLog = {
      ...oldLog,
      id: 'cl-new-bcs',
      dateIso: '2026-11-02',
      title: 'Body Condition Score (7/9)',
      bodyConditionScore: 7,
      bodyConditionScale: 9 as const,
    };
    upsertSettingsRow(db, loaded.settings);
    for (const row of loaded.speciesProfiles) upsertSpeciesRow(db, row);
    for (const row of loaded.animals) upsertAnimalRow(db, row);
    upsertCareLogRow(db, oldLog);
    upsertCareLogRow(db, newLog);

    const committed = readSnapshotFromDatabase(db, undefined, { safeParseJson });
    const oldRead = committed.careLogs.find((l) => l.id === 'cl-old-bcs');
    const newRead = committed.careLogs.find((l) => l.id === 'cl-new-bcs');
    expect(oldRead?.bodyConditionScore).toBe(3);
    expect(oldRead?.bodyConditionScale).toBeUndefined();
    expect(newRead?.bodyConditionScore).toBe(7);
    expect(newRead?.bodyConditionScale).toBe(9);
  });
});
