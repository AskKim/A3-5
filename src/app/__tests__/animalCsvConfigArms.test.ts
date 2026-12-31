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

  it('reads a row with only a name and no optional columns, and asks for a species when none is given', () => {
    const noSpecies = parseAndValidateCsv('Animal Name\nBramble\n', createAnimalCsvSchemaConfig());
    expect(noSpecies.validRecords).toHaveLength(0);
    expect(noSpecies.issues).toContainEqual(
      expect.objectContaining({ severity: 'error', message: 'Animal profile requires a species.' })
    );

    const result = parseAndValidateCsv(
      'Animal Name\nBramble\n',
      createAnimalCsvSchemaConfig({ fallbackSpecies: 'Rabbit' })
    );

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
});

describe('animal CSV lossless round trip', () => {
  it('keeps weight unit, sale, exit and cull fields through export and re-import', () => {
    const animal = makeAnimal('a-rt', {
      name: 'Juniper',
      species: 'Goat',
      tattoo: 'T12',
      weightGrams: 23456,
      ownershipType: 'Owned',
      weanedDateIso: '2025-05-01',
      culled: false,
      cullKind: 'Soft',
      cullDateIso: '2026-03-03',
      cullReason: 'Reason',
      deceasedDateIso: '2026-04-04',
      deathCause: 'Cause',
      soldDateIso: '2026-05-05',
      salePriceCents: 25000,
      purchaseCostCents: 12000,
      buyerName: 'Buyer',
      forSale: true,
      askingPriceCents: 30000,
      saleNotes: 'Sale note',
    });
    const exportSchema = createAnimalCsvExportSchema({ weightUnit: 'kg' });
    const header = exportSchema.columns.map((column) => column.header).join(',');
    const row = exportSchema.columns
      .map((column) => {
        const value = column.format(animal);
        const text = value === undefined || value === null ? '' : String(value);
        return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
      })
      .join(',');
    const result = parseAndValidateCsv(
      `${header}\n${row}\n`,
      createAnimalCsvSchemaConfig({ fallbackSpecies: 'Goat' })
    );

    expect(result.issues).toEqual([]);
    expect(result.validRecords).toHaveLength(1);
    const back = result.validRecords[0];
    expect(back).toMatchObject({
      name: 'Juniper',
      species: 'Goat',
      tattoo: 'T12',
      ownershipType: 'Owned',
      weanedDateIso: '2025-05-01',
      culled: false,
      cullKind: 'Soft',
      cullDateIso: '2026-03-03',
      cullReason: 'Reason',
      deceasedDateIso: '2026-04-04',
      deathCause: 'Cause',
      soldDateIso: '2026-05-05',
      salePriceCents: 25000,
      purchaseCostCents: 12000,
      buyerName: 'Buyer',
      forSale: true,
      askingPriceCents: 30000,
      saleNotes: 'Sale note',
    });
    // The kg display text rounds to two decimals, so the grams come back within a few grams.
    expect(Math.abs(back.weightGrams - 23456)).toBeLessThanOrEqual(5);
  });
});
