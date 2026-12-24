/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves that a retry of an unchanged commit is not stopped by the previous try.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `scripts/land.ts` reads the `merge-train` commit status by sha, and a retry of an unchanged commit
 * reuses the same sha on a new `queue-*` branch. Both quarantines of `bfb76b039` on 2026-12-13 left a
 * failure on that sha, so the second `npm run land` printed the first attempt's reason immediately,
 * before the train had done anything. These cases pin the freshness rule that fixes it.
 */
import { describe, expect, it } from 'vitest';
import { isHeldTrainStatus, statusBelongsToPush } from '../../../scripts/land';

const PUSHED_AT = Date.parse('2026-12-13T08:30:21Z');
const BRANCH = 'queue-1797150618827-bfb76b0';

describe('statusBelongsToPush', () => {
  it('ignores the previous attempt’s failure on the same commit', () => {
    const stale = {
      state: 'failure',
      description:
        'failed-1797150213342-bfb76b0: verify:bundle-budget: [verify:chunks] FAIL — 1 bundle budget failure(s):',
      createdAt: '2026-12-13T08:25:06Z',
    };
    expect(statusBelongsToPush(stale, BRANCH, PUSHED_AT)).toBe(false);
  });

  it('counts a failure GitHub wrote after this push', () => {
    const fresh = {
      state: 'failure',
      description: 'failed-1797150618827-bfb76b0: largest code chunk: 372KiB exceeds the 371KiB budget',
      createdAt: '2026-12-13T08:31:58Z',
    };
    expect(statusBelongsToPush(fresh, BRANCH, PUSHED_AT)).toBe(true);
  });

  it('counts a status that names this queue branch even when the clocks disagree', () => {
    const named = {
      state: 'failure',
      description: `failed-1797150618827-bfb76b0: ${BRANCH} was refused`,
      createdAt: '2026-12-13T08:20:00Z',
    };
    expect(statusBelongsToPush(named, BRANCH, PUSHED_AT)).toBe(true);
  });

  it('does not guess when GitHub gives no creation time and no branch name', () => {
    expect(statusBelongsToPush({ state: 'error', description: 'something failed', createdAt: '' }, BRANCH, PUSHED_AT)).toBe(false);
  });
});

describe('isHeldTrainStatus', () => {
  it('recognises a plain held status as waiting, not a quarantine', () => {
    expect(
      isHeldTrainStatus({
        state: 'error',
        description: 'held: main CI is red, run 42; does not fix the red: still failing',
      })
    ).toBe(true);
    expect(isHeldTrainStatus({ state: 'failure', description: 'failed-1-abc: lint' })).toBe(false);
    expect(isHeldTrainStatus({ state: 'error', description: 'not proved on main: fetch failed' })).toBe(false);
  });
});
