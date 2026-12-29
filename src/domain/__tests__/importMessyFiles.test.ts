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
 * The unreadable-field cases must leave a sentence in `readWarnings`, because a value that is
 * silently reset is a value the keeper cannot find again.
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { installImportedSnapshot } from '../../hooks/workspaceStore/backupImportController';
import type { BreedingRecord, WorkspaceSnapshot } from '../models';
import { analyzeWorkspaceDataHealth } from '../dataHealthCheck';
import {
  describeSkippedImportedAnimals,
  partitionIdentifiableImportedAnimals,
} from '../importedAnimalCompleteness';
import { parseBackupArchiveInput } from '../backupArchive';
import { inspectParsedArchiveBeforeRestorePure } from '../archiveInspector';
import { exportWorkspaceBackupJson, parseWorkspaceBackupJsonWithStamp } from '../syncAndExports';
import { UniversalPedigreeImporter } from '../importers/universalPedigreeImporter';
import { detectSpeciesFromText } from '../importers/pedigreeImportEngine';
import { makeAnimal, makeEmptySnapshot, makeSettings } from './testFixtures';

const fixtureDir = path.join(process.cwd(), 'docs/fixtures/edge-cases');
const readFixture = (name: string): string => fs.readFileSync(path.join(fixtureDir, name), 'utf8');
const parseFixture = (name: string) =>
  parseWorkspaceBackupJsonWithStamp(readFixture(name), makeSettings());

describe('a keeper file with one wrong thing', () => {
  it('keeps the last copy of an id that appears twice and says how many it collapsed', () => {
    const { snapshot, readWarnings } = parseFixture('17-same-id-twice.json');

    expect(snapshot.animals).toHaveLength(1);
    expect(snapshot.animals[0].id).toBe('twice-1');
    expect(snapshot.animals[0].name).toBe('Edge Twin B');
    expect(readWarnings.join(' ')).toContain('1 record id(s) appeared more than once');
  });

  it('keeps the last copy of repeated ids in every collection and names each one', () => {
    const json = JSON.stringify({
      format: 'pedigree-backup',
      _schemaVersion: 6,
      exportedAtIsoUtc: '2026-12-12T05:09:47.535Z',
      animals: [{ id: 'a1', name: 'Doe', species: 'Rabbit' }],
      tasks: [
        { id: 'dup', title: 'First task' },
        { id: 'dup', title: 'Second task' },
      ],
      careLogs: [
        { id: 'dup', animalId: 'a1', dateIso: '2026-01-01', type: 'Weight Check', title: 'First log' },
        { id: 'dup', animalId: 'a1', dateIso: '2026-01-01', type: 'Weight Check', title: 'Second log' },
      ],
      breedings: [
        { id: 'dup', species: 'Rabbit', bredDateIso: '2026-01-01', notes: 'First breeding' },
        { id: 'dup', species: 'Rabbit', bredDateIso: '2026-01-01', notes: 'Second breeding' },
      ],
    });
    const { snapshot, readWarnings } = parseWorkspaceBackupJsonWithStamp(json, makeSettings());
    const warning = readWarnings.join(' ');

    expect(snapshot.tasks).toHaveLength(1);
    expect(snapshot.tasks[0]?.title).toBe('Second task');
    expect(snapshot.careLogs).toHaveLength(1);
    expect(snapshot.careLogs[0]?.title).toBe('Second log');
    expect(snapshot.breedings).toHaveLength(1);
    expect(snapshot.breedings[0]?.notes).toBe('Second breeding');
    expect(warning).toContain('1 record id(s) appeared more than once');
    expect(warning).toContain('tasks');
    expect(warning).toContain('careLogs');
    expect(warning).toContain('breedings');
  });

  it('blanks a 0000-00-00 birth date instead of storing a date that never existed', () => {
    const { snapshot, readWarnings } = parseFixture('14-zero-date.json');
    const animal = snapshot.animals.find((a) => a.id === 'zero-date');

    expect(animal?.birthDateIso).toBe('');
    expect(readWarnings.join(' ')).toContain('birth date(s) could not be read');
  });

  it('sets an unreadable weight to 0 and says so', () => {
    const { snapshot, readWarnings } = parseFixture('13-text-where-number.json');
    const animal = snapshot.animals.find((a) => a.id === 'text-weight');

    expect(animal?.weightGrams).toBe(0);
    expect(readWarnings.join(' ')).toContain('weight(s) were not numbers');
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

  it('cleans bad parent links on restore and reports the count with the same warnings as CSV import', () => {
    const json = JSON.stringify({
      format: 'pedigree-backup',
      _schemaVersion: 6,
      exportedAtIsoUtc: '2026-12-12T05:09:47.535Z',
      animals: [
        { id: 'self', name: 'Self Link', species: 'Rabbit', sex: 'Female', sireId: 'self' },
        {
          id: 'same',
          name: 'Same Parent',
          species: 'Rabbit',
          sex: 'Female',
          sireId: 'parent',
          damId: 'parent',
        },
        { id: 'parent', name: 'Parent', species: 'Rabbit', sex: 'Male' },
        { id: 'cyc-a', name: 'Cycle A', species: 'Rabbit', sex: 'Female', sireId: 'cyc-b' },
        { id: 'cyc-b', name: 'Cycle B', species: 'Rabbit', sex: 'Male', sireId: 'cyc-a' },
      ],
    });

    const { snapshot, readWarnings } = parseWorkspaceBackupJsonWithStamp(json, makeSettings());
    const byId = new Map(snapshot.animals.map((a) => [a.id, a]));
    const warning = readWarnings.join(' ');

    expect(byId.get('self')?.sireId).toBe('');
    expect(byId.get('same')?.damId).toBe('');
    expect(byId.get('same')?.sireId).toBe('parent');
    expect(byId.get('cyc-a')?.sireId).not.toBe('cyc-b');
    expect(warning).toContain('3 bad parent link(s) cleared from this backup.');
    expect(warning).toContain('names itself as a parent');
    expect(warning).toContain('same animal as sire and dam');
    expect(warning).toContain('pedigree cycle');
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

describe('restored task, breeding and care-log dates', () => {
  it('blanks impossible dates and reports one restore warning', () => {
    const json = JSON.stringify({
      format: 'pedigree-backup',
      _schemaVersion: 6,
      exportedAtIsoUtc: '2026-06-01T00:00:00.000Z',
      animals: [],
      breedings: [
        { id: 'b-bad', species: 'Rabbit', status: 'Bred', expectedDueDateIso: '2026-02-29' },
        { id: 'b-good', species: 'Rabbit', status: 'Bred', expectedDueDateIso: '2026-03-01' },
      ],
      tasks: [
        { id: 't-bad', species: 'Rabbit', title: 'Bad due', category: 'Care', priority: 'Normal', dueDateIso: '2026-02-29' },
        { id: 't-good', species: 'Rabbit', title: 'Good due', category: 'Care', priority: 'Normal', dueDateIso: '2026-03-01' },
      ],
      careLogs: [
        { id: 'l-bad', species: 'Rabbit', animalId: '', dateIso: '2026-02-29', type: 'Weight Check' },
        { id: 'l-good', species: 'Rabbit', animalId: '', dateIso: '2026-03-01', type: 'Weight Check' },
      ],
    });

    const { snapshot, readWarnings } = parseWorkspaceBackupJsonWithStamp(json, makeSettings());

    expect(snapshot.breedings.find((b) => b.id === 'b-bad')?.expectedDueDateIso).toBe('');
    expect(snapshot.breedings.find((b) => b.id === 'b-good')?.expectedDueDateIso).toBe('2026-03-01');
    expect(snapshot.tasks.find((t) => t.id === 't-bad')?.dueDateIso).toBe('');
    expect(snapshot.tasks.find((t) => t.id === 't-good')?.dueDateIso).toBe('2026-03-01');
    expect(snapshot.careLogs.find((l) => l.id === 'l-bad')?.dateIso).toBe('');
    expect(snapshot.careLogs.find((l) => l.id === 'l-good')?.dateIso).toBe('2026-03-01');
    expect(readWarnings.join(' ')).toContain(
      '3 invalid date(s).'
    );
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

  it('PRE-BIRTH-DATE-RESTORE-1 names the weigh-in and birth dates in readWarnings and keeps the log', () => {
    const { snapshot, readWarnings } = parseFixture('15-weigh-in-before-birth.json');

    expect(snapshot.careLogs.map((log) => log.dateIso)).toEqual(['2026-05-01']);
    const joined = readWarnings.join(' ');
    expect(joined).toContain('2026-05-01');
    expect(joined).toContain('2026-06-01');
    expect(joined).toMatch(/before/i);
  });

  it('PRE-BIRTH-DATE-RESTORE-1 names a kindling and a child birth before the dam birth in readWarnings and keeps them', () => {
    const dam = makeAnimal('dam-1', {
      name: 'Doe',
      sex: 'Female',
      tattoo: 'DOSE-1',
      birthDateIso: '2026-06-01',
    });
    const kit = makeAnimal('kit-1', {
      name: 'Early Kit',
      sex: 'Male',
      tattoo: 'KIT-1',
      birthDateIso: '2026-05-01',
      damId: 'dam-1',
    });
    const record = {
      id: 'b1',
      species: 'Rabbit',
      sireId: 'sire-1',
      damId: 'dam-1',
      sireName: 'Buck',
      damName: 'Doe',
      bredDateIso: '2026-04-01',
      expectedDueDateIso: '2026-05-02',
      actualBirthDateIso: '2026-05-01',
      status: 'Born',
      notes: '',
      liveCount: 1,
      stillbornCount: 0,
      fosteredCount: 0,
      weanedCount: 0,
      offspringCreated: false,
      _rev: 1,
      createdAt: '2026-05-01T00:00:00.000Z',
      updatedAt: '2026-05-01T00:00:00.000Z',
    } as unknown as BreedingRecord;
    const source = makeEmptySnapshot({ animals: [dam, kit], breedings: [record] });

    const { snapshot, readWarnings } = parseWorkspaceBackupJsonWithStamp(
      exportWorkspaceBackupJson(source),
      makeSettings()
    );

    expect(snapshot.breedings[0].actualBirthDateIso).toBe('2026-05-01');
    expect(snapshot.animals.find((animal) => animal.id === 'kit-1')?.birthDateIso).toBe(
      '2026-05-01'
    );
    const joined = readWarnings.join(' ');
    expect(joined).toMatch(/kindl/i);
    expect(joined).toMatch(/2026-05-01.*2026-06-01/);
    expect(joined).toMatch(/Early Kit[\s\S]*2026-05-01[\s\S]*2026-06-01/);
  });
});

describe('a merge over a barn that is already newer', () => {
  const mergeInto = async (local: WorkspaceSnapshot, incoming: WorkspaceSnapshot) => {
    let landed: WorkspaceSnapshot | null = null;
    const result = await installImportedSnapshot(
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
      { mode: 'merge', incoming, safetyNote: 'test' }
    );
    return { result, landed: landed as WorkspaceSnapshot | null };
  };

  it('says how many rows it kept because the barn copy was newer', async () => {
    const local = {
      ...makeEmptySnapshot(),
      animals: [makeAnimal('a1', { name: 'Newer', updatedAt: '2026-05-02T00:00:00.000Z' })],
    };
    const incoming = {
      ...makeEmptySnapshot(),
      animals: [makeAnimal('a1', { name: 'Older', updatedAt: '2026-05-01T00:00:00.000Z' })],
    };

    const { result, landed } = await mergeInto(local, incoming);

    expect(result?.merged?.animalsKeptNewer).toBe(1);
    expect(result?.mergeSuffix).toBe(', 1 kept the copy already here');
    expect(landed?.animals[0].name).toBe('Newer');
  });

  it('does not call a same-age copy newer when the barn copy won', async () => {
    const stamp = '2026-05-01T00:00:00.000Z';
    const local = {
      ...makeEmptySnapshot(),
      animals: [makeAnimal('a1', { name: 'Here', updatedAt: stamp })],
    };
    const incoming = {
      ...makeEmptySnapshot(),
      animals: [makeAnimal('a1', { name: 'From the file', updatedAt: stamp })],
    };

    const { result, landed } = await mergeInto(local, incoming);

    expect(result?.merged?.animalsKeptNewer).toBe(1);
    expect(result?.mergeSuffix).toBe(', 1 kept the copy already here');
    expect(result?.mergeSuffix).not.toContain('newer');
    expect(landed?.animals[0].name).toBe('Here');
  });

  it('folds an incoming breed spelling into the barn one, and counts spellings, not animals', async () => {
    const local = {
      ...makeEmptySnapshot(),
      animals: [makeAnimal('a1', { breed: 'New Zealand Red' })],
    };
    const incoming = {
      ...makeEmptySnapshot(),
      // Two animals carry the one wrong spelling: the toast names one spelling, so it says 1.
      animals: [
        makeAnimal('a2', { breed: 'new zealand RED' }),
        makeAnimal('a3', { breed: 'new zealand RED' }),
      ],
    };

    const { result, landed } = await mergeInto(local, incoming);

    expect(landed?.animals.find((a) => a.id === 'a2')?.breed).toBe('New Zealand Red');
    expect(landed?.animals.find((a) => a.id === 'a3')?.breed).toBe('New Zealand Red');
    expect(result?.merged?.breedsFolded).toBe(1);
    expect(result?.mergeSuffix).toBe(', 1 breed spelling folded');
  });
});

describe('a messy sample file whose name hides a species word (MESSY-2)', () => {
  const messyDir = path.join(process.cwd(), 'docs/fixtures/import-samples/messy-2026-12-16');
  const duplicateTagsCsv = fs.readFileSync(path.join(messyDir, 'duplicate-tags.csv'));

  it('MESSY-2 a filename containing cat does not set the species', () => {
    const preview = UniversalPedigreeImporter.parse(
      [{ fileName: 'duplicate-tags.csv', bytes: new Uint8Array(duplicateTagsCsv) }],
      makeEmptySnapshot(),
      { fallbackSpeciesName: 'Rabbit' }
    );

    expect(preview.animals).toHaveLength(2);
    expect(preview.animals.map((animal) => animal.name)).toEqual(['Dup One', 'Dup Two']);
    expect(preview.animals.map((animal) => animal.tattoo)).toEqual(['DUP-7', 'DUP-7']);
    expect(preview.animals.map((animal) => animal.species)).toEqual(['Rabbit', 'Rabbit']);
    expect(preview.animals.map((animal) => animal.breed)).toEqual([
      'New Zealand Red',
      'New Zealand Red',
    ]);
    expect(preview.animals.map((animal) => animal.sex)).toEqual(['Female', 'Male']);
    expect(preview.speciesDetected).toEqual(['Rabbit']);
    expect(preview.newSpeciesProfiles).toEqual([]);
    expect(preview.warnings).toContain(
      'Two animals have the ear tag DUP-7, so both were kept — check which one you meant.'
    );
    expect(detectSpeciesFromText('', 'duplicate-tags.csv', 'Rabbit')).toBe('Rabbit');
  });
});

describe('a messy sample file with two untagged animals of one name (MESSY-1)', () => {
  const messyDir = path.join(process.cwd(), 'docs/fixtures/import-samples/messy-2026-12-16');
  const sameNameCsv = fs.readFileSync(path.join(messyDir, 'same-name-no-tag.csv'));

  it('MESSY-1 keeps both untagged Echo rows as two animals and counts both', () => {
    const preview = UniversalPedigreeImporter.parse(
      [{ fileName: 'same-name-no-tag.csv', bytes: new Uint8Array(sameNameCsv) }],
      makeEmptySnapshot(),
      { fallbackSpeciesName: 'Rabbit' }
    );

    expect(preview.animals).toHaveLength(2);
    expect(preview.animals.map((animal) => animal.name)).toEqual(['Echo', 'Echo']);
    expect(new Set(preview.animals.map((animal) => animal.id)).size).toBe(2);
    expect(preview.animals.map((animal) => animal.notes)).toEqual([
      'First invented Echo with no tag',
      'Second invented Echo with no tag',
    ]);
    expect(preview.animals.map((animal) => animal.birthDateIso)).toEqual([
      '2023-06-01',
      '2023-07-02',
    ]);
    expect(preview.matchedExistingAnimalsCount).toBe(0);
    expect(preview.diagnostics[0]).toMatchObject({ rowCount: 2, animalsRead: 2 });
  });
});

describe('a photo comes back whole', () => {
  const digest = (dataUrl: string): string =>
    createHash('sha256').update(Buffer.from(dataUrl.split(',')[1], 'base64')).digest('hex');

  it('restores the same photo bytes it exported, with the same checksum', () => {
    const { snapshot } = parseFixture('21-one-photo.json');
    const photo = snapshot.animalPhotos[0];

    expect(photo.animalId).toBe('photo-1');
    expect(photo.isPrimary).toBe(true);
    expect(digest(photo.dataUrl)).toBe(
      'a8e642df8e5643baf1005baf15cc25ad63037a67f4bc52537bc1c72bdbc31e98'
    );

    const restored = parseWorkspaceBackupJsonWithStamp(
      exportWorkspaceBackupJson(snapshot),
      makeSettings()
    ).snapshot;

    expect(restored.animalPhotos).toHaveLength(1);
    expect(restored.animalPhotos[0].dataUrl).toBe(photo.dataUrl);
    expect(restored.animalPhotos[0].isPrimary).toBe(true);
    expect(digest(restored.animalPhotos[0].dataUrl)).toBe(digest(photo.dataUrl));
  });
});

describe('PRE-BIRTH-DATE-RESTORE-1 — a backup keeps its rows and names bad dates first', () => {
  async function restoreReplace(incoming: WorkspaceSnapshot) {
    let landed: WorkspaceSnapshot | null = null;
    await installImportedSnapshot(
      {
        snapshotRef: { current: makeEmptySnapshot() },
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
      { mode: 'replace', incoming, safetyNote: 'test' }
    );
    return landed as WorkspaceSnapshot | null;
  }

  it('PRE-BIRTH-DATE-RESTORE-1: names the weigh-in before birth in the inspector and keeps the log after restore', async () => {
    const fileName = '15-weigh-in-before-birth.json';
    const parsed = parseBackupArchiveInput(
      new TextEncoder().encode(readFixture(fileName)),
      fileName,
      makeSettings()
    );
    expect(parsed.kind).toBe('full_snapshot');
    if (parsed.kind !== 'full_snapshot') return;

    const inspection = inspectParsedArchiveBeforeRestorePure(parsed, null, { fileName });
    const warning = 'Weigh-in 2026-05-01 for Edge Early Kit (Rabbit born 2026-06-01).';
    expect(inspection.preBirthDateWarnings).toEqual([warning]);

    const restored = await restoreReplace(parsed.snapshot);
    expect(restored?.careLogs.map((log) => log.dateIso)).toEqual(['2026-05-01']);
    const issue = analyzeWorkspaceDataHealth(restored as WorkspaceSnapshot).issues.find(
      (entry) => entry.code === 'CARE_LOG_BEFORE_BIRTH'
    );
    expect(issue?.examples).toEqual([warning]);
  });

  it('PRE-BIRTH-DATE-RESTORE-1: names kindling and kit dates before the dam birth and keeps both after restore', async () => {
    const dam = makeAnimal('dam-1', {
      name: 'Daisy',
      sex: 'Female',
      birthDateIso: '2026-06-01',
    });
    const source = makeEmptySnapshot({
      animals: [
        makeAnimal('sire-1', { name: 'Buck', sex: 'Male', birthDateIso: '2025-01-01' }),
        dam,
        makeAnimal('kit-1', {
          name: 'Early Kit',
          sex: 'Male',
          birthDateIso: '2026-05-01',
          sireId: 'sire-1',
          damId: 'dam-1',
        }),
      ],
      breedings: [
        {
          id: 'b-1',
          species: 'Rabbit',
          sireId: 'sire-1',
          damId: 'dam-1',
          sireName: 'Buck',
          damName: 'Daisy',
          bredDateIso: '2026-04-01',
          expectedDueDateIso: '2026-05-01',
          actualBirthDateIso: '2026-05-01',
          projectedCoiPercent: 0,
          liveCount: 1,
          stillbornCount: 0,
          fosteredCount: 0,
          weanedCount: 0,
          offspringCreated: true,
          status: 'Born',
          notes: '',
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
        },
      ],
    });
    const fileName = 'kindling-before-dam.json';
    const parsed = parseBackupArchiveInput(
      new TextEncoder().encode(exportWorkspaceBackupJson(source)),
      fileName,
      makeSettings()
    );
    expect(parsed.kind).toBe('full_snapshot');
    if (parsed.kind !== 'full_snapshot') return;

    const kindlingWarning = 'Kindling 2026-05-01 for dam Daisy (born 2026-06-01).';
    const kitWarning = 'Kit Early Kit born 2026-05-01 before its Dam Daisy born 2026-06-01.';
    const inspection = inspectParsedArchiveBeforeRestorePure(parsed, null, { fileName });
    expect(inspection.preBirthDateWarnings).toEqual(
      expect.arrayContaining([kindlingWarning, kitWarning])
    );

    const restored = await restoreReplace(parsed.snapshot);
    expect(restored?.breedings[0]?.actualBirthDateIso).toBe('2026-05-01');
    expect(restored?.animals.find((animal) => animal.id === 'kit-1')?.birthDateIso).toBe(
      '2026-05-01'
    );
    const report = analyzeWorkspaceDataHealth(restored as WorkspaceSnapshot);
    expect(report.issues.find((i) => i.code === 'KINDLING_BEFORE_DAM_BIRTH')?.examples).toContain(
      kindlingWarning
    );
    expect(report.issues.find((i) => i.code === 'PARENT_BORN_AFTER_CHILD')?.examples).toContain(
      kitWarning
    );
  });
});
