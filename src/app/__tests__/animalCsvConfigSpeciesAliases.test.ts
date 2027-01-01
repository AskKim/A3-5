/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Species-neutral column names and the weight unit a full export writes beside the weight.
 */
import { describe, expect, it } from 'vitest';
import { parseAndValidateCsv } from '@features/csv-importer/csvImporter';
import { makeAnimal } from '../../domain/__tests__/testFixtures';
import { createAnimalCsvExportSchema, createAnimalCsvSchemaConfig } from '../animalCsvConfig';

describe('animal CSV species-neutral columns', () => {
  it('reads stallion and mare parent columns', () => {
    const result = parseAndValidateCsv(
      'Name,Tattoo,Stallion,Mare\nBramble,G-1,S-1,D-1\n',
      createAnimalCsvSchemaConfig({ fallbackSpecies: 'Goat' })
    );

    expect(result.issues).toEqual([]);
    expect(result.validRecords[0]?.sireId).toBe('S-1');
    expect(result.validRecords[0]?.damId).toBe('D-1');
  });

  it('writes the weight unit it used beside the weight', () => {
    const schema = createAnimalCsvExportSchema({ weightUnit: 'kg' });
    const column = schema.columns.find((entry) => entry.key === 'weightUnit');

    expect(column?.header).toBe('Weight Unit');
    expect(column?.format(makeAnimal('a-1', { weightGrams: 1000 }))).toBe('kg');
  });
});
