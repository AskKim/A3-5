// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A red notice used to flash during a slow boot and vanish before it could be
 * read. This test raises one while the app is still opening and checks that it is still on screen a
 * minute later, that only a dismissal removes it, and that its full text is in the boot record.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `emitAsyncErrorToast` gains one rule: while the workspace has not painted
 * (`isBootStable()` is false), every notice is sticky and is copied into `@storage/bootLog`. After
 * `markBootStable()` the old behaviour returns — a warning may dismiss itself in nine seconds.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { beginBoot, readBootLog, markBootStable, resetBootStableForTests } from '../bootLog';
import {
  dismissAsyncErrorToast,
  emitAsyncErrorToast,
  getActiveAsyncErrorToasts,
  resetAsyncErrorToastsForTests,
} from '../crashLogStore';

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
  resetBootStableForTests();
  resetAsyncErrorToastsForTests();
  beginBoot('2026-12-13T09:30:00.000Z');
});

afterEach(() => {
  resetAsyncErrorToastsForTests();
  resetBootStableForTests();
  vi.useRealTimers();
});

describe('a notice raised during boot', () => {
  it('stays on screen until the keeper dismisses it, and is written to the log in full', () => {
    const notice = emitAsyncErrorToast({
      title: 'Workspace Opened Slowly',
      detail: 'This workspace holds 23,501 rows. Opening it took 56 seconds on this device.',
      severity: 'warning',
    });

    expect(notice?.sticky).toBe(true);
    vi.advanceTimersByTime(90_000);
    expect(getActiveAsyncErrorToasts().map((row) => row.id)).toContain(notice!.id);

    const logged = readBootLog().find((entry) => entry.raised === 'Workspace Opened Slowly');
    expect(logged?.kind).toBe('notice');
    expect(logged?.message).toBe(
      'This workspace holds 23,501 rows. Opening it took 56 seconds on this device.'
    );

    // Only the keeper's dismissal removes it.
    dismissAsyncErrorToast(notice!.id);
    expect(getActiveAsyncErrorToasts()).toHaveLength(0);
  });

  it('lets a warning dismiss itself again once the workspace has painted', () => {
    markBootStable();
    const notice = emitAsyncErrorToast({
      title: 'Saved Copy Skipped',
      detail: 'The scheduled copy ran while the device was asleep.',
      severity: 'warning',
    });

    expect(notice?.sticky).toBe(false);
    vi.advanceTimersByTime(90_000);
    expect(getActiveAsyncErrorToasts().map((row) => row.id)).not.toContain(notice!.id);
    // Nothing is written to the boot record outside a boot.
    expect(readBootLog().some((entry) => entry.kind === 'notice')).toBe(false);
  });
});
