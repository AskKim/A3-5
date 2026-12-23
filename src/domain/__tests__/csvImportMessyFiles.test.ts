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

/**
 * Walk `TEN_MINUTES R8`: one unquoted comma inside a name, so the row carries five cells under a
 * four-cell header. Before IMP-624 the reader filled by position, dropped the overflow and moved
 * every later value one column left.
 */
const WALK_R8_FILE = ['Name,Sire,Dam,Notes', 'Bramble, John Smith,Flint,Juniper,my note'].join('\n');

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

  it('names the broken data row and field, not the header, when a quoted field never closes', () => {
    const preview = parseOne(
      'broken-row.csv',
      ['Name,Ear Tag,Notes', 'Bramble,BR-1,ok', '"Clover,CL-2,opened'].join('\n')
    );
    expect(preview.animals).toHaveLength(0);
    expect(preview.warnings).toContain(
      'In "broken-row.csv", a quoted field starts on row 3 and is never closed. Add the closing quote or remove it, then try again.'
    );
    expect(preview.warnings.join(' ')).not.toMatch(/Check that it is a spreadsheet with a header row/);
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
    expect(preview.warnings.join(' ')).toMatch(/No Name or ID column/);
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

  it('answers a blank file, a one-line file and a zero-byte file of its own', () => {
    const blank = parseOne('blank.csv', '   \n');
    expect(blank.animals).toHaveLength(0);
    expect(blank.warnings.join(' ')).toMatch(/Skipped empty file/);
    // IMP-622: a zero-byte file is skipped by name and no longer ends the drop.
    const empty = parseOne('blank.csv', '');
    expect(empty.animals).toHaveLength(0);
    expect(empty.warnings.join(' ')).toMatch(/Skipped the empty file "blank\.csv"/);
    const oneLine = parseOne('one-line.csv', 'Name,Ear Tag');
    expect(oneLine.animals).toHaveLength(0);
    expect(oneLine.warnings.join(' ')).toMatch(/has no rows/);
  });

  it('imports the other files when one file in the drop is empty (IMP-622)', () => {
    const preview = UniversalPedigreeImporter.parse(
      [
        file('herd.csv', 'Name,Ear Tag\nBramble,BR-1\n'),
        file('blank.csv', new Uint8Array()),
        file('second.csv', 'Name,Ear Tag\nClover,CL-2\n'),
        file('third.csv', 'Name,Ear Tag\nDaisy,DA-3\n'),
      ],
      makeEmptySnapshot(),
      { fallbackSpeciesName: 'Rabbit' }
    );
    expect(preview.animals.map((animal) => animal.tattoo)).toEqual(['BR-1', 'CL-2', 'DA-3']);
    const aboutTheEmptyFile = preview.warnings.filter((warning) => warning.includes('blank.csv'));
    expect(aboutTheEmptyFile).toHaveLength(1);
    expect(aboutTheEmptyFile[0]).toMatch(/Skipped the empty file "blank\.csv"/);
    expect(aboutTheEmptyFile[0]).toMatch(/3 other files did import/);
    expect(preview.warnings.join(' ')).not.toMatch(/cannot be imported/);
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

  it('counts the rows that name nobody, and says nothing when there are none (IMP-623)', () => {
    const preview = parseOne(
      'herd.csv',
      ['Name,Ear Tag', 'Bramble,BR-1', ',,', 'Clover,CL-2', ',,'].join('\n')
    );
    expect(preview.animals).toHaveLength(2);
    expect(preview.warnings.join(' ')).toMatch(/2 rows named no animal and were skipped/);

    const clean = parseOne('herd.csv', ['Name,Ear Tag', 'Bramble,BR-1'].join('\n'));
    expect(clean.warnings.join(' ')).not.toMatch(/named no animal/);
  });

  it('says one row named no animal in the singular, and says what to do about a bad date', () => {
    const oneBlank = parseOne(
      'herd.csv',
      ['Name,Ear Tag,Birth Date', 'Bramble,BR-1,not-a-date', ',,'].join('\n')
    );
    expect(oneBlank.warnings.join(' ')).toMatch(/\b1 row named no animal and was skipped/);
    expect(oneBlank.warnings.join(' ')).toMatch(/Check the birth dates in Edit/);
  });

  it('refuses a row with one more cell than the header, and keeps the good rows (IMP-624, walk R8)', () => {
    const table = parseDelimitedTable(WALK_R8_FILE);
    expect(table.rows).toHaveLength(0);
    expect(table.warnings.join(' ')).toMatch(/row 2 has 5 cells but the header has 4/);

    const preview = parseOne('herd.csv', WALK_R8_FILE);
    expect(preview.animals).toHaveLength(0);
    expect(preview.warnings.join(' ')).toMatch(/herd\.csv/);
    expect(preview.warnings.join(' ')).toMatch(/row 2 has 5 cells but the header has 4/);
    expect(preview.placeholderAncestorsCreated).toBe(0);

    // The row beside it still imports: a long row is refused, the file is not.
    const withGoodRows = parseOne(
      'herd.csv',
      ['Name,Ear Tag', 'Bramble,BR-1', 'Clover,CL-2,extra', 'Daisy,DA-3'].join('\n')
    );
    expect(withGoodRows.animals.map((animal) => animal.tattoo)).toEqual(['BR-1', 'DA-3']);
    expect(withGoodRows.warnings.join(' ')).toMatch(/row 3 has 3 cells but the header has 2/);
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

  it('keeps an animal with an unreadable Sex cell as Unknown and names the file in one warning (MESSY-5)', () => {
    const preview = parseOne(
      'number-as-word.csv',
      ['Name,Tattoo,Sex,Breed,DOB', 'Number Sex,NUM-1,3,New Zealand Red,2023-10-05'].join('\n')
    );
    expect(preview.animals).toHaveLength(1);
    expect(preview.animals[0].name).toBe('Number Sex');
    expect(preview.animals[0].sex).toBe('Unknown');
    expect(preview.warnings).toContain(
      'In "number-as-word.csv", 1 sex value could not be read and was saved as Unknown. Set sex in Edit.'
    );
  });

  it('counts unreadable Sex cells and leaves blank or already-Unknown cells quiet (MESSY-5)', () => {
    const preview = parseOne(
      'bad-sexes.csv',
      [
        'Name,Tattoo,Sex',
        'One,T-1,3',
        'Two,T-2,nonsense',
        'Three,T-3,Unknown',
        'Four,T-4,',
        'Five,T-5,Doe',
      ].join('\n')
    );
    expect(preview.animals.map((a) => a.sex)).toEqual([
      'Unknown',
      'Unknown',
      'Unknown',
      'Unknown',
      'Female',
    ]);
    expect(preview.warnings).toContain(
      'In "bad-sexes.csv", 2 sex values could not be read and were saved as Unknown. Set sex in Edit.'
    );
    expect(preview.warnings.filter((w) => /sex value/.test(w))).toHaveLength(1);
  });
});
