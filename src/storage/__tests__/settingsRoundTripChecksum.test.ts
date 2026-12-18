/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Regression for the restore checksum: a settings row written from an older build's settings object
 * must hash the same as the snapshot the adapter reads back, because that is the comparison
 * `restoreOrchestrator` makes. Without it every restore of a backup older than the current settings
 * shape rolled back with "Restore checksum verification failed" (IMP-128).
 */
import initSqlJs, { type Database, type SqlJsStatic } from 'sql.js';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { WorkspaceSettings, WorkspaceSnapshot } from '../../domain/models';
import { computeSnapshotChecksum } from '../../domain/snapshotChecksum';
import {
  createSqliteRowMapperContext,
  mapSettingsRow,
  type SafeParseSqliteJsonFn,
} from '../sqliteRowMappers';
import { readSnapshotFromDatabase } from '../sqliteSnapshotReaders';
import { upsertSettingsRow } from '../sqliteRowWriters';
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

const deps = { safeParseJson };

describe('settings round trip through the restore checksum', () => {
  let SQL: SqlJsStatic;
  let db: Database | null = null;

  beforeAll(async () => {
    SQL = await initSqlJs();
  });

  afterEach(() => {
    db?.close();
    db = null;
  });

  const committedRead = (settings: Record<string, unknown>): WorkspaceSnapshot => {
    db = new SQL.Database();
    db.run(PEDIGREE_SQLITE_SCHEMA);
    upsertSettingsRow(db, settings as unknown as WorkspaceSettings);
    return readSnapshotFromDatabase(db, undefined, deps);
  };

  it('hashes an older settings object like the adapter reads it back', () => {
    const legacy: Record<string, unknown> = {
      ...mapSettingsRow(undefined, createSqliteRowMapperContext(safeParseJson)),
    };
    for (const key of [
      'weatherForecast',
      'calendarSync',
      'calendarImport',
      'currencyCode',
      'customColors',
      'speciesHubBlockOrder',
      'autoOffloadRetiredToOpfs',
      'enableJudgeNotebook',
      'feedTagPurgeWindowDays',
    ]) {
      delete legacy[key];
    }

    const committed = committedRead(legacy);
    const loaded: WorkspaceSnapshot = {
      ...committed,
      settings: legacy as unknown as WorkspaceSettings,
    };
    expect(computeSnapshotChecksum(loaded)).toBe(computeSnapshotChecksum(committed));
  });

  it('persists the All species memo in settings, separate from species pads', () => {
    const committed = committedRead({
      ...mapSettingsRow(undefined, createSqliteRowMapperContext(safeParseJson)),
      allSpeciesMemoText: 'Shared chores across every species',
      allSpeciesMemoUpdatedAt: '2026-12-18T09:00:00.000Z',
    });

    expect(committed.settings.allSpeciesMemoText).toBe('Shared chores across every species');
    expect(committed.settings.allSpeciesMemoUpdatedAt).toBe('2026-12-18T09:00:00.000Z');
    expect(committed.speciesProfiles.every((sp) => !sp.memoText)).toBe(true);
  });

  it('still fails when the restore lands a different settings value', () => {
    const committed = committedRead({
      ...mapSettingsRow(undefined, createSqliteRowMapperContext(safeParseJson)),
      feedTagPurgeWindowDays: 60,
    });
    const loaded: WorkspaceSnapshot = {
      ...committed,
      settings: { ...committed.settings, feedTagPurgeWindowDays: 30 },
    };
    expect(computeSnapshotChecksum(loaded)).not.toBe(computeSnapshotChecksum(committed));
  });
});
