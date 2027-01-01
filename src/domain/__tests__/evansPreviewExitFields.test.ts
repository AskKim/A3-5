/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Evans XML preview exit, price and buyer fields (EVANS-READER-1 part 2 row 2). Invented records
 * only: a record's death date, sale price, asking price and buyer must survive the review step and
 * reach the animal the keeper confirms.
 */
import { describe, expect, it } from 'vitest';
import { getPlatformImporterById } from '../importers/registry';
import { makeEmptySnapshot } from './testFixtures';

const EXIT_FIXTURE = `<ExportedData>
<Header>
<Species>Rabbit</Species>
</Header>
<Animals>
<Record>
<CID>301</CID><Ear_Num>X1</Ear_Num><Name>SOLD DOE</Name><Sex>Doe</Sex><Storage_Area>Active_I:Active</Storage_Area><DOD>2025-02-03</DOD><SoldFor>37.5</SoldFor><BuyerKey>1</BuyerKey>
</Record>
<Record>
<CID>302</CID><Ear_Num>X2</Ear_Num><Name>LISTED BUCK</Name><Sex>Buck</Sex><Storage_Area>Active_I:Active</Storage_Area><ForSalePrice>133</ForSalePrice>
</Record>
</Animals>
<Contacts>
<Record>
<ID>1</ID><LastName>Doe</LastName><FirstName>Jane</FirstName>
</Record>
</Contacts>
</ExportedData>`;

describe('Evans XML preview exit fields', () => {
  it('carries the death date, prices and buyer name into the previewed animals', () => {
    const preview = getPlatformImporterById('evans-xml').parse(
      [{ fileName: 'Sample.XML', bytes: new TextEncoder().encode(EXIT_FIXTURE) }],
      makeEmptySnapshot(),
      { fallbackSpeciesName: 'Rabbit' }
    );

    expect(preview.warnings).toEqual([]);
    const sold = preview.animals.find((animal) => animal.tattoo === 'X1');
    const listed = preview.animals.find((animal) => animal.tattoo === 'X2');
    expect(sold).toMatchObject({
      deceasedDateIso: '2025-02-03',
      salePriceCents: 3750,
      buyerName: 'Jane Doe',
    });
    expect(listed?.askingPriceCents).toBe(13300);
    expect(listed?.deceasedDateIso).toBeUndefined();
    expect(listed?.salePriceCents).toBeUndefined();
  });
});
