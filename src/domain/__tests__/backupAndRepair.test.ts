/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Grouped backup and repair helpers: BCS old scores in backup JSON, long name restore and data
 * health repair with a missing photo timestamp.
 */

import { describe, expect, it } from 'vitest';
import type { CareLog, WorkspaceSnapshot } from '../models';
import { exportWorkspaceBackupJson, parseWorkspaceBackupJson } from '../syncAndExports';
import { buildCompleteBackupZipArchive, parseBackupArchiveInput } from '../backupArchive';
import { analyzeWorkspaceDataHealth, repairWorkspaceDataHealth } from '../dataHealthCheck';
import { makeAnimal, makeEmptySnapshot, makeSettings } from './testFixtures';

describe('BCS old scores in backup JSON', () => {
  const TS = '2026-12-15T12:00:00.000Z';

  function bcsLog(overrides: Partial<CareLog>): CareLog {
    return {
      id: 'log-bcs',
      species: 'Rabbit',
      animalId: 'a-1',
      dateIso: '2026-11-01',
      type: 'Health Score / BCS',
      title: 'Body Condition Score (3)',
      weightGrams: 0,
      showLegEarned: false,
      bodyConditionScore: 3,
      notes: '',
      createdAt: TS,
      updatedAt: TS,
      ...overrides,
    };
  }

  it('keeps an old untagged 3 without rewriting it and round-trips a new 7 with its 1–9 tag', () => {
    const oldLog = bcsLog({ id: 'log-old', bodyConditionScore: 3 });
    const newLog = bcsLog({
      id: 'log-new',
      bodyConditionScore: 7,
      bodyConditionScale: 9,
      title: 'Body Condition Score (7/9)',
    });
    const snapshot = makeEmptySnapshot({
      animals: [makeAnimal('a-1')],
      careLogs: [oldLog, newLog],
    });

    const exportedRaw = JSON.parse(exportWorkspaceBackupJson(snapshot));
    expect(exportedRaw.careLogs[0]).toMatchObject({ id: 'log-old', bodyConditionScore: 3 });
    expect(exportedRaw.careLogs[0].bodyConditionScale).toBeUndefined();
    expect(exportedRaw.careLogs[1]).toMatchObject({
      id: 'log-new',
      bodyConditionScore: 7,
      bodyConditionScale: 9,
    });

    const restored = parseWorkspaceBackupJson(exportWorkspaceBackupJson(snapshot), makeSettings());
    const restoredOld = restored.careLogs.find((l) => l.id === 'log-old');
    const restoredNew = restored.careLogs.find((l) => l.id === 'log-new');
    expect(restoredOld?.bodyConditionScore).toBe(3);
    expect(restoredOld?.bodyConditionScale).toBeUndefined();
    expect(restoredNew?.bodyConditionScore).toBe(7);
    expect(restoredNew?.bodyConditionScale).toBe(9);
    expect(oldLog.bodyConditionScore).toBe(3);
    expect(oldLog.bodyConditionScale).toBeUndefined();
  });
});

describe('a restore keeps a long animal name', () => {
  /** 193 plain characters plus the trailing emoji a keeper typed: 195 in the app's own count. */
  const LONG_NAME = `${'Copper Creek Ruby Rose '.repeat(10).slice(0, 193)}🌿`;

  function backupOf(name: string): Uint8Array {
    const snapshot = makeEmptySnapshot({
      animals: [makeAnimal('ani-long', { name, tattoo: 'C-9' })],
    });
    return buildCompleteBackupZipArchive(snapshot).bytes;
  }

  it('returns the same 195-character name, trailing emoji included', () => {
    expect(LONG_NAME.length).toBe(195);

    const parsed = parseBackupArchiveInput(
      backupOf(LONG_NAME),
      'import-audit-long-name-backup.zip',
      makeSettings()
    );
    expect(parsed.kind).toBe('full_snapshot');
    if (parsed.kind !== 'full_snapshot') return;

    expect(parsed.snapshot.animals).toHaveLength(1);
    expect(parsed.snapshot.animals[0].name).toBe(LONG_NAME);
  });

  it('says nothing about the name, because nothing was shortened', () => {
    const parsed = parseBackupArchiveInput(
      backupOf(LONG_NAME),
      'import-audit-long-name-backup.zip',
      makeSettings()
    );
    if (parsed.kind !== 'full_snapshot') throw new Error('expected a full snapshot');

    expect(parsed.readWarnings).toEqual([]);
  });
});

describe('repairWorkspaceDataHealth tolerates a photo row with no createdAt', () => {
  const photo = (id: string, isPrimary: boolean) =>
    ({
      id,
      species: 'Rabbit',
      animalId: 'a1',
      isPrimary,
      sortOrder: 0,
      caption: '',
      originalFileName: `${id}.png`,
      mimeType: 'image/png',
      width: 10,
      height: 10,
      originalBytes: 100,
      storedBytes: 90,
      thumbnailDataUrl: '',
      dataUrl: '',
      updatedAt: '2026-01-01T00:00:00.000Z',
    } as never);

  const snapshotWith = (patch: Partial<WorkspaceSnapshot>): WorkspaceSnapshot =>
    ({ ...makeEmptySnapshot({}), ...patch }) as WorkspaceSnapshot;

  it('normalises the Cover Photo instead of throwing on the missing timestamp', () => {
    const snapshot = snapshotWith({
      animals: [makeAnimal('a1', { name: 'Dam', sex: 'Female' })],
      animalPhotos: [photo('p1', true), photo('p2', true)],
    });

    expect(analyzeWorkspaceDataHealth(snapshot).issues.map((i) => i.code)).toContain(
      'PHOTO_PRIMARY_MISMATCH'
    );

    const repair = repairWorkspaceDataHealth(snapshot);
    const photos = repair.nextSnapshot.animalPhotos ?? [];
    expect(photos.filter((p) => p.isPrimary).length).toBe(1);
    expect(photos.map((p) => p.id).sort()).toEqual(['p1', 'p2']);
  });

  it('leaves no auto-repairable issue behind on a snapshot that mixes every repairable kind', () => {
    const base = makeEmptySnapshot({});
    const species = base.speciesProfiles[0];
    const snapshot = snapshotWith({
      speciesProfiles: [species, { ...species, id: `${species.id}-duplicate` }],
      animals: [
        makeAnimal('a1', { name: 'Dam', sex: 'Female' }),
        makeAnimal('a2', { name: 'Kid', damId: 'missing', weightGrams: -5, legsCount: -1 }),
        makeAnimal('a3', { name: 'Cycle A', sireId: 'a4' }),
        makeAnimal('a4', { name: 'Cycle B', sireId: 'a3' }),
      ],
      animalPhotos: [
        photo('p1', true),
        photo('p2', true),
        photo('p3', true),
      ],
      settings: { ...base.settings, defaultSpecies: 'Cow' },
    });

    const before = analyzeWorkspaceDataHealth(snapshot);
    expect(before.autoRepairableCount).toBeGreaterThan(0);

    const after = analyzeWorkspaceDataHealth(repairWorkspaceDataHealth(snapshot).nextSnapshot);
    expect(after.autoRepairableCount).toBe(0);
  });
});
