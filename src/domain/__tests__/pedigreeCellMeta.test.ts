/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * `parseAncestorTextLines` is shared by every pedigree reader (Evans header/cells and the CSV
 * ancestor refs), so its two guesses — the unlabelled colour word and the "a labelled token is not a
 * colour" exclusion — are pinned here rather than only through one importer's end-to-end output.
 */

import { describe, expect, it } from 'vitest';
import { EvansPedigreeImporter } from '../importers/evansPedigreeImporter';
import { parseAncestorTextLines } from '../importers/pedigreeImportEngine';
import { makeEmptySnapshot } from './testFixtures';

function encodeUtf8(text: string): Uint8Array {
  return new TextEncoder().encode(text);
}

describe('parseAncestorTextLines', () => {
  it('still takes an unlabelled colour word on a later line as the variety', () => {
    const meta = parseAncestorTextLines(['Oak King', 'Broken Red'], 'Unknown');

    expect(meta.name).toBe('Oak King');
    expect(meta.variety).toBe('Broken Red');
  });

  it('never borrows a labelled line as the variety', () => {
    const meta = parseAncestorTextLines(['Oak King', 'Name: Copper', 'Ear Tag: CP-1'], 'Unknown');

    expect(meta.variety).toBe('');
  });

  it('still reads a labelled colour and the combined Breed & Variety line', () => {
    const meta = parseAncestorTextLines(
      ['Name: Copper', 'Breed & Variety: New Zealand, Broken Red', 'Color: Blue'],
      'Unknown'
    );

    expect(meta.breed).toBe('New Zealand');
    expect(meta.variety).toBe('Broken Red');
  });

  it('reads an unlabelled colour inside an Evans ancestor cell', () => {
    const chart =
      '<html><body><div>Name: Copper</div><div>Ear Tag: CP-1</div>' +
      '<table>' +
      '<tr><td rowspan="4">Name: Copper<br>Ear Tag: CP-1</td>' +
      '<td rowspan="2">Name: Oak King<br>Ear Tag: OK-01<br>Broken Red</td>' +
      '<td>Name: Senior Sire<br>Ear Tag: SS-01</td></tr>' +
      '<tr><td>Name: Senior Dam<br>Ear Tag: SD-01</td></tr>' +
      '<tr><td rowspan="2">Name: Valley Queen<br>Ear Tag: VQ-02</td>' +
      '<td>Name: Maternal Grandsire<br>Ear Tag: MS-01</td></tr>' +
      '<tr><td>Name: Maternal Granddam<br>Ear Tag: MD-01</td></tr>' +
      '</table></body></html>';

    const preview = EvansPedigreeImporter.parse(
      [{ fileName: 'copper-variety.htm', bytes: encodeUtf8(chart) }],
      makeEmptySnapshot(),
      { fallbackSpeciesName: 'Rabbit' }
    );

    const sire = preview.animals.find((animal) => animal.tattoo === 'OK-01');
    expect(sire?.variety).toBe('Broken Red');
    expect(sire?.name).toBe('Oak King');
  });
});
