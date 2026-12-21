/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Checks the land:batch command's small argument guard and batch limit.
 * PART 2 — FOR AI / DEVELOPERS: Unit tests for `scripts/land.ts` batch helpers; the Merge Train's
 * batch landing, bisect and quarantine behavior are covered in `mergeTrain.test.ts`.
 */
import { describe, expect, it } from 'vitest';
import { batchTargetsFromArgs, MAX_BATCH_BRANCHES } from '../../../scripts/land';

describe('land:batch argument guard', () => {
  it('reads commit targets after --batch and skips value-taking flags', () => {
    expect(batchTargetsFromArgs(['--batch', '--dry-run', 'abc1234', 'def5678', '--timeout', '60000'])).toEqual([
      'abc1234',
      'def5678',
    ]);
    expect(batchTargetsFromArgs(['--timeout', '60000', '--batch', 'abc1234', '--repo', 'AskKim/A3-5'])).toEqual([
      'abc1234',
    ]);
  });

  it('caps one batch at six commits', () => {
    expect(MAX_BATCH_BRANCHES).toBe(6);
    expect(MAX_BATCH_BRANCHES).toBeLessThanOrEqual(16);
  });
});
