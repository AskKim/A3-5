/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A keeper's own export carries columns beyond the pedigree — rufus intensity,
 * ownership, the sold/culled/deceased dates, the buyer and the exact weight in grams. Reading them
 * back must put the same record in the preview, and take the grams column over the rounded label.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `src/domain/__tests__/universalPedigreeImporterLifecycleColumns.test.ts` (IMP-605)
 *
 * Main added the lifecycle/exact-weight columns to `universalPedigreeImporter.ts`; this suite drives
 * them through the public `UniversalPedigreeImporter.parse` CSV path and asserts the animal a keeper
 * reads back.
 */

import { describe, expect, it } from 'vitest';
import { UniversalPedigreeImporter } from '../importers/universalPedigreeImporter';
import { makeAnimal, makeEmptySnapshot } from './testFixtures';

function csv(rows: string[]): { fileName: string; bytes: Uint8Array } {
  return {
    fileName: 'herd-export.csv',
    bytes: new TextEncoder().encode(rows.join('\n')),
  };
}

describe('UniversalPedigreeImporter — lifecycle columns', () => {
  it('keeps the lifecycle record and the exact grams a keeper exported', () => {
    const preview = UniversalPedigreeImporter.parse(
      [
        csv([
          'Species,Name,Ear_Tag,Sex,Birth_Date,Weight,Weight_Grams,Rufus_Intensity,Ownership,Attention,Culled,Cull_Date,Cull_Reason,Sold_Date,Sale_Price,Buyer,Deceased_Date,Death_Cause',
          'Rabbit,Maple,MP-1,Doe,2025-03-04,10 lb 4 oz,4650,High,Owned,Yes,No,,,2026-01-10,125.50,Ada Lovelace,,',
        ]),
      ],
      makeEmptySnapshot(),
      { fallbackSpeciesName: 'Rabbit' }
    );

    expect(preview.animals).toHaveLength(1);
    const maple = preview.animals[0];
    expect(maple.name).toBe('Maple');
    expect(maple.weightGrams).toBe(4650);
    expect(maple.rufusLevel).toBe('High');
    expect(maple.ownershipType).toBe('Owned');
    expect(maple.needsAttention).toBe(true);
    expect(maple.culled).toBe(false);
    expect(maple.soldDateIso).toContain('2026-01-10');
    expect(maple.salePriceCents).toBe(12550);
    expect(maple.buyerName).toBe('Ada Lovelace');
  });

  it('records a culled and a deceased animal with their dates, reasons and causes', () => {
    const preview = UniversalPedigreeImporter.parse(
      [
        csv([
          'Species,Name,Ear_Tag,Sex,Culled,Cull_Date,Cull_Reason,Deceased_Date,Death_Cause',
          'Rabbit,Clover,CL-2,Buck,Yes,2026-02-01,Injury,,',
          'Rabbit,Star,ST-3,Doe,No,,,2026-02-14,Illness',
        ]),
      ],
      makeEmptySnapshot(),
      { fallbackSpeciesName: 'Rabbit' }
    );

    const clover = preview.animals.find((animal) => animal.name === 'Clover');
    expect(clover?.culled).toBe(true);
    expect(clover?.cullDateIso).toContain('2026-02-01');
    expect(clover?.cullReason).toBe('Injury');

    const star = preview.animals.find((animal) => animal.name === 'Star');
    expect(star?.deceasedDateIso).toContain('2026-02-14');
    expect(star?.deathCause).toBe('Illness');
  });

  it('falls back to the human weight label when no grams column is present', () => {
    const preview = UniversalPedigreeImporter.parse(
      [
        csv([
          'Species,Name,Ear_Tag,Sex,Weight,Weight_Unit',
          'Rabbit,Willow,WL-4,Doe,2 kg,kg',
        ]),
      ],
      makeEmptySnapshot(),
      { fallbackSpeciesName: 'Rabbit' }
    );

    expect(preview.animals[0].weightGrams).toBe(2000);
  });

  it('fills the lifecycle fields of an animal the keeper already has', () => {
    const existing = makeAnimal('existing-1', {
      name: 'Maple',
      tattoo: 'MP-1',
      rufusLevel: undefined,
      ownershipType: undefined,
      culled: undefined,
      soldDateIso: undefined,
      salePriceCents: undefined,
      buyerName: undefined,
      deceasedDateIso: undefined,
      deathCause: undefined,
    });
    const snapshot = makeEmptySnapshot({ animals: [existing] });

    const preview = UniversalPedigreeImporter.parse(
      [
        csv([
          'Species,Name,Ear_Tag,Sex,Rufus_Intensity,Ownership,Culled,Sold_Date,Sale_Price,Buyer,Deceased_Date,Death_Cause',
          'Rabbit,Maple,MP-1,Doe,Medium,Owned,Yes,2026-03-01,90,Ada Lovelace,2026-04-02,Age',
        ]),
      ],
      snapshot,
      { fallbackSpeciesName: 'Rabbit' }
    );

    const maple = preview.animals.find((animal) => animal.name === 'Maple');
    expect(maple?.id).toBe('existing-1');
    expect(maple?.rufusLevel).toBe('Medium');
    expect(maple?.ownershipType).toBe('Owned');
    expect(maple?.culled).toBe(true);
    expect(maple?.soldDateIso).toContain('2026-03-01');
    expect(maple?.salePriceCents).toBe(9000);
    expect(maple?.buyerName).toBe('Ada Lovelace');
    expect(maple?.deceasedDateIso).toContain('2026-04-02');
    expect(maple?.deathCause).toBe('Age');
  });
});
