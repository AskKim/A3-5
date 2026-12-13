/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Two checks about what a printed pedigree page looks like, not just how far
 * its ink reaches: a long name on the sheet is whole, and the two lines at the bottom of the page do
 * not run into each other.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * DEFECT "PRINT-CELL-CLIP": the shared extent check proved ink reached the page, but on a
 * 3-generation sheet a 150-character registered dam still printed as "… at Maple Hol…". The cell
 * name was limited to two lines whatever the cell's height, so the shrink ran out of room and fell
 * back to an ellipsis. Kim's ruling is that a long name shrinks to fit, never a cut name.
 *
 * DEFECT "PRINT-FOOTER-COLLIDE": the footer drew the certification sentence from the left edge and
 * the signature line from a fixed 260 pt offset on the same baseline, so the two printed into one
 * run of text: "…to the best of my knowledge and beliefBreeder Signature: ___".
 *
 * Both are read from the PDF's own content stream, so the check judges the ink the printer lays
 * down. `printPageFill.test.ts` keeps the extent and shrink checks.
 */
import { describe, expect, it } from 'vitest';
import { buildPedigreePdfBytes } from '../pdfExporter';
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
  x: number;
  y: number;
  text: string;
}

const TEXT_OP =
  /BT \/(F\d) ([\d.]+) Tf [\d. ]+rg 1 0 0 1 (-?[\d.]+) (-?[\d.]+) Tm \(((?:[^()\\]|\\.)*)\) Tj ET/g;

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
      x: Number(match[3]),
      y: Number(match[4]),
      text: decodePdfLiteral(match[5]),
    });
  }
  return ops;
}

/** A landed name long enough to need several lines at any readable size. */
const LONG_NAME =
  'Copper Creek Blue Ribbon Grand Champion Silver Fox of the North Woods Meadow and Beyond the River Bend at Maple Hollow Homestead and Rabbitry of Maine';

const rabbitProfile = makeSpeciesProfile('Rabbit');

function pedigreeWithLongDamName() {
  const sire = makeAnimal('clip-sire', { name: 'Copper King', tattoo: 'CK1', sex: 'Male' });
  const dam = makeAnimal('clip-dam', { name: LONG_NAME, tattoo: 'LB2', sex: 'Female' });
  const kit = makeAnimal('clip-kit', {
    name: 'Clover',
    sex: 'Female',
    sireId: sire.id,
    damId: dam.id,
  });
  return buildPedigreePdfBytes({
    subject: kit,
    allAnimals: [kit, sire, dam],
    speciesProfiles: [rabbitProfile],
    settings: makeSettings(),
    generations: 3,
    printOptions: { orientation: 'portrait' },
  });
}

describe('a printed pedigree keeps its long name and its footer apart', () => {
  it('prints a 150-character ancestor name whole, with no ellipsis (PRINT-CELL-CLIP)', () => {
    const ops = drawnText(bytesToLatin1(pedigreeWithLongDamName()));

    expect(ops.some((op) => op.text.endsWith('...'))).toBe(false);
    // The name is printed in fragments, one per line; rejoined they must be the whole name.
    const fragments = ops
      .filter((op) => op.text.length > 3 && LONG_NAME.includes(op.text))
      .map((op) => op.text);
    expect(fragments.length).toBeGreaterThan(1);
    expect(fragments.join(' ')).toContain(LONG_NAME);
  });

  it('does not let the certification sentence and the signature line overlap (PRINT-FOOTER-COLLIDE)', () => {
    const ops = drawnText(bytesToLatin1(pedigreeWithLongDamName()));

    // Group by baseline: two items drawn on one line must not share horizontal space.
    const byLine = new Map<number, DrawnText[]>();
    for (const op of ops) {
      const key = Math.round(op.y * 2) / 2;
      byLine.set(key, [...(byLine.get(key) ?? []), op]);
    }

    const overlaps: string[] = [];
    for (const line of byLine.values()) {
      const sorted = [...line].sort((a, b) => a.x - b.x);
      for (let i = 1; i < sorted.length; i++) {
        const previous = sorted[i - 1];
        const previousEnd =
          previous.x + estimateTextWidthPt(previous.text, previous.size, previous.font === 'F2');
        if (sorted[i].x < previousEnd) {
          overlaps.push(`"${previous.text}" runs into "${sorted[i].text}"`);
        }
      }
    }
    expect(overlaps).toEqual([]);
  });
});
