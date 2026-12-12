/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, expect, it } from 'vitest';
import {
  GEN_COLUMN_TITLES,
  concatUint8Arrays,
  encodeAsciiBytes,
  escapePdfLiteral,
  estimateTextWidthPt,
  fmtPt,
  formatAncestorLabel,
  isValidJpegImage,
  toPdfAscii,
  wrapPdfLines,
} from '../pdf/pdfPrimitives';
import { makeAnimal } from './testFixtures';

describe('pdf primitives', () => {
  it('folds typographic punctuation and non-ASCII into PDF-safe ASCII', () => {
    expect(toPdfAscii('Clover — “Ruby” – 4×2 · Café → ok')).toBe('Clover - "Ruby" - 4x2 | Cafe -> ok');
    expect(toPdfAscii('   spaced\t\ntext  ')).toBe('spaced text');
    expect(toPdfAscii('')).toBe('');
  });

  it('folds an accented Latin name to letters instead of dropping them', () => {
    expect(toPdfAscii('Sébastien O’Cuivré du Clos')).toBe("Sebastien O'Cuivre du Clos");
    expect(toPdfAscii('Élodie d’Orléans')).toBe("Elodie d'Orleans");
    expect(toPdfAscii('Ñandú Rojo del Sur')).toBe('Nandu Rojo del Sur');
    expect(toPdfAscii('Grace Ålborg · Øyvind Þór')).toBe('Grace Alborg | Oyvind Thor');
    expect(toPdfAscii('Łukasz Żółć')).toBe('Lukasz Zolc');
  });

  it('escapes backslashes and parentheses in literals', () => {
    expect(escapePdfLiteral('A (B) C\\D')).toBe('A \\(B\\) C\\\\D');
  });

  it('measures bold text wider than regular at the same size', () => {
    const regular = estimateTextWidthPt('Copper King', 10);
    const bold = estimateTextWidthPt('Copper King', 10, true);
    expect(regular).toBeCloseTo(11 * 10 * 0.52, 5);
    expect(bold).toBeGreaterThan(regular);
  });

  it('wraps on word boundaries and truncates past maxLines', () => {
    expect(wrapPdfLines('Copper King of Willow Creek', 60, 8, 1)).toEqual(['Copper King...']);
    expect(wrapPdfLines('', 60, 8, 2)).toEqual([]);
    const lines = wrapPdfLines('one two three four five six seven', 40, 8, 3);
    expect(lines.length).toBeLessThanOrEqual(3);
    expect(lines.join(' ')).toMatch(/^one two/);
  });

  it('encodes one byte per char, concatenates in order and formats points', () => {
    expect(Array.from(encodeAsciiBytes('A\u00ffz'))).toEqual([0x41, 0xff, 0x7a]);
    const joined = concatUint8Arrays([new Uint8Array([1, 2]), new Uint8Array([3])]);
    expect(Array.from(joined)).toEqual([1, 2, 3]);
    expect(fmtPt(12.345)).toBe('12.35');
    expect(fmtPt(Number.NaN)).toBe('0.00');
  });

  it('accepts only JPEG payloads with real dimensions', () => {
    const jpeg = { bytes: new Uint8Array([0xff, 0xd8, 0xff, 0xd9]), width: 10, height: 10 };
    expect(isValidJpegImage(jpeg)).toBe(true);
    expect(isValidJpegImage(undefined)).toBe(false);
    expect(isValidJpegImage({ ...jpeg, bytes: new Uint8Array([0x89, 0x50, 0x4e, 0x47]) })).toBe(false);
    expect(isValidJpegImage({ ...jpeg, width: 0 })).toBe(false);
  });

  it('keeps the generation column titles and the ancestor label contract', () => {
    expect(GEN_COLUMN_TITLES[0]).toBe('Parents (Gen 1)');
    expect(GEN_COLUMN_TITLES[7]).toBe('8th Gen (Gen 8)');
    expect(formatAncestorLabel(null, 'Sire')).toBe('Sire (Unknown)');
    expect(formatAncestorLabel(makeAnimal('a1', { name: 'Copper King', tattoo: 'CK1' }), 'Sire')).toBe('Copper King (CK1)');
    expect(formatAncestorLabel(makeAnimal('a2', { name: 'Ruby Queen', tattoo: '' }), 'Dam')).toBe('Ruby Queen');
  });
});
