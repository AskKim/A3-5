/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Behaviour of the animal CSV column configuration: a status or sex alias normalises, an unreadable
 * birth date is refused with the keeper sentence, a sparse row or a duplicated header still maps
 * honestly, and exported parents, weights, units and every column follow the record the keeper sees.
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

    const blankDate = parseAndValidateCsv('Animal Name,Birth Date\nBramble,\n', schema);
    expect(blankDate.validRecords[0]?.birthDateIso).toBe('');
    expect(blankDate.issues.filter((issue) => issue.severity === 'error')).toEqual([]);
  });

  it('refuses an unrecognised birth date with the keeper sentence', () => {
    const result = parseAndValidateCsv('Animal Name,Birth Date\nBramble,next tuesday\n', schema);

    expect(result.validRecords).toHaveLength(0);
    expect(result.issues).toContainEqual(
      expect.objectContaining({
        severity: 'error',
        message: 'Unrecognized birth date format',
      })
    );
  });

  it('names a blank dot date as a date the file does not settle, and keeps the sentence for any other unreadable date', () => {
    const unsettled = parseAndValidateCsv('Animal Name,Birth Date\nBramble,03.05.2024\n', schema);

    expect(unsettled.validRecords).toHaveLength(0);
    expect(unsettled.skippedRowCount).toBe(1);
    expect(unsettled.issues).toHaveLength(1);
    expect(unsettled.issues[0]).toMatchObject({
      rowIndex: 1,
      field: 'birthDateIso',
      severity: 'error',
      message: 'A date the file does not settle is not read.',
    });

    const unreadable = parseAndValidateCsv('Animal Name,Birth Date\nBramble,next tuesday\n', schema);
    expect(unreadable.validRecords).toHaveLength(0);
    expect(unreadable.issues).toHaveLength(1);
    expect(unreadable.issues[0]).toMatchObject({
      rowIndex: 1,
      field: 'birthDateIso',
      severity: 'error',
      message: 'Unrecognized birth date format',
    });
  });

  it('reads a row with only a name and no optional columns', () => {
    const result = parseAndValidateCsv('Animal Name\nBramble\n', createAnimalCsvSchemaConfig());

    expect(result.issues).toEqual([]);
    expect(result.validRecords).toHaveLength(1);
    expect(result.validRecords[0]).toMatchObject({
      name: 'Bramble',
      tattoo: '',
      species: 'Rabbit',
      breed: '',
      variety: '',
      sex: 'Unknown',
      birthDateIso: '',
      weightGrams: 0,
      sireId: '',
      damId: '',
      registrationNumber: '',
      grandChampionNumber: '',
      legsCount: 0,
      genotypeRaw: '',
      cageLocation: '',
      breederName: '',
      ownerName: '',
      notes: '',
    });
  });

  it('uses the tag as the name when a row has no name column', () => {
    const result = parseAndValidateCsv('Ear Tag\nT-9\n', schema);

    expect(result.issues).toEqual([]);
    expect(result.validRecords[0]?.name).toBe('T-9');
    expect(result.validRecords[0]?.tattoo).toBe('T-9');
  });

  it('uses the fallback species and default weight unit when those columns are absent or blank', () => {
    const goatSchema = createAnimalCsvSchemaConfig({ fallbackSpecies: 'Goat', defaultWeightUnit: 'kg' });
    const explicitUnit = parseAndValidateCsv(
      'Animal Name,Weight,Weight Unit\nBramble,2,kg\n',
      goatSchema
    );
    const blankUnit = parseAndValidateCsv(
      'Animal Name,Weight,Weight Unit\nClover,2,\n',
      goatSchema
    );
    const noUnitColumn = parseAndValidateCsv('Animal Name,Weight\nHazel,2\n', goatSchema);

    expect(explicitUnit.validRecords[0]).toMatchObject({ species: 'Goat', weightGrams: 2000 });
    expect(blankUnit.validRecords[0]).toMatchObject({ species: 'Goat', weightGrams: 2000 });
    expect(noUnitColumn.validRecords[0]).toMatchObject({ species: 'Goat', weightGrams: 2000 });
  });

  it('maps a duplicated header honestly and keeps the first column unless an override fills from the second', () => {
    const duplicated = parseAndValidateCsv(
      'Animal Name,Animal Name,Weight,Weight Unit\nBramble,Bramble Two,2,kg\n',
      schema
    );

    expect(duplicated.headers).toEqual(['Animal Name', 'Animal Name (2)', 'Weight', 'Weight Unit']);
    expect(duplicated.issues).toEqual([]);
    expect(duplicated.validRecords[0]).toMatchObject({ name: 'Bramble', weightGrams: 2000 });

    const overridden = parseAndValidateCsv('Animal Name,Animal Name,Sex\n,Rascal,female\n', schema, {
      columnOverrides: { 'Animal Name (2)': 'name' },
    });

    expect(overridden.issues).toEqual([]);
    expect(overridden.validRecords[0]).toMatchObject({ name: 'Rascal', sex: 'Female' });
  });

  it('maps every optional column when the row supplies it and falls back on a blank species cell', () => {
    const result = parseAndValidateCsv(
      [
        'Animal Name,ID,Species,Breed,Variety / Color,Sex,Status,Birth Date,Weight,Weight Unit,Sire,Dam,Registration No.,Grand Champion No.,Show Legs,Genotype,Cage / Pen Location,Breeder Name,Owner Name,Notes',
        'Bramble,B-1,Goat,Boer,Brown,female,Sold,2024-03-02,2,kg,Clover,Hazel,REG-1,GC-7,4,A_,Pen 3,Ada,Owen,Calm',
        'Clover,C-2,,Rabbit,White,doe,Active,2025-01-01,2,kg,,,,,,,,,,',
      ].join('\n') + '\n',
      schema
    );

    expect(result.issues).toEqual([]);
    expect(result.validRecords).toHaveLength(2);
    expect(result.validRecords[0]).toMatchObject({
      name: 'Bramble',
      tattoo: 'B-1',
      species: 'Goat',
      breed: 'Boer',
      variety: 'Brown',
      sex: 'Female',
      status: 'Sold',
      birthDateIso: '2024-03-02',
      weightGrams: 2000,
      sireId: 'Clover',
      damId: 'Hazel',
      registrationNumber: 'REG-1',
      grandChampionNumber: 'GC-7',
      legsCount: 4,
      genotypeRaw: 'A_',
      cageLocation: 'Pen 3',
      breederName: 'Ada',
      ownerName: 'Owen',
      notes: 'Calm',
    });
    expect(result.validRecords[1]).toMatchObject({ name: 'Clover', species: 'Rabbit', sex: 'Female' });
  });

  it('defaults a missing legs count to zero when the importer supplies no value', () => {
    const record = schema.mapRecord(
      { name: 'Bramble' },
      { rowIndex: 1, rawRow: { 'Animal Name': 'Bramble' }, unmappedColumns: {} }
    );

    expect(record.name).toBe('Bramble');
    expect(record.legsCount).toBe(0);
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
    expect(sire(makeAnimal('child', { sireId: '' }))).toBe('');
  });

  it('formats every remaining column from the animal record', () => {
    const animal = makeAnimal('a-4', {
      name: 'Bramble',
      tattoo: 'B-4',
      species: 'Goat',
      breed: 'Boer',
      variety: 'Brown',
      sex: 'Female',
      status: 'Sold',
      birthDateIso: '2024-03-02',
      registrationNumber: 'REG-4',
      grandChampionNumber: 'GC-7',
      legsCount: 4,
      genotypeRaw: 'A_',
      cageLocation: 'Pen 3',
      breederName: 'Ada',
      ownerName: 'Owen',
      notes: 'Calm',
    });
    const schema = createAnimalCsvExportSchema();
    const expected: Record<string, unknown> = {
      name: 'Bramble',
      tattoo: 'B-4',
      species: 'Goat',
      breed: 'Boer',
      variety: 'Brown',
      sex: 'Female',
      status: 'Sold',
      birthDateIso: '2024-03-02',
      registrationNumber: 'REG-4',
      grandChampionNumber: 'GC-7',
      legsCount: 4,
      genotypeRaw: 'A_',
      cageLocation: 'Pen 3',
      breederName: 'Ada',
      ownerName: 'Owen',
      notes: 'Calm',
    };

    for (const [key, value] of Object.entries(expected)) {
      expect(formatColumn(schema, key)(animal)).toBe(value);
    }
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

  it('exports the exit, sale, death and cull fields so a full CSV loses nothing', () => {
    const exportSchema = createAnimalCsvExportSchema();
    const animal = makeAnimal('a-9', {
      soldDateIso: '2025-04-02',
      salePriceCents: 4500,
      buyerName: 'Nell',
      purchaseCostCents: 1200,
      forSale: true,
      askingPriceCents: 5000,
      saleNotes: 'Picked up at the fair',
      deceasedDateIso: '2026-01-30',
      deathCause: 'Age',
      culled: true,
      cullKind: 'Hard',
      cullDateIso: '2025-11-09',
      cullReason: 'Temperament',
      customFields: { herdTag: 'B-12' },
    });

    const expected: Record<string, string> = {
      soldDateIso: '2025-04-02',
      salePrice: '45.00',
      buyerName: 'Nell',
      purchaseCost: '12.00',
      forSale: 'yes',
      askingPrice: '50.00',
      saleNotes: 'Picked up at the fair',
      deceasedDateIso: '2026-01-30',
      deathCause: 'Age',
      culled: 'yes',
      cullKind: 'Hard',
      cullDateIso: '2025-11-09',
      cullReason: 'Temperament',
      customFields: '{"herdTag":"B-12"}',
    };

    for (const [key, value] of Object.entries(expected)) {
      expect(formatColumn(exportSchema, key as never)(animal)).toBe(value);
    }
  });

  it('reads the same exit fields back from a CSV row', () => {
    const csv =
      'Animal Name,Sold Date,Sale Price,Buyer Name,Purchase Cost,For Sale,Asking Price,Sale Notes,' +
      'Deceased Date,Death Cause,Culled,Cull Kind,Cull Date,Cull Reason,Custom Fields\r\n' +
      'Bramble,2025-04-02,45.00,Nell,12.00,yes,50.00,Picked up at the fair,2026-01-30,Age,yes,Hard,' +
      '2025-11-09,Temperament,"{""herdTag"":""B-12""}"\r\n';

    const result = parseAndValidateCsv(csv, createAnimalCsvSchemaConfig({ fallbackSpecies: 'Rabbit' }));
    const record = result.validRecords[0];

    expect(record?.soldDateIso).toBe('2025-04-02');
    expect(record?.salePriceCents).toBe(4500);
    expect(record?.buyerName).toBe('Nell');
    expect(record?.purchaseCostCents).toBe(1200);
    expect(record?.forSale).toBe(true);
    expect(record?.askingPriceCents).toBe(5000);
    expect(record?.saleNotes).toBe('Picked up at the fair');
    expect(record?.deceasedDateIso).toBe('2026-01-30');
    expect(record?.deathCause).toBe('Age');
    expect(record?.culled).toBe(true);
    expect(record?.cullKind).toBe('Hard');
    expect(record?.cullDateIso).toBe('2025-11-09');
    expect(record?.cullReason).toBe('Temperament');
    expect(record?.customFields).toEqual({ herdTag: 'B-12' });
  });
});
