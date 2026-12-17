import { describe, expect, it } from 'vitest';
import {
  BREEDING_CSV_HEADERS,
  TASK_CSV_HEADERS,
  buildCleanCsvExportFileName,
  escapeCsvCell,
  exportAnimalsCsv,
  exportBreedingsCsv,
  exportTasksCsv,
  formatParentReferenceForCsv,
  UTF8_BOM,
} from '../csvExport';
import { makeAnimal, makeEmptySnapshot, makeSettings, makeSpeciesProfile } from './testFixtures';

describe('csvExport — human-readable UTF-8 BOM spreadsheet export', () => {
  it('prepends a UTF-8 BOM and resolves parent UUIDs to readable names and tattoos', () => {
    const sireId = '550e8400-e29b-41d4-a716-446655440001';
    const damId = '550e8400-e29b-41d4-a716-446655440002';
    const kitId = '550e8400-e29b-41d4-a716-446655440003';

    const sire = makeAnimal(sireId, {
      name: 'Copper Creek Firestorm',
      tattoo: 'NZR-201',
      species: 'Rabbit',
      sex: 'Male',
      status: 'Retired',
      archived: true,
    });
    const dam = makeAnimal(damId, {
      name: 'Crimson Clover',
      tattoo: 'NZR-202',
      species: 'Rabbit',
      sex: 'Female',
    });
    const kit = makeAnimal(kitId, {
      name: 'Ruby Rose',
      tattoo: 'NZR-301',
      species: 'Rabbit',
      breed: 'New Zealand',
      variety: 'Red',
      sex: 'Female',
      status: 'Junior',
      birthDateIso: '2026-08-10',
      sireId,
      damId,
      notes: 'Show prospect, gentle\nLine 2 "quoted"',
    });

    const snap = makeEmptySnapshot({
      animals: [kit, dam, sire],
      speciesProfiles: [makeSpeciesProfile('Rabbit')],
      settings: makeSettings({ preferredUnit: 'lbs_oz' }),
    });

    const csv = exportAnimalsCsv(snap.animals, snap.speciesProfiles, snap.settings);

    expect(csv.startsWith(UTF8_BOM)).toBe(true);
    // Raw internal parent UUIDs must never leak into the spreadsheet
    expect(csv).not.toContain(sireId);
    expect(csv).not.toContain(damId);
    // Resolved parent names & tattoos must appear cleanly
    expect(csv).toContain('Copper Creek Firestorm (NZR-201),NZR-201,Crimson Clover (NZR-202),NZR-202');
    // Multi-line notes with commas and quotes are RFC-4180 escaped inside one cell
    expect(csv).toContain('"Show prospect, gentle\nLine 2 ""quoted"""');
  });

  it('handles missing/unlinked parent IDs and CRLF line breaks gracefully', () => {
    expect(formatParentReferenceForCsv(undefined, '')).toBe('');
    expect(formatParentReferenceForCsv(undefined, 'orphan-uuid-999')).toBe('Unknown / Unlinked');
    expect(escapeCsvCell('line1\r\nline2')).toBe('"line1\r\nline2"');
  });

  it('builds clean dated CSV export filenames from workspace name and optional species', () => {
    expect(buildCleanCsvExportFileName('My Workspace', undefined, '2026-11-16')).toBe(
      'pedigree-export-2026-11-16.csv'
    );
    expect(buildCleanCsvExportFileName('Copper Creek', undefined, '2026-11-16')).toBe(
      'copper-creek-export-2026-11-16.csv'
    );
    expect(buildCleanCsvExportFileName('My Workspace', 'Rabbit', '2026-11-16')).toBe(
      'pedigree-rabbit-export-2026-11-16.csv'
    );
  });
});

describe('csvExport — kindling records', () => {
  const breeding = (over: Record<string, unknown>) =>
    ({
      id: 'b1',
      species: 'Rabbit',
      sireId: 's1',
      damId: 'd1',
      sireName: 'Copper Creek Firestorm',
      damName: 'Copper Creek Crimson Clover',
      bredDateIso: '2026-04-01',
      expectedDueDateIso: '2026-05-01',
      actualBirthDateIso: '',
      status: 'Bred',
      liveCount: 0,
      stillbornCount: 0,
      fosteredCount: 0,
      weanedCount: 0,
      notes: '',
      ...over,
    }) as never;

  it('writes one row per litter, in date order, and keeps a comma and a quote in a note', () => {
    const csv = exportBreedingsCsv(
      [
        breeding({ id: 'b3', bredDateIso: '2026-06-01', damName: 'Later Doe' }),
        breeding({
          id: 'b1',
          status: 'Born',
          actualBirthDateIso: '2026-05-03',
          liveCount: 5,
          stillbornCount: 1,
          weanedCount: 4,
          notes: 'Nest box moved, "quiet" doe',
        }),
      ],
      undefined
    );

    expect(csv.startsWith(UTF8_BOM)).toBe(true);
    const lines = csv.slice(UTF8_BOM.length).split('\r\n');
    expect(lines[0]).toBe(BREEDING_CSV_HEADERS);
    expect(lines).toHaveLength(3);
    expect(lines[1]).toContain('Copper Creek Firestorm');
    expect(lines[1]).toContain(',5,1,0,4,');
    const noteRow = lines.find((line) => line.includes('Nest box moved')) || '';
    expect(noteRow).toContain('"Nest box moved, ""quiet"" doe"');
    expect(lines[2]).toContain('Later Doe');
  });

  it('scopes one species and still writes the header when no litter matches', () => {
    const cavyOnly = exportBreedingsCsv([breeding({ species: 'Cavia' })], 'Rabbit');
    expect(cavyOnly.slice(UTF8_BOM.length).split('\r\n')).toHaveLength(1);
    expect(exportBreedingsCsv([breeding({ species: 'Cavia' })], 'Cavia')).toContain('Cavia');
  });
});

describe('csvExport — task records', () => {
  const task = (over: Record<string, unknown>) =>
    ({
      id: 't1',
      species: 'Rabbit',
      title: 'Palpation: B271 (× B478)',
      category: 'Health',
      priority: 'High',
      dueDateIso: '2026-09-16',
      linkedAnimalId: 'a-dam',
      linkedAnimalName: 'B271',
      linkedBreedingId: 'b1',
      completed: false,
      createdAt: '2026-09-02T10:00:00.000Z',
      updatedAt: '2026-09-02T10:00:00.000Z',
      ...over,
    }) as never;

  it('writes one row per task in due-date order, with status and linked records', () => {
    const csv = exportTasksCsv([
      task({ id: 'late', dueDateIso: '2026-10-03', title: 'Nestbox, "clean" box' }),
      task({ id: 'done', dueDateIso: '2026-09-16', title: 'Done chore', completed: true }),
      task({ id: 'early', dueDateIso: '2026-09-02', title: 'Bred check' }),
    ]);

    expect(csv.startsWith(UTF8_BOM)).toBe(true);
    const lines = csv.slice(UTF8_BOM.length).split('\r\n');
    expect(lines[0]).toBe(TASK_CSV_HEADERS);
    expect(lines).toHaveLength(4);
    expect(lines[1]).toContain('Bred check');
    expect(lines[1]).toContain(',Open,');
    expect(lines[2]).toContain(',Completed,');
    expect(lines[3]).toContain('"Nestbox, ""clean"" box"');
    expect(lines[3]).toContain('B271');
    expect(lines[3]).toContain('b1');
  });

  it('scopes one species and writes the header when no task matches', () => {
    const cavyOnly = exportTasksCsv([task({ species: 'Cavia' })], 'Rabbit');
    expect(cavyOnly.slice(UTF8_BOM.length).split('\r\n')).toHaveLength(1);
    expect(exportTasksCsv([task({ species: 'Cavia' })], 'Cavia')).toContain('Palpation');
  });
});

describe('csvExport — the task card in the exporter list', () => {
  it('refuses an empty task list in plain words and produces no file', async () => {
    const { BUILTIN_NON_NATIVE_EXPORTERS } = await import('../exporters/registry');
    const card = BUILTIN_NON_NATIVE_EXPORTERS.find((e) => e.id === 'tasks-csv');
    expect(card).toBeDefined();
    expect(card?.status).toBe('ready');
    expect(card?.formatExtension).toBe('.CSV');
    const exportPayload = card?.exportPayload;
    expect(typeof exportPayload).toBe('function');
    expect(() => exportPayload!({ snapshot: makeEmptySnapshot() })).toThrow(
      'Nothing to export: this herd has no tasks yet.'
    );
    expect(() => exportPayload!({ snapshot: makeEmptySnapshot(), speciesName: 'Rabbit' })).toThrow(
      'Nothing to export: no tasks for Rabbit yet.'
    );
  });

  it('offers a ready spreadsheet whose payload is the task CSV when a task exists', async () => {
    const { BUILTIN_NON_NATIVE_EXPORTERS } = await import('../exporters/registry');
    const card = BUILTIN_NON_NATIVE_EXPORTERS.find((e) => e.id === 'tasks-csv');
    const snapshot = makeEmptySnapshot({
      tasks: [
        {
          id: 't1',
          species: 'Rabbit',
          title: 'Palpation: B271 (× B478)',
          category: 'Health',
          priority: 'High',
          dueDateIso: '2026-09-16',
          linkedAnimalId: 'a-dam',
          linkedAnimalName: 'B271',
          linkedBreedingId: 'b1',
          completed: false,
          createdAt: '2026-09-02T10:00:00.000Z',
          updatedAt: '2026-09-02T10:00:00.000Z',
        } as never,
      ],
    });
    const payload = card!.exportPayload!({ snapshot });
    expect(payload.filename.endsWith('.csv')).toBe(true);
    expect(payload.mimeType).toContain('text/csv');
    expect(payload.content).toContain(TASK_CSV_HEADERS);
    expect(payload.content).toContain('Palpation: B271');
    expect(payload.recordCount).toBe(1);
  });
});

describe('csvExport — the kindling card in the exporter list', () => {
  it('refuses an empty herd in plain words and produces no file', async () => {
    const { BUILTIN_NON_NATIVE_EXPORTERS } = await import('../exporters/registry');
    const card = BUILTIN_NON_NATIVE_EXPORTERS.find((e) => e.id === 'kindling-records-csv');
    expect(card).toBeDefined();
    expect(card?.status).toBe('ready');
    expect(card?.formatExtension).toBe('.CSV');

    const snapshot = makeEmptySnapshot();
    const exportPayload = card?.exportPayload;
    expect(typeof exportPayload).toBe('function');
    expect(() => exportPayload!({ snapshot })).toThrow(
      'Nothing to export: this herd has no litters yet.'
    );
    expect(() => exportPayload!({ snapshot, speciesName: 'Rabbit' })).toThrow(
      'Nothing to export: no litters for Rabbit yet.'
    );
  });

  it('offers a ready spreadsheet whose payload is the kindling CSV when a litter exists', async () => {
    const { BUILTIN_NON_NATIVE_EXPORTERS } = await import('../exporters/registry');
    const card = BUILTIN_NON_NATIVE_EXPORTERS.find((e) => e.id === 'kindling-records-csv');
    expect(card).toBeDefined();
    const snapshot = makeEmptySnapshot({
      breedings: [
        {
          id: 'b1',
          species: 'Rabbit',
          sireName: 'Copper Creek Firestorm',
          damName: 'Copper Creek Crimson Clover',
          bredDateIso: '2026-04-01',
          expectedDueDateIso: '2026-05-01',
          actualBirthDateIso: '',
          status: 'Bred',
          liveCount: 0,
          stillbornCount: 0,
          fosteredCount: 0,
          weanedCount: 0,
          notes: '',
        } as never,
      ],
    });
    const exportPayload = card?.exportPayload;
    expect(typeof exportPayload).toBe('function');
    const payload = exportPayload!({ snapshot });
    expect(payload.filename.endsWith('.csv')).toBe(true);
    expect(payload.mimeType).toContain('text/csv');
    expect(payload.content).toContain(BREEDING_CSV_HEADERS);
    expect(payload.content).toContain('Copper Creek Crimson Clover');
    expect(payload.recordCount).toBe(1);
  });
});
