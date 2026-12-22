/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves that an old phone's legacy v4 backup file still restores. The small
 * checked-in fixture `docs/fixtures/edge-cases/22-legacy-v4-herd.json` goes through the real file
 * reader, the pre-restore inspector and a replace restore, and the test asserts the herd that lands.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The fixture is the Kotlin-demo v4 shape (`version: 4`, no `format`/`_schemaVersion`, `earTag`,
 * `profile.warrenName`, `speciesConfigs`, `Buck`/`Doe`, epoch-milli dates, legacy breeding status),
 * as accepted by `src/domain/workspaceBackupParsing.ts`. Do not regenerate it from this build's
 * exporter: if this test breaks, restore has stopped reading that old shape.
 */
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { installImportedSnapshot } from '../../hooks/workspaceStore/backupImportController';
import { inspectParsedArchiveBeforeRestorePure } from '../archiveInspector';
import { parseBackupArchiveInput } from '../backupArchive';
import type { WorkspaceSnapshot } from '../models';
import { makeEmptySnapshot, makeSettings } from './testFixtures';

const FIXTURE_FILE = '22-legacy-v4-herd.json';
const FIXTURE_PATH = path.join(process.cwd(), 'docs/fixtures/edge-cases', FIXTURE_FILE);
const TINY_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

describe('a legacy v4 backup file from an older build', () => {
  it('restores its animals, photo, breeding and task through the file reader and replace restore', async () => {
    const bytes = new Uint8Array(fs.readFileSync(FIXTURE_PATH));
    const parsed = parseBackupArchiveInput(bytes, FIXTURE_FILE, makeSettings());

    expect(parsed.kind).toBe('full_snapshot');
    if (parsed.kind !== 'full_snapshot') return;
    expect(parsed.sourceFormat).toBe('json');
    expect(parsed.declaredSchemaVersion).toBe(4);
    expect(parsed.readWarnings ?? []).toContain(
      'This backup was made before the app could check that a backup is complete, so it cannot tell whether this file was cut short. Check what it brings back before you rely on it.'
    );

    const inspection = inspectParsedArchiveBeforeRestorePure(parsed, null);
    expect(inspection.fileWarnings).toContain(
      'This backup was made before the app could check that a backup is complete, so it cannot tell whether this file was cut short. Check what it brings back before you rely on it.'
    );
    expect(inspection.schemaVersion).toBe(4);
    expect(inspection.workspaceName).toBe('Edge Legacy Rabbitry');
    expect(inspection.animalCount).toBe(3);
    expect(inspection.breedingCount).toBe(1);
    expect(inspection.taskCount).toBe(1);
    expect(inspection.photoCount).toBe(1);

    let landed: WorkspaceSnapshot | null = null;
    const local = makeEmptySnapshot({ animals: [] });
    await installImportedSnapshot(
      {
        snapshotRef: { current: local },
        saveSafetyRollingBackup: async () => undefined,
        clearPhotoCache: () => {},
        replaceSnapshot: async (next: WorkspaceSnapshot) => {
          landed = next;
        },
        clearLocalSyncAndBackupReminderState: async () => undefined,
        clearWipedRecoveryContext: () => {},
        reloadFromAdapter: async () => undefined,
        setImportConflictAlert: () => {},
        logDiagnosticEvent: () => {},
      },
      { mode: 'replace', incoming: parsed.snapshot, safetyNote: 'test legacy v4 restore' }
    );

    expect(landed).not.toBeNull();
    const snapshot = landed as unknown as WorkspaceSnapshot;
    expect(snapshot.settings.workspaceName).toBe('Edge Legacy Rabbitry');
    expect(snapshot.settings.breederName).toBe('Edge Legacy');
    expect(snapshot.settings.preferredUnit).toBe('lbs_oz');
    expect(snapshot.settings.defaultSpecies).toBe('Rabbit');
    expect(snapshot.speciesProfiles.map((p) => p.name)).toContain('Rabbit');

    expect(snapshot.animals.map((a) => a.id).sort()).toEqual([
      'legacy-buck',
      'legacy-doe',
      'legacy-kit',
    ]);
    const buck = snapshot.animals.find((a) => a.id === 'legacy-buck');
    expect(buck).toMatchObject({
      name: 'Alder',
      tattoo: 'LH-101',
      species: 'Rabbit',
      breed: 'New Zealand Red',
      variety: 'Red',
      sex: 'Male',
      status: 'Active',
      birthDateIso: '2024-03-15',
      weightGrams: 4300,
      registrationNumber: 'ARBA-24-0111',
    });
    const doe = snapshot.animals.find((a) => a.id === 'legacy-doe');
    expect(doe).toMatchObject({
      name: 'Birch',
      tattoo: 'LH-102',
      species: 'Rabbit',
      breed: 'New Zealand Red',
      variety: 'Red',
      sex: 'Female',
      status: 'Active',
      birthDateIso: '2024-04-20',
      weightGrams: 3900,
      registrationNumber: 'ARBA-24-0112',
    });
    const kit = snapshot.animals.find((a) => a.id === 'legacy-kit');
    expect(kit).toMatchObject({
      name: 'Cedar',
      tattoo: 'LH-103',
      species: 'Rabbit',
      breed: 'New Zealand Red',
      variety: 'Red',
      sex: 'Female',
      status: 'Active',
      birthDateIso: '2024-12-20',
      weightGrams: 2100,
      registrationNumber: 'ARBA-24-0120',
      sireId: 'legacy-buck',
      damId: 'legacy-doe',
    });

    expect(snapshot.animalPhotos).toHaveLength(1);
    expect(snapshot.animalPhotos[0]).toMatchObject({
      id: 'legacy-photo-1',
      species: 'Rabbit',
      animalId: 'legacy-doe',
      isPrimary: true,
      caption: 'Placeholder photo',
      originalFileName: 'placeholder.png',
      mimeType: 'image/png',
      width: 1,
      height: 1,
      dataUrl: TINY_PNG,
      thumbnailDataUrl: TINY_PNG,
    });

    expect(snapshot.breedings).toHaveLength(1);
    expect(snapshot.breedings[0]).toMatchObject({
      id: 'legacy-breeding-1',
      species: 'Rabbit',
      sireId: 'legacy-buck',
      damId: 'legacy-doe',
      sireName: 'Alder',
      damName: 'Birch',
      bredDateIso: '2025-01-29',
      expectedDueDateIso: '2025-03-01',
      status: 'Palpated Positive',
      notes: 'Legacy fixture pairing.',
    });

    expect(snapshot.tasks).toHaveLength(1);
    expect(snapshot.tasks[0]).toMatchObject({
      id: 'legacy-task-1',
      species: 'Rabbit',
      title: 'Check water bottles',
      category: 'Care',
      priority: 'Normal',
      dueDateIso: '2025-02-15',
      linkedAnimalId: 'legacy-doe',
      linkedBreedingId: 'legacy-breeding-1',
      completed: false,
    });

    expect(snapshot.animals.every((a) => a.registrationNumber.startsWith('ARBA-'))).toBe(true);
  });
});
