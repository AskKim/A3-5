/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: These tests pin what "free" means: no marker and no claim, with a quiet
 * claim reported rather than silently counted as a live hold.
 * PART 2 — FOR AI / DEVELOPERS: the classifier is pure, so the clock is a parameter and no test
 * needs fake timers.
 */
import { describe, expect, it } from 'vitest';
import {
  PLAN_HOLD_QUIET_HOURS,
  parsePlanClaim,
  planHoldAgeHours,
  planHoldState,
} from '../planClaims';

const NOW = Date.parse('2026-11-30T18:00:00Z');
const claimOf = (overrides: Record<string, unknown> = {}): Record<string, unknown> => ({
  plan: 'handoff-x',
  label: 'c9361e0',
  claimedAt: '2026-11-30T09:00:00Z',
  heartbeatAt: '2026-11-30T16:00:00Z',
  ...overrides,
});
const parsed = () => {
  const claim = parsePlanClaim(claimOf(), 'handoff-x');
  if (typeof claim === 'string') throw new Error(claim);
  return claim;
};

describe('parsePlanClaim', () => {
  it('keeps a well-formed claim and reports its age from the heartbeat', () => {
    expect(claimOf()).toBeDefined();
    expect(planHoldAgeHours(parsed(), NOW)).toBe(2);
  });

  it('falls back to claimedAt for a claim written before heartbeats existed', () => {
    const claim = parsePlanClaim(claimOf({ heartbeatAt: undefined }), 'handoff-x');
    if (typeof claim === 'string') throw new Error(claim);
    expect(planHoldAgeHours(claim, NOW)).toBe(9);
  });

  it('refuses a claim copied onto another plan, a bad label and a bad timestamp', () => {
    expect(parsePlanClaim(claimOf({ plan: 'handoff-y' }), 'handoff-x')).toContain('names plan');
    expect(parsePlanClaim(claimOf({ label: 'C9361E0' }), 'handoff-x')).toContain('kebab slug');
    expect(parsePlanClaim(claimOf({ heartbeatAt: 'yesterday' }), 'handoff-x')).toContain(
      'heartbeatAt'
    );
    expect(parsePlanClaim(null, 'handoff-x')).toContain('not a JSON object');
  });
});

describe('planHoldState', () => {
  it('calls a plan with no marker and no claim free', () => {
    expect(planHoldState(undefined, null, NOW).state).toBe('free');
  });

  it('holds a plan whose claim heartbeat is inside the quiet window', () => {
    const verdict = planHoldState('c9361e0', parsed(), NOW);
    expect(verdict.state).toBe('held');
    expect(verdict.ageHours).toBe(2);
  });

  it('scores a hold quiet once the heartbeat passes the window', () => {
    const stale = parsePlanClaim(claimOf({ heartbeatAt: '2026-11-30T08:00:00Z' }), 'handoff-x');
    if (typeof stale === 'string') throw new Error(stale);
    const verdict = planHoldState('c9361e0', stale, NOW);
    expect(verdict.state).toBe('quiet');
    expect(verdict.ageHours).toBeGreaterThan(PLAN_HOLD_QUIET_HOURS);
  });

  it('asks for a claim when only the marker was written', () => {
    expect(planHoldState('c9361e0', null, NOW).state).toBe('unclaimed');
  });

  it('flags a claim whose plan lost its marker as an orphan', () => {
    expect(planHoldState(undefined, parsed(), NOW).state).toBe('orphan-claim');
  });

  it('flags a claim and marker that name different chats as a mismatch', () => {
    expect(planHoldState('c112233', parsed(), NOW).state).toBe('mismatch');
  });
});
