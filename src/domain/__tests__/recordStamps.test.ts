/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, expect, it } from 'vitest';
import { normalizeRecordStamps } from '../models';

const FALLBACK = '2026-11-30T12:00:00.000Z';

describe('normalizeRecordStamps', () => {
  it('keeps a finite non-negative revision and floors it', () => {
    expect(normalizeRecordStamps({ _rev: 4.8 }, FALLBACK)).toEqual({
      _rev: 4,
      createdAt: FALLBACK,
      updatedAt: FALLBACK,
    });
    expect(normalizeRecordStamps({ _rev: 0 }, FALLBACK)._rev).toBe(0);
  });

  it('drops a revision that is missing, negative, non-finite or not a number', () => {
    for (const rev of [undefined, -1, Number.NaN, Number.POSITIVE_INFINITY, '3', null]) {
      expect(normalizeRecordStamps({ _rev: rev }, FALLBACK)).not.toHaveProperty('_rev');
    }
  });

  it('keeps real timestamps and falls back only for missing or empty ones', () => {
    const stamps = normalizeRecordStamps(
      { createdAt: '2026-01-02T03:04:05.000Z', updatedAt: '2026-02-03T04:05:06.000Z' },
      FALLBACK
    );
    expect(stamps).toEqual({
      createdAt: '2026-01-02T03:04:05.000Z',
      updatedAt: '2026-02-03T04:05:06.000Z',
    });

    const fallbackStamps = normalizeRecordStamps({ createdAt: '', updatedAt: 42 }, FALLBACK);
    expect(fallbackStamps.createdAt).toBe(FALLBACK);
    expect(fallbackStamps.updatedAt).toBe(FALLBACK);
  });
});
