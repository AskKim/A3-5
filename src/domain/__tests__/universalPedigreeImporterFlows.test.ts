import { describe, expect, it } from 'vitest';
import {
  EvansPedigreeImporter,
  UniversalPedigreeImporter,
} from '../importers/universalPedigreeImporter';
import { mergePedigreeImportPreviews } from '../importers/pedigreeImportEngine';
import { makeAnimal, makeEmptySnapshot } from './testFixtures';

function encodeUtf8(str: string): Uint8Array {
  return new TextEncoder().encode(str);
}

function file(fileName: string, body: string | Uint8Array) {
  return {
    fileName,
    bytes: typeof body === 'string' ? encodeUtf8(body) : body,
  };
}

describe('UniversalPedigreeImporter — species, delimiters and row selection', () => {
  it('creates the species the sheet names and applies the keeper-supplied profile numbers', () => {
    const csv = [
      'Species,Name,Ear_Tag,Sex,DOB',
      'Alpaca,Silver Cloud,SC-1,Female,2024-05-02',
    ].join('\n');

    const preview = UniversalPedigreeImporter.parse([file('alpacas.csv', csv)], makeEmptySnapshot(), {
      fallbackSpeciesName: 'Rabbit',
      customSpeciesOverrides: {
        alpaca: {
          gestationDays: 345,
          weanDaysAfterBirth: 180,
          maleLabel: 'Herd Sire',
          offspringLabel: 'Cria',
          birthEventLabel: 'Unpacking',
        },
      },
    });

    expect(preview.speciesDetected).toContain('Alpaca');
    expect(preview.newSpeciesProfiles).toHaveLength(1);
    const profile = preview.newSpeciesProfiles[0];
    expect(profile.name).toBe('Alpaca');
    // The keeper's numbers win over the preset's defaults.
    expect(profile.gestationDays).toBe(345);
    expect(profile.weanDaysAfterBirth).toBe(180);
    expect(profile.maleLabel).toBe('Herd Sire');
    expect(profile.offspringLabel).toBe('Cria');
    expect(profile.birthEventLabel).toBe('Unpacking');

    expect(preview.animals).toHaveLength(1);
    expect(preview.animals[0].species).toBe('Alpaca');
    expect(preview.animals[0].name).toBe('Silver Cloud');
  });

  it('reads a pipe-delimited sheet, skips rows that name nobody, and keeps weight and status', () => {
    const pipe = [
      'Name|Ear Tag|Sex|Weight|Weight Unit|Status|Cage',
      'Juniper|JP-1|Buck|3.5|kg|Retired|B-2',
      '| |Doe|2|kg|Active|B-3',
    ].join('\n');

    const preview = UniversalPedigreeImporter.parse([file('pipes.txt', pipe)], makeEmptySnapshot(), {
      fallbackSpeciesName: 'Rabbit',
    });

    expect(preview.animals).toHaveLength(1);
    const juniper = preview.animals[0];
    expect(juniper.name).toBe('Juniper');
    expect(juniper.tattoo).toBe('JP-1');
    expect(juniper.sex).toBe('Male');
    expect(juniper.weightGrams).toBe(3500);
    expect(juniper.status).toBe('Retired');
    expect(juniper.archived).toBe(true);
    expect(preview.csvTables?.[0].rowCount).toBe(2);
  });

  it('keeps a multi-file run honest about each file it read', () => {
    const first = ['Name,Ear_Tag', 'Clover,CL-1'].join('\n');
    const second = ['Name,Ear_Tag', 'Maple,MP-2'].join('\n');

    const preview = UniversalPedigreeImporter.parse(
      [file('first.csv', first), file('second.csv', second)],
      makeEmptySnapshot(),
      { fallbackSpeciesName: 'Rabbit' }
    );

    expect(preview.animals.map((animal) => animal.tattoo).sort()).toEqual(['CL-1', 'MP-2']);
    expect(preview.diagnostics).toHaveLength(2);
    expect(preview.archiveNames).toEqual(['first.csv', 'second.csv']);
    expect(preview.schemaDiagnosticReport).toContain('Animals & Ancestors Parsed: 2');
  });

  it('reports empty files, header-only sheets and image files without inventing animals', () => {
    const jpegMagic = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46]);

    const preview = UniversalPedigreeImporter.parse(
      [
        file('blank.csv', '  \n'),
        file('header-only.csv', 'Name,Tattoo\n'),
        file('herd-photo.jpg', jpegMagic),
      ],
      makeEmptySnapshot(),
      { fallbackSpeciesName: 'Rabbit' }
    );

    expect(preview.animals).toHaveLength(0);
    expect(preview.warnings).toContain('Skipped empty file "blank.csv".');
    expect(preview.warnings).toContain('Spreadsheet "header-only.csv" contained no data rows.');
    // A real image is a staged media file, not an unsupported binary.
    expect(preview.warnings.some((warning) => warning.includes('herd-photo.jpg'))).toBe(false);
  });
});

describe('UniversalPedigreeImporter — ancestor text and HTML hygiene', () => {
  it('strips script and style bodies and decodes numeric entities before reading the animal', () => {
    const html = [
      '<html><head><style>.chart{color:red}STYLENOISE</style>',
      '<script>var secret = "SCRIPTNOISE";</script></head><body>',
      '<p>Name: Copper &#76;ine</p>',
      '<p>Ear: CL-7</p>',
      '<p>DOB: &#49;/&#50;/2024</p>',
      '</body></html>',
    ].join('');

    const preview = EvansPedigreeImporter.parse([file('copper.htm', html)], makeEmptySnapshot(), {
      fallbackSpeciesName: 'Rabbit',
    });

    expect(preview.animals).toHaveLength(1);
    const subject = preview.animals[0];
    expect(subject.name).toBe('Copper Line');
    expect(subject.tattoo).toBe('CL-7');
    expect(subject.birthDateIso).toBe('2024-01-02');
    const serialized = JSON.stringify(preview.animals);
    expect(serialized).not.toContain('SCRIPTNOISE');
    expect(serialized).not.toContain('STYLENOISE');
  });

  it('reads a labelled ancestor block into every field a keeper can edit', () => {
    const html = [
      '<html><body>',
      '<p>Name: Bramble</p>',
      '<p>Tattoo: BR-5</p>',
      '<p>Reg: REG-77</p>',
      '<p>GC: GC-9</p>',
      '<p>Legs: 3</p>',
      '<p>Variety: Smoke</p>',
      '<p>Sex: Doe</p>',
      '<p>Genotype: A_B_C</p>',
      '</body></html>',
    ].join('');

    const preview = EvansPedigreeImporter.parse([file('bramble.htm', html)], makeEmptySnapshot(), {
      fallbackSpeciesName: 'Rabbit',
    });

    expect(preview.animals).toHaveLength(1);
    const animal = preview.animals[0];
    expect(animal.name).toBe('Bramble');
    expect(animal.tattoo).toBe('BR-5');
    expect(animal.registrationNumber).toBe('REG-77');
    expect(animal.grandChampionNumber).toBe('GC-9');
    expect(animal.legsCount).toBe(3);
    expect(animal.variety).toBe('Smoke');
    expect(animal.sex).toBe('Female');
    expect(animal.genotypeRaw).toBe('A_B_C');
  });

  it('turns a named show line into one show with an exact award code, and a number never makes a show', () => {
    const html = [
      '<html><body>',
      '<p>Name: Bramble Apple</p>',
      '<p>Ear: BR-5</p>',
      '<p>Legs: 2</p>',
      '<p>Show: MAC Convention 2024 — BOB</p>',
      '</body></html>',
    ].join('');

    const preview = EvansPedigreeImporter.parse([file('bramble.htm', html)], makeEmptySnapshot(), {
      fallbackSpeciesName: 'Rabbit',
    });

    expect(preview.animals).toHaveLength(1);
    expect(preview.animals[0].legsCount).toBe(2);
    expect(preview.shows).toHaveLength(1);
    const show = preview.shows[0];
    expect(show.name).toBe('MAC Convention 2024');
    expect(show.species).toBe('Rabbit');
    expect(show.enteredAnimalIds).toEqual([preview.animals[0].id]);
    expect(show.results).toEqual([
      expect.objectContaining({ animalId: preview.animals[0].id, awards: ['BOB'], legsEarned: 0 }),
    ]);

    const legsOnlyHtml = [
      '<html><body>',
      '<p>Name: Pip</p>',
      '<p>Ear: PP-1</p>',
      '<p>Legs: 1</p>',
      '</body></html>',
    ].join('');
    const legsOnly = EvansPedigreeImporter.parse([file('pip.htm', legsOnlyHtml)], makeEmptySnapshot(), {
      fallbackSpeciesName: 'Rabbit',
    });
    expect(legsOnly.animals[0].legsCount).toBe(1);
    expect(legsOnly.shows).toEqual([]);
  });

  it('keeps an award the app has no code for as its written text', () => {
    const html = [
      '<html><body>',
      '<p>Name: Clover</p>',
      '<p>Ear: CL-1</p>',
      '<p>Show: MAC 2024, Best Opp</p>',
      '</body></html>',
    ].join('');

    const preview = EvansPedigreeImporter.parse([file('clover.htm', html)], makeEmptySnapshot(), {
      fallbackSpeciesName: 'Rabbit',
    });

    expect(preview.shows).toHaveLength(1);
    expect(preview.shows[0].name).toBe('MAC 2024');
    expect(preview.shows[0].results?.[0].awards).toEqual([]);
    expect(preview.shows[0].results?.[0].awardNotes).toBe('Best Opp');
  });

  it('keeps the breed text from an Evans breed-and-variety line', () => {
    const html = [
      '<html><body>',
      '<p>Name: Thistle Down</p>',
      '<p>Ear: TD-9</p>',
      '<p>Weight: 3 kg</p>',
      '<p>Breed &amp; Variety: French Angora - Smoke</p>',
      '</body></html>',
    ].join('');

    const preview = EvansPedigreeImporter.parse([file('thistle.htm', html)], makeEmptySnapshot(), {
      fallbackSpeciesName: 'Rabbit',
    });

    expect(preview.animals).toHaveLength(1);
    const animal = preview.animals[0];
    expect(animal.name).toBe('Thistle Down');
    expect(animal.tattoo).toBe('TD-9');
    // The breed is not dropped: the Evans line's breed survives into the record.
    expect(animal.breed).toContain('French Angora');
    expect(animal.weightGrams).toBe(3000);
  });
});

describe('UniversalPedigreeImporter — JSON trees and deeper generations', () => {
  it('reads the animals array, links a nested sire and ignores nodes with nothing to import', () => {
    const payload = JSON.stringify({
      animals: [
        { name: 'Aster', earTag: 'AS-1', species: 'Goat', sire: { name: 'Basil', tag: 'BS-2' } },
        { nope: true },
        'just text',
      ],
    });

    const preview = UniversalPedigreeImporter.parse([file('goats.json', payload)], makeEmptySnapshot(), {
      fallbackSpeciesName: 'Rabbit',
    });

    expect(preview.animals).toHaveLength(2);
    const aster = preview.animals.find((animal) => animal.name === 'Aster')!;
    const basil = preview.animals.find((animal) => animal.name === 'Basil')!;
    expect(aster.species).toBe('Goat');
    expect(aster.sireId).toBe(basil.id);
    expect(preview.parentLinksResolved).toBe(1);
    expect(preview.warnings).toHaveLength(0);
  });

  it('warns when a JSON file holds no animal-shaped objects at all', () => {
    const preview = UniversalPedigreeImporter.parse(
      [file('settings.json', JSON.stringify([{ junk: 1 }, { alsoJunk: true }]))],
      makeEmptySnapshot(),
      { fallbackSpeciesName: 'Rabbit' }
    );

    expect(preview.animals).toHaveLength(0);
    expect(preview.warnings).toContain(
      'JSON file "settings.json" contained no recognizable animal or pedigree objects.'
    );
  });

  it('links great-grandparents from the three-letter columns and counts the placeholders it created', () => {
    const headers = [
      'Name',
      'Ear_Tag',
      'Sex',
      'Sire',
      'Dam',
      'PGS',
      'PGD',
      'MGS',
      'MGD',
      'SSS',
      'SSD',
      'SDS',
      'SDD',
      'DSS',
      'DSD',
      'DDS',
      'DDD',
    ];
    const row = [
      'Kindle',
      'KD-1',
      'Doe',
      'Sire One (S1)',
      'Dam One (D1)',
      'PGS One (S2)',
      'PGD One (D2)',
      'MGS One (S3)',
      'MGD One (D3)',
      'SSS One (S4)',
      'SSD One (D4)',
      'SDS One (S5)',
      'SDD One (D5)',
      'DSS One (S6)',
      'DSD One (D6)',
      'DDS One (S7)',
      'DDD One (D7)',
    ];

    const preview = UniversalPedigreeImporter.parse(
      [file('deep.csv', [headers.join(','), row.join(',')].join('\n'))],
      makeEmptySnapshot(),
      { fallbackSpeciesName: 'Rabbit' }
    );

    expect(preview.animals).toHaveLength(15);
    expect(preview.parentLinksResolved).toBe(14);
    expect(preview.placeholderAncestorsCreated).toBe(14);
    // Only the two direct parents can be reported as unresolved links on the subject row.
    expect(preview.unresolvedParentLinks).toHaveLength(2);

    const byTattoo = new Map(preview.animals.map((animal) => [animal.tattoo, animal]));
    const subject = byTattoo.get('KD-1')!;
    expect(subject.sireId).toBe(byTattoo.get('S1')!.id);
    expect(byTattoo.get('S1')!.sireId).toBe(byTattoo.get('S2')!.id);
    expect(byTattoo.get('S2')!.sireId).toBe(byTattoo.get('S4')!.id);
  });

  it('matches an existing workspace animal by tattoo and reports the contradictions it found', () => {
    const existing = makeAnimal('existing-1', {
      tattoo: 'EX-1',
      name: 'Old Name',
      sex: 'Male',
      birthDateIso: '2020-01-01',
      createdAt: '2024-01-01T00:00:00.000Z',
    });
    const snapshot = makeEmptySnapshot({ animals: [existing] });
    const csv = ['Name,Ear_Tag,Sex,DOB', 'New Name,EX-1,Doe,2024-05-05'].join('\n');

    const preview = UniversalPedigreeImporter.parse([file('merge.csv', csv)], snapshot, {
      fallbackSpeciesName: 'Rabbit',
    });

    expect(preview.matchedExistingAnimalsCount).toBe(1);
    expect(preview.animals).toHaveLength(1);
    // The import reuses the existing record rather than cloning it.
    expect(preview.animals[0].id).toBe(existing.id);
    expect(preview.animals[0].createdAt).toBe(existing.createdAt);
    expect(preview.conflicts).toHaveLength(1);
    expect(preview.conflicts[0].animalId).toBe(existing.id);
    expect(preview.conflicts[0].contradictions.length).toBeGreaterThan(0);
  });
});

describe('merging the spreadsheet and Evans halves of one drop', () => {
  it('keeps both readers’ animals, diagnostics and counts in the one preview the panel reviews', () => {
    const tablePreview = UniversalPedigreeImporter.parse(
      [file('herd.csv', 'Name,Ear_Tag,Sex\nClover,CL-1,Female\n')],
      makeEmptySnapshot(),
      { fallbackSpeciesName: 'Rabbit' }
    );
    const chartPreview = EvansPedigreeImporter.parse(
      [file('copper.htm', '<html><body><p>Name: Bramble</p><p>Ear: BR-5</p></body></html>')],
      makeEmptySnapshot(),
      { fallbackSpeciesName: 'Rabbit' }
    );

    const merged = mergePedigreeImportPreviews(tablePreview, chartPreview);

    expect(merged.platformId).toBe(tablePreview.platformId);
    expect(merged.archiveNames).toEqual(['herd.csv', 'copper.htm']);
    expect(merged.animals).toHaveLength(tablePreview.animals.length + chartPreview.animals.length);
    expect(merged.animals.map((animal) => animal.name)).toEqual(
      expect.arrayContaining(['Clover', 'Bramble'])
    );
    expect(merged.diagnostics).toHaveLength(
      tablePreview.diagnostics.length + chartPreview.diagnostics.length
    );
    expect(merged.parentLinksResolved).toBe(
      tablePreview.parentLinksResolved + chartPreview.parentLinksResolved
    );
    expect(merged.schemaDiagnosticReport).toContain('Importer:');
  });

  it('fills a blank field of an animal the same file already defined', () => {
    // One animal, two rows: the name is the same on both, so the tag is a second sighting and not a
    // collision. Two different names on one tag are two animals (`duplicateTagCsvRoundTrip.test.ts`).
    const csv = [
      'Name,Ear_Tag,Sex,Breed,Variety,DOB,Weight,Genotype',
      'Ruby,RB-9,Doe,,,,,',
      'Ruby,RB-9,Doe,New Zealand,Red,2023-02-02,4.5 lbs,aa Bb',
    ].join('\n');

    const preview = UniversalPedigreeImporter.parse([file('herd.csv', csv)], makeEmptySnapshot(), {
      fallbackSpeciesName: 'Rabbit',
    });

    expect(preview.animals).toHaveLength(1);
    const animal = preview.animals[0];
    expect(animal.name).toBe('Ruby');
    expect(animal.breed).toBe('New Zealand');
    expect(animal.variety).toBe('Red');
    expect(animal.birthDateIso).toContain('2023-02-02');
    expect(animal.weightGrams).toBeGreaterThan(0);
    expect(animal.genotypeRaw).not.toBe('');
  });
});
