/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, expect, it } from 'vitest';
import {
  estimateReclaimedBytes,
  formatQuarantineDate,
  formatQuarantineSize,
  quarantineReasonLabel,
  summarizeQuarantine,
  type QuarantinedCopy,
} from '../quarantineSummary';

const copy = (over: Partial<QuarantinedCopy> = {}): QuarantinedCopy => ({
  id: 'q-1',
  fileName: 'herd.sqlite',
  quarantinedAtIso: '2026-12-29T08:15:00.000Z',
  byteSize: 2048,
  reason: 'corrupt_database',
  ...over,
});

describe('quarantineSummary', () => {
  it('formats byte sizes in readable units and treats missing sizes as 0 B', () => {
    expect(formatQuarantineSize(0)).toBe('0 B');
    expect(formatQuarantineSize(-5)).toBe('0 B');
    expect(formatQuarantineSize(Number.NaN)).toBe('0 B');
    expect(formatQuarantineSize(512)).toBe('512 B');
    expect(formatQuarantineSize(1024)).toBe('1.0 KB');
    expect(formatQuarantineSize(1024 * 1024)).toBe('1.00 MB');
  });

  it('formats ISO dates in UTC and says Unknown date for unreadable stamps', () => {
    expect(formatQuarantineDate('2026-12-29T08:15:00.000Z')).toBe('Dec 29, 2026');
    expect(formatQuarantineDate('2026-01-01T00:00:00.000Z')).toBe('Jan 1, 2026');
    expect(formatQuarantineDate('')).toBe('Unknown date');
    expect(formatQuarantineDate('not a date')).toBe('Unknown date');
  });

  it('turns a reason code into a plain-English label without guessing at unknown codes', () => {
    expect(quarantineReasonLabel('corrupt_database')).toBe(
      'Database copy was damaged or could not be opened'
    );
    expect(quarantineReasonLabel('checksum_mismatch')).toBe(
      'Copy did not match its saved checksum'
    );
    expect(quarantineReasonLabel('')).toBe('No reason was recorded');
    expect(quarantineReasonLabel('mystery_code')).toBe(
      'Set aside for another reason (mystery_code)'
    );
  });

  it('adds up the total estimated size and count of a listing', () => {
    expect(estimateReclaimedBytes([])).toBe(0);
    expect(estimateReclaimedBytes([copy(), copy({ byteSize: 1024 })])).toBe(3072);
    expect(estimateReclaimedBytes([copy({ byteSize: Number.NaN }), copy({ byteSize: -1 })])).toBe(0);
    expect(summarizeQuarantine([])).toEqual({ count: 0, totalBytes: 0, totalLabel: '0 B' });
    expect(summarizeQuarantine([copy(), copy({ id: 'q-2', byteSize: 1024 })])).toEqual({
      count: 2,
      totalBytes: 3072,
      totalLabel: '3.0 KB',
    });
  });
});
