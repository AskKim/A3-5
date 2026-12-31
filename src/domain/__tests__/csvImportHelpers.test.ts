/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Grouped CSV import helpers: birth date warnings, the date window, weight unit hints and CSV plus
 * photo ZIP staging.
 */

import { describe, expect, it } from 'vitest';
import { strToU8, zipSync } from 'fflate';
import { UniversalPedigreeImporter } from '../importers/universalPedigreeImporter';
import { detectWeightUnitHint, resolveCsvColumnAssignments } from '../importers/csvColumnMapper';
import { makeEmptySnapshot } from './testFixtures';

describe('a birth date the spreadsheet reader cannot take as written', () => {
  const BAD_DATES_CSV = [
    'Name,Tattoo,Birth Date',
    'Comet,C-9,2025-02-30',
    'Cobalt,C-10,2023-01',
    'Fern,F-2,04/01/2024',
  ].join('\r\n');

  function parse(csv: string, fileName: string) {
    return UniversalPedigreeImporter.parse(
      [{ fileName, bytes: new TextEncoder().encode(csv) }],
      makeEmptySnapshot(),
      { fallbackSpeciesName: 'Rabbit' }
    );
  }

  const preview = parse(BAD_DATES_CSV, 'import-audit-bad-dates.csv');
  const byTag = new Map(preview.animals.map((animal) => [animal.tattoo, animal]));

  it('leaves an impossible date blank instead of storing the day the calendar never had', () => {
    expect(byTag.get('C-9')?.birthDateIso).toBe('');
  });

  it('never completes a cut date into the first of the month', () => {
    expect(byTag.get('C-10')?.birthDateIso).toBe('');
  });

  it('keeps the 04/01/2024 date it guessed at, and counts the guess', () => {
    expect(byTag.get('F-2')?.birthDateIso).toBe('2024-04-01');
  });

  it('says once what happened, naming the file and the counts', () => {
    const said = preview.warnings.join(' ');
    expect(said).toContain('import-audit-bad-dates.csv');
    expect(said).toMatch(/2 birth dates/);
    expect(said).toMatch(/day or month/i);
  });

  it('still imports every animal, because one bad cell is not a bad file', () => {
    expect(preview.animals).toHaveLength(3);
  });
});

describe('CSV date window', () => {
  const CSV = [
    'Name,Tattoo,Birth Date',
    'August,A-1,2026-11-15',
    'Oldtimer,O-1,2024-01-01',
    'Future,F-1,2027-09-01',
    'Undated,U-1,',
    'EdgeFrom,E-1,2026-09-01',
    'EdgeTo,E-2,2027-03-01',
  ].join('\r\n');

  function parse(csv: string, options: Record<string, unknown> = {}) {
    return UniversalPedigreeImporter.parse(
      [{ fileName: 'herd.csv', bytes: new TextEncoder().encode(csv) }],
      makeEmptySnapshot(),
      { fallbackSpeciesName: 'Rabbit', ...options }
    );
  }

  it('pulls in only rows inside the inclusive window and counts every row it left out', () => {
    const preview = parse(CSV, {
      csvDateWindow: { fromIso: '2026-09-01', toIso: '2027-03-01' },
    });

    expect(preview.animals.map((animal) => animal.tattoo).sort()).toEqual(['A-1', 'E-1', 'E-2']);
    expect(preview.csvDateWindowLeftOutCount).toBe(3);
    expect(preview.diagnostics[0]?.rowCount).toBe(6);
    expect(preview.diagnostics[0]?.animalsRead).toBe(3);
  });

  it('leaves out a row with no birth date when a window is set', () => {
    const preview = parse(CSV, {
      csvDateWindow: { fromIso: '2026-09-01', toIso: '2027-03-01' },
    });

    expect(preview.animals.some((animal) => animal.tattoo === 'U-1')).toBe(false);
  });

  it('pulls in every row and counts none left out when no date window is set', () => {
    const preview = parse(CSV);

    expect(preview.animals).toHaveLength(6);
    expect(preview.csvDateWindowLeftOutCount).toBe(0);
  });

  it('uses the calendar presets: recent is 4 months back and 3 ahead, wider is 12 back and 3 ahead', async () => {
    const { csvDateWindowPreset } = await import('../importers/csvDateWindow');

    expect(csvDateWindowPreset('recent', '2026-12-17')).toEqual({
      fromIso: '2026-08-17',
      toIso: '2027-03-17',
    });
    expect(csvDateWindowPreset('wider', '2026-12-17')).toEqual({
      fromIso: '2025-12-17',
      toIso: '2027-03-17',
    });
  });

  it('clamps the window to month ends like the calendar window', async () => {
    const { csvDateWindowPreset } = await import('../importers/csvDateWindow');

    expect(csvDateWindowPreset('recent', '2026-03-31')).toEqual({
      fromIso: '2025-11-30',
      toIso: '2026-06-30',
    });
  });
});

describe('a weight column that names its unit', () => {
  function importCsv(csv: string) {
    return UniversalPedigreeImporter.parse(
      [{ fileName: 'herd.csv', bytes: new TextEncoder().encode(csv) }],
      makeEmptySnapshot(),
      { fallbackSpeciesName: 'Rabbit' }
    );
  }

  it('reads the unit out of the header', () => {
    expect(detectWeightUnitHint('Weight (kg)')).toBe('kg');
    expect(detectWeightUnitHint('weight, kg')).toBe('kg');
    expect(detectWeightUnitHint('Weight (lbs)')).toBe('lb');
    expect(detectWeightUnitHint('Weight_Grams')).toBe('g');
    expect(detectWeightUnitHint('Weight')).toBeUndefined();
    expect(detectWeightUnitHint('Breed')).toBeUndefined();
  });

  it('converts kilograms to grams and reads a plain pounds column as pounds', () => {
    const kg = importCsv('Name,Ear Tag,Weight (kg)\nClover,R-1,4.2\n');
    expect(kg.animals[0].weightGrams).toBe(4200);

    const lb = importCsv('Name,Ear Tag,Weight\nClover,R-1,4.2\n');
    expect(lb.animals[0].weightGrams).toBeGreaterThan(1800);
    expect(lb.animals[0].weightGrams).toBeLessThan(2000);
  });

  it('lets a mapped unit column override the header', () => {
    const resolution = resolveCsvColumnAssignments(['Name', 'Weight (kg)', 'Weight Unit'], []);
    expect(resolution.weightUnitHint).toBe('kg');

    const preview = importCsv('Name,Ear Tag,Weight (kg),Weight Unit\nClover,R-1,4.2,lb\n');
    expect(preview.animals[0].weightGrams).toBeGreaterThan(1800);
    expect(preview.animals[0].weightGrams).toBeLessThan(2000);
  });

  it('keeps the exact grams column exact whatever the header says', () => {
    const preview = importCsv('Name,Ear Tag,Weight (kg),Weight_Grams\nClover,R-1,4.2,4200\n');
    expect(preview.animals[0].weightGrams).toBe(4200);
  });
});

describe('a CSV and its photos in one ZIP', () => {
  /** A 1x1 JPEG header is enough: the reader moves bytes and never decodes them. */
  const JPEG_BYTES = Uint8Array.from([
    0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00, 0x01,
    0x00, 0x01, 0x00, 0x00, 0xff, 0xd9,
  ]);

  const CSV = ['Name,Tattoo', 'Comet,C-9'].join('\r\n');

  function parseZip(): ReturnType<typeof UniversalPedigreeImporter.parse> {
    const zip = zipSync({
      'herd.csv': strToU8(CSV),
      'photos/IMG_2043_C-9.jpg': JPEG_BYTES,
    });
    return UniversalPedigreeImporter.parse(
      [{ fileName: 'import-audit-csv-with-photo.zip', bytes: zip }],
      makeEmptySnapshot(),
      { fallbackSpeciesName: 'Rabbit' }
    );
  }

  const preview = parseZip();

  it('imports the row', () => {
    expect(preview.animals).toHaveLength(1);
    expect(preview.animals[0].tattoo).toBe('C-9');
  });

  it('stages the photo on the animal whose ear tag the filename carries', () => {
    expect(preview.stagedPhotos).toHaveLength(1);
    expect(preview.stagedPhotos[0].animalId).toBe(preview.animals[0].id);
    expect(preview.stagedPhotos[0].originalFileName).toBe('IMG_2043_C-9.jpg');
    expect(preview.stagedPhotos[0].mimeHint).toBe('image/jpeg');
    expect(preview.stagedPhotosRawBytes).toBe(JPEG_BYTES.byteLength);
  });

  it('says nothing about photos left behind, because none were', () => {
    expect(preview.warnings.join(' ')).not.toMatch(/left in the ZIP/i);
  });
});

describe('hyphenated photo names in a ZIP', () => {
  const JPEG = Uint8Array.from([
    0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00, 0x01,
    0x00, 0x01, 0x00, 0x00, 0xff, 0xd9,
  ]);
  const CSV = ['Name,Tattoo', 'Comet,T12', 'Clover,AB4-01'].join('\r\n');

  const parse = () => {
    const zip = zipSync({
      'herd.csv': strToU8(CSV),
      'photos/T12-side.jpg': JPEG,
      'photos/AB4-01.jpg': JPEG,
      'photos/notes.txt': strToU8('not a photo'),
    });
    return UniversalPedigreeImporter.parse(
      [{ fileName: 'hyphenated.zip', bytes: zip }],
      makeEmptySnapshot(),
      { fallbackSpeciesName: 'Rabbit' }
    );
  };
  const preview = parse();

  it('matches a tag joined to a caption by a hyphen, and keeps a hyphenated tag whole', () => {
    const byId = new Map(preview.animals.map((animal) => [animal.tattoo, animal.id]));
    const staged = preview.stagedPhotos.map((photo) => photo.originalFileName).sort();
    expect(staged).toEqual(['AB4-01.jpg', 'T12-side.jpg']);
    expect(preview.stagedPhotos.some((photo) => photo.animalId === byId.get('T12'))).toBe(true);
    expect(preview.stagedPhotos.some((photo) => photo.animalId === byId.get('AB4-01'))).toBe(true);
  });

  it('never stages a non-image file as a photo', () => {
    expect(preview.stagedPhotos.some((photo) => photo.originalFileName === 'notes.txt')).toBe(false);
    expect(preview.stagedPhotos).toHaveLength(2);
  });
});
