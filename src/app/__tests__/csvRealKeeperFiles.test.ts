/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The schema-agnostic reader, on the same real-keeper files the app's own CSV import meets.
 *
 * `src/domain/__tests__/csvImportMessyFiles.test.ts` holds the matrix for the reader the Import /
 * Export hub uses (`parseDelimitedTable` + `UniversalPedigreeImporter`). This file holds it for
 * `@features/csv-importer`, so the two readers cannot drift apart on a file shape a keeper sends.
 */

import { describe, expect, it } from 'vitest';
import {
  normalizeDateStringIso,
  parseCsvNumber,
  parseCsvTable,
} from '@features/csv-importer/csvParser';
import { parseDelimitedTable } from '@engine/codecs/archiveAndCsvUtils';
import { parseAndValidateCsv, runCsvImport } from '@features/csv-importer/csvImporter';
import { createAnimalCsvSchemaConfig } from '@app/animalCsvConfig';

const schema = createAnimalCsvSchemaConfig({ fallbackSpecies: 'Rabbit' });

function importCsv(body: string | Uint8Array) {
  return parseAndValidateCsv(body, schema);
}

describe('the schema-agnostic reader on a real keeper file', () => {
  it('reads a byte-order mark, Windows line endings and a semicolon file', () => {
    const bomBytes = new Uint8Array([
      0xef,
      0xbb,
      0xbf,
      ...new TextEncoder().encode('Animal Name;Ear ID\r\nBramble;BR-1\r\n'),
    ]);
    const result = importCsv(bomBytes);
    expect(result.headers).toEqual(['Animal Name', 'Ear ID']);
    expect(result.validRecords.map((a) => a.tattoo)).toEqual(['BR-1']);
  });

  it('reads a tab-separated file and a sep= line', () => {
    expect(importCsv('Animal Name\tEar ID\nBramble\tBR-1\n').validRecords[0].tattoo).toBe('BR-1');
    expect(importCsv('sep=,\nAnimal Name,Ear ID\nBramble,BR-1\n').validRecords[0].tattoo).toBe(
      'BR-1'
    );
  });

  it('keeps a quoted comma, a doubled quote and a quoted newline in one cell', () => {
    const table = parseCsvTable(
      ['a,b', '"x,y",2', '"he said ""hi""",3', '"two', 'lines",4'].join('\n')
    );
    expect(table.rows).toEqual([
      { a: 'x,y', b: '2' },
      { a: 'he said "hi"', b: '3' },
      { a: 'two\nlines', b: '4' },
    ]);
  });

  it('keeps every row when a note carries an inch mark, and refuses an unclosed quote by row', () => {
    expect(parseCsvTable('Name,Notes\nBramble,5" pipe\nClover,ok\n').rows).toEqual([
      { Name: 'Bramble', Notes: '5" pipe' },
      { Name: 'Clover', Notes: 'ok' },
    ]);
    expect(() => parseCsvTable('Name,Notes\n"Bramble,opened\n')).toThrow(/opened on row 2/);
    expect(() => parseDelimitedTable('Quarterly Export\n\nname,id\n"abc,1\n')).toThrow(
      /ends inside a quoted field/
    );
  });

  it('matches a header in another case, with spaces, and names a column it does not know', () => {
    const result = importCsv('  ANIMAL  NAME , EAR  ID , favourite 🥕 \nBramble,BR-1,carrot\n');
    expect(result.validRecords).toHaveLength(1);
    expect(result.validRecords[0].name).toBe('Bramble');
    expect(result.columns.find((c) => c.header.includes('favourite'))?.assignedField).toBe('');
  });

  it('names a tag-only row after its tag, as the hub reader does (IMP-625)', () => {
    const result = importCsv('Ear ID,Breed\nBR-1,New Zealand Red\n');
    expect(result.validRecords).toHaveLength(1);
    expect(result.validRecords[0].tattoo).toBe('BR-1');
    expect(result.validRecords[0].name).toBe('BR-1');
    expect(result.validRecords[0].breed).toBe('New Zealand Red');

    // A row that states a name keeps it: the tag is only the fallback.
    const named = importCsv('Animal Name,Ear ID\nBramble,BR-1\n');
    expect(named.validRecords[0].name).toBe('Bramble');
  });

  it('reads numbers written as text and refuses only what it cannot read', () => {
    expect(parseCsvNumber('1,234')).toBe(1234);
    expect(parseCsvNumber('7.4')).toBe(7.4);
    expect(parseCsvNumber('0')).toBe(0);
    expect(parseCsvNumber('-1')).toBe(-1);
    expect(parseCsvNumber('99999999999999999999')).toBeGreaterThan(0);
    expect(parseCsvNumber('7 lb 4 oz')).toBeNaN();
  });

  it('reads US and European dates, a two-digit year, and blanks an impossible one', () => {
    expect(normalizeDateStringIso('04/01/2024')).toBe('2024-04-01');
    expect(normalizeDateStringIso('31.12.2023')).toBe('2023-12-31');
    expect(normalizeDateStringIso('5/6/24')).toBe('2024-05-06');
    expect(normalizeDateStringIso('2023-02-30')).toBe('');
  });

  it('keeps the good rows when one row fails, and counts both', async () => {
    const body = [
      'Animal Name,Ear ID,Birth Date (DOB)',
      'Bramble,BR-1,2024-04-01',
      'Clover,CL-2,not a date',
      'Daisy,DA-3,2023-12-31',
    ].join('\n');

    const saved: string[] = [];
    const result = await runCsvImport(body, schema, async (records) => {
      saved.push(...records.map((record) => record.name));
      return { savedCount: records.length };
    });

    expect(result.validRecords.map((r) => r.name)).toEqual(['Bramble', 'Daisy']);
    expect(saved).toEqual(['Bramble', 'Daisy']);
    expect(result.savedCount).toBe(2);
    expect(result.skippedRowCount).toBe(1);
    expect(result.issues).toHaveLength(1);
    expect(result.issues[0].rowIndex).toBe(2);
  });

  it('answers an empty file, a header-only file and a ten-thousand-row file', () => {
    expect(importCsv('').validRecords).toHaveLength(0);
    expect(importCsv('Animal Name,Ear ID\n').validRecords).toHaveLength(0);
    const lines = ['Animal Name,Ear ID'];
    for (let i = 1; i <= 10_000; i += 1) lines.push(`Rabbit ${i},T-${i}`);
    expect(importCsv(lines.join('\n')).validRecords).toHaveLength(10_000);
  });

  it('keeps a row with fewer cells than the header when the row still names the animal', () => {
    const result = importCsv(
      ['Animal Name,Ear ID,Breed', 'Bramble,BR-1', 'Clover,CL-2,New Zealand Red'].join('\n')
    );
    expect(result.validRecords.map((r) => r.name)).toEqual(['Bramble', 'Clover']);
    expect(result.validRecords[0].breed).toBe('');
  });
});
