/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves printed pedigrees and certificates fill the paper, and that a long
 * name is made smaller to fit instead of being cut short.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Regression checks for the two shared print rules in `src/domain/pdfExporter.ts`:
 * - PRINT-FILL: `resolvePrintPageFill` — printed ink must span at least two thirds of the sheet.
 * - PRINT-SHRINK: `fitPdfTextToBox` — a whole name stays whole, never "…".
 *
 * The measurement reads the PDF's own content stream (plain text ops: `BT /F1 8.00 Tf … 1 0 0 1
 * x y Tm (text) Tj ET`), so it judges the ink the printer will lay down, not the source layout.
 */
import { describe, expect, it } from 'vitest';
import {
  buildBreedingCertificatePdfBytes,
  buildPedigreePdfBytes,
} from '../pdfExporter';
import { estimateTextWidthPt } from '../pdf/pdfPrimitives';
import { makeAnimal, makeSettings, makeSpeciesProfile } from './testFixtures';

function bytesToLatin1(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.byteLength; i++) out += String.fromCharCode(bytes[i]);
  return out;
}

interface DrawnText {
  font: string;
  size: number;
  /** PDF user space, bottom-up: the baseline the glyphs sit on. */
  y: number;
  text: string;
}

const TEXT_OP = /BT \/(F\d) ([\d.]+) Tf [\d. ]+rg 1 0 0 1 (-?[\d.]+) (-?[\d.]+) Tm \(((?:[^()\\]|\\.)*)\) Tj ET/g;

/** Decodes the PDF literal escapes the exporter writes (`\(`, `\)`, `\\`, octal WinAnsi). */
function decodePdfLiteral(raw: string): string {
  return raw.replace(/\\([0-7]{3}|[()\\])/g, (_match, token: string) =>
    /^[0-7]{3}$/.test(token) ? String.fromCharCode(parseInt(token, 8)) : token
  );
}

function drawnText(pdfLatin1: string): DrawnText[] {
  const ops: DrawnText[] = [];
  for (const match of pdfLatin1.matchAll(TEXT_OP)) {
    ops.push({
      font: match[1],
      size: Number(match[2]),
      y: Number(match[4]),
      text: decodePdfLiteral(match[5]),
    });
  }
  return ops;
}

function mediaBox(pdfLatin1: string): { width: number; height: number } {
  const match = /\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/.exec(pdfLatin1);
  if (!match) throw new Error('the PDF has no MediaBox');
  return { width: Number(match[1]), height: Number(match[2]) };
}

/**
 * The share of the sheet height the printed text actually covers: from the bottom of the lowest
 * baseline to the top of the tallest glyph. The page's own MediaBox is the denominator, and
 * `footerBandTopPt` drops the fixed footer ornament (the rule, the contact line and the issue line),
 * because that ornament is pinned to the paper whatever the body does. Counting it made the
 * certificate defect invisible: the page had ink at the bottom and a blank band above it.
 */
function printedFillRatio(pdfLatin1: string, footerBandTopPt = Number.POSITIVE_INFINITY): number {
  const { height } = mediaBox(pdfLatin1);
  const footerCut = height - footerBandTopPt;
  const ops = drawnText(pdfLatin1).filter((op) => op.y > footerCut);
  if (ops.length === 0) return 0;
  const baselines = ops.map((op) => op.y);
  const tops = ops.map((op) => op.y + op.size * 0.72);
  const extent = Math.max(...tops) - Math.min(...baselines);
  return extent / height;
}

const rabbitProfile = makeSpeciesProfile('Rabbit');

function certificateWithNoNotes(name: string) {
  const sire = makeAnimal('fill-sire', {
    name: 'Copper King',
    tattoo: 'CK1',
    sex: 'Male',
    registrationNumber: 'ARBA-1234',
  });
  const dam = makeAnimal('fill-dam', {
    name,
    tattoo: 'RQ2',
    sex: 'Female',
  });
  const breeding = {
    id: 'fill-breeding',
    species: 'Rabbit',
    sireId: sire.id,
    damId: dam.id,
    sireName: sire.name,
    damName: dam.name,
    bredDateIso: '2026-09-01',
    expectedDueDateIso: '2026-10-02',
    actualBirthDateIso: '',
    projectedCoiPercent: 0,
    liveCount: 0,
    stillbornCount: 0,
    fosteredCount: 0,
    weanedCount: 0,
    offspringCreated: false,
    status: 'Bred' as const,
    // No notes: the short certificate is the one that used to stop a third of the way down.
    notes: '',
    createdAt: '2026-09-01T00:00:00.000Z',
    updatedAt: '2026-09-01T00:00:00.000Z',
  };
  return bytesToLatin1(
    buildBreedingCertificatePdfBytes({
      breeding,
      sire,
      dam,
      speciesProfile: rabbitProfile,
      settings: makeSettings(),
    })
  );
}

describe('PRINT-FILL: printed content fills the sheet', () => {
  it('covers at least two thirds of a portrait Letter certificate that has no notes', () => {
    const latin1 = certificateWithNoNotes('Ruby Queen');
    expect(mediaBox(latin1)).toEqual({ width: 612, height: 792 });
    // The footer rule sits at 726 pt, so the body is judged above it.
    const ratio = printedFillRatio(latin1, 726);
    // Was 0.55 before the shared fill rule (the body stopped around y=506 of 792, a blank third of
    // the keeper's paper between the last signature line and the footer).
    expect(ratio).toBeGreaterThanOrEqual(0.66);
  });

  it('covers at least two thirds of a three-generation pedigree in both orientations', () => {
    const gs1 = makeAnimal('fill-gs1', { name: 'Ironwood Champion', sex: 'Male' });
    const gd1 = makeAnimal('fill-gd1', { name: 'Cloverdale Duchess', sex: 'Female' });
    const gs2 = makeAnimal('fill-gs2', { name: 'Timberline Sterling', sex: 'Male' });
    const gd2 = makeAnimal('fill-gd2', { name: 'Briarwood Meadowlark', sex: 'Female' });
    const sire = makeAnimal('fill-s', { name: 'Atlas', sex: 'Male', sireId: gs1.id, damId: gd1.id });
    const dam = makeAnimal('fill-d', { name: 'Fern', sex: 'Female', sireId: gs2.id, damId: gd2.id });
    const kit = makeAnimal('fill-k', { name: 'Juniper', sex: 'Female', sireId: sire.id, damId: dam.id });
    const allAnimals = [kit, sire, dam, gs1, gd1, gs2, gd2];

    for (const orientation of ['portrait', 'landscape'] as const) {
      const latin1 = bytesToLatin1(
        buildPedigreePdfBytes({
          subject: kit,
          allAnimals,
          speciesProfiles: [rabbitProfile],
          settings: makeSettings(),
          generations: 3,
          printOptions: { orientation },
        })
      );
      const expected = orientation === 'portrait' ? { width: 612, height: 792 } : { width: 792, height: 612 };
      expect(mediaBox(latin1)).toEqual(expected);
      expect(printedFillRatio(latin1)).toBeGreaterThanOrEqual(0.66);
    }
  });
});

describe('PRINT-SHRINK: a long name shrinks to fit its box', () => {
  it('prints a registered show name whole inside the Sire/Dam card, with no ellipsis', () => {
    const longName =
      'Bramblewood Meadowlark Sovereign of the Willow Creek Rabbitry at Three Collines Farm, ' +
      'Grand Champion of the North Eastern Regional Show and Best in Wool Three Seasons Running';
    // Long enough that the old three-line wrap at 12.5 pt cut it with an ellipsis.
    expect(longName.length).toBeGreaterThanOrEqual(140);

    const latin1 = certificateWithNoNotes(longName);

    // The page carries no clipped value at all.
    expect(latin1).not.toContain('...');

    // Every drawn line of the name fits the card: page 612 wide, left edge 46, gap 12, so each card
    // is (612 - 46*2 - 12) / 2 = 254 wide and the name gets 24 pt of padding.
    const cardTextWidth = (612 - 46 * 2 - 12) / 2 - 24;
    const nameOps = drawnText(latin1).filter(
      (op) => op.text.trim().length > 0 && longName.includes(op.text.trim())
    );
    expect(nameOps.length).toBeGreaterThan(0);
    for (const op of nameOps) {
      expect(estimateTextWidthPt(op.text, op.size, true)).toBeLessThanOrEqual(cardTextWidth);
    }

    // The lines rejoin into the whole name: nothing was dropped from the middle or the end.
    const joined = nameOps
      .map((op) => op.text.trim())
      .join(' ')
      .replace(/\s+/g, ' ')
      .replace(/\s*,\s*/g, ', ');
    expect(joined).toBe(longName.replace(/\s*,\s*/g, ', '));
  });
});
