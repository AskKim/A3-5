/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * A breeding record imported without a father used to print "Crimson Clover × · Kindled" — a
 * dangling symbol where the sire's name should be. These pin the words that replace it.
 */
import { describe, expect, it } from 'vitest';
import { formatPairingLabel, UNKNOWN_DAM_LABEL, UNKNOWN_SIRE_LABEL } from '../pairingLabel';

describe('formatPairingLabel', () => {
  it('names both parents', () => {
    expect(formatPairingLabel('Crimson Clover', 'Firestorm')).toBe('Crimson Clover × Firestorm');
  });

  it('names a missing father instead of leaving a bare × after the dam', () => {
    expect(formatPairingLabel('Crimson Clover', '')).toBe('Crimson Clover × Unknown Sire');
    expect(formatPairingLabel('Crimson Clover', '   ')).toBe('Crimson Clover × Unknown Sire');
    expect(formatPairingLabel('Crimson Clover', null)).toBe('Crimson Clover × Unknown Sire');
  });

  it('names both halves when the record carries no names at all', () => {
    expect(formatPairingLabel('', undefined)).toBe(`${UNKNOWN_DAM_LABEL} × ${UNKNOWN_SIRE_LABEL}`);
    expect(formatPairingLabel('  ', '  ')).toBe(`${UNKNOWN_DAM_LABEL} × ${UNKNOWN_SIRE_LABEL}`);
  });
});
