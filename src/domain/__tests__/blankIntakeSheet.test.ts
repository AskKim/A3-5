/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, expect, it } from 'vitest';
import {
  BLANK_INTAKE_SHEET_FIELDS,
  buildBlankIntakeSheetHtml,
  buildBlankIntakeSheetPrintHtml,
  buildBlankIntakeSheetRows,
} from '../blankIntakeSheet';

describe('blankIntakeSheet', () => {
  it('builds a sheet with the OCR-aligned fields (normal case)', () => {
    const doc = buildBlankIntakeSheetPrintHtml({
      workspaceName: 'Meadowbrook Rabbitry',
      speciesName: 'Rabbit',
      printedOnIso: '2026-12-14',
      count: 2,
    });
    expect(doc.cardCount).toBe(2);
    expect(doc.html).toContain('Blank Intake Sheet');
    for (const f of BLANK_INTAKE_SHEET_FIELDS) {
      expect(doc.html).toContain(f.label);
    }
    expect(doc.html).toContain('#ffffff');
    expect(doc.filename).toContain('blank-intake-sheet');
  });

  it('is safe for empty / sparse input', () => {
    const doc = buildBlankIntakeSheetHtml({});
    expect(doc.empty).toBe(false);
    expect(doc.cardCount).toBeGreaterThanOrEqual(1);
    expect(doc.html).not.toContain('undefined');
    const emptyDoc = buildBlankIntakeSheetHtml({ count: 0 });
    expect(emptyDoc.empty).toBe(true);
    expect(emptyDoc.cardCount).toBe(0);
    expect(emptyDoc.html).toContain('No intake cards');
  });

  it('clamps boundary counts', () => {
    const big = buildBlankIntakeSheetRows({ count: 999 });
    expect(big.length).toBe(12);
    const neg = buildBlankIntakeSheetHtml({ count: -5 });
    expect(neg.cardCount).toBe(0);
    expect(neg.empty).toBe(true);
  });

  it('handles bad input without throwing', () => {
    expect(() => buildBlankIntakeSheetPrintHtml(null as any)).not.toThrow();
    expect(() => buildBlankIntakeSheetPrintHtml('nope' as any)).not.toThrow();
    expect(() => buildBlankIntakeSheetPrintHtml(3 as any)).not.toThrow();
    const doc = buildBlankIntakeSheetPrintHtml('garbage' as any);
    expect(doc.cardCount).toBeGreaterThanOrEqual(0);
  });

  it('uses UTC date math and falls back on invalid dates', () => {
    const doc = buildBlankIntakeSheetHtml({ printedOnIso: 'not-a-date', count: 1 });
    expect(/^\d{4}-\d{2}-\d{2}$/.test(doc.printedOnIso)).toBe(true);
    expect(doc.html).toContain(doc.printedOnIso);
  });

  it('exposes the field list', () => {
    expect(BLANK_INTAKE_SHEET_FIELDS.length).toBe(9);
    const labels = BLANK_INTAKE_SHEET_FIELDS.map((f) => f.label);
    expect(labels).toContain('Ear #');
    expect(labels).toContain('Sire/Dam');
    expect(labels).toContain('Breeder Contact');
  });
});
