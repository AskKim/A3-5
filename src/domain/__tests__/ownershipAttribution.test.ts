/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, expect, it } from 'vitest';
import { formatOwnershipAttribution, isValidOwnershipReturnDate } from '../ownershipAttribution';

describe('ownership attribution', () => {
  it('formats all four arrangements', () => {
    expect(
      formatOwnershipAttribution({ arrangement: 'sole', primaryOwner: 'Hilltop Farm' })
    ).toBe('Owned by Hilltop Farm');
    expect(
      formatOwnershipAttribution({
        arrangement: 'co-owned',
        primaryOwner: 'Hilltop Farm',
        partnerName: 'Meadow Ranch',
      })
    ).toBe('Owned by Hilltop Farm / Co-owned with Meadow Ranch');
    expect(
      formatOwnershipAttribution({
        arrangement: 'leased',
        primaryOwner: 'Hilltop Farm',
        partnerName: 'Meadow Ranch',
      })
    ).toBe('Owned by Hilltop Farm / Leased to Meadow Ranch');
    expect(
      formatOwnershipAttribution({
        arrangement: 'stud-service',
        primaryOwner: 'Hilltop Farm',
        partnerName: 'Meadow Ranch',
      })
    ).toBe('Owned by Hilltop Farm / Stud service: Meadow Ranch');
  });

  it('lets a custom line override the arrangement and owner', () => {
    expect(
      formatOwnershipAttribution({
        arrangement: 'leased',
        primaryOwner: 'Hilltop Farm',
        partnerName: 'Meadow Ranch',
        customLine: '  Owned by Hilltop Farm / On lease to Meadow Ranch  ',
      })
    ).toBe('Owned by Hilltop Farm / On lease to Meadow Ranch');
  });

  it('falls back to the owner line when the partner is blank', () => {
    for (const arrangement of ['co-owned', 'leased', 'stud-service'] as const) {
      expect(
        formatOwnershipAttribution({
          arrangement,
          primaryOwner: 'Hilltop Farm',
          partnerName: '   ',
        })
      ).toBe('Owned by Hilltop Farm');
    }
    expect(
      formatOwnershipAttribution({ arrangement: 'leased', primaryOwner: '', partnerName: '' })
    ).toBe('');
  });

  it('accepts only real YYYY-MM-DD return dates without rollover', () => {
    expect(isValidOwnershipReturnDate('2027-02-28')).toBe(true);
    expect(isValidOwnershipReturnDate('2028-02-29')).toBe(true);
    expect(isValidOwnershipReturnDate('2027-02-31')).toBe(false);
  });
});
