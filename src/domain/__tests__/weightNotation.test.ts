/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Weight notation ruling (2026-12-24): a dot is always a decimal point (`9.5` is nine and a half
 * pounds or kilograms, by unit); pounds-and-ounces shorthand requires the hashtag (`9#5` is
 * 9 lb 5 oz). Imported weights that look like the old pounds.ounces dot form (`10.15`) are read
 * as decimal pounds and flagged in the import warnings for the keeper to correct or confirm,
 * never silently reinterpreted as ounces.
 */
import { describe, expect, it } from 'vitest';
import {
  getWeightInputError,
  getWeightInputMeta,
  parseWeightInputToGrams,
} from '../models/weightInput';
import {
  appendImportReadWarnings,
  createImportReadCounts,
  readImportWeight,
} from '../importers/sharedImportReaders';
import { parseOcrWeightSegment } from '../importers/pedigreeOcrParser';
import { parsePedigreeOcrResult } from '../importers/pedigreeOcrLayoutAndPreview';
import { UniversalPedigreeImporter } from '../importers/universalPedigreeImporter';
import { makeEmptySnapshot } from './testFixtures';

describe('manual weight entry: dot is decimal, hashtag is pounds and ounces', () => {
  it('reads 9.5 as 9.5 lb in every pound unit', () => {
    for (const unit of ['lbs_oz', 'lbs_oz_hash', 'lbs'] as const) {
      expect(parseWeightInputToGrams('9.5', unit)).toBe(4309);
    }
  });

  it('reads 9.5 as 9.5 kg in kilograms', () => {
    expect(parseWeightInputToGrams('9.5', 'kg')).toBe(9500);
  });

  it('reads 10.15 as decimal pounds, not 10 lb 15 oz', () => {
    expect(parseWeightInputToGrams('10.15', 'lbs_oz')).toBe(4604);
    expect(parseWeightInputToGrams('10.05', 'lbs_oz_hash')).toBe(4559);
  });

  it('reads 9#5 as 9 lb 5 oz and 9#15 as 9 lb 15 oz', () => {
    expect(parseWeightInputToGrams('9#5', 'lbs_oz')).toBe(4224);
    expect(parseWeightInputToGrams('9#15', 'lbs_oz')).toBe(4508);
  });

  it('reads 9#0 and a plain integer as whole pounds', () => {
    expect(parseWeightInputToGrams('9#0', 'lbs_oz')).toBe(4082);
    expect(parseWeightInputToGrams('9', 'lbs_oz')).toBe(4082);
    expect(parseWeightInputToGrams('9', 'lbs_oz_hash')).toBe(4082);
    expect(parseWeightInputToGrams('9', 'kg')).toBe(9000);
  });

  it('rejects ounces of 16 or more instead of normalizing them', () => {
    expect(parseWeightInputToGrams('9#16', 'lbs_oz')).toBe(0);
    expect(parseWeightInputToGrams('9#20', 'lbs_oz')).toBe(0);
    expect(getWeightInputError('9#16', 'lbs_oz')).toBe(
      'Ounces must be 15 or less. Use 10#0.'
    );
    expect(getWeightInputError('9#20', 'lbs_oz')).toBe(
      'Ounces must be 15 or less. Use 10#4.'
    );
    expect(getWeightInputError('9.5', 'lbs_oz')).toBeNull();
    expect(getWeightInputError('10.20', 'lbs_oz')).toBeNull();
  });

  it('teaches hashtag notation in the pound-ounce placeholders', () => {
    expect(getWeightInputMeta('lbs_oz').placeholder).toContain('10#5');
    expect(getWeightInputMeta('lbs_oz').placeholder).not.toContain('10.5 (10 lb 5 oz)');
    expect(getWeightInputMeta('lbs_oz_hash').placeholder).toContain('10#5');
    expect(getWeightInputMeta('lbs_oz_hash').placeholder).not.toContain('10.5 (10 lb 5 oz)');
  });
});

describe('imported weights: ambiguous dot form is flagged, not reinterpreted', () => {
  it('reads 10.15 as decimal pounds and flags it once in the warnings', () => {
    const counts = createImportReadCounts();
    expect(readImportWeight('10.15', undefined, counts)).toBe(4604);
    const warnings: string[] = [];
    appendImportReadWarnings(warnings, counts);
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain('10.15');
    expect(warnings[0]).toContain('10#15');
  });

  it('flags 10.05 and a pounds-unit 9.15, but not plain decimals or metric values', () => {
    const counts = createImportReadCounts();
    readImportWeight('10.05', 'lbs', counts);
    readImportWeight('9.15', 'lbs_oz', counts);
    readImportWeight('9.5', undefined, counts);
    readImportWeight('10.50', undefined, counts);
    readImportWeight('10.16', undefined, counts);
    readImportWeight('4.08', 'kg', counts);
    readImportWeight('10.15', 'g', counts);
    readImportWeight('9#5', undefined, counts);
    readImportWeight('9', undefined, counts);
    const warnings: string[] = [];
    appendImportReadWarnings(warnings, counts);
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain('2 weight');
  });

  it('flags the old OCR dot/dash forms instead of reading them as ounces', () => {
    const counts = createImportReadCounts();
    expect(readImportWeight('4.08#', undefined, counts)).toBe(1851);
    expect(readImportWeight('4-8#', undefined, counts)).toBe(0);
    const warnings: string[] = [];
    appendImportReadWarnings(warnings, counts);
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain('2 weight');
  });
});

describe('imported hashtag weights with ounces of 16 or more', () => {
  it('normalize to the same weight (manual entry rejects them instead)', () => {
    const counts = createImportReadCounts();
    expect(readImportWeight('9#20', undefined, counts)).toBe(4649);
    expect(readImportWeight('9#15', undefined, counts)).toBe(4508);
  });
});

describe('OCR weight segment: dot is decimal, old forms are flagged', () => {
  it('reads 9.5 as decimal pounds and 9#5 as pounds and ounces', () => {
    expect(parseOcrWeightSegment('9.5').weightGrams).toBe(4309);
    expect(parseOcrWeightSegment('9#5').weightGrams).toBe(4224);
    expect(parseOcrWeightSegment('9').weightGrams).toBe(4082);
  });

  it('reads 4.08# as decimal pounds, never as 4 lb 8 oz', () => {
    expect(parseOcrWeightSegment('4.08#').weightGrams).toBe(1851);
    expect(parseOcrWeightSegment('10.15').weightGrams).toBe(4604);
    expect(parseOcrWeightSegment('4#20').weightGrams).toBe(0);
  });
});

describe('import preview surfaces the flag', () => {
  it('warns once for a legacy pounds.ounces CSV weight and stores decimal pounds', () => {
    const csv = ['Name,Tattoo,Weight', 'Comet,C-9,10.15', 'Cobalt,C-10,9#5'].join('\r\n');
    const preview = UniversalPedigreeImporter.parse(
      [{ fileName: 'legacy-weights.csv', bytes: new TextEncoder().encode(csv) }],
      makeEmptySnapshot(),
      { fallbackSpeciesName: 'Rabbit' }
    );
    const byTag = new Map(preview.animals.map((animal) => [animal.tattoo, animal]));
    expect(byTag.get('C-9')?.weightGrams).toBe(4604);
    expect(byTag.get('C-10')?.weightGrams).toBe(4224);
    const said = preview.warnings.join(' ');
    expect(said).toContain('pounds.ounces');
    expect(said).toContain('10.15');
    expect(said).toContain('10#15');
  });

  it('shows a scanned pounds.ounces weight as its decimal reading, editable', () => {
    const result = parsePedigreeOcrResult({
      rawText: 'Subject: Comet\nEar Tag: C-9\nWeight: 10.15',
      sourceFileName: 'scan.png',
    });
    const subject = result.slots.find((slot) => slot.slotKey === 'subject');
    expect(subject?.weightText).toBe('10 lb 2 oz');
    expect(subject?.weightGrams).toBe(4604);
  });
});
