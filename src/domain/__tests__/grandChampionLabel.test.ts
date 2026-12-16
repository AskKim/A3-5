/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Grand Champion text rules: the stored number is the one display owner and the one form. Every
 * helper in this module prints it trimmed and unchanged (`GC-4421` stays `GC-4421`), so screens,
 * reports, exports and printed documents cannot drift into `GC #4421` or `GC: 4421`.
 */

import { describe, expect, it } from 'vitest';
import { buildShowHonorParts, formatGrandChampionNumber } from '../grandChampionLabel';

describe('Grand Champion label', () => {
  it('keeps the stored Grand Champion number as its one display form', () => {
    expect(formatGrandChampionNumber('GC-4421')).toBe('GC-4421');
    expect(formatGrandChampionNumber('GC #GC-4421')).toBe('GC #GC-4421');
    expect(formatGrandChampionNumber('GCH-901')).toBe('GCH-901');
    expect(formatGrandChampionNumber('Grand Champion #901')).toBe('Grand Champion #901');
    expect(formatGrandChampionNumber('  4421 ')).toBe('4421');
    expect(formatGrandChampionNumber('GC-NZR-201')).toBe('GC-NZR-201');
    expect(formatGrandChampionNumber('')).toBe('');
    expect(formatGrandChampionNumber(undefined)).toBe('');
  });

  it('prints the stored number once and drops the separate field that would repeat it', () => {
    const honors = buildShowHonorParts({
      grandChampionNumber: 'GC-4421',
      shortLabel: 'GC #GC-4421',
    });

    expect(honors.grandChampionNumber).toBe('GC-4421');
    expect(honors.legsLabel).toBe('GC-4421');
    expect(honors.legsField).toBe('Legs / GC: GC-4421');
    expect(honors.gcField).toBe('');
    expect(honors.gcEntry).toBe('GC-4421');
    expect(honors.legsField).not.toContain('GC #');
  });

  it('uses the stored number instead of a progress label when the animal has one', () => {
    const honors = buildShowHonorParts({ grandChampionNumber: '901', shortLabel: '2/3 legs' });

    expect(honors.gcField).toBe('');
    expect(honors.legsLabel).toBe('901');
    expect(honors.legsField).toBe('Legs / GC: 901');
  });

  it('uses the stored number even when a caller passes an older GC # label', () => {
    const honors = buildShowHonorParts({ grandChampionNumber: '901', shortLabel: 'GC #901' });

    expect(honors.gcField).toBe('');
    expect(honors.legsLabel).toBe('901');
    expect(honors.gcEntry).toBe('901');
  });

  it('leaves the GCH, GC Eligible and n/3 legs arms unchanged', () => {
    expect(buildShowHonorParts({ shortLabel: 'GCH (2 legs)' }).legsField).toBe(
      'Legs / GC: GCH (2 legs)'
    );
    expect(buildShowHonorParts({ shortLabel: 'GC Eligible (3/3)' }).legsField).toBe(
      'Legs / GC: GC Eligible (3/3)'
    );
    expect(buildShowHonorParts({ shortLabel: '1/3 legs' }).legsField).toBe('Legs / GC: 1/3 legs');
    expect(buildShowHonorParts({ shortLabel: '' }).legsField).toBe('');
    expect(buildShowHonorParts({}).gcField).toBe('');
  });
});
