/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * CSV import date window: a spreadsheet import can be limited to rows whose birth date is inside
 * the chosen past-to-future window, using the same presets as the calendar import.
 */

import { describe, expect, it } from 'vitest';
import { UniversalPedigreeImporter } from '../importers/universalPedigreeImporter';
import { makeEmptySnapshot } from './testFixtures';

const CSV = [
  'Name,Tattoo,Birth Date',
  'August,A-1,2026-11-15',
  'Oldtimer,O-1,2024-01-01',
  'Future,F-1,2027-09-01',
  'Undated,U-1,',
  'EdgeFrom,E-1,2026-09-01',
  'EdgeTo,E-2,2027-03-01',
].join('\r\n');

function parse(csv: string, options: Record<string, unknown> = {}) {
  return UniversalPedigreeImporter.parse(
    [{ fileName: 'herd.csv', bytes: new TextEncoder().encode(csv) }],
    makeEmptySnapshot(),
    { fallbackSpeciesName: 'Rabbit', ...options }
  );
}

describe('CSV date window', () => {
  it('pulls in only rows inside the inclusive window and counts every row it left out', () => {
    const preview = parse(CSV, {
      csvDateWindow: { fromIso: '2026-09-01', toIso: '2027-03-01' },
    });

    expect(preview.animals.map((animal) => animal.tattoo).sort()).toEqual(['A-1', 'E-1', 'E-2']);
    expect(preview.csvDateWindowLeftOutCount).toBe(3);
    expect(preview.diagnostics[0]?.rowCount).toBe(6);
    expect(preview.diagnostics[0]?.animalsRead).toBe(3);
  });

  it('leaves out a row with no birth date when a window is set', () => {
    const preview = parse(CSV, {
      csvDateWindow: { fromIso: '2026-09-01', toIso: '2027-03-01' },
    });

    expect(preview.animals.some((animal) => animal.tattoo === 'U-1')).toBe(false);
  });

  it('pulls in every row and counts none left out when no date window is set', () => {
    const preview = parse(CSV);

    expect(preview.animals).toHaveLength(6);
    expect(preview.csvDateWindowLeftOutCount).toBe(0);
  });

  it('uses the calendar presets: recent is 4 months back and 3 ahead, wider is 12 back and 3 ahead', async () => {
    const { csvDateWindowPreset } = await import('../importers/csvDateWindow');

    expect(csvDateWindowPreset('recent', '2026-12-17')).toEqual({
      fromIso: '2026-08-17',
      toIso: '2027-03-17',
    });
    expect(csvDateWindowPreset('wider', '2026-12-17')).toEqual({
      fromIso: '2025-12-17',
      toIso: '2027-03-17',
    });
  });

  it('clamps the window to month ends like the calendar window', async () => {
    const { csvDateWindowPreset } = await import('../importers/csvDateWindow');

    expect(csvDateWindowPreset('recent', '2026-03-31')).toEqual({
      fromIso: '2025-11-30',
      toIso: '2026-06-30',
    });
  });
});
