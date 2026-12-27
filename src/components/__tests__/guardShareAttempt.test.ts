/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Tests for the print-preview share guard: it settles with the share attempt,
 * fails with a plain sentence when the sheet never answers, and ignores a late answer.
 * PART 2 — FOR AI / DEVELOPERS: Exercises `guardShareAttempt` with fake timers for the success,
 * rejection, timeout and late-answer paths.
 */

import { afterEach, describe, expect, it, vi } from 'vitest';
import { SHARE_ANSWER_TIMEOUT_MS, guardShareAttempt } from '../PrintPreviewModal';

afterEach(() => {
  vi.useRealTimers();
});

describe('guardShareAttempt', () => {
  it('resolves with the attempt value and clears its timer', async () => {
    vi.useFakeTimers();
    const value = await guardShareAttempt(Promise.resolve('shared'), 5000);
    expect(value).toBe('shared');
    expect(vi.getTimerCount()).toBe(0);
  });

  it('rejects with the original error when the attempt rejects before the timeout', async () => {
    vi.useFakeTimers();
    const failure = new Error('share cancelled by app');
    await expect(guardShareAttempt(Promise.reject(failure), 5000)).rejects.toBe(failure);
  });

  it('rejects with a plain sentence when the share sheet never answers', async () => {
    vi.useFakeTimers();
    const pending = new Promise<string>(() => undefined);
    const guarded = guardShareAttempt(pending, 5000);
    const expectation = expect(guarded).rejects.toThrow(
      'the share sheet did not answer within 5 seconds'
    );
    await vi.advanceTimersByTimeAsync(5000);
    await expectation;
  });

  it('names the default two-minute wait in minutes', async () => {
    vi.useFakeTimers();
    const pending = new Promise<string>(() => undefined);
    const guarded = guardShareAttempt(pending, SHARE_ANSWER_TIMEOUT_MS);
    const expectation = expect(guarded).rejects.toThrow(
      'the share sheet did not answer within 2 minutes'
    );
    await vi.advanceTimersByTimeAsync(SHARE_ANSWER_TIMEOUT_MS);
    await expectation;
  });

  it('ignores a late answer after the timeout has already fired', async () => {
    vi.useFakeTimers();
    let resolveAttempt: (value: string) => void = () => undefined;
    const pending = new Promise<string>((resolve) => {
      resolveAttempt = resolve;
    });
    const guarded = guardShareAttempt(pending, 5000);
    const expectation = expect(guarded).rejects.toThrow(/did not answer/);
    await vi.advanceTimersByTimeAsync(5000);
    await expectation;
    resolveAttempt('too late');
    await Promise.resolve();
    await expect(guarded).rejects.toThrow(/did not answer/);
  });

  it('ignores a late rejection after the timeout has already fired', async () => {
    vi.useFakeTimers();
    let rejectAttempt: (error: Error) => void = () => undefined;
    const pending = new Promise<string>((_resolve, reject) => {
      rejectAttempt = reject;
    });
    const guarded = guardShareAttempt(pending, 5000);
    const expectation = expect(guarded).rejects.toThrow(/did not answer/);
    await vi.advanceTimersByTimeAsync(5000);
    await expectation;
    rejectAttempt(new Error('late failure'));
    await Promise.resolve();
  });
});
