/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * `parseAncestorTextLines` is shared by every pedigree reader (CSV ancestor refs and scanned
 * charts), so its guesses — the unlabelled colour word and the "a labelled token is not a
 * colour" exclusion — are pinned here rather than only through one importer's end-to-end output.
 */

import { describe, expect, it } from 'vitest';
import { parseAncestorTextLines } from '../importers/pedigreeImportEngine';

describe('parseAncestorTextLines', () => {
  it('still takes an unlabelled colour word on a later line as the variety', () => {
    const meta = parseAncestorTextLines(['Oak King', 'Broken Red'], 'Unknown');

    expect(meta.name).toBe('Oak King');
    expect(meta.variety).toBe('Broken Red');
  });

  it('keeps a long ancestor name whole up to the stored limit', () => {
    const longName = 'A'.repeat(400);
    const meta = parseAncestorTextLines([longName], 'Unknown');

    expect(meta.name).toBe(longName);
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

  it('reads a cell of headings alone as a tag, not as a name', () => {
    const meta = parseAncestorTextLines(['Ear Tag: CP-1', 'Sex: Doe'], 'Female');

    expect(meta.name).toBe('CP-1');
    expect(meta.tattoo).toBe('CP-1');
    expect(meta.sex).toBe('Female');
  });
});
