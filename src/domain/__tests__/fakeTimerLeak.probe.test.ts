// @vitest-environment node
/**
 * Probe for the fake-timer leak hook. Run with VITEST_FAKE_TIMER_PROBE=1.
 * The leaking case must fail naming this test; the restoring case must pass.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

const probeEnabled = process.env.VITEST_FAKE_TIMER_PROBE === '1';

describe.skipIf(!probeEnabled)('fake-timer leak probe', () => {
  it('leaks fake timers on purpose', () => {
    vi.useFakeTimers();
    // intentionally no restore
  });

  it('restores fake timers', () => {
    vi.useFakeTimers();
    vi.useRealTimers();
    expect(vi.isFakeTimers()).toBe(false);
  });
});
