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
  PLAN_ACTIVITY_WINDOW_HOURS,
  PLAN_CLAIM_EXPIRY_WARNING_HOURS,
  PLAN_CHAT_LABEL,
  PLAN_CLAIM_QUIET_HOURS,
  chatLabelFromBranch,
  childClaimProblem,
  claimMarkerRepair,
  claimHolderProblem,
  parsePlanClaim,
  planClaimAgeHours,
  planClaimExpiryHours,
  planClaimState,
  planLabelKind,
  planWorkedByAnother,
  planWorkedUnclaimed,
  refreshedQuietParent,
  resolveClaim,
} from '../planClaims';
import type { PlanClaim } from '../planClaims';

const NOW = Date.parse('2026-11-30T18:00:00Z');
/** A chat branch whose six hex match the default fixture's label — every real claim carries one. */
const CHAT_BRANCH = `freebuff/9361e0${'a'.repeat(26)}`;
const claimOf = (overrides: Record<string, unknown> = {}): Record<string, unknown> => ({
  plan: 'handoff-x',
  label: 'c9361e0',
  claimedAt: '2026-11-30T09:00:00Z',
  heartbeatAt: '2026-11-30T16:00:00Z',
  branch: CHAT_BRANCH,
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
    expect(planClaimAgeHours(parsed(), NOW)).toBe(2);
  });

  it('falls back to claimedAt for a claim written before heartbeats existed', () => {
    const claim = parsePlanClaim(claimOf({ heartbeatAt: undefined }), 'handoff-x');
    if (typeof claim === 'string') throw new Error(claim);
    expect(planClaimAgeHours(claim, NOW)).toBe(9);
  });

  it('keeps a parent link and refuses a plan that names itself as its parent', () => {
    const withParent = parsePlanClaim(claimOf({ parent: 'handoff-parent' }), 'handoff-x');
    if (typeof withParent === 'string') throw new Error(withParent);
    expect(withParent.parent).toBe('handoff-parent');
    expect(parsePlanClaim(claimOf({ parent: 'handoff-x' }), 'handoff-x')).toContain('its parent');
    expect(parsePlanClaim(claimOf({ parent: 'not a plan' }), 'handoff-x')).toContain('plan name');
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

describe('chat labels', () => {
  const chatBranch = CHAT_BRANCH;

  it('derives c plus six hex from a chat branch and nothing from a branch no chat owns', () => {
    expect(PLAN_CHAT_LABEL.test('c9361e0')).toBe(true);
    expect(chatLabelFromBranch(chatBranch)).toBe('c9361e0');
    expect(chatLabelFromBranch('main')).toBeUndefined();
    expect(chatLabelFromBranch(undefined)).toBeUndefined();
  });

  it('classifies a label as a chat or a project holder', () => {
    expect(planLabelKind('c9361e0')).toBe('chat');
    expect(planLabelKind('buffys8')).toBe('project');
  });

  it('keeps a chat claim whose label is the six hex in its branch', () => {
    const claim = parsePlanClaim(claimOf({ kind: 'chat', branch: chatBranch }), 'handoff-x');
    if (typeof claim === 'string') throw new Error(claim);
    expect(claim.kind).toBe('chat');
    expect(claim.branch).toBe(chatBranch);
  });

  it('refuses a chat label that disagrees with the branch it claims from', () => {
    const wrongBranch = `freebuff/0b7417${'b'.repeat(26)}`;
    expect(parsePlanClaim(claimOf({ kind: 'chat', branch: wrongBranch }), 'handoff-x')).toContain(
      'does not match its branch'
    );
    expect(parsePlanClaim(claimOf({ kind: 'chat', label: 'buffys8' }), 'handoff-x')).toContain(
      'kind is chat'
    );
    expect(parsePlanClaim(claimOf({ kind: 'colleague' }), 'handoff-x')).toContain('claim kind');
  });

  it('derives the label from the 24-hex chat id every live branch carries', () => {
    // Measured on this repo: every `freebuff/` branch id is 24 hex. A 32-only pattern returned
    // undefined for all of them, which retired the branch/label match rule without anyone seeing it.
    expect(chatLabelFromBranch('freebuff/a8c2a4634c44ec436ce4f123')).toBe('ca8c2a4');
    expect(chatLabelFromBranch(`freebuff/9361e0${'a'.repeat(18)}`)).toBe('c9361e0');
    expect(chatLabelFromBranch('freebuff/a8c2a4634c44ec436ce4f12')).toBeUndefined();
    expect(chatLabelFromBranch('freebuff/a8c2a4634c44ec436ce4f1234')).toBeUndefined();
  });

  it('refuses a branch of the wrong type instead of throwing at the gate', () => {
    // A claim file is data another chat wrote: the parser reports it, and never lets a TypeError
    // out of `verify:plans` or `plans:claim`, where a stack trace is not an actionable line.
    for (const branch of [5, { ref: 'x' }, ['freebuff/x']]) {
      expect(() => parsePlanClaim(claimOf({ kind: 'chat', branch }), 'handoff-x')).not.toThrow();
      expect(parsePlanClaim(claimOf({ kind: 'chat', branch }), 'handoff-x')).toContain('branch');
    }
  });

  it('refuses a chat claim with no chat branch to trace its label to', () => {
    expect(parsePlanClaim(claimOf({ kind: 'chat', branch: undefined }), 'handoff-x')).toContain('chat branch');
    expect(parsePlanClaim(claimOf({ kind: 'chat', branch: '' }), 'handoff-x')).toContain(
      'chat branch'
    );
    expect(parsePlanClaim(claimOf({ kind: 'chat', branch: 'main' }), 'handoff-x')).toContain(
      'chat branch'
    );
  });

  it('traces a chat-shaped label to its branch even when kind is omitted', () => {
    // `kind` is optional, so leaving it off must not be a way round the rule: a c<six hex> label
    // with no branch, or with a branch that belongs to no chat, is still a hold nothing traces.
    expect(parsePlanClaim(claimOf({ branch: 'main' }), 'handoff-x')).toContain('chat-shaped');
    expect(parsePlanClaim(claimOf({ branch: undefined }), 'handoff-x')).toContain('chat-shaped');
    const traced = parsePlanClaim(claimOf({ branch: chatBranch }), 'handoff-x');
    if (typeof traced === 'string') throw new Error(traced);
    expect(traced.label).toBe('c9361e0');
  });

  it('refuses a project kind on a label that names a chat', () => {
    // Otherwise a chat hold declares itself project-level and `verify:plans` stops reporting it.
    expect(parsePlanClaim(claimOf({ kind: 'project' }), 'handoff-x')).toContain('chat-shaped');
  });

  it('still keeps a claim written before kind and branch were recorded', () => {
    const legacy = parsePlanClaim(claimOf({ label: 'buffys8', branch: undefined }), 'handoff-x');
    if (typeof legacy === 'string') throw new Error(legacy);
    expect(legacy.kind).toBeUndefined();
    expect(legacy.branch).toBeUndefined();
  });

  it('keeps a project holder and a hold written before the rule', () => {
    const project = parsePlanClaim(claimOf({ label: 'buffys8', kind: 'project' }), 'handoff-x');
    if (typeof project === 'string') throw new Error(project);
    expect(project.kind).toBe('project');
    const legacy = parsePlanClaim(claimOf({ label: 'buffys8' }), 'handoff-x');
    if (typeof legacy === 'string') throw new Error(legacy);
    expect(legacy.kind).toBeUndefined();
  });
});

describe('childClaimProblem', () => {
  const child = (parent: string): PlanClaim => {
    const claim = parsePlanClaim(claimOf({ parent }), 'handoff-x');
    if (typeof claim === 'string') throw new Error(claim);
    return claim;
  };
  const parentClaim = (label: string): PlanClaim => {
    const claim = parsePlanClaim(claimOf({ plan: 'handoff-parent', branch: `freebuff/${label.slice(1)}${'a'.repeat(26)}`, label }), 'handoff-parent');
    if (typeof claim === 'string') throw new Error(claim);
    return claim;
  };

  it('accepts a secondary plan while the same chat still holds its parent', () => {
    expect(
      childClaimProblem({
        child: child('handoff-parent'),
        parentClaim: parentClaim('c9361e0'),
        parentHasOpenSteps: true,
      })
    ).toBeNull();
  });

  it('refuses a parent that is unclaimed, claimed elsewhere or finished', () => {
    const childPlan = child('handoff-parent');
    expect(
      childClaimProblem({
        child: childPlan,
        parentClaim: null,
        parentHasOpenSteps: true,
      })
    ).toContain('not claimed');
    expect(
      childClaimProblem({
        child: childPlan,
        parentClaim: parentClaim('c112233'),
        parentHasOpenSteps: true,
      })
    ).toContain('claimed by c112233');
    expect(
      childClaimProblem({
        child: childPlan,
        parentClaim: parentClaim('c9361e0'),
        parentHasOpenSteps: false,
      })
    ).toContain('no open steps');
  });

  it('never fails on a quiet parent: the gate reports it and reconcile repairs it', () => {
    // A quiet claim is already scored free, so failing every landing on one abandoned pair blocked
    // work that had nothing to do with it — 2026-12-10, an unrelated rules landing.
    expect(
      childClaimProblem({
        child: child('handoff-parent'),
        parentClaim: parentClaim('c9361e0'),
        parentHasOpenSteps: true,
      })
    ).toBeNull();
  });
});

describe('refreshedQuietParent', () => {
  const claimWith = (plan: string, heartbeatAt: string): PlanClaim => {
    const claim = parsePlanClaim(claimOf({ plan, heartbeatAt }), plan);
    if (typeof claim === 'string') throw new Error(claim);
    return claim;
  };

  it('copies a live child heartbeat onto its quiet parent', () => {
    const parent = claimWith('handoff-parent', '2026-11-30T08:00:00Z');
    const child = claimWith('handoff-x', '2026-11-30T17:30:00Z');
    const repair = refreshedQuietParent(parent, child, NOW);
    expect(repair?.heartbeatAt).toBe('2026-11-30T17:30:00Z');
  });

  it('leaves a live parent, a quiet child and another label alone', () => {
    const live = claimWith('handoff-parent', '2026-11-30T17:00:00Z');
    const stale = claimWith('handoff-x', '2026-11-30T07:00:00Z');
    expect(refreshedQuietParent(live, stale, NOW)).toBeNull();
    const parent = claimWith('handoff-parent', '2026-11-30T08:00:00Z');
    expect(refreshedQuietParent(parent, stale, NOW)).toBeNull();
    const other = claimWith('handoff-x', '2026-11-30T17:30:00Z');
    const renamed = { ...other, label: 'c112233' };
    expect(refreshedQuietParent(parent, renamed, NOW)).toBeNull();
  });
});

describe('resolveClaim', () => {
  const claim = (label: string, heartbeatAt: string): PlanClaim => {
    const parsedClaim = parsePlanClaim(claimOf({ label, heartbeatAt, branch: `freebuff/${label.slice(1)}${'a'.repeat(26)}` }), 'handoff-x');
    if (typeof parsedClaim === 'string') throw new Error(parsedClaim);
    return parsedClaim;
  };

  it('claims a plan nobody holds and renews one this chat already holds', () => {
    expect(resolveClaim(null, 'c9361e0', NOW).action).toBe('new');
    expect(resolveClaim(claim('c9361e0', '2026-11-30T16:00:00Z'), 'c9361e0', NOW).action).toBe(
      'renew'
    );
  });

  it('adopts a hold whose heartbeat passed the quiet window', () => {
    const verdict = resolveClaim(claim('c112233', '2026-11-30T08:00:00Z'), 'c9361e0', NOW);
    expect(verdict.action).toBe('adopt');
    if (verdict.action !== 'adopt') throw new Error('expected adopt');
    expect(verdict.replaced).toBe('c112233');
    expect(verdict.ageHours).toBeGreaterThan(PLAN_CLAIM_QUIET_HOURS);
  });

  it('refuses a live hold claimed by another chat', () => {
    const verdict = resolveClaim(claim('c112233', '2026-11-30T16:30:00Z'), 'c9361e0', NOW);
    expect(verdict.action).toBe('refuse');
    if (verdict.action !== 'refuse') throw new Error('expected refuse');
    expect(verdict.holder).toBe('c112233');
    expect(verdict.ageHours).toBe(1.5);
  });
});

describe('planClaimExpiryHours', () => {
  const stale = (heartbeatAt: string): PlanClaim => {
    const claim = parsePlanClaim(claimOf({ heartbeatAt }), 'handoff-x');
    if (typeof claim === 'string') throw new Error(claim);
    return claim;
  };

  it('warns only inside the last hours of the window', () => {
    expect(planClaimExpiryHours(stale('2026-11-30T15:00:00Z'), NOW)).toBeNull();
    const remaining = planClaimExpiryHours(stale('2026-11-30T11:30:00Z'), NOW);
    expect(remaining).not.toBeNull();
    expect(remaining as number).toBeLessThanOrEqual(PLAN_CLAIM_EXPIRY_WARNING_HOURS);
    expect(remaining as number).toBeGreaterThan(0);
  });

  it('says nothing about a hold that is already quiet', () => {
    expect(planClaimExpiryHours(stale('2026-11-30T08:00:00Z'), NOW)).toBeNull();
  });
});

describe('claimHolderProblem', () => {
  const claim: PlanClaim = (() => {
    const parsedClaim = parsePlanClaim(claimOf(), 'handoff-x');
    if (typeof parsedClaim === 'string') throw new Error(parsedClaim);
    return parsedClaim;
  })();

  it('allows the holder, force, and the release path with no claim', () => {
    expect(claimHolderProblem(claim, 'c9361e0', false, 'touch')).toBeNull();
    expect(claimHolderProblem(claim, 'c112233', true, 'release')).toBeNull();
    expect(claimHolderProblem(null, undefined, false, 'release')).toBeNull();
  });

  it('refuses another chat and names the flag that would allow it', () => {
    expect(claimHolderProblem(claim, 'c112233', false, 'touch')).toContain('claimed by c9361e0');
    expect(claimHolderProblem(claim, 'c112233', false, 'release')).toContain('--force');
    expect(claimHolderProblem(claim, undefined, false, 'release')).toContain('--mine c9361e0');
  });
});

describe('claimMarkerRepair', () => {
  it('leaves a marker that already names the claim alone', () => {
    expect(claimMarkerRepair('c9361e0', parsed())).toBeNull();
  });

  it('rewrites a marker a merge left naming another chat, keeping the claim label', () => {
    expect(claimMarkerRepair('c112233', parsed())).toEqual({
      label: 'c9361e0',
      reason: 'stale',
      replaced: 'c112233',
    });
  });

  it('restores a marker that a merge dropped entirely', () => {
    expect(claimMarkerRepair(undefined, parsed())).toEqual({
      label: 'c9361e0',
      reason: 'missing',
      replaced: null,
    });
  });

  it('does not invent an owner for a marker with no claim', () => {
    expect(claimMarkerRepair('c112233', null)).toBeNull();
    expect(claimMarkerRepair(undefined, null)).toBeNull();
  });
});

describe('planClaimState', () => {
  it('calls a plan with no marker and no claim free', () => {
    expect(planClaimState(undefined, null, NOW).state).toBe('free');
  });

  it('holds a plan whose claim heartbeat is inside the quiet window', () => {
    const verdict = planClaimState('c9361e0', parsed(), NOW);
    expect(verdict.state).toBe('claimed');
    expect(verdict.ageHours).toBe(2);
  });

  it('scores a hold quiet once the heartbeat passes the window', () => {
    const stale = parsePlanClaim(claimOf({ heartbeatAt: '2026-11-30T08:00:00Z' }), 'handoff-x');
    if (typeof stale === 'string') throw new Error(stale);
    const verdict = planClaimState('c9361e0', stale, NOW);
    expect(verdict.state).toBe('quiet');
    expect(verdict.ageHours).toBeGreaterThan(PLAN_CLAIM_QUIET_HOURS);
  });

  it('asks for a claim when only the marker was written', () => {
    expect(planClaimState('c9361e0', null, NOW).state).toBe('unclaimed');
  });

  it('flags a claim whose plan lost its marker as an orphan', () => {
    expect(planClaimState(undefined, parsed(), NOW).state).toBe('orphan-claim');
  });

  it('flags a claim and marker that name different chats as a mismatch', () => {
    expect(planClaimState('c112233', parsed(), NOW).state).toBe('mismatch');
  });
});

describe('planWorkedUnclaimed', () => {
  // The claim protocol has no way to see a chat that ticks rows without claiming, so the plan
  // file's own last edit is the evidence. These pin the window and the no-guess rule.
  it('counts an edit inside the window as someone working the plan', () => {
    expect(planWorkedUnclaimed(0)).toBe(true);
    expect(planWorkedUnclaimed(PLAN_ACTIVITY_WINDOW_HOURS - 0.1)).toBe(true);
  });

  it('stops counting an edit once it falls outside the window', () => {
    expect(planWorkedUnclaimed(PLAN_ACTIVITY_WINDOW_HOURS + 0.1)).toBe(false);
  });

  it('never guesses when git cannot date the file', () => {
    expect(planWorkedUnclaimed(null)).toBe(false);
  });

  it('takes a caller-supplied window', () => {
    expect(planWorkedUnclaimed(2, 1)).toBe(false);
    expect(planWorkedUnclaimed(0.5, 1)).toBe(true);
  });
});

describe('planWorkedByAnother', () => {
  // The report is for other chats' work. A dirty file or a commit this worktree made is its own edit,
  // so flagging it would warn a chat about itself; an edit another chat landed is reported.
  it('skips an edit made in this working tree', () => {
    expect(planWorkedByAnother(0, true)).toBe(false);
    expect(planWorkedByAnother(0.5, true)).toBe(false);
  });

  it('reports an edit another chat landed inside the window', () => {
    expect(planWorkedByAnother(0.5, false)).toBe(true);
  });

  it('stays quiet outside the window and when git cannot date the file', () => {
    expect(planWorkedByAnother(PLAN_ACTIVITY_WINDOW_HOURS + 1, false)).toBe(false);
    expect(planWorkedByAnother(null, false)).toBe(false);
  });
});
