import { describe, expect, it } from 'vitest';
import {
  buildCleanCsvExportFileName,
  escapeCsvCell,
  exportAnimalsCsv,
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

describe('csvExport — the kindling card in the exporter list', () => {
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

  const payloadFor = async (breedings: unknown[], speciesName?: string) => {
    const { BUILTIN_NON_NATIVE_EXPORTERS } = await import('../exporters/registry');
    const card = BUILTIN_NON_NATIVE_EXPORTERS.find((e) => e.id === 'kindling-records-csv');
    expect(card?.status).toBe('ready');
    expect(card?.formatExtension).toBe('.CSV');
    const exportPayload = card?.exportPayload;
    expect(typeof exportPayload).toBe('function');
    return exportPayload!({
      snapshot: { ...makeEmptySnapshot(), breedings } as never,
      speciesName,
    });
  };

  it('writes one row per litter, with the counts in place and a note kept as one cell', async () => {
    const payload = await payloadFor([
      breeding({
        status: 'Born',
        actualBirthDateIso: '2026-05-03',
        liveCount: 5,
        stillbornCount: 1,
        weanedCount: 4,
        notes: 'Nest box moved, "quiet" doe',
      }),
      breeding({ id: 'b2', damName: 'Later Doe', bredDateIso: '2026-06-01' }),
    ]);

    expect(payload.filename.endsWith('.csv')).toBe(true);
    expect(payload.mimeType).toContain('text/csv');
    expect(payload.recordCount).toBe(2);
    expect(payload.content.startsWith(UTF8_BOM)).toBe(true);
    const lines = payload.content.slice(UTF8_BOM.length).split('\r\n');
    expect(lines).toHaveLength(3);
    expect(lines[0]).toBe(
      'Species,Sire,Dam,Bred_Date,Due_Date,Kindled_Date,Status,Live_Born,Stillborn,Fostered,Weaned,Notes'
    );
    expect(lines[1]).toContain(',5,1,0,4,');
    expect(lines[1]).toContain('"Nest box moved, ""quiet"" doe"');
    expect(lines[2]).toContain('Later Doe');
  });

  it('scopes one species and still writes the header when no litter matches', async () => {
    const cavy = await payloadFor([breeding({ species: 'Cavia' })], 'Cavia');
    expect(cavy.recordCount).toBe(1);
    expect(cavy.content).toContain('Cavia');

    const none = await payloadFor([breeding({ species: 'Cavia' })], 'Rabbit');
    expect(none.recordCount).toBe(0);
    expect(none.content.slice(UTF8_BOM.length).split('\r\n')).toHaveLength(1);
  });
});
