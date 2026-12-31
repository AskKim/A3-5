import { strToU8, zipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { HerdBossImporter } from '../importers/herdBossImporter';
import { prepareHerdBossImport } from '../importers/herdBossRunState';
import { isAnimalActive, isAnimalArchived, normalizeAnimalStatus } from '../models';
import { makeAnimal, makeEmptySnapshot } from './testFixtures';

function encodeCsv(csv: string): Uint8Array {
  return new TextEncoder().encode(csv);
}

describe('herdBossImporter & AnimalStatus archive detection', () => {
  it('normalizes active, junior, and inactive/archived import statuses consistently', () => {
    expect(normalizeAnimalStatus('Active')).toBe('Active');
    expect(normalizeAnimalStatus('Weanling')).toBe('Junior');
    expect(normalizeAnimalStatus('Inactive')).toBe('Archived');
    expect(normalizeAnimalStatus('Not Active')).toBe('Archived');
    expect(normalizeAnimalStatus('Sold')).toBe('Sold');
    expect(normalizeAnimalStatus('Deceased')).toBe('Deceased');
    expect(normalizeAnimalStatus('Reference Ancestor')).toBe('Active');

    expect(isAnimalActive({ status: 'Active' })).toBe(true);
    expect(isAnimalActive({ status: 'Junior' })).toBe(true);
    expect(isAnimalArchived({ status: 'Archived' })).toBe(true);
    expect(isAnimalArchived({ status: 'Sold' })).toBe(true);
    expect(isAnimalArchived({ status: 'Deceased' })).toBe(true);
    expect(isAnimalArchived({ status: 'Retired' })).toBe(false);
    expect(isAnimalActive({ status: 'Retired' })).toBe(true);
  });

  it('detects Archived/Sold/Deceased/Active flags and resolves sire/dam pedigrees on CSV import', () => {
    const csv = [
      'ID,Species,Name,Tag,Sex,Status,Archived,Active,Sold_Date,Death_Date,Birth_Date,Weight,Sire,Dam',
      '101,Rabbit,Founder Buck,FB1,Buck,Active,false,true,,,2022-03-01,9.5,,',
      '102,Rabbit,Past Doe,PD2,Doe,,true,,,,2022-04-10,10.0,,',
      '103,Rabbit,Inactive Doe,ID3,Doe,,false,false,,,2023-01-12,9.2,FB1,PD2',
      '104,Rabbit,Market Kit,MK4,Buck,Active,,,2025-05-01,,2025-02-01,5.0,FB1,ID3',
      '105,Rabbit,Lost Kit,LK5,Doe,,,,2024-06-01,2024-08-01,2024-03-01,4.1,FB1,PD2',
      '106,Alpaca,Andean Star,AS6,Macho,Active,false,true,,,2023-07-07,135,,',
    ].join('\n');

    const snapshot = makeEmptySnapshot();
    const preview = HerdBossImporter.parse(
      [{ fileName: 'animals.csv', bytes: encodeCsv(csv) }],
      snapshot,
      { fallbackSpeciesName: 'Rabbit' }
    );

    expect(preview.animals).toHaveLength(6);
    expect(preview.speciesDetected).toContain('Rabbit');
    expect(preview.speciesDetected).toContain('Alpaca');
    expect(preview.newSpeciesProfiles.some((p) => p.name === 'Alpaca')).toBe(true);

    const byName = new Map(preview.animals.map((a) => [a.name, a]));
    expect(byName.get('Founder Buck')?.status).toBe('Active');
    expect(byName.get('Founder Buck')?.sex).toBe('Male');

    expect(byName.get('Past Doe')?.status).toBe('Archived');
    expect(isAnimalArchived(byName.get('Past Doe')!)).toBe(true);

    expect(byName.get('Inactive Doe')?.status).toBe('Archived');
    expect(byName.get('Inactive Doe')?.sireId).toBe(byName.get('Founder Buck')?.id);
    expect(byName.get('Inactive Doe')?.damId).toBe(byName.get('Past Doe')?.id);

    expect(byName.get('Market Kit')?.status).toBe('Sold');
    expect(byName.get('Lost Kit')?.status).toBe('Deceased');
    expect(byName.get('Andean Star')?.sex).toBe('Male');
    expect(preview.parentLinksResolved).toBeGreaterThanOrEqual(6);
  });

  it('survives quoted commas, CRLF and a BOM while clamping bad values', () => {
    const csv = [
      '\uFEFFID,Species,Name,Tag,Sex,Status,Birth_Date,Weight',
      '201,Rabbit,"Doe, Senior",D-1,Doe,Active,not-a-date,-4',
    ].join('\r\n');
    const preview = HerdBossImporter.parse(
      [{ fileName: 'animals.csv', bytes: encodeCsv(csv) }],
      makeEmptySnapshot(),
      { fallbackSpeciesName: 'Rabbit' }
    );

    expect(preview.animals).toHaveLength(1);
    expect(preview.animals[0].name).toBe('Doe, Senior');
    expect(preview.animals[0].weightGrams ?? 0).toBeGreaterThanOrEqual(0);
  });

  it('prepares a run from an archive, its attachments, the existing herd and a ghost ancestor', () => {
    const csv = ['ID,Species,Name,Tag,Sex', '401,Rabbit,Legacy Doe,LD-7,Doe'].join('\n');
    const existing = makeEmptySnapshot({
      animals: [makeAnimal('a-legacy', { name: 'Legacy Doe', tattoo: 'LD-7' })],
      cages: [
        {
          id: 'cage-1',
          species: 'Rabbit',
          label: 'Barn A',
          section: 'North',
          capacity: 10,
          notes: '',
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
        },
      ],
    });

    const state = prepareHerdBossImport(
      [
        { fileName: 'animals.csv', bytes: encodeCsv(csv) },
        { fileName: 'notes.pdf', bytes: strToU8('%PDF-1.4 herd notes') },
      ],
      existing,
      { fallbackSpeciesName: 'Rabbit' }
    );

    // The .pdf is counted and sampled as deferred media, not parsed as a table.
    expect(state.deferredMediaCount).toBe(1);
    expect(state.deferredMediaSampleNames).toEqual(['notes.pdf']);

    // The existing herd is searchable by id, tattoo, name and registration number.
    expect(state.animalLookup.get('rabbit::ld-7')).toBe('a-legacy');
    expect(state.findAnimalByAnyToken('LD-7', 'Rabbit')?.id).toBe('a-legacy');

    // A sire the file never defines becomes one Active reference ancestor, made once.
    const ghostId = state.resolveOrCreateAncestor('Rabbit', 'GHOST-9', 'Male', 'Rex', 'self-id');
    expect(ghostId).not.toBe('');
    expect(state.placeholderAncestorsCreated).toBe(1);
    const ghost = state.animalsById.get(ghostId)!;
    expect(ghost.tattoo).toBe('GHOST-9');
    expect(ghost.status).toBe('Active');
    expect(ghost.archived).toBe(false);
    expect(state.resolveOrCreateAncestor('Rabbit', 'GHOST-9', 'Male', 'Rex', 'self-id')).toBe(
      ghostId
    );
    expect(state.placeholderAncestorsCreated).toBe(1);
    expect(state.resolveOrCreateAncestor('Rabbit', 'n/a', 'Male', 'Rex', 'self-id')).toBe('');
    expect(
      state.resolveOrCreateAncestor('Rabbit', 'GHOST-9', 'Male', 'Rex', ghostId)
    ).toBe('');

    // An existing cage label is reused instead of duplicated; a new one is added.
    expect(state.ensureCageLocation('Rabbit', 'barn a')).toBeUndefined();
    state.ensureCageLocation('Rabbit', 'New Pen');
    expect(state.cagesByKey.get('rabbit::new pen')?.section).toBe('Imported Group');
    expect(state.cagesByKey.size).toBe(1);
  });

  it('keeps imported ids unique when the export repeats them', () => {
    const csv = [
      'ID,Species,Name,Tag,Sex',
      '301,Rabbit,First Doe,D-1,Doe',
      '301,Rabbit,Second Doe,D-2,Doe',
    ].join('\n');
    const preview = HerdBossImporter.parse(
      [{ fileName: 'animals.csv', bytes: encodeCsv(csv) }],
      makeEmptySnapshot(),
      { fallbackSpeciesName: 'Rabbit' }
    );
    const ids = preview.animals.map((animal) => animal.id);
    expect(ids.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('creates pedigree stubs for unmatched sire and dam references', () => {
    const csv = [
      'ID,Species,Name,Tag,Sex,Sire,Dam',
      '401,Rabbit,Orphan Kit,O-1,Buck,Ghost Buck,Ghost Doe',
    ].join('\n');
    const preview = HerdBossImporter.parse(
      [{ fileName: 'animals.csv', bytes: encodeCsv(csv) }],
      makeEmptySnapshot(),
      { fallbackSpeciesName: 'Rabbit' }
    );

    expect(preview.animals).toHaveLength(3);
    const kit = preview.animals.find((animal) => animal.name === 'Orphan Kit');
    const sire = preview.animals.find((animal) => animal.id === kit?.sireId);
    const dam = preview.animals.find((animal) => animal.id === kit?.damId);
    expect(sire?.name).toBe('Ghost Buck');
    expect(dam?.name).toBe('Ghost Doe');
    expect(sire?.sireId).toBeFalsy();
    expect(preview.parentLinksResolved).toBeGreaterThanOrEqual(2);
  });

  it('returns an empty preview for a header-only export', () => {
    const preview = HerdBossImporter.parse(
      [{ fileName: 'animals.csv', bytes: encodeCsv('ID,Species,Name,Tag,Sex\n') }],
      makeEmptySnapshot(),
      { fallbackSpeciesName: 'Rabbit' }
    );
    expect(preview.animals).toHaveLength(0);
    expect(preview.speciesDetected).toHaveLength(0);
  });

  it('reports an unreadable archive entry instead of treating it as an empty table', () => {
    const csv = [
      'ID,Species,Name,Tag,Sex,Status',
      '201,Rabbit,Still Imports,SI1,Doe,Active',
    ].join('\n');
    const zip = zipSync({
      'animals.csv': strToU8(csv),
      'broken.json': strToU8('{ "animals": [ this is not json'),
    });

    const preview = HerdBossImporter.parse(
      [{ fileName: 'export.zip', bytes: zip }],
      makeEmptySnapshot(),
      { fallbackSpeciesName: 'Rabbit' }
    );

    // The good entry still imports...
    expect(preview.animals.map((animal) => animal.name)).toEqual(['Still Imports']);
    // ...and the bad one is reported exactly once, naming the entry.
    const unreadable = preview.warnings.filter((warning) => /could not be read/.test(warning));
    expect(unreadable).toHaveLength(1);
    expect(unreadable[0]).toContain('broken.json');
    expect(unreadable[0]).toContain('Every other entry was still imported');
  });

  it('merges two archives, resolves a cross-archive sire, and survives a corrupt photo', () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    const dataZip = zipSync({
      'animals.csv': strToU8(
        ['ID,Species,Name,Tag,Sex,Status,Sire',
         '301,Goat,Archive Sire,AS1,Buck,Active,',
         '303,Goat,Archive Kid,AK3,Doe,Active,301'].join('\n')
      ),
      'photos/301/front.jpg': png,
    });
    const secondZip = zipSync({
      'animals.csv': strToU8(
        ['ID,Species,Name,Tag,Sex,Status,Sire',
         '302,Goat,Second Archive Doe,SAD2,Doe,Active,'].join('\n')
      ),
      'photos/302/broken.jpg': strToU8('not an image at all'),
    });

    const preview = HerdBossImporter.parse(
      [
        { fileName: 'herd-data.zip', bytes: dataZip },
        { fileName: 'herd-photos.zip', bytes: secondZip },
      ],
      makeEmptySnapshot(),
      { fallbackSpeciesName: 'Rabbit' }
    );

    expect(preview.animals.map((animal) => animal.name).sort()).toEqual([
      'Archive Kid',
      'Archive Sire',
      'Second Archive Doe',
    ]);
    const kid = preview.animals.find((animal) => animal.name === 'Archive Kid');
    const sire = preview.animals.find((animal) => animal.name === 'Archive Sire');
    expect(kid?.sireId).toBe(sire?.id);
    expect(preview.speciesDetected).toEqual(['Goat']);
    expect(preview.newSpeciesProfiles.some((profile) => profile.name === 'Goat')).toBe(true);
    expect(preview.stagedPhotos.length).toBeGreaterThanOrEqual(1);
  });
});
