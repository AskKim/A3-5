/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * T4 of the round-trip order: a birth date the spreadsheet reader cannot read must not vanish in
 * silence, and a cut date must not be completed into a full one. `2025-02-30` is not a date,
 * `2023-01` is half a date, and `04/01/2024` is read month first by guess — each needs one plain
 * sentence that names the file and the count.
 */

import { describe, expect, it } from 'vitest';
import { UniversalPedigreeImporter } from '../importers/universalPedigreeImporter';
import { makeEmptySnapshot } from './testFixtures';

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

describe('a birth date the spreadsheet reader cannot take as written', () => {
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
