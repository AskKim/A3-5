/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: T8. A spreadsheet whose only columns are Colour, Age and Notes reads no
 * animal at all, yet the import said every animal "is named after its tag ... check the review list" —
 * and the review list was empty. This check makes an empty review list say so.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * A table with no name column and no tag column cannot produce an animal, so the "named after its tag"
 * sentence is replaced by the one that fits: "No name or ear tag column was found in <file>, so no
 * animal could be read." A table that has a tag column keeps the current sentence. Run with
 * `npx vitest run src/domain/__tests__/csvNoNameColumnSentence.test.ts`.
 */

import { describe, expect, it } from 'vitest';
import { UniversalPedigreeImporter } from '../importers/universalPedigreeImporter';
import { makeEmptySnapshot } from './testFixtures';

const importCsv = (fileName: string, text: string) =>
  UniversalPedigreeImporter.parse(
    [{ fileName, bytes: new TextEncoder().encode(text) }],
    makeEmptySnapshot(),
    { fallbackSpeciesName: 'Rabbit' }
  );

describe('the no-name-column warning matches the review list', () => {
  it('says no animal could be read when the table has neither a name nor a tag column', () => {
    const preview = importCsv(
      'import-audit-no-name-or-tag.csv',
      ['Colour,Age,Notes', 'Blue,2 years,gentle', 'Red,1 year,shy'].join('\r\n')
    );

    expect(preview.animals).toHaveLength(0);
    expect(preview.warnings).toEqual([
      'No name or ear tag column was found in import-audit-no-name-or-tag.csv, so no animal could be read.',
    ]);
  });

  it('keeps the current sentence when the table has a tag column and a review list', () => {
    const preview = importCsv('herd.csv', 'Tattoo,Weight\r\nB12,2.4\r\nC7,1.9\r\n');

    expect(preview.animals).toHaveLength(2);
    expect(preview.warnings).toEqual([
      'No name column was found in herd.csv. Each animal from that table is named after its tag (tattoo or registration number); check the review list before merging.',
    ]);
  });
});
