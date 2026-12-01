/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, expect, it } from 'vitest';
import {
  CLAIM_PRUNE_GRACE_MS,
  claimPrunePlan,
  claimReconcilePlan,
  claimTokenRepair,
} from '../improvementClaims';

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

describe('claimPrunePlan', () => {
  const now = Date.parse('2026-12-01T20:00:00Z');
  const ago = (ms: number) => new Date(now - ms).toISOString();

  it('keeps a live reservation even when another chat has landed an entry above it', () => {
    const plan = claimPrunePlan({
      claims: [{ id: 'IMP-410', claimedAt: ago(2 * 60 * 60 * 1000) }],
      entries: [{ id: 'IMP-413' }],
      now,
    });

    expect(plan.prune).toEqual([]);
    expect(plan.keep).toEqual([{ id: 'IMP-410', reason: 'reservation-active' }]);
  });

  it('prunes a claim that never became an entry once the grace window has passed', () => {
    const plan = claimPrunePlan({
      claims: [{ id: 'IMP-405', claimedAt: ago(CLAIM_PRUNE_GRACE_MS + 1) }],
      entries: [{ id: 'IMP-389' }],
      now,
    });

    expect(plan.prune).toEqual(['IMP-405']);
    expect(plan.keep).toEqual([]);
  });

  it('never prunes a claim whose entry landed, however old it is', () => {
    const plan = claimPrunePlan({
      claims: [{ id: 'IMP-389', claimedAt: ago(90 * 24 * 60 * 60 * 1000) }],
      entries: [{ id: 'IMP-389' }],
      now,
    });

    expect(plan.prune).toEqual([]);
    expect(plan.keep).toEqual([{ id: 'IMP-389', reason: 'entry-landed' }]);
  });

  it('keeps a claim whose age cannot be read instead of guessing it is residue', () => {
    const plan = claimPrunePlan({
      claims: [
        { id: 'IMP-412', claimedAt: null },
        { id: 'IMP-411', claimedAt: 'not-a-date' },
      ],
      entries: [],
      now,
    });

    expect(plan.prune).toEqual([]);
    expect(plan.keep).toEqual([
      { id: 'IMP-412', reason: 'unknown-age' },
      { id: 'IMP-411', reason: 'unknown-age' },
    ]);
  });

  it('treats exactly the grace window as still active', () => {
    const atBoundary = claimPrunePlan({
      claims: [{ id: 'IMP-406', claimedAt: ago(CLAIM_PRUNE_GRACE_MS) }],
      entries: [],
      now,
    });
    const pastBoundary = claimPrunePlan({
      claims: [{ id: 'IMP-406', claimedAt: ago(CLAIM_PRUNE_GRACE_MS + 1) }],
      entries: [],
      now,
    });

    expect(atBoundary.prune).toEqual([]);
    expect(pastBoundary.prune).toEqual(['IMP-406']);
  });
});
