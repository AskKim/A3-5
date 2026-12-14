/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The herd CSV the app writes must be the herd CSV it can read. This suite exports a herd with
 * `exportAnimalsCsv`, feeds that exact text back through `UniversalPedigreeImporter`, and asserts
 * the recorded fields survive — the regression that keeps the two column sets in step.
 */
import { describe, expect, it } from 'vitest';
import { parseBooleanCell, parseCurrencyToCents } from '@engine/codecs/archiveAndCsvUtils';
import { exportAnimalsCsv } from '../csvExport';
import { resolveCsvColumnAssignments } from '../importers/csvColumnMapper';
import { UniversalPedigreeImporter } from '../importers/universalPedigreeImporter';
import { parseWeightInputToGrams } from '../models';
import { makeAnimal, makeEmptySnapshot, makeSettings } from './testFixtures';

function importExportedCsv(csv: string) {
  return UniversalPedigreeImporter.parse(
    [{ fileName: 'herd.csv', bytes: new TextEncoder().encode(csv) }],
    makeEmptySnapshot(),
    { fallbackSpeciesName: 'Rabbit' }
  );
}

describe('the herd CSV the app writes can be read back', () => {
  it('keeps every recorded disposition field and the exact gram weight', () => {
    const dam = makeAnimal('dam-1', {
      name: 'Daisy',
      tattoo: 'D-1',
      sex: 'Female',
      weightGrams: 4650,
      registrationNumber: 'REG-77',
    });
    const child = makeAnimal('kid-1', {
      name: 'Comet',
      tattoo: 'C-9',
      sex: 'Male',
      damId: 'dam-1',
      weightGrams: 4650,
      status: 'Sold',
      salePriceCents: 120050,
      soldDateIso: '2026-11-02',
      buyerName: 'Ada Lovelace',
      culled: true,
      cullDateIso: '2026-11-03',
      cullReason: 'Injury',
      deceasedDateIso: '2026-11-04',
      deathCause: 'Illness',
      ownershipType: 'Outside',
      needsAttention: true,
      rufusLevel: 'High',
      notes: 'line one\nline two, with comma',
    });

    const preview = importExportedCsv(
      exportAnimalsCsv([dam, child], [], makeSettings(), undefined, [])
    );

    const importedDam = preview.animals.find((a) => a.tattoo === 'D-1');
    const importedChild = preview.animals.find((a) => a.tattoo === 'C-9');
    expect(importedDam, 'the exported dam is imported').toBeTruthy();
    expect(importedChild, 'the exported child is imported').toBeTruthy();

    expect(importedDam!.registrationNumber).toBe('REG-77');
    expect(importedDam!.weightGrams).toBe(4650);
    expect(importedChild!.damId).toBe(importedDam!.id);

    expect(importedChild!.weightGrams).toBe(4650);
    expect(importedChild!.salePriceCents).toBe(120050);
    expect(importedChild!.soldDateIso).toBe('2026-11-02');
    expect(importedChild!.buyerName).toBe('Ada Lovelace');
    expect(importedChild!.culled).toBe(true);
    expect(importedChild!.cullDateIso).toBe('2026-11-03');
    expect(importedChild!.cullReason).toBe('Injury');
    expect(importedChild!.deceasedDateIso).toBe('2026-11-04');
    expect(importedChild!.deathCause).toBe('Illness');
    expect(importedChild!.ownershipType).toBe('Outside');
    expect(importedChild!.needsAttention).toBe(true);
    expect(importedChild!.rufusLevel).toBe('High');
    expect(importedChild!.notes).toBe('line one\nline two, with comma');
  });

  it('keeps the carrier flags a herd left with when it comes back', () => {
    const animal = makeAnimal('a-1', {
      name: 'Ember',
      tattoo: 'E-1',
      confirmedCarrierOf: ['Megacolon'],
      suspectedCarrierOf: ['Dilute Coat Color'],
      clearedCarrierOf: [
        { trait: 'Long Coat / Wool', proofType: 'dna_tested' },
        { trait: 'Red Eye', proofType: 'test_bred', testBreedingCount: 2 },
      ],
    });

    const preview = importExportedCsv(
      exportAnimalsCsv([animal], [], makeSettings(), undefined, [])
    );
    const back = preview.animals.find((a) => a.tattoo === 'E-1');
    expect(back, 'the exported animal is imported').toBeTruthy();

    expect(back!.confirmedCarrierOf).toEqual(['Megacolon']);
    expect(back!.suspectedCarrierOf).toEqual(['Dilute Coat Color']);
    expect(back!.clearedCarrierOf).toEqual([
      { trait: 'Long Coat / Wool', proofType: 'dna_tested' },
      { trait: 'Red Eye', proofType: 'test_bred', testBreedingCount: 2 },
    ]);
  });

  it('maps every data column the export writes, leaving only derived bookkeeping unmapped', () => {
    const csv = exportAnimalsCsv(
      [makeAnimal('a-1', { name: 'Daisy', tattoo: 'D-1', registrationNumber: 'REG-1' })],
      [],
      makeSettings(),
      undefined,
      []
    );
    const headers = csv.replace(/^\uFEFF/, '').split('\r\n')[0].split(',');
    const resolution = resolveCsvColumnAssignments(headers, []);

    expect(resolution.columns.find((c) => c.header === 'Registration_No')?.assignedField).toBe(
      'registrationNumber'
    );
    expect(resolution.columns.find((c) => c.header === 'Weight_Grams')?.assignedField).toBe(
      'weightGrams'
    );
    // The three carrier columns are record data and are mapped. What stays unmapped is derived or
    // bookkeeping: the lineage line is recomputed from the pedigree, the photo count and file name
    // come from the photos, and the update stamp belongs to the import that reads the file.
    expect(resolution.unmappedColumns.sort()).toEqual(
      ['Lineage_Potential_Carriers', 'Photo_Count', 'Primary_Photo_File', 'Updated_At_UTC'].sort()
    );
  });
});

describe('a re-import of the same file', () => {
  it('says the rows were already here instead of finishing in silence', () => {
    const csv = exportAnimalsCsv(
      [makeAnimal('a-1', { name: 'Daisy', tattoo: 'D-1' }), makeAnimal('a-2', { name: 'Comet', tattoo: 'C-9' })],
      [],
      makeSettings(),
      undefined,
      []
    );
    const first = importExportedCsv(csv);
    expect(
      first.warnings.some((w) => /Nothing new was added/.test(w)),
      'the first import adds the herd'
    ).toBe(false);

    // The second pass reads the same file against a barn that already holds those rows.
    const barn = { ...makeEmptySnapshot(), animals: first.animals };
    const second = UniversalPedigreeImporter.parse(
      [{ fileName: 'herd.csv', bytes: new TextEncoder().encode(csv) }],
      barn,
      { fallbackSpeciesName: 'Rabbit' }
    );
    expect(second.warnings).toContain('Nothing new was added: all 2 rows were already here.');
  });
});

describe('parseCurrencyToCents', () => {
  it('reads the money shapes a spreadsheet writes', () => {
    expect(parseCurrencyToCents('$1,200.50')).toBe(120050);
    expect(parseCurrencyToCents('1 200,50 €')).toBe(120050);
    expect(parseCurrencyToCents('1,234')).toBe(123400);
    expect(parseCurrencyToCents('12.5')).toBe(1250);
    expect(parseCurrencyToCents('12,5')).toBe(1250);
    expect(parseCurrencyToCents('0.01')).toBe(1);
  });

  it('answers "no amount" for what it cannot read', () => {
    expect(parseCurrencyToCents('')).toBe(0);
    expect(parseCurrencyToCents('free')).toBe(0);
    expect(parseCurrencyToCents('-5')).toBe(0);
    expect(parseCurrencyToCents('1e400')).toBe(0);
  });
});

describe('parseBooleanCell', () => {
  it('reads the yes/no spellings and leaves an unstated value unknown', () => {
    expect(parseBooleanCell('Yes')).toBe(true);
    expect(parseBooleanCell('true')).toBe(true);
    expect(parseBooleanCell('1')).toBe(true);
    expect(parseBooleanCell('No')).toBe(false);
    expect(parseBooleanCell('false')).toBe(false);
    expect(parseBooleanCell('0')).toBe(false);
    expect(parseBooleanCell('')).toBeUndefined();
    expect(parseBooleanCell('maybe')).toBeUndefined();
  });
});

describe('parseWeightInputToGrams refuses a non-finite weight', () => {
  it('treats an exponent overflow as unweighed rather than storing Infinity', () => {
    expect(parseWeightInputToGrams('1e400', 'lbs')).toBe(0);
    expect(parseWeightInputToGrams('Infinity', 'kg')).toBe(0);
    expect(parseWeightInputToGrams('10.25', 'lbs')).toBe(4649);
  });
});
