/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Checks that only `queue-<digits>-<sha>` and `failed-<digits>-<sha>` can be
 * built, and that a test or probe cannot push to the real GitHub remote.
 * PART 2 — FOR AI / DEVELOPERS: Unit tests for `scripts/lib/pushGuard.ts`, used by `scripts/land.ts`,
 * `scripts/merge-train.ts` and `scripts/cleanup-failed-branches.ts`.
 */
import { describe, expect, it } from 'vitest';
import {
  assertPushAllowedInTestOrProbe,
  buildQueueBranchName,
  failedBranchNameFor,
  isTestOrProbeRuntime,
  isValidFailedBranchName,
  isValidQueueBranchName,
} from '../../../scripts/lib/pushGuard';

describe('merge train branch name guard', () => {
  it('builds only queue-<digits>-<shortsha>', () => {
    expect(buildQueueBranchName('abcdef1234567890abcdef1234567890abcdef12', 1797740000000)).toBe(
      'queue-1797740000000-abcdef1'
    );
    expect(isValidQueueBranchName(buildQueueBranchName('abcdef1', 1000))).toBe(true);
  });

  it('rejects a bad sha or timestamp instead of building a name', () => {
    expect(() => buildQueueBranchName('not-a-sha', 1000)).toThrow(/hex sha/);
    expect(() => buildQueueBranchName('abc123', 1000)).toThrow(/hex sha/);
    expect(() => buildQueueBranchName('abcdef1', -1)).toThrow(/timestamp/);
  });

  it('rejects every junk queue name shape seen on origin', () => {
    for (const bad of [
      'queue-!0-fc94ce18e',
      'queue-!ad041e514',
      'queue---f9fe20f',
      'queue-0-0-e0d9695',
      'queue-1797741986319-fc0e845-2',
      'queue-_9ee721d12',
      'queue-__-ad041e514',
      'queue-___6bcee76b3',
      'queue-__________-ad041e514',
      'queue-' + '_'.repeat(180) + '4bf1ec3',
      'queue-1797740777841-12A3FE44A',
      'failed-1797740777841-12a3fe44a',
    ]) {
      expect(isValidQueueBranchName(bad), bad).toBe(false);
    }
  });

  it('accepts only digits and a hex sha for queue and failed names', () => {
    expect(isValidQueueBranchName('queue-1797740777841-12a3fe44a')).toBe(true);
    expect(isValidFailedBranchName('failed-1797740777841-12a3fe44a')).toBe(true);
    for (const bad of ['failed-!0-0458d0f22', 'failed--6c220384d', 'failed-__-1e95293b', 'failed-1-abcxyz']) {
      expect(isValidFailedBranchName(bad), bad).toBe(false);
    }
  });

  it('derives a failed name only from a valid queue name', () => {
    expect(failedBranchNameFor('queue-1797740777841-12a3fe44a')).toBe('failed-1797740777841-12a3fe44a');
    expect(() => failedBranchNameFor('queue-__-ad041e514')).toThrow(/malformed queue branch/);
  });

  it('detects vitest workers and probe scripts', () => {
    expect(isTestOrProbeRuntime({ VITEST: 'true' }, ['node', 'scripts/land.ts'])).toBe(true);
    expect(isTestOrProbeRuntime({ NODE_ENV: 'test' }, ['node', 'scripts/land.ts'])).toBe(true);
    expect(isTestOrProbeRuntime({}, ['node', 'scripts/edge-case-probe.ts'])).toBe(true);
    expect(isTestOrProbeRuntime({}, ['node', 'scripts/land.ts', '--dry-run'])).toBe(false);
  });

  it('blocks a test or probe from pushing to the real GitHub remote', () => {
    const github = 'https://github.com/AskKim/A3-5.git';
    const tokenUrl = 'https://x-access-token:secret@github.com/AskKim/A3-5.git';
    expect(() => assertPushAllowedInTestOrProbe(github, { VITEST: 'true' }, ['node', 'scripts/land.ts'])).toThrow(
      /non-local remote/
    );
    expect(() => assertPushAllowedInTestOrProbe(tokenUrl, { NODE_ENV: 'test' }, ['node', 'scripts/land.ts'])).toThrow(
      /non-local remote/
    );
    expect(() => assertPushAllowedInTestOrProbe('origin', { VITEST: 'true' }, ['node', 'scripts/land.ts'])).toThrow(
      /non-local remote/
    );
    expect(() => assertPushAllowedInTestOrProbe(github, {}, ['node', 'scripts/edge-case-probe.ts'])).toThrow(
      /non-local remote/
    );
  });

  it('allows a temporary local bare origin and normal non-test runs', () => {
    expect(() =>
      assertPushAllowedInTestOrProbe('/tmp/merge-train-test/origin.git', { VITEST: 'true' }, ['node', 'scripts/land.ts'])
    ).not.toThrow();
    expect(() =>
      assertPushAllowedInTestOrProbe('file:///tmp/merge-train-test/origin.git', { VITEST: 'true' }, ['node', 'scripts/land.ts'])
    ).not.toThrow();
    expect(() =>
      assertPushAllowedInTestOrProbe('https://github.com/AskKim/A3-5.git', {}, ['node', 'scripts/land.ts'])
    ).not.toThrow();
  });
});
