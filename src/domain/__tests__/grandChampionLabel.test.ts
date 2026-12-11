/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Grand Champion text rules: the stored number may already carry its own prefix, and
 * `computeAnimalShowSummary().gcProgress.shortLabel` begins `GC #`, so both generators must normalise
 * the value before they print it. One `GC` token per honour line.
 */

import { describe, expect, it } from 'vitest';
import { buildShowHonorParts, formatGrandChampionNumber } from '../grandChampionLabel';

describe('Grand Champion label', () => {
  it('strips a stored GC / GCH / Grand Champion prefix with any separator', () => {
    expect(formatGrandChampionNumber('GC-4421')).toBe('4421');
    expect(formatGrandChampionNumber('GC #GC-4421')).toBe('4421');
    expect(formatGrandChampionNumber('GCH-901')).toBe('901');
    expect(formatGrandChampionNumber('Grand Champion #901')).toBe('901');
    expect(formatGrandChampionNumber('  4421 ')).toBe('4421');
    expect(formatGrandChampionNumber('')).toBe('');
    expect(formatGrandChampionNumber(undefined)).toBe('');
  });

  it('prints one GC token and drops the separate field that would repeat the number', () => {
    const honors = buildShowHonorParts({
      grandChampionNumber: 'GC-4421',
      shortLabel: 'GC #GC-4421',
    });

    expect(honors.grandChampionNumber).toBe('4421');
    expect(honors.legsLabel).toBe('GC #4421');
    expect(honors.legsField).toBe('Legs / GC: GC #4421');
    expect(honors.gcField).toBe('');
    expect(honors.gcEntry).toBe('GC: 4421');
    expect(honors.legsField).not.toContain('GC #GC');
  });

  it('keeps a separate GC # field when the legs line does not name the number', () => {
    const honors = buildShowHonorParts({ grandChampionNumber: '901', shortLabel: '2/3 legs' });

    expect(honors.gcField).toBe('GC #: 901');
    expect(honors.legsField).toBe('Legs / GC: 2/3 legs');
  });

  it('accepts an unprefixed number beside a label that already names it', () => {
    const honors = buildShowHonorParts({ grandChampionNumber: '901', shortLabel: 'GC #901' });

    expect(honors.gcField).toBe('');
    expect(honors.legsLabel).toBe('GC #901');
    expect(honors.gcEntry).toBe('GC: 901');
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
