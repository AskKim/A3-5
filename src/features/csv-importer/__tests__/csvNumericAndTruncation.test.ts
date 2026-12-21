/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Regression for IMP-589. A lone dot triplet was read as a thousands group, so a US `1.234` weight
 * imported a thousand times too heavy; a file whose last field opened a quote it never closed was
 * imported as a plausible row; and the engine weight parser dropped the grouping comma entirely.
 */

import { describe, expect, it } from 'vitest';
import { parseCsvNumber, parseCsvTable } from '../csvParser';
import { parseDelimitedTable, parseFlexibleWeightToGrams } from '@engine/codecs/archiveAndCsvUtils';

describe('parseCsvNumber: a lone dot triplet is a decimal point', () => {
  it('reads 1.234 as one point two three four', () => {
    expect(parseCsvNumber('1.234')).toBe(1.234);
    expect(parseCsvNumber('12.345')).toBe(12.345);
    expect(parseCsvNumber(' 1.234 ')).toBe(1.234);
  });

  it('keeps the unambiguous grouping forms', () => {
    expect(parseCsvNumber('1.234,56')).toBe(1234.56);
    expect(parseCsvNumber('1.234.567')).toBe(1234567);
    expect(parseCsvNumber('1,234')).toBe(1234);
    expect(parseCsvNumber('1,234.5')).toBe(1234.5);
    expect(parseCsvNumber('12,5')).toBe(12.5);
    expect(parseCsvNumber('1,2345')).toBe(1.2345);
    expect(parseCsvNumber('3.5')).toBe(3.5);
    expect(parseCsvNumber('0.5')).toBe(0.5);
  });

  it('still refuses an arrangement it cannot read', () => {
    expect(parseCsvNumber('1,23,4')).toBeNaN();
    expect(parseCsvNumber('')).toBeNaN();
  });
});

describe('parseCsvTable: a quote left open at the end of the file fails', () => {
  it('throws instead of importing a truncated field', () => {
    expect(() => parseCsvTable('name,id\n"abc,1\n')).toThrow(/ends inside a quoted field/);
    expect(() => parseCsvTable('name,id\n"abc')).toThrow(/ends inside a quoted field/);
  });

  it('names the row the quote was opened on', () => {
    expect(() => parseCsvTable('name,id\nAlpha,1\n"abc,2\n')).toThrow(/row 3/);
  });

  it('keeps every legitimately quoted file importing', () => {
    expect(parseCsvTable('name,id\n"abc,1",2\n').rows[0]).toEqual({ name: 'abc,1', id: '2' });
    expect(parseCsvTable('name,id\n"A ""B""",2\n').rows[0]).toEqual({ name: 'A "B"', id: '2' });
    expect(parseCsvTable('name,id\n"Widget, ""Gadget""\nJr",A1\n').rows[0]).toEqual({
      name: 'Widget, "Gadget"\nJr',
      id: 'A1',
    });
  });

  it('keeps a file that ends mid-row without an open quote importing', () => {
    expect(parseCsvTable('name,id\nAlpha')).toEqual({ headers: ['name', 'id'], rows: [{ name: 'Alpha', id: '' }] });
  });
});

describe('parseCsvTable: delimiter detection after W7 merge', () => {
  it('keeps comma, semicolon, tab and pipe detection on the shared engine helper', () => {
    expect(parseCsvTable('name;tag\nMaple;1')).toEqual({ headers: ['name', 'tag'], rows: [{ name: 'Maple', tag: '1' }] });
    expect(parseCsvTable('name\ttag\nMaple\t1')).toEqual({ headers: ['name', 'tag'], rows: [{ name: 'Maple', tag: '1' }] });
    expect(parseCsvTable('name|tag\nMaple|1')).toEqual({ headers: ['name', 'tag'], rows: [{ name: 'Maple', tag: '1' }] });
    expect(parseDelimitedTable('name;tag\nMaple;1')).toMatchObject({ headers: ['name', 'tag'] });
  });
});


describe('parseDelimitedTable: the non-CSV import entry point has the same rule', () => {
  it('throws on a quote left open at the end of the file', () => {
    expect(() => parseDelimitedTable('name,id\n"abc,1\n')).toThrow(/ends inside a quoted field/);
    expect(() => parseDelimitedTable('Quarterly Export\n\nname,id\n"abc,1\n')).toThrow(
      /ends inside a quoted field/
    );
  });

  it('keeps legitimately quoted and mid-row files importing', () => {
    expect(parseDelimitedTable('name,id\n"abc,1",2\n').rows[0]).toEqual({ name: 'abc,1', id: '2' });
    expect(parseDelimitedTable('name,id\nAlpha').rows[0]).toEqual({ name: 'Alpha', id: '' });
  });
});

describe('parseFlexibleWeightToGrams: a grouping comma is part of the number', () => {
  it('reads 1,234 lbs as 1234 lbs, not 1 lb', () => {
    expect(parseFlexibleWeightToGrams('1,234', 'lbs')).toBe(Math.round(1234 * 453.59237));
    expect(parseFlexibleWeightToGrams('1,234.5', 'lbs')).toBe(Math.round(1234.5 * 453.59237));
  });

  it('reads a decimal comma as a decimal mark', () => {
    expect(parseFlexibleWeightToGrams('12,5', 'kg')).toBe(12500);
  });

  it('keeps the unambiguous forms unchanged', () => {
    expect(parseFlexibleWeightToGrams('1.234', 'lbs')).toBe(560);
    expect(parseFlexibleWeightToGrams('8.5', 'lbs')).toBe(3856);
    expect(parseFlexibleWeightToGrams('8 lbs 4 oz', '')).toBe(3742);
    expect(parseFlexibleWeightToGrams('3850', 'g')).toBe(3850);
    expect(parseFlexibleWeightToGrams('42', 'kg')).toBe(42000);
  });
});
