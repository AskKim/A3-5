/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Unit tests for `src/domain/withdrawalHoldLabel.ts` (T1-02).
 */
import { describe, expect, it } from 'vitest';
import {
  WITHDRAWAL_HOLD_MISSING_CLEAR_DATE_LABEL,
  formatWithdrawalHoldLabel,
} from '../withdrawalHoldLabel';

describe('formatWithdrawalHoldLabel', () => {
  it('warns HOLD when the clear date is missing', () => {
    expect(formatWithdrawalHoldLabel(undefined)).toBe('Missing clear date — HOLD');
    expect(formatWithdrawalHoldLabel(null)).toBe('Missing clear date — HOLD');
    expect(formatWithdrawalHoldLabel('')).toBe('Missing clear date — HOLD');
    expect(formatWithdrawalHoldLabel('   ')).toBe('Missing clear date — HOLD');
    expect(WITHDRAWAL_HOLD_MISSING_CLEAR_DATE_LABEL).toBe('Missing clear date — HOLD');
  });

  it('shows the readable clear date when one is present', () => {
    expect(formatWithdrawalHoldLabel('2026-12-31')).toBe('Hold until Dec 31, 2026');
  });
});
