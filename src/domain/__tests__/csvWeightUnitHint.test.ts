/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * A spreadsheet that says `Weight (kg)` means kilograms. Read as pounds, the number would put a
 * wrong weight in a pedigree, so the header decides the unit unless a unit column says otherwise.
 */
import { describe, expect, it } from 'vitest';
import { detectWeightUnitHint, resolveCsvColumnAssignments } from '../importers/csvColumnMapper';
import { UniversalPedigreeImporter } from '../importers/universalPedigreeImporter';
import { makeEmptySnapshot } from './testFixtures';

function importCsv(csv: string) {
  return UniversalPedigreeImporter.parse(
    [{ fileName: 'herd.csv', bytes: new TextEncoder().encode(csv) }],
    makeEmptySnapshot(),
    { fallbackSpeciesName: 'Rabbit' }
  );
}

describe('a weight column that names its unit', () => {
  it('reads the unit out of the header', () => {
    expect(detectWeightUnitHint('Weight (kg)')).toBe('kg');
    expect(detectWeightUnitHint('weight, kg')).toBe('kg');
    expect(detectWeightUnitHint('Weight (lbs)')).toBe('lb');
    expect(detectWeightUnitHint('Weight_Grams')).toBe('g');
    expect(detectWeightUnitHint('Weight')).toBeUndefined();
    expect(detectWeightUnitHint('Breed')).toBeUndefined();
  });

  it('converts kilograms to grams and reads a plain pounds column as pounds', () => {
    const kg = importCsv('Name,Ear Tag,Weight (kg)\nClover,R-1,4.2\n');
    expect(kg.animals[0].weightGrams).toBe(4200);

    const lb = importCsv('Name,Ear Tag,Weight\nClover,R-1,4.2\n');
    expect(lb.animals[0].weightGrams).toBeGreaterThan(1800);
    expect(lb.animals[0].weightGrams).toBeLessThan(2000);
  });

  it('lets a mapped unit column override the header', () => {
    const resolution = resolveCsvColumnAssignments(['Name', 'Weight (kg)', 'Weight Unit'], []);
    expect(resolution.weightUnitHint).toBe('kg');

    const preview = importCsv('Name,Ear Tag,Weight (kg),Weight Unit\nClover,R-1,4.2,lb\n');
    expect(preview.animals[0].weightGrams).toBeGreaterThan(1800);
    expect(preview.animals[0].weightGrams).toBeLessThan(2000);
  });

  it('keeps the exact grams column exact whatever the header says', () => {
    const preview = importCsv('Name,Ear Tag,Weight (kg),Weight_Grams\nClover,R-1,4.2,4200\n');
    expect(preview.animals[0].weightGrams).toBe(4200);
  });
});
