/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Pins every output of the shared `youthBooksLabel` expression: 4-H only, FFA only, both and neither.
 */
import { describe, expect, it } from 'vitest';
import { formatYouthBooksLabel } from '../economics/EconomicsHeaderBar';

describe('youthBooksLabel helper', () => {
  it('joins only the switched-on organisations with the same spacing', () => {
    expect(formatYouthBooksLabel(false, false)).toBe('');
    expect(formatYouthBooksLabel(true, false)).toBe('4-H');
    expect(formatYouthBooksLabel(false, true)).toBe('FFA');
    expect(formatYouthBooksLabel(true, true)).toBe('4-H / FFA');
  });
});
