// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A device whose clock is wrong can be offline. With no server Date header
 * the app cannot check the true time, so it does not warn, and a date the keeper picked on their
 * own device calendar is not refused.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Regression guard for CLOCK-SKEW-UNSEEN-OFFLINE-1 after the fix: the bound is the keeper's
 * device day (or the adjusted today when later). With no Date header the app records no skew and
 * shows no clock warning.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

afterEach(() => {
  vi.useRealTimers();
});

describe('CLOCK-SKEW-UNSEEN-OFFLINE-1 offline date guard', () => {
  it('accepts the device calendar date and stays silent when no Date header is available', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(Date.parse('2026-12-23T12:00:00.000Z'));
    vi.resetModules();
    const protection = await import('../storageProtection');
    protection.resetConnectivityStateForTests();
    const helpers = await import('../../domain/models/helpers');

    // Offline reload on a device whose clock is 25 hours fast: no server Date header arrives.
    vi.setSystemTime(Date.parse('2026-12-24T13:00:00.000Z'));

    const snapshot = protection.getConnectivitySnapshot();
    expect(snapshot.clockSkewMs).toBeNull();
    expect(snapshot.clockDriftWarning).toBe(false);
    expect(helpers.recordDateRefusalMessage('2026-12-24', '2024-03-15')).toBeNull();
    expect(helpers.recordDateRefusalMessage('2026-12-25', '2024-03-15')).toBe(
      'That date is after today. Pick today or earlier.'
    );
  });
});
