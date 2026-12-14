/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * What a real keeper's spreadsheet does that our sample files do not.
 *
 * Every case here is a file shape a keeper can get out of Excel, Numbers, Google Sheets or another
 * kennel app: a byte-order mark, Windows line endings, semicolons, an inch mark in a note, a stray
 * quote, a header in capitals, no header, a weight that reads as text, a date in the other order,
 * a duplicated ear tag, ten thousand rows, a short row.
 *
 * The check is the reader a keeper meets in the app: `parseDelimitedTable` for the table itself and
 * `UniversalPedigreeImporter.parse` for the preview the review screen shows. The companion file
 * `src/app/__tests__/csvRealKeeperFiles.test.ts` holds the same matrix for the
 * schema-agnostic reader in `@features/csv-importer`.
 */

import { describe, expect, it } from 'vitest';
import { parseDelimitedTable, parseFlexibleWeightToGrams } from '@engine/codecs/archiveAndCsvUtils';
import { UniversalPedigreeImporter } from '../importers/universalPedigreeImporter';
import { makeAnimal, makeEmptySnapshot } from './testFixtures';

function file(fileName: string, body: string | Uint8Array) {
  return {
    fileName,
    bytes: typeof body === 'string' ? new TextEncoder().encode(body) : body,
  };
}

function parseOne(fileName: string, body: string) {
  return UniversalPedigreeImporter.parse([file(fileName, body)], makeEmptySnapshot(), {
    fallbackSpeciesName: 'Rabbit',
  });
}

describe('a keeper file that is not shaped like our sample file', () => {
  it('reads a byte-order mark and Windows line endings', () => {
    const body = '\uFEFFName,Ear Tag\r\nBramble,BR-1\r\nClover,CL-2\r\n';
    const table = parseDelimitedTable(body);
    expect(table.headers).toEqual(['Name', 'Ear Tag']);
    expect(table.rows).toHaveLength(2);
    expect(parseOne('herd.csv', body).animals.map((a) => a.tattoo)).toEqual(['BR-1', 'CL-2']);
  });

  it('reads a semicolon file, a tab file and an Excel sep= line', () => {
    expect(parseOne('herd.csv', 'Name;Ear Tag\nBramble;BR-1\n').animals[0]?.tattoo).toBe('BR-1');
    expect(parseOne('herd.tsv', 'Name\tEar Tag\nBramble\tBR-1\n').animals[0]?.tattoo).toBe('BR-1');
    expect(parseOne('herd.csv', 'sep=;\nName;Ear Tag\nBramble;BR-1\n').animals[0]?.tattoo).toBe(
      'BR-1'
    );
  });

  it('keeps a quoted comma, a doubled quote and a quoted newline inside one cell', () => {
    const body = [
      'Name,Notes,Ear Tag',
      '"Bramble, junior","he said ""hi""","BR-1"',
      '"Clover","first line',
      'second line","CL-2"',
    ].join('\n');

    const preview = parseOne('herd.csv', body);
    expect(preview.animals).toHaveLength(2);
    expect(preview.animals[0].name).toBe('Bramble, junior');
    expect(preview.animals[0].notes).toContain('he said "hi"');
    expect(preview.animals[1].notes).toContain('second line');
  });

  it('keeps every row when a note carries an inch mark', () => {
    // IMP-621: a quote inside an unquoted cell used to open a quoted region that never closed, so
    // the rest of the file was swallowed and the import was refused.
    const body = ['Name,Notes,Ear Tag', 'Bramble,5" pipe,BR-1', 'Clover,ok,CL-2'].join('\n');
    const table = parseDelimitedTable(body);
    expect(table.rows).toEqual([
      { Name: 'Bramble', Notes: '5" pipe', 'Ear Tag': 'BR-1' },
      { Name: 'Clover', Notes: 'ok', 'Ear Tag': 'CL-2' },
    ]);
    expect(parseOne('herd.csv', body).animals).toHaveLength(2);
  });

  it('refuses a stray unclosed quote in the app’s own words, naming the row', () => {
    expect(() => parseDelimitedTable('Name,Notes\n"Bramble,opened\n')).toThrow(
      /ends inside a quoted field opened on row 2/
    );
  });

  it('matches a header in different case, with spaces, and ignores a column it does not know', () => {
    const body = ['  ANIMAL  NAME , ear  tag , favourite 🥕 ', 'Bramble,BR-1,carrot'].join('\n');
    const preview = parseOne('herd.csv', body);
    expect(preview.animals).toHaveLength(1);
    expect(preview.animals[0].name).toBe('Bramble');
    expect(preview.animals[0].tattoo).toBe('BR-1');
    expect(preview.diagnostics[0].unmappedColumns.join(' ')).toContain('favourite');
  });

  it('reads a file with no header row as no animals, and says why', () => {
    const preview = parseOne('herd.csv', 'Bramble,BR-1\nClover,CL-2\n');
    expect(preview.animals).toHaveLength(0);
    expect(preview.warnings.join(' ')).toMatch(/No name or ear tag column was found/);
  });

  it('reads weights written as text, and refuses nothing it can read', () => {
    expect(parseFlexibleWeightToGrams('7 lb 4 oz', '')).toBe(3289);
    expect(parseFlexibleWeightToGrams('7.4', 'lbs')).toBe(3357);
    expect(parseFlexibleWeightToGrams('1,234', 'lbs')).toBe(Math.round(1234 * 453.59237));
    expect(parseFlexibleWeightToGrams('0', 'lbs')).toBe(0);
    expect(parseFlexibleWeightToGrams('-1', 'lbs')).toBe(0);
    expect(parseFlexibleWeightToGrams('', 'lbs')).toBe(0);
    expect(parseFlexibleWeightToGrams('99999999999999999999', 'lbs')).toBeGreaterThan(0);

    const preview = parseOne(
      'herd.csv',
      ['Name,Ear Tag,Weight', 'Bramble,BR-1,7 lb 4 oz', 'Clover,CL-2,7.4'].join('\n')
    );
    expect(preview.animals.map((a) => a.weightGrams)).toEqual([3289, 3357]);
  });

  it('reads US and European dates, a two-digit year, and leaves an impossible date blank and said', () => {
    const preview = parseOne(
      'herd.csv',
      [
        'Name,Ear Tag,DOB',
        'Bramble,BR-1,04/01/2024',
        'Clover,CL-2,31.12.2023',
        'Daisy,DA-3,5/6/24',
        'Elder,EL-4,2023-02-30',
      ].join('\n')
    );
    expect(preview.animals.map((a) => a.birthDateIso)).toEqual([
      '2024-04-01',
      '2023-12-31',
      '2024-05-06',
      '',
    ]);
    expect(preview.warnings.join(' ')).toMatch(/birth date.*could not be read/i);
  });

  it('keeps two animals that share an ear tag, and says which tag', () => {
    const preview = parseOne(
      'herd.csv',
      ['Name,Ear Tag', 'Bramble,BR-1', 'Clover,BR-1'].join('\n')
    );
    expect(preview.animals).toHaveLength(2);
    expect(preview.warnings.join(' ')).toMatch(/Two animals have the ear tag BR-1/);
  });

  it('matches an ear tag the herd already holds instead of adding a second animal', () => {
    const snapshot = makeEmptySnapshot();
    snapshot.animals = [makeAnimal('animal-br-1', { name: 'Bramble', tattoo: 'BR-1' })];
    const preview = UniversalPedigreeImporter.parse(
      [file('herd.csv', ['Name,Ear Tag,Breed', 'Bramble,BR-1,New Zealand Red'].join('\n'))],
      snapshot,
      { fallbackSpeciesName: 'Rabbit' }
    );
    expect(preview.animals).toHaveLength(1);
    expect(preview.matchedExistingAnimalsCount).toBe(1);
    expect(preview.animals[0].breed).toBe('New Zealand Red');
  });

  it('answers a blank file, a one-line file and an empty byte set without inventing an animal', () => {
    const blank = parseOne('blank.csv', '   \n');
    expect(blank.animals).toHaveLength(0);
    expect(blank.warnings.join(' ')).toMatch(/Skipped empty file/);
    // A zero-byte file is refused by name, in the app's own words (see defect 1 in
    // docs/agent/findings/CSV_IMPORT_EDGE_CASES.md: it refuses the whole drop, not just this file).
    expect(() => parseOne('blank.csv', '')).toThrow(/is empty \(0 bytes\) and cannot be imported/);
    const oneLine = parseOne('one-line.csv', 'Name,Ear Tag');
    expect(oneLine.animals).toHaveLength(0);
    expect(oneLine.warnings.join(' ')).toMatch(/contained no data rows/);
  });

  it('imports a ten-thousand-row file', () => {
    const lines = ['Name,Ear Tag'];
    for (let i = 1; i <= 10_000; i += 1) lines.push(`Rabbit ${i},T-${i}`);
    const preview = parseOne('big.csv', lines.join('\n'));
    expect(preview.animals).toHaveLength(10_000);
  });

  it('keeps a row with fewer cells than the header, and the good rows beside it', () => {
    const preview = parseOne(
      'herd.csv',
      ['Name,Ear Tag,Breed', 'Bramble,BR-1', 'Clover,CL-2,New Zealand Red'].join('\n')
    );
    expect(preview.animals).toHaveLength(2);
    expect(preview.animals[0].name).toBe('Bramble');
    expect(preview.animals[1].breed).toBe('New Zealand Red');
  });

  it('drops a row that names nobody, and says nothing about it (defect 2)', () => {
    // A row with a missing name and tag, or a comma-only row, is skipped in silence today. The
    // preview says how many animals it read, never how many rows it left behind.
    const preview = parseOne(
      'herd.csv',
      ['Name,Ear Tag', 'Bramble,BR-1', ',,', 'Clover,CL-2'].join('\n')
    );
    expect(preview.animals).toHaveLength(2);
    expect(preview.warnings.join(' ')).not.toMatch(/1 row|skipped 1/i);
  });

  it('keeps an unquoted comma in a name shifting the later columns (defect 3, walk R8)', () => {
    const preview = parseOne(
      'herd.csv',
      ['Name,Sire,Dam,Notes', 'Bramble, John Smith,Flint,Juniper,my note'].join('\n')
    );
    // The reader cannot know the comma belonged to the name: the dam cell becomes the notes, the
    // keeper's own note is dropped, and a placeholder parent is invented from the shifted cells.
    // The walk recorded this as R8; it is defect 3 in the findings file.
    const subject = preview.animals.find((animal) => animal.name === 'Bramble');
    expect(subject?.notes).toBe('Juniper');
    expect(subject?.damId).toBeTruthy();
    expect(preview.placeholderAncestorsCreated).toBeGreaterThan(0);
    expect(JSON.stringify(preview.animals)).not.toContain('my note');
    expect(preview.warnings.join(' ')).not.toMatch(/column|shift/i);
  });

  it('takes a species and a breed it does not know, and keeps a mixed file in two species', () => {
    const preview = parseOne(
      'herd.csv',
      [
        'Name,Ear Tag,Species,Breed',
        'Bramble,BR-1,Rabbit,Snuffle',
        'Maisie,MG-1,Goat,Boer',
      ].join('\n')
    );
    expect(preview.animals.map((a) => a.species)).toEqual(['Rabbit', 'Goat']);
    expect(preview.animals[0].breed).toBe('Snuffle');
    expect(preview.speciesDetected.sort()).toEqual(['Goat', 'Rabbit']);
  });
});
