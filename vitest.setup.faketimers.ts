/**
 * PART 1 — FOR HUMANS: Setup file: fails any test that leaves fake timers installed after it runs.
 * PART 2 — FOR AI / DEVELOPERS: Setup file: fails any test that leaves fake timers installed after it runs.
 */
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Setup file: fails any test that leaves fake timers installed after it runs.
 * `vi.useFakeTimers()` has no automatic restore, so a suite that forgets
 * `vi.useRealTimers()` freezes the clock for every later test in the worker.
 */
import { afterEach, vi } from 'vitest';

afterEach((context) => {
  if (vi.isFakeTimers()) {
    throw new Error(
      `[fake-timer leak] ${context.task.fullName} left fake timers installed; call vi.useRealTimers() (or use vi.useFakeTimers({ toFake: [...] }) scoped to the test).`
    );
  }
});
