/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Defect `DD-RESTORE-1` in
 * `docs/agent/state/DATA_DICTIONARY_2026-12-16.md`. A JSON backup carries every stored field,
 * but the restore reader rebuilt settings, species profiles and tasks from hand-written lists and
 * dropped 7 stored fields (13 dictionary rows). Each check here exports a real workspace backup
 * with a value in one dropped field, restores it through the same reader the app uses, and names
 * the field that came back missing. The ARBA registration number and Grand Champion number are
 * recovery keys and are checked here too, so they stay carried through restore.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The round trip is `exportWorkspaceBackupJson` -> `parseWorkspaceBackupJson`, with empty fallback
 * settings so a value can only come from the file, not from the workspace being replaced. The
 * three backup bookkeeping fields are parsed back here as the dictionary's note says; the restore
 * paths then deliberately clear or replace them in `stripRestoredBackupBookkeeping`.
 */
import { describe, expect, it } from 'vitest';
import {
  buildEmptyShellSnapshot,
  type SpeciesProfile,
  type WorkspaceSnapshot,
  type WorkspaceTask,
} from '../models';
import { exportWorkspaceBackupJson, parseWorkspaceBackupJson } from '../syncAndExports';
import type { LastBackupMeta } from '../backupStatus';
import { makeAnimal, makeEmptySnapshot } from './testFixtures';
import { writeFileSync, readFileSync, unlinkSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const TS = '2026-12-16T12:00:00.000Z';

const BACKUP_META = {
  exportedAtIso: '2026-12-01T10:00:00.000Z',
  format: 'json' as const,
  fileName: 'backup-2026-12-01.json',
};
const RESTORE_META = {
  restoredAtIso: '2026-12-02T11:00:00.000Z',
  fileName: 'restore-2026-12-02.json',
  format: 'zip' as const,
};
const BACKUP_FINGERPRINT = 'content-fp-dd-restore-1';

function fixtureSnapshot(): {
  snapshot: WorkspaceSnapshot;
  speciesId: string;
  taskId: string;
} {
  const base = buildEmptyShellSnapshot();
  const species = base.speciesProfiles[0];
  if (!species) throw new Error('the empty shell snapshot has no species profile');
  const task: WorkspaceTask = {
    id: 'task-dd-restore-1',
    species: species.name,
    title: 'Check nest box',
    category: 'Care',
    priority: 'Normal',
    startDateIso: '2026-12-20',
    dueDateIso: '2026-12-24',
    linkedAnimalId: '',
    linkedAnimalName: '',
    linkedBreedingId: '',
    completed: false,
    createdAt: TS,
    updatedAt: TS,
  };
  const snapshot: WorkspaceSnapshot = {
    ...base,
    settings: {
      ...base.settings,
      showShowBreederTerms: false,
      lastBackupMeta: BACKUP_META,
      lastRestoreMeta: RESTORE_META,
      backupReminderSnoozedUntilMs: 1_790_000_000_000,
    },
    speciesProfiles: [
      {
        ...species,
        juniorAgeMonths: 9,
        earNumberUniqueness: 'Variety',
      },
    ],
    tasks: [task],
  };
  return { snapshot, speciesId: species.id, taskId: task.id };
}

function restore(snapshot: WorkspaceSnapshot): WorkspaceSnapshot {
  const json = exportWorkspaceBackupJson(snapshot);
  return parseWorkspaceBackupJson(json, buildEmptyShellSnapshot().settings);
}

describe('DD-RESTORE-1 — restore keeps every stored field', () => {
  it('DD-RESTORE-1 restore keeps WorkspaceSettings.showShowBreederTerms', () => {
    const { snapshot } = fixtureSnapshot();
    expect(restore(snapshot).settings.showShowBreederTerms).toBe(false);
  });

  it('DD-RESTORE-1 restore keeps WorkspaceSettings.lastBackupMeta', () => {
    const { snapshot } = fixtureSnapshot();
    expect(restore(snapshot).settings.lastBackupMeta).toEqual(BACKUP_META);
  });

  it('DD-RESTORE-1 restore keeps WorkspaceSettings.lastBackupMeta.contentFingerprint', () => {
    const { snapshot } = fixtureSnapshot();
    const metaWithFingerprint: LastBackupMeta = {
      ...BACKUP_META,
      contentFingerprint: BACKUP_FINGERPRINT,
    };
    const withFingerprint: WorkspaceSnapshot = {
      ...snapshot,
      settings: {
        ...snapshot.settings,
        lastBackupMeta: metaWithFingerprint,
      },
    };
    expect(restore(withFingerprint).settings.lastBackupMeta).toEqual(metaWithFingerprint);
  });

  it('DD-RESTORE-1 restore keeps WorkspaceSettings.lastRestoreMeta', () => {
    const { snapshot } = fixtureSnapshot();
    expect(restore(snapshot).settings.lastRestoreMeta).toEqual(RESTORE_META);
  });

  it('DD-RESTORE-1 restore keeps WorkspaceSettings.backupReminderSnoozedUntilMs', () => {
    const { snapshot } = fixtureSnapshot();
    expect(restore(snapshot).settings.backupReminderSnoozedUntilMs).toBe(1_790_000_000_000);
  });

  it('DD-RESTORE-1 restore keeps SpeciesProfile.juniorAgeMonths', () => {
    const { snapshot, speciesId } = fixtureSnapshot();
    const back = restore(snapshot).speciesProfiles.find((sp) => sp.id === speciesId);
    expect(back?.juniorAgeMonths).toBe(9);
  });

  it('DD-RESTORE-1 restore keeps SpeciesProfile.earNumberUniqueness', () => {
    const { snapshot, speciesId } = fixtureSnapshot();
    const back = restore(snapshot).speciesProfiles.find((sp) => sp.id === speciesId);
    expect(back?.earNumberUniqueness).toBe('Variety');
  });

  it('DD-RESTORE-1 restore keeps WorkspaceTask.startDateIso', () => {
    const { snapshot, taskId } = fixtureSnapshot();
    const back = restore(snapshot).tasks.find((task) => task.id === taskId);
    expect(back?.startDateIso).toBe('2026-12-20');
  });

  it('DD-RESTORE-1 restore keeps ARBA registration number and Grand Champion number', () => {
    const base = fixtureSnapshot();
    const animal = makeAnimal('dd-restore-arba', {
      name: 'Recovery Doe',
      registrationNumber: 'ARBA-7654321',
      grandChampionNumber: 'GC-NZR-201',
    });
    const back = restore({ ...base.snapshot, animals: [animal] }).animals.find(
      (candidate) => candidate.id === animal.id
    );
    expect(back?.registrationNumber).toBe('ARBA-7654321');
    expect(back?.grandChampionNumber).toBe('GC-NZR-201');
  });

  it('D1 round-trips a small test-data set through a temp file', () => {
    const snapshot = makeEmptySnapshot();
    snapshot.animals = [makeAnimal('d1-roundtrip', { name: 'D1 Round Trip' })];
    const filePath = path.join(os.tmpdir(), `d1-roundtrip-${process.pid}.json`);
    try {
      const json = exportWorkspaceBackupJson(snapshot);
      writeFileSync(filePath, json, 'utf8');
      const readBack = readFileSync(filePath, 'utf8');
      const restored = parseWorkspaceBackupJson(readBack, buildEmptyShellSnapshot().settings);
      expect(restored.animals).toHaveLength(1);
      expect(restored.animals[0]?.id).toBe('d1-roundtrip');
      expect(restored.animals[0]?.name).toBe('D1 Round Trip');
    } finally {
      try {
        unlinkSync(filePath);
      } catch {
        // already gone
      }
    }
  });
});
