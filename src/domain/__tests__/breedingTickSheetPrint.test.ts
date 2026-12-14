// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The breeding tick sheet: the 35 and 60 day windows, one line per breeding with the pair, the bred
 * date and the due date, one tick box each, and the page-fill rule (a full page fills, a short list
 * stays short and is never stretched or cramped).
 */
import { describe, expect, it } from 'vitest';
import type { Animal, BreedingRecord } from '../models';
import {
  BREEDING_TICK_ROW_MAX_PX,
  BREEDING_TICK_ROW_MIN_PX,
  BREEDING_TICK_WINDOW_DAYS_DEFAULT,
  BREEDING_TICK_WINDOW_DAYS_OPTIONS,
  buildBreedingTickSheetPrintHtml,
  buildBreedingTickSheetRows,
  isBreedingInTickWindow,
  normalizeBreedingTickWindowDays,
  resolveBreedingTickSheetRowHeightPx,
} from '../breedingTickSheetPrint';

const PRINTED = '2026-12-14';

function makeBreeding(index: number, overrides: Partial<BreedingRecord> = {}): BreedingRecord {
  return {
    id: `b-${index}`,
    species: 'Rabbit',
    sireId: `sire-${index}`,
    damId: `dam-${index}`,
    sireName: `Copper Creek Buck ${index}`,
    damName: `Copper Creek Doe ${index}`,
    bredDateIso: '2026-12-01',
    expectedDueDateIso: '2027-01-01',
    actualBirthDateIso: '',
    projectedCoiPercent: 0,
    liveCount: 0,
    stillbornCount: 0,
    fosteredCount: 0,
    weanedCount: 0,
    offspringCreated: false,
    status: 'Bred',
    notes: '',
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
    ...overrides,
  } as BreedingRecord;
}

const breedings = (count: number) =>
  Array.from({ length: count }, (_, index) => makeBreeding(index + 1));

function makeAnimal(id: string, name: string): Animal {
  return { id, name, tattoo: '', sex: 'Female' } as Animal;
}

describe('breeding tick sheet window', () => {
  it('offers 35 and 60 days, and starts on 35', () => {
    expect(BREEDING_TICK_WINDOW_DAYS_OPTIONS).toEqual([35, 60]);
    expect(BREEDING_TICK_WINDOW_DAYS_DEFAULT).toBe(35);
    expect(normalizeBreedingTickWindowDays(undefined)).toBe(35);
    expect(normalizeBreedingTickWindowDays(60)).toBe(60);
    expect(normalizeBreedingTickWindowDays(90)).toBe(35);
  });

  it('keeps a breeding made inside the window and drops one made before it', () => {
    // 2026-11-09 is 35 days before 2026-12-14; 2026-11-08 is one day outside it.
    expect(isBreedingInTickWindow('2026-11-09', PRINTED, 35)).toBe(true);
    expect(isBreedingInTickWindow('2026-11-08', PRINTED, 35)).toBe(false);
    expect(isBreedingInTickWindow('2026-11-08', PRINTED, 60)).toBe(true);
    // 2026-10-15 is exactly 60 days before; one day earlier is outside it.
    expect(isBreedingInTickWindow('2026-10-15', PRINTED, 60)).toBe(true);
    expect(isBreedingInTickWindow('2026-10-14', PRINTED, 60)).toBe(false);
    // A future bred date is not in the window, and a blank one is never printed.
    expect(isBreedingInTickWindow('2026-12-20', PRINTED, 35)).toBe(false);
    expect(isBreedingInTickWindow('', PRINTED, 35)).toBe(false);
  });

  it('the 35 day sheet drops the older breeding the 60 day sheet keeps', () => {
    const rows = [makeBreeding(1, { bredDateIso: '2026-12-05' }), makeBreeding(2, { bredDateIso: '2026-10-25' })];
    expect(buildBreedingTickSheetRows(rows, PRINTED, 35)).toHaveLength(1);
    expect(buildBreedingTickSheetRows(rows, PRINTED, 60)).toHaveLength(2);
  });
});

describe('breeding tick sheet rows', () => {
  it('prints the pair, the bred date and the due date, newest bred first', () => {
    const doc = buildBreedingTickSheetPrintHtml({
      breedings: [
        makeBreeding(1, { bredDateIso: '2026-11-20', sireName: 'Older Buck', damName: 'Older Doe' }),
        makeBreeding(2, { bredDateIso: '2026-12-10', sireName: 'Newer Buck', damName: 'Newer Doe' }),
      ],
      speciesName: 'Rabbit',
      workspaceName: 'Meadowbrook Rabbitry',
      printedOnIso: PRINTED,
    });
    expect(doc.rows.map((row) => row.sire)).toEqual(['Newer Buck', 'Older Buck']);
    expect(doc.rows[0].dam).toBe('Newer Doe');
    expect(doc.rows[0].bredDateLabel).toBe('Dec 10, 2026');
    expect(doc.rows[0].dueDateLabel).toBe('Jan 1, 2027');
    expect(doc.html).toContain('Newer Buck');
    expect(doc.html).toContain('Newer Doe');
    expect(doc.html).toContain('Jan 1, 2027');
    expect(doc.html.match(/class="tick-box"/g)).toHaveLength(2);
  });

  it('reads a blank typed parent name from the herd, so a line never goes empty', () => {
    const herd = new Map<string, Animal>([['dam-9', makeAnimal('dam-9', 'Willow')]]);
    const [row] = buildBreedingTickSheetRows(
      [makeBreeding(9, { sireName: '', damName: '', sireId: 'sire-9', damId: 'dam-9' })],
      PRINTED,
      35,
      herd
    );
    expect(row.sire).toBe('No sire');
    expect(row.dam).toBe('Willow');
  });

  it('says so on the paper when the window is empty', () => {
    const doc = buildBreedingTickSheetPrintHtml({
      breedings: [],
      speciesName: 'Rabbit',
      printedOnIso: PRINTED,
    });
    expect(doc.rows).toHaveLength(0);
    expect(doc.html).toContain('No breedings in the last 35 days.');
    expect(doc.html).not.toContain('class="tick-box"');
  });
});

describe('breeding tick sheet page fill', () => {
  it('a full page of rows reaches the bottom of the page', () => {
    const boxHeightPx = 980;
    const doc = buildBreedingTickSheetPrintHtml({
      breedings: breedings(24),
      speciesName: 'Rabbit',
      printedOnIso: PRINTED,
    });
    expect(doc.rows).toHaveLength(24);
    expect(doc.rowHeightPx).toBeGreaterThanOrEqual(BREEDING_TICK_ROW_MIN_PX);
    expect(doc.rowHeightPx).toBeLessThanOrEqual(BREEDING_TICK_ROW_MAX_PX);
    // Within a row's height of the printable box: the ink ends near the bottom margin.
    expect(Math.abs(doc.onePageFit.boxHeightPx - boxHeightPx)).toBeLessThan(2);
    expect(doc.onePageFit.estimatedHeightPx).toBeLessThanOrEqual(boxHeightPx);
    expect(boxHeightPx - doc.onePageFit.estimatedHeightPx).toBeLessThan(doc.rowHeightPx);
  });

  it('a short list stays short: rows keep a comfortable height and are not stretched', () => {
    const boxHeightPx = 980;
    const doc = buildBreedingTickSheetPrintHtml({
      breedings: breedings(3),
      speciesName: 'Rabbit',
      printedOnIso: PRINTED,
    });
    expect(doc.rowHeightPx).toBe(BREEDING_TICK_ROW_MAX_PX);
    expect(doc.onePageFit.estimatedHeightPx).toBeLessThan(boxHeightPx * 0.5);
  });

  it('a long list is not cramped below the minimum row height', () => {
    const boxHeightPx = 980;
    expect(resolveBreedingTickSheetRowHeightPx(40, boxHeightPx)).toBe(BREEDING_TICK_ROW_MIN_PX);
    expect(resolveBreedingTickSheetRowHeightPx(0, boxHeightPx)).toBe(BREEDING_TICK_ROW_MAX_PX);
    // The share crosses the clamp only at the edges, so no count produces a wild height.
    for (const count of [1, 5, 12, 20, 30, 60]) {
      const height = resolveBreedingTickSheetRowHeightPx(count, boxHeightPx);
      expect(height).toBeGreaterThanOrEqual(BREEDING_TICK_ROW_MIN_PX);
      expect(height).toBeLessThanOrEqual(BREEDING_TICK_ROW_MAX_PX);
    }
  });

  it('prints one Letter portrait page with the shared one-page hooks', () => {
    const doc = buildBreedingTickSheetPrintHtml({
      breedings: breedings(2),
      speciesName: 'Rabbit',
      workspaceName: 'Meadowbrook Rabbitry',
      printedOnIso: PRINTED,
    });
    expect(doc.html).toContain('size: letter portrait');
    expect(doc.html).toContain('<meta name="workspace-print-fit" content="one-page" />');
    expect(doc.html).toContain('workspace-page-orientation" content="portrait"');
    expect(doc.html).toContain('pedigree-frame');
    expect(doc.title).toBe('Rabbit Breeding Tick Sheet');
    expect(doc.filename).toBe('meadowbrook-rabbitry-rabbit-breeding-tick-sheet-2026-12-14.htm');
  });

  it('escapes a name that tries to close the markup', () => {
    const doc = buildBreedingTickSheetPrintHtml({
      breedings: [makeBreeding(1, { damName: 'Bad <script>alert(1)</script>' })],
      speciesName: 'Rabbit',
      printedOnIso: PRINTED,
    });
    expect(doc.html).not.toContain('<script>alert(1)</script>');
  });
});
