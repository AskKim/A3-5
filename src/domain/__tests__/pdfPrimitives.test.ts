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
  classifyPdfChar,
  scanPdfTextLimits,
  toWinAnsi,
  winAnsiByte,
  wrapPdfLines,
} from '../pdf/pdfPrimitives';
import { makeAnimal } from './testFixtures';

describe('pdf primitives', () => {
  it('keeps typographic punctuation and accented Latin letters that WinAnsi prints', () => {
    expect(toWinAnsi('Clover — “Ruby” – 4×2 · Café')).toBe('Clover — “Ruby” – 4×2 · Café');
    expect(toWinAnsi('   spaced\t\ntext  ')).toBe('spaced text');
    expect(toWinAnsi('')).toBe('');
  });

  it('keeps an accented name whole instead of folding the letters away', () => {
    expect(toWinAnsi('Sébastien O’Cuivré du Clos')).toBe('Sébastien O’Cuivré du Clos');
    expect(toWinAnsi('Élodie d’Orléans')).toBe('Élodie d’Orléans');
    expect(toWinAnsi('Ñandú Rojo del Sur')).toBe('Ñandú Rojo del Sur');
    expect(toWinAnsi('Grace Ålborg · Øyvind Þór')).toBe('Grace Ålborg · Øyvind Þór');
  });

  it('marks what the font cannot print instead of leaving a silent gap', () => {
    // A Latin Extended-A letter prints clean: the letter stays, the mark is gone, the warning says so.
    expect(toWinAnsi('Łukasz Żółć')).toBe('Lukasz Zólc');
    expect(toWinAnsi('Đorđe Ādolfs Ńina Ţepeş Ūs')).toBe('Dorde Adolfs Nina Tepes Us');
    // Greek, Cyrillic and CJK have no base-14 glyph at all, so each character prints as ?.
    expect(toWinAnsi('Иван Петров')).toBe('???? ??????');
    expect(toWinAnsi('尾形 太郎')).toBe('?? ??');
    expect(toWinAnsi('Café → ok')).toBe('Café ? ok');
    // A name WinAnsi prints keeps every character, so a plain Latin page does not move.
    expect(toWinAnsi('Bramblewood’s Étoile — 4')).toBe('Bramblewood’s Étoile — 4');
  });

  it('classifies every character and reports the ones a document would lose', () => {
    expect(classifyPdfChar('é')).toBe('printable');
    expect(classifyPdfChar('—')).toBe('printable');
    expect(classifyPdfChar('Ł')).toBe('folded');
    expect(classifyPdfChar('И')).toBe('unsupported');
    expect(classifyPdfChar('太')).toBe('unsupported');
    expect(scanPdfTextLimits('Sébastien')).toEqual({ unsupported: [], folded: [] });
    expect(scanPdfTextLimits('Łukasz Żółć')).toEqual({ unsupported: [], folded: ['Ł', 'Ż', 'ł', 'ć'] });
    expect(scanPdfTextLimits('Иван Иванов')).toEqual({ unsupported: ['И', 'в', 'а', 'н', 'о'], folded: [] });
  });

  it('maps every kept character to its WinAnsi byte', () => {
    expect(winAnsiByte('é')).toBe(0xe9);
    expect(winAnsiByte('ñ')).toBe(0xf1);
    expect(winAnsiByte('·')).toBe(0xb7);
    expect(winAnsiByte('—')).toBe(0x97);
    expect(winAnsiByte('’')).toBe(0x92);
    expect(winAnsiByte('Œ')).toBe(0x8c);
    expect(winAnsiByte('A')).toBe(0x41);
  });

  it('escapes backslashes, parentheses and every byte past ASCII', () => {
    expect(escapePdfLiteral('A (B) C\\D')).toBe('A \\(B\\) C\\\\D');
    // é is 0xE9 = octal 351, ’ is 0x92 = octal 222, — is 0x97 = octal 227; the stream stays ASCII.
    expect(escapePdfLiteral('Sébastien O’Cuivré — 4')).toBe('S\\351bastien O\\222Cuivr\\351 \\227 4');
    expect(escapePdfLiteral('Sebastien O\'Cuivre du Clos')).toBe("Sebastien O'Cuivre du Clos");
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
    // An accented name is measured by its characters, not by a folded copy of them.
    expect(wrapPdfLines('Élodie d’Orléans', 200, 8, 1)).toEqual(['Élodie d’Orléans']);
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
