/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Evans XML exit, price and buyer fields (EVANS-READER-1). Invented records only: a record's death
 * date, sale price, asking price and buyer must be read by the reader, survive the review step and
 * reach the animal the keeper confirms.
 */
import { describe, expect, it } from 'vitest';
import { getPlatformImporterById } from '../importers/registry';
import {
  mapEvansAnimalsToImportRows,
  parseEvansXml,
} from '../importers/evans/evansReader';
import { makeEmptySnapshot } from './testFixtures';

const EXIT_FIXTURE = `<ExportedData>
<Header>
<Species>Rabbit</Species>
</Header>
<Animals>
<Record>
<CID>301</CID><Ear_Num>X1</Ear_Num><Name>SOLD DOE</Name><Sex>Doe</Sex><Storage_Area>Active_I:Active</Storage_Area><DOD>2025-02-03</DOD><DODTag>=</DODTag><SoldFor>37.5</SoldFor><BuyerKey>1</BuyerKey><DateSold>2024-11-02</DateSold>
</Record>
<Record>
<CID>302</CID><Ear_Num>X2</Ear_Num><Name>LISTED BUCK</Name><Sex>Buck</Sex><Storage_Area>Active_I:Active</Storage_Area><ForSalePrice>133</ForSalePrice>
</Record>
</Animals>
<Contacts>
<Record>
<ID>1</ID><LastName>Doe</LastName><FirstName>Jane</FirstName><Rabbitry>Doe Rabbitry</Rabbitry>
</Record>
</Contacts>
</ExportedData>`;

/** A record whose death date and buyer key cannot be read or resolved. */
const BAD_EXIT_FIXTURE = `<ExportedData>
<Animals>
<Record>
<CID>203</CID><Ear_Num>E3</Ear_Num><Name>EXIT THREE</Name><Sex>Buck</Sex><DOD>not a date</DOD><BuyerKey>99</BuyerKey>
</Record>
</Animals>
<Contacts>
</Contacts>
</ExportedData>`;

describe('Evans XML exit fields', () => {
  it('reads DOD, SoldFor, ForSalePrice and the buyer name from Contacts', () => {
    const result = parseEvansXml(EXIT_FIXTURE);

    expect(result.ok).toBe(true);
    expect(result.problems).toEqual([]);
    const [first, second] = result.animals;
    expect(first?.deceasedDateIso).toBe('2025-02-03');
    expect(first?.salePriceCents).toBe(3750);
    expect(first?.soldDateIso).toBe('2024-11-02');
    expect(first?.buyerKey).toBe('1');
    expect(first?.buyerName).toBe('Jane Doe');
    expect(second?.deceasedDateIso).toBeUndefined();
    expect(second?.salePriceCents).toBeUndefined();
    expect(second?.askingPriceCents).toBe(13300);

    const rows = mapEvansAnimalsToImportRows(result.animals);
    expect(rows[0]?.deceasedDateIso).toBe('2025-02-03');
    expect(rows[0]?.salePriceCents).toBe(3750);
    expect(rows[0]?.buyerName).toBe('Jane Doe');
    expect(rows[1]?.askingPriceCents).toBe(13300);
    expect(rows[1]?.deceasedDateIso).toBeUndefined();
  });

  it('reports an unreadable death date and a buyer key with no contact instead of guessing', () => {
    const result = parseEvansXml(BAD_EXIT_FIXTURE);

    expect(result.ok).toBe(false);
    expect(result.animals[0]?.deceasedDateIso).toBeUndefined();
    expect(result.animals[0]?.buyerName).toBeUndefined();
    expect(result.problems.map((problem) => problem.code).sort()).toEqual([
      'invalid-field',
      'unresolved-buyer',
    ]);
    const invalid = result.problems.find((problem) => problem.code === 'invalid-field');
    expect(invalid?.field).toBe('DOD');
    expect(invalid?.message).toMatch(/readable date/i);
    const buyer = result.problems.find((problem) => problem.code === 'unresolved-buyer');
    expect(buyer?.field).toBe('BuyerKey');
    expect(buyer?.key).toBe('99');
  });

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
