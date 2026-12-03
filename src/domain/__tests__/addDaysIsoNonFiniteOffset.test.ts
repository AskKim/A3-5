/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Witness for IMP-588. `addDaysIso` already answers `''` for a base date it cannot read, but a
 * non-finite offset went straight through `Math.round` → `Date.UTC(..., NaN)` and produced the
 * literal string `NaN-NaN-NaN`, which every caller then stored as a real calendar date.
 */

import { describe, expect, it } from 'vitest';
import { addDaysIso } from '../models';
import { diffCalendarDaysIso } from '../alerts';

describe('addDaysIso with a non-finite offset', () => {
  it('returns an empty string instead of NaN-NaN-NaN', () => {
    expect(addDaysIso('2026-01-15', Number.NaN)).toBe('');
  });

  it('returns an empty string for either infinity', () => {
    expect(addDaysIso('2026-01-15', Number.POSITIVE_INFINITY)).toBe('');
    expect(addDaysIso('2026-01-15', Number.NEGATIVE_INFINITY)).toBe('');
  });

  it('still rounds a finite fractional offset and crosses a month boundary', () => {
    expect(addDaysIso('2026-01-31', 1)).toBe('2026-02-01');
    expect(addDaysIso('2026-01-31', 1.4)).toBe('2026-02-01');
    expect(addDaysIso('2026-01-31', -1.6)).toBe('2026-01-29');
  });

  it('never hands a caller a string that is neither a real date nor empty', () => {
    const offsets = [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, 0, 1, -1, 366];
    for (const offset of offsets) {
      const result = addDaysIso('2024-02-29', offset);
      expect(
        result === '' || /^\d{4}-\d{2}-\d{2}$/.test(result),
        `offset ${String(offset)} produced "${result}"`
      ).toBe(true);
    }
  });

  it('shows the corruption the guard prevents: a NaN date is unreadable downstream', () => {
    // `diffCalendarDaysIso` cannot parse a NaN date, so a schedule built from one silently loses
    // its day count instead of failing loudly.
    expect(Number.isNaN(diffCalendarDaysIso('2026-01-15', 'NaN-NaN-NaN'))).toBe(true);
    // The guarded result is the empty string, which every caller's `if (!iso)` check already drops.
    expect(addDaysIso('2026-01-15', Number.NaN)).toBe('');
  });
});
