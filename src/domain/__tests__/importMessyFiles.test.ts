/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The files a keeper really brings — one wrong field, a duplicate id, a herd
 * of 600, accented names, a species the barn does not use — run through the real reader, so the
 * sentences the app shows and the counts it reports are pinned to those files.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `docs/fixtures/edge-cases/12..20` are the files; nothing here invents a second copy of them. Each
 * case asserts what the reader does with the mess, not what a fixture builder thinks it should do.
 * The unreadable-field cases must leave a sentence in `importWarnings`, because a value that is
 * silently reset is a value the keeper cannot find again.
 */
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { installImportedSnapshot } from '../../hooks/workspaceStore/backupImportController';
import type { WorkspaceSnapshot } from '../models';
import { analyzeWorkspaceDataHealth } from '../dataHealthCheck';
import {
  describeSkippedImportedAnimals,
  partitionIdentifiableImportedAnimals,
} from '../importedAnimalCompleteness';
import { parseWorkspaceBackupJsonWithStamp } from '../syncAndExports';
import { makeAnimal, makeEmptySnapshot, makeSettings } from './testFixtures';

const fixtureDir = path.join(process.cwd(), 'docs/fixtures/edge-cases');
const readFixture = (name: string): string => fs.readFileSync(path.join(fixtureDir, name), 'utf8');
const parseFixture = (name: string) =>
  parseWorkspaceBackupJsonWithStamp(readFixture(name), makeSettings());

describe('a keeper file with one wrong thing', () => {
  it('keeps the last copy of an id that appears twice and says how many it collapsed', () => {
    const { snapshot, importWarnings } = parseFixture('17-same-id-twice.json');

    expect(snapshot.animals).toHaveLength(1);
    expect(snapshot.animals[0].id).toBe('twice-1');
    expect(snapshot.animals[0].name).toBe('Edge Twin B');
    expect(importWarnings.join(' ')).toContain('1 record id(s) appeared more than once');
  });

  it('blanks a 0000-00-00 birth date instead of storing a date that never existed', () => {
    const { snapshot, importWarnings } = parseFixture('14-zero-date.json');
    const animal = snapshot.animals.find((a) => a.id === 'zero-date');

    expect(animal?.birthDateIso).toBe('');
    expect(importWarnings.join(' ')).toContain('birth date(s) could not be read');
  });

  it('sets an unreadable weight to 0 and says so', () => {
    const { snapshot, importWarnings } = parseFixture('13-text-where-number.json');
    const animal = snapshot.animals.find((a) => a.id === 'text-weight');

    expect(animal?.weightGrams).toBe(0);
    expect(importWarnings.join(' ')).toContain('weight value(s) were not numbers');
  });

  it('leaves a record that names no animal empty, so the gate can skip it with a sentence', () => {
    const { snapshot } = parseFixture('12-missing-required-field.json');
    const nameless = snapshot.animals.find((a) => a.id === 'noname-1');

    expect(nameless?.name).toBe('');
    expect(nameless?.tattoo).toBe('');
    const { kept, skipped } = partitionIdentifiableImportedAnimals(snapshot.animals);
    expect(kept.map((a) => a.id)).toEqual(['doe-good']);
    expect(skipped.map((a) => a.id)).toEqual(['noname-1']);
    expect(describeSkippedImportedAnimals(skipped.length)).toContain('needs a name or a tattoo');
  });

  it('dates a row that carries no stamp by its own file, never by the moment of import', () => {
    const fileStamp = '2020-01-01T00:00:00.000Z';
    const json = JSON.stringify({
      format: 'pedigree-backup',
      _schemaVersion: 6,
      exportedAtIsoUtc: fileStamp,
      animals: [{ id: 'old-1', name: 'Old Row', species: 'Rabbit', birthDateIso: '2019-05-01' }],
    });

    const { snapshot } = parseWorkspaceBackupJsonWithStamp(json, makeSettings());

    expect(snapshot.animals[0].updatedAt).toBe(fileStamp);
    expect(snapshot.animals[0].createdAt).toBe(fileStamp);
  });
});

describe('a file from another direction', () => {
  it('lands all 600 animals of a big herd with their 20 dam links intact', () => {
    const { snapshot } = parseFixture('20-big-herd.json');
    const ids = new Set(snapshot.animals.map((a) => a.id));
    const linked = snapshot.animals.filter((a) => a.damId && ids.has(a.damId));

    expect(snapshot.animals).toHaveLength(600);
    expect(linked).toHaveLength(20);
  });

  it('keeps accented names byte for byte', () => {
    const { snapshot } = parseFixture('19-accented-names.json');
    const names = snapshot.animals.map((a) => a.name);

    expect(names).toContain('José "Peña" Núñez');
    expect(names).toContain('Zoë Østergaard');
    expect(snapshot.animals.some((a) => a.breed === 'Nouvelle-Zélande Élite')).toBe(true);
  });

  it('lands a species the barn does not use and reports it as an unconfigured hub', () => {
    const { snapshot } = parseFixture('18-unknown-species-and-breed.json');
    const goat = snapshot.animals.find((a) => a.species === 'Goat');

    expect(goat?.name).toBeTruthy();
    const report = analyzeWorkspaceDataHealth(snapshot);
    expect(report.issues.some((issue) => issue.code === 'ORPHANED_SPECIES')).toBe(true);
  });

  it('creates the missing species hub on import, so the record is not invisible', async () => {
    const local = makeEmptySnapshot({ animals: [] });
    let landed: WorkspaceSnapshot | null = null;
    const ports = {
      snapshotRef: { current: local },
      saveSafetyRollingBackup: async () => undefined,
      clearPhotoCache: () => {},
      replaceSnapshot: async (next: WorkspaceSnapshot) => { landed = next; },
      clearLocalSyncAndBackupReminderState: async () => undefined,
      clearWipedRecoveryContext: () => {},
      reloadFromAdapter: async () => undefined,
      setImportConflictAlert: () => {},
      logDiagnosticEvent: () => {},
    };
    const incoming = parseFixture('18-unknown-species-and-breed.json').snapshot;

    await installImportedSnapshot(ports, { mode: 'replace', incoming, safetyNote: 'test' });

    const installed = landed as unknown as WorkspaceSnapshot;
    expect(installed.speciesProfiles.map((p) => p.name)).toContain('Goat');
    expect(
      analyzeWorkspaceDataHealth(installed).issues.some(
        (issue) => issue.code === 'ORPHANED_SPECIES'
      )
    ).toBe(false);
  });

  it('gives an imported breed the spelling the barn already uses on merge', async () => {
    const local = makeEmptySnapshot({
      animals: [{ ...makeAnimal('local-1'), name: 'Local Doe', breed: 'New Zealand Red' }],
    });
    let landed: WorkspaceSnapshot | null = null;
    const ports = {
      snapshotRef: { current: local },
      saveSafetyRollingBackup: async () => undefined,
      clearPhotoCache: () => {},
      replaceSnapshot: async (next: WorkspaceSnapshot) => { landed = next; },
      clearLocalSyncAndBackupReminderState: async () => undefined,
      clearWipedRecoveryContext: () => {},
      reloadFromAdapter: async () => undefined,
      setImportConflictAlert: () => {},
      logDiagnosticEvent: () => {},
    };
    const incoming = parseFixture('18-unknown-species-and-breed.json').snapshot;
    const rabbitWithOddSpelling = {
      ...incoming.animals[0],
      id: 'odd-breed-1',
      name: 'Odd Breed Doe',
      species: 'Rabbit',
      breed: 'new zealand RED',
    };

    await installImportedSnapshot(ports, {
      mode: 'merge',
      incoming: { ...incoming, animals: [rabbitWithOddSpelling] },
      safetyNote: 'test',
    });

    const merged = (landed as unknown as WorkspaceSnapshot).animals.find((a) => a.id === 'odd-breed-1');
    expect(merged?.breed).toBe('New Zealand Red');
  });

  it('stores a breed spelled in another case exactly as the file spells it', () => {
    const { snapshot } = parseFixture('18-unknown-species-and-breed.json');
    const goat = snapshot.animals.find((a) => a.species === 'Goat');

    // Pinned as it is today: two spellings of one breed become two breeds. The work order asks for
    // a canonical spelling on import; this line is what makes that change visible when it lands.
    expect(goat?.breed).toBe('new zealand RED');
  });
});

describe('a file whose dates contradict each other', () => {
  it('reports a kit born before its own dam', () => {
    const { snapshot } = parseFixture('16-dam-younger-than-litter.json');
    const report = analyzeWorkspaceDataHealth(snapshot);
    const issue = report.issues.find((entry) => entry.code === 'PARENT_BORN_AFTER_CHILD');

    expect(issue?.count).toBe(1);
    expect(issue?.autoRepairable).toBe(false);
  });

  it('reports a weigh-in dated before the animal was born', () => {
    const { snapshot } = parseFixture('15-weigh-in-before-birth.json');
    const report = analyzeWorkspaceDataHealth(snapshot);

    expect(report.issues.some((issue) => issue.code === 'CARE_LOG_BEFORE_BIRTH')).toBe(true);
  });
});
