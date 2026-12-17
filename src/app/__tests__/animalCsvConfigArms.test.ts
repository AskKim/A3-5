/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Behaviour of the animal CSV column configuration: a status alias normalises, an unreadable birth
 * date is refused with the keeper sentence, and exported parents, weights and default units follow
 * the record the keeper sees.
 */
import { describe, expect, it } from 'vitest';
import { parseAndValidateCsv } from '@features/csv-importer/csvImporter';
import { formatWeight } from '@domain/models';
import { makeAnimal } from '../../domain/__tests__/testFixtures';
import { createAnimalCsvExportSchema, createAnimalCsvSchemaConfig } from '../animalCsvConfig';

describe('animal CSV schema configuration arms', () => {
  const schema = createAnimalCsvSchemaConfig({ fallbackSpecies: 'Rabbit' });

  it('normalises a status alias and keeps a blank birth date valid', () => {
    const statusResult = parseAndValidateCsv('Animal Name,Status\nBramble,Sold\n', schema);
    expect(statusResult.validRecords[0]?.status).toBe('Sold');

    const blankDate = parseAndValidateCsv('Animal Name,Birth Date (DOB)\nBramble,\n', schema);
    expect(blankDate.validRecords[0]?.birthDateIso).toBe('');
    expect(blankDate.issues.filter((issue) => issue.severity === 'error')).toEqual([]);
  });

  it('refuses an unrecognised birth date with the keeper sentence', () => {
    const result = parseAndValidateCsv('Animal Name,Birth Date (DOB)\nBramble,next tuesday\n', schema);

    expect(result.validRecords).toHaveLength(0);
    expect(result.issues).toContainEqual(
      expect.objectContaining({
        severity: 'error',
        message: 'Unrecognized birth date format',
      })
    );
  });
});

describe('animal CSV export schema formatting', () => {
  const formatColumn = (
    schema: ReturnType<typeof createAnimalCsvExportSchema>,
    key: string
  ): ((animal: ReturnType<typeof makeAnimal>) => unknown) => {
    const column = schema.columns.find((entry) => entry.key === key);
    if (!column) throw new Error(`missing export column ${key}`);
    return column.format;
  };

  it('formats a sire or dam from the lookup with every honest fallback', () => {
    const withTattoo = makeAnimal('sire-1', { name: 'Clover', tattoo: 'S-1' });
    const noTattoo = makeAnimal('dam-1', { name: 'Hazel', tattoo: '' });
    const byId = new Map([
      [withTattoo.id, withTattoo],
      [noTattoo.id, noTattoo],
    ]);
    const schema = createAnimalCsvExportSchema({ animalById: byId });
    const sire = formatColumn(schema, 'sireId');
    const dam = formatColumn(schema, 'damId');

    expect(sire(makeAnimal('child', { sireId: 'sire-1' }))).toBe('Clover (S-1)');
    expect(dam(makeAnimal('child', { damId: 'dam-1' }))).toBe('Hazel');
    expect(sire(makeAnimal('child', { sireId: 'ghost-id' }))).toBe('ghost-id');
    expect(sire(makeAnimal('child', { sireId: '   ' }))).toBe('');
  });

  it('exports a blank weight for zero grams and the chosen unit for a positive weight', () => {
    const defaultSchema = createAnimalCsvExportSchema();
    const kgSchema = createAnimalCsvExportSchema({ weightUnit: 'kg' });
    const defaultWeight = formatColumn(defaultSchema, 'weight');
    const kgWeight = formatColumn(kgSchema, 'weight');

    expect(defaultWeight(makeAnimal('a-1', { weightGrams: 0 }))).toBe('');
    expect(defaultWeight(makeAnimal('a-2', { weightGrams: 1000 }))).toBe(formatWeight(1000, 'lbs_oz'));
    expect(kgWeight(makeAnimal('a-3', { weightGrams: 1000 }))).toBe(formatWeight(1000, 'kg'));
  });
});
