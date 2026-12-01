/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, expect, it } from 'vitest';
import { claimReconcilePlan, claimTokenRepair } from '../improvementClaims';

describe('claimTokenRepair', () => {
  it('rewrites the claim token from the landed entry', () => {
    expect(claimTokenRepair({ claimToken: 'mine', entryToken: 'theirs' })).toEqual({
      token: 'theirs',
      reason: 'token-mismatch',
    });
  });

  it('writes nothing when the pair already matches', () => {
    expect(claimTokenRepair({ claimToken: 'same', entryToken: 'same' })).toEqual({
      token: null,
      reason: 'already-aligned',
    });
  });

  it('writes nothing when there is no claim file', () => {
    expect(claimTokenRepair({ claimToken: null, entryToken: 'theirs' })).toEqual({
      token: null,
      reason: 'no-claim',
    });
  });

  it('writes nothing when the entry carries no token', () => {
    expect(claimTokenRepair({ claimToken: 'mine', entryToken: null })).toEqual({
      token: null,
      reason: 'no-entry-token',
    });
  });
});

describe('claimReconcilePlan', () => {
  it('sorts every claimed entry into repair, missing claim or missing token', () => {
    const plan = claimReconcilePlan({
      claims: [
        { id: 'IMP-401', token: 'stale' },
        { id: 'IMP-402', token: 'aligned' },
        { id: 'IMP-403', token: 'no-entry-token-entry' },
        { id: 'IMP-404', token: 'unused-claim' },
      ],
      entries: [
        { id: 'IMP-401', claimToken: 'landed' },
        { id: 'IMP-402', claimToken: 'aligned' },
        { id: 'IMP-403', claimToken: null },
        { id: 'IMP-405', claimToken: 'unclaimed' },
      ],
    });

    expect(plan.repairs).toEqual([{ id: 'IMP-401', token: 'landed' }]);
    expect(plan.entryWithoutToken).toEqual(['IMP-403']);
    expect(plan.entryWithoutClaim).toEqual(['IMP-405']);
  });
});
