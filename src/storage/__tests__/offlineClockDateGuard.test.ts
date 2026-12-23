// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A device whose clock is wrong can be offline. With no server Date header the
 * app still remembers the last time it knew to be good, and a record cannot be dated after it.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Red-first guard for CLOCK-SKEW-UNSEEN-OFFLINE-1: the date guard must refuse a device-inferred
 * care-log date that is later than the persisted last known good day when no Date header arrives.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

const LAST_KNOWN_GOOD_KEY = 'pedigree_last_known_good_ms_v1';

afterEach(() => {
  vi.useRealTimers();
  window.localStorage.removeItem(LAST_KNOWN_GOOD_KEY);
});

describe('CLOCK-SKEW-UNSEEN-OFFLINE-1 offline date guard', () => {
  it('refuses a care-log date after the last known good day when no Date header is available', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(Date.parse('2026-12-23T12:00:00.000Z'));
    window.localStorage.setItem(
      LAST_KNOWN_GOOD_KEY,
      String(Date.parse('2026-12-23T12:00:00.000Z'))
    );
    vi.resetModules();
    await import('../storageProtection');
    const helpers = await import('../../domain/models/helpers');

    // Offline reload on a device whose clock is 25 hours fast: no server Date header arrives.
    vi.setSystemTime(Date.parse('2026-12-24T13:00:00.000Z'));

    expect(helpers.todayDateIso()).toBe('2026-12-23');
    expect(helpers.recordDateRefusalMessage('2026-12-24', '2024-03-15')).toBe(
      'That date is after today. Pick today or earlier.'
    );
    expect(helpers.recordDateRefusalMessage('2026-12-23', '2024-03-15')).toBeNull();
  });
});
