/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { describe, expect, it } from 'vitest';
import { MISSING_CLEAR_DATE_HOLD, formatWithdrawalHoldLabel } from '../helpers/displayText';

describe('formatWithdrawalHoldLabel', () => {
  it('returns the loud hold wording when the clear date is missing or blank', () => {
    expect(formatWithdrawalHoldLabel(undefined)).toBe(MISSING_CLEAR_DATE_HOLD);
    expect(formatWithdrawalHoldLabel(null)).toBe(MISSING_CLEAR_DATE_HOLD);
    expect(formatWithdrawalHoldLabel('')).toBe(MISSING_CLEAR_DATE_HOLD);
    expect(formatWithdrawalHoldLabel('   ')).toBe(MISSING_CLEAR_DATE_HOLD);
  });

  it('shows the readable clear date when one is set', () => {
    expect(formatWithdrawalHoldLabel('2026-11-14')).toBe('Hold until Nov 14, 2026');
  });
});
