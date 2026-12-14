/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { describe, expect, it } from 'vitest';
import {
  computePrintFitScale,
  computePrintPageBox,
  MIN_READABLE_BLANK_PRINT_SCALE,
} from '../printPageBox';
import { generateBlankPedigreeHtml } from '../syncExportBuilders';
import { makeSettings, makeSpeciesProfile } from './testFixtures';

const settings = makeSettings({ workspaceName: 'Meadowbrook Rabbitry' });
const profile = makeSpeciesProfile('Rabbit');

function metaContent(html: string, name: string): string {
  return html.match(new RegExp(`<meta name="${name}" content="([^"]*)"`))?.[1] ?? '';
}

describe('print page box in CSS pixels', () => {
  it('matches the page and margin the blank stylesheet prints', () => {
    // Letter landscape, 12mm margin: 1056x816 px page minus 45.35 px a side.
    const landscape = computePrintPageBox('landscape', 12);
    expect(landscape.widthPx).toBeCloseTo(965.29, 2);
    expect(landscape.heightPx).toBeCloseTo(725.29, 2);
    // Letter portrait, 10mm margin.
    const portrait = computePrintPageBox('portrait', 10);
    expect(portrait.widthPx).toBeCloseTo(740.41, 2);
    expect(portrait.heightPx).toBeCloseTo(980.41, 2);
    // Compact depths use 8mm.
    expect(computePrintPageBox('landscape', 8).widthPx).toBeCloseTo(995.53, 1);
  });

  it('fits on the tighter of the two axes and never enlarges a small sheet', () => {
    const box = computePrintPageBox('landscape', 12);
    const tall = computePrintFitScale(1080, 1212, box);
    expect(tall).toBeLessThan(0.6);
    expect(tall).toBeGreaterThan(0.55);
    expect(computePrintFitScale(500, 300, box)).toBeLessThanOrEqual(1);
    expect(computePrintFitScale(500, 300, box)).toBeGreaterThan(0.95);
  });

  it('leaves a small safety gap so Chrome rounding cannot spill the sheet', () => {
    const box = { widthPx: 1000, heightPx: 1000 };
    expect(computePrintFitScale(1000, 1000, box)).toBeLessThan(1);
    expect(computePrintFitScale(1000, 1000, box)).toBeGreaterThan(0.95);
  });

  it('leaves a wider gap for a sheet taller than the box, where many rows round up', () => {
    const box = { widthPx: 800, heightPx: 1000 };
    const tall = computePrintFitScale(800, 2000, box);
    expect(tall).toBeLessThan(0.47);
    expect(tall).toBeGreaterThan(0.44);
    // A sheet only just over the box still gets the larger row-safe gap.
    expect(computePrintFitScale(800, 1100, box)).toBeLessThan(0.85);
  });
});

describe('blank template print fit markers', () => {
  it('marks the sheet one page and prints the measured box and sheet width in px', () => {
    for (const orientation of ['portrait', 'landscape'] as const) {
      for (const generations of [3, 4, 5, 6] as const) {
        const html = generateBlankPedigreeHtml(settings, { generations, orientation }, profile);
        expect(metaContent(html, 'workspace-print-fit'), `${orientation} ${generations}gen`).toBe(
          `one-page:${generations}`
        );

        const expectedBox = computePrintPageBox(
          orientation,
          generations >= 5 ? 8 : orientation === 'portrait' ? 10 : 12
        );
        expect(metaContent(html, 'workspace-print-box')).toBe(
          `${Math.floor(expectedBox.widthPx)}x${Math.floor(expectedBox.heightPx)}`
        );
        expect(metaContent(html, 'workspace-print-sheet')).toBe(orientation === 'portrait' ? '820' : '1080');
        expect(html).toContain(`@page { size: letter ${orientation}; margin: ${
          generations >= 5 ? 8 : orientation === 'portrait' ? 10 : 12
        }mm; }`);
      }
    }
  });

  it('keeps the readability floor above the default three-generation zoom', () => {
    const portraitBox = computePrintPageBox('portrait', 10);
    const threeGen = computePrintFitScale(820, 721, portraitBox);
    expect(threeGen).toBeGreaterThan(MIN_READABLE_BLANK_PRINT_SCALE);
  });
});
