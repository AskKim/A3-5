/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A plan claim is a small file under `docs/plans/claims/` naming the chat that
 * claims a plan, so "free" means nobody is on it instead of "nobody wrote a marker".
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `claimed_by:` alone is a promise the holder can forget to break. A claim carries a heartbeat, and a
 * claim older than `PLAN_CLAIM_QUIET_HOURS` reads as quiet: `verify:plans` counts it out of `claimed=`
 * and reports it, which returns the plan to the free list without anyone having to remember.
 *
 * A large project that splits off a secondary plan claims both: the child claim carries `parent`,
 * and `childClaimProblem` is the rule that a child may only exist while the same chat still claims
 * its parent — otherwise the parent reads free while its work is still running in the child. A quiet
 * parent is reported, never failed, and `refreshedQuietParent` lets `reconcile` copy a live child's
 * heartbeat onto it.
 *
 * Quiet has to mean adoptable, or the gate would report a free plan that the CLI still refuses to
 * hand over. `resolveClaim` is that half of the rule — new, renew, adopt a quiet claim, or refuse a
 * live one — and `claimHolderProblem` stops `touch`/`release` from acting on another chat's claim.
 * `planClaimExpiryHours` warns before a live claim lapses, so a long run can refresh in time.

 * Pure (no fs, no clock): `scripts/plan-claim.ts` writes the files and `scripts/verify-plans.ts`
 * reads them, and both classify with the same functions tested in `__tests__/planClaims.test.ts`.
 */

/** A claim with no heartbeat update for this long is quiet: reported, and scored free. */
export const PLAN_CLAIM_QUIET_HOURS = 8;

/** The `claimed_by` label grammar, shared by the gate, the claim CLI and the claim files. */
export const PLAN_CLAIM_LABEL = /^[a-z0-9][a-z0-9-]{1,23}$/;

/**
 * The label a chat claims under: `c` plus the first six hex characters of its chat id, which are also
 * the first six hex in its `freebuff/<chat id>` branch. Anything else is a project-level holder and
 * says so (`--project-holder`), so a claim that names a chat can always be traced to one branch.
 */
export const PLAN_CHAT_LABEL = /^c[0-9a-f]{6}$/;

/**
 * The chat label a branch implies, or undefined for a branch no chat owns (`main`, a release line).
 *
 * Freebuff chat ids are 24 hex characters (`freebuff/a8c2a4634c44ec436ce4f123`), and every live
 * `freebuff/` branch in this repo measures 24; the 32-hex form is the older spelling, kept so a
 * claim written against it still resolves. Requiring only 32 made this return undefined for every
 * real branch, which silently retired the rule that a chat label must match the branch it claims.
 */
export function chatLabelFromBranch(branch: string | undefined): string | undefined {
  const id = branch?.match(/^freebuff\/([0-9a-f]{24}|[0-9a-f]{32})$/)?.[1];
  return id ? `c${id.slice(0, 6)}` : undefined;
}

/** Which kind of holder a label names: a traceable chat, or a project-level slug. */
export function planLabelKind(label: string): 'chat' | 'project' {
  return PLAN_CHAT_LABEL.test(label) ? 'chat' : 'project';
}

const UTC_TIMESTAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/;
/** Plan file name without `.yaml`, e.g. `workorder-store-slices`; `handoff-` and `plan-` still parse. */
export const PLAN_NAME = /^(?:workorder|handoff|plan)(?:-[a-z0-9-]+)?$/;

export interface PlanClaim {
  /** Plan file name without `.yaml`, e.g. `workorder-workspace-store-slices`. */
  plan: string;
  /** The claiming chat's `claimed_by` label. */
  label: string;
  claimedAt: string;
  heartbeatAt: string;
  branch?: string;
  /**
   * `HEAD` at claim time. A claim recorded against a tree main has moved past is the stale plan
   * this project keeps paying for: it was measured on code that no longer exists, so
   * `plans:sync` reports the claim and how many commits behind it is.
   */
  baseSha?: string;
  /**
   * What the label names: a traceable chat (`chat`), a project-level holder (`project`), or a claim
   * written before the rule (`legacy`). A chat label must equal the six hex in `branch`.
   */
  kind?: 'chat' | 'project' | 'legacy';
  /** The plan this one was split out of; the same chat must claim parent and child together. */
  parent?: string;
}

export type PlanClaimState = 'free' | 'claimed' | 'quiet' | 'unclaimed' | 'orphan-claim' | 'mismatch';

export interface PlanClaimVerdict {
  state: PlanClaimState;
  /** Hours since the last heartbeat; 0 when there is no claim. */
  ageHours: number;
}

/**
 * Validate one claim file. Returns the claim, or the one-line reason the gate should print.
 * `expectedPlan` comes from the file name, so a copied claim cannot silently claim another plan.
 */
export function parsePlanClaim(raw: unknown, expectedPlan: string): PlanClaim | string {
  if (typeof raw !== 'object' || raw === null) return 'claim is not a JSON object';
  const claim = raw as Partial<PlanClaim>;
  if (claim.plan !== expectedPlan) {
    return `claim names plan "${String(claim.plan)}", not "${expectedPlan}"`;
  }
  if (typeof claim.label !== 'string' || !PLAN_CLAIM_LABEL.test(claim.label)) {
    return 'claim label is not a short kebab slug (a-z, 0-9, dash, 2-24 chars)';
  }
  if (claim.kind !== undefined && claim.kind !== 'chat' && claim.kind !== 'project' && claim.kind !== 'legacy') {
    return 'claim kind is not chat, project or legacy';
  }
  // A claim file is data any chat can write, so a wrong type is a reported line, never a throw:
  // `chatLabelFromBranch` would otherwise fail on `.match` and take the gate down with a stack trace.
  if (claim.branch !== undefined && typeof claim.branch !== 'string') {
    return 'claim branch is not a string';
  }
  if (claim.kind === 'chat' && !PLAN_CHAT_LABEL.test(claim.label)) {
    return 'claim kind is chat, but the label is not c plus six hex of the chat id';
  }
  // A chat-shaped label declaring itself project-level would drop out of `verify:plans`'s
  // legacy-label report, so the two halves have to agree here instead.
  if (claim.kind === 'project' && PLAN_CHAT_LABEL.test(claim.label)) {
    return `claim kind is project, but its label ${claim.label} is chat-shaped (c plus six hex) — use kind chat with its branch`;
  }
  // The branch is the only evidence a label belongs to a chat, so it is required by the label's
  // shape, not by the optional `kind`: leaving `kind` off was a way round the rule, and a claim
  // nothing traces is exactly what this parser exists to refuse.
  if (PLAN_CHAT_LABEL.test(claim.label)) {
    const expected = chatLabelFromBranch(claim.branch);
    if (!expected) {
      return `claim label ${claim.label} is chat-shaped (c plus six hex), but its branch ${JSON.stringify(claim.branch ?? null)} is not a chat branch (freebuff/<chat id>) to trace it to`;
    }
    if (expected !== claim.label) {
      return `claim label ${claim.label} does not match its branch ${String(claim.branch)}, which is ${expected}`;
    }
  }
  if (typeof claim.claimedAt !== 'string' || !UTC_TIMESTAMP.test(claim.claimedAt)) {
    return 'claim claimedAt is not a UTC ISO timestamp';
  }
  const heartbeatAt = claim.heartbeatAt ?? claim.claimedAt;
  if (typeof heartbeatAt !== 'string' || !UTC_TIMESTAMP.test(heartbeatAt)) {
    return 'claim heartbeatAt is not a UTC ISO timestamp';
  }
  if (claim.parent !== undefined) {
    if (typeof claim.parent !== 'string' || !PLAN_NAME.test(claim.parent)) {
      return 'claim parent is not a plan name (workorder-<topic>, handoff-<topic> or plan-<topic>)';
    }
    if (claim.parent === expectedPlan) return 'claim names itself as its parent';
  }
  if (claim.baseSha !== undefined && !/^[0-9a-f]{7,40}$/.test(claim.baseSha)) {
    return 'claim baseSha is not a short or full commit sha';
  }
  return {
    plan: expectedPlan,
    label: claim.label,
    claimedAt: claim.claimedAt,
    heartbeatAt,
    ...(claim.branch ? { branch: claim.branch } : {}),
    ...(claim.baseSha ? { baseSha: claim.baseSha } : {}),
    ...(claim.kind ? { kind: claim.kind } : {}),
    ...(claim.parent ? { parent: claim.parent } : {}),
  };
}

export function planClaimAgeHours(claim: PlanClaim, now: number): number {
  return Math.max(0, (now - Date.parse(claim.heartbeatAt)) / 3_600_000);
}

/**
 * Decide what one plan's marker plus claim means.
 *
 * - `free` — no marker and no claim; the honest "nobody is on it".
 * - `claimed` — a marker and a claim with a heartbeat inside the window.
 * - `quiet` — both, but the heartbeat is old; the plan is reported and scored free.
 * - `unclaimed` — a marker with no claim file; the gate asks for the claim.
 * - `orphan-claim` — a claim whose plan has no marker; the gate asks which is stale.
 * - `mismatch` — the claim and the marker name different labels.
 */
export interface ChildClaimCheck {
  child: PlanClaim;
  parentClaim: PlanClaim | null;
  parentHasOpenSteps: boolean;
}

/**
 * Why a child plan's claim is not allowed, or null when parent and child are claimed together.
 *
 * The rule exists because splitting a large project is not a hand-off of the parent: the chat is
 * still doing the parent's work, just in a second file. If the parent were released, another chat
 * could pick up the same project and collide with the child.
 *
 * A parent whose heartbeat passed the quiet window is deliberately not a failure: the gate already
 * scores a quiet claim free, so failing every landing on it made one abandoned claim pair block
 * unrelated work. The pair is reported instead, and `reconcile` refreshes a quiet parent from a
 * live child of the same label before the gate ever sees it.
 */
export function childClaimProblem(check: ChildClaimCheck): string | null {
  const parent = check.child.parent;
  if (!parent) return null;
  if (!check.parentClaim) {
    return `names ${parent} as its parent, but that plan is not claimed — claim the parent too`;
  }
  if (check.parentClaim.label !== check.child.label) {
    return `names ${parent} as its parent, but ${parent} is claimed by ${check.parentClaim.label} — one chat claims a parent and its secondary plans`;
  }
  if (!check.parentHasOpenSteps) {
    return `names ${parent} as its parent, but ${parent} has no open steps left — release it or clear the finished file`;
  }
  return null;
}

/**
 * The parent claim to rewrite when a child carries newer evidence of life, or null when there is
 * nothing to repair.
 *
 * A child and its parent are touched together, so a merge or a missed run can leave the parent quiet
 * while its child is still live — the parent's own heartbeat is the only thing stale. The repair
 * copies the child's heartbeat onto the parent and never invents a fresh one: a parent stays quiet
 * while its child is quiet too, so the gate keeps reporting an abandoned pair as free.
 */
export function refreshedQuietParent(
  parent: PlanClaim,
  child: PlanClaim,
  now: number
): PlanClaim | null {
  if (parent.label !== child.label) return null;
  if (planClaimAgeHours(parent, now) <= PLAN_CLAIM_QUIET_HOURS) return null;
  if (Date.parse(child.heartbeatAt) <= Date.parse(parent.heartbeatAt)) return null;
  return { ...parent, heartbeatAt: child.heartbeatAt };
}

/** A live claim this close to the quiet window is warned about, so a long run can `touch` in time. */
export const PLAN_CLAIM_EXPIRY_WARNING_HOURS = 2;

/** What `claim` may do with the claim it found: take, refresh, adopt a quiet one, or refuse. */
export type ClaimResolution =
  | { action: 'new' }
  | { action: 'renew' }
  | { action: 'adopt'; replaced: string; ageHours: number }
  | { action: 'refuse'; holder: string; ageHours: number };

/**
 * Decide what a `claim` may do with the claim already on disk or on the base branch.
 *
 * A quiet claim is adopted rather than refused: `quiet` is exactly the state the gate scores free,
 * and a refusal here would make a plan the protocol calls free impossible to claim without editing
 * another chat's file by hand. A live claim stays a refusal — waiting, or that chat releasing it, is
 * the intended path.
 */
export function resolveClaim(existing: PlanClaim | null, mine: string, now: number): ClaimResolution {
  if (!existing) return { action: 'new' };
  if (existing.label === mine) return { action: 'renew' };
  const ageHours = planClaimAgeHours(existing, now);
  return ageHours > PLAN_CLAIM_QUIET_HOURS
    ? { action: 'adopt', replaced: existing.label, ageHours }
    : { action: 'refuse', holder: existing.label, ageHours };
}

/**
 * Hours left before a live claim needs `touch`, or null when it is fresh enough not to warn yet.
 * A quiet claim returns null: it is already scored free, so the warning would be noise.
 */
export function planClaimExpiryHours(claim: PlanClaim, now: number): number | null {
  const remaining = PLAN_CLAIM_QUIET_HOURS - planClaimAgeHours(claim, now);
  return remaining > 0 && remaining <= PLAN_CLAIM_EXPIRY_WARNING_HOURS ? remaining : null;
}

/**
 * How recent a plan-file edit has to be to count as "someone is on this" when no claim says so.
 * The same window as the heartbeat: past it, an unclaimed edit is just an old plan.
 */
export const PLAN_ACTIVITY_WINDOW_HOURS = PLAN_CLAIM_QUIET_HOURS;

/**
 * True when an unclaimed plan was edited inside the activity window.
 *
 * The claim protocol has a hole the pair cannot see: a chat can tick `[DONE]` rows, land them, and
 * never write a claim, so `verify:plans` and `plans:claim list` both call a plan being worked
 * "free" and the next chat takes it. The plan file's own last commit is the evidence, so this is
 * the reporting half of that rule — the caller supplies the age and prints the warning.
 */
export function planWorkedUnclaimed(
  touchedHoursAgo: number | null,
  windowHours: number = PLAN_ACTIVITY_WINDOW_HOURS
): boolean {
  return touchedHoursAgo !== null && touchedHoursAgo <= windowHours;
}

/**
 * True when unclaimed work on a plan should be *reported*: recent, and not made in this working tree.
 *
 * A dirty file or a commit this worktree made is the chat looking at its own edit, so warning it about
 * its own work is noise. An edit another chat landed is reported, because every chat commits under the
 * same identity and git cannot say which one made it — that is the case the report exists for.
 */
export function planWorkedByAnother(hours: number | null, local: boolean): boolean {
  return !local && planWorkedUnclaimed(hours);
}

/**
 * Why `touch`/`release` may not act on this claim, or null when `--mine` names its claimer or `--force`
 * was passed. Without this, any chat that typed the wrong plan name silently freed a live claim.
 */
export function claimHolderProblem(
  claim: PlanClaim | null,
  mine: string | undefined,
  force: boolean,
  verb: 'touch' | 'release'
): string | null {
  if (!claim || claim.label === mine || force) return null;
  return `${claim.plan} is claimed by ${claim.label} — pass --mine ${claim.label} to ${verb} that claim, or --force to break another chat's claim`;
}

/**
 * What the `claimed_by:` marker should say, or null when the marker already agrees with the claim.
 *
 * The claim is the source of truth: it is the machine-written half and it carries the heartbeat, so
 * a merge that keeps one chat's marker line and another's claim file is repaired by rewriting the
 * marker, never the claim. A marker with no claim is deliberately *not* repaired here — nothing on
 * disk says which chat meant it, so `verify:plans` asks for a claim instead of guessing.
 */
export interface ClaimMarkerRepair {
  label: string;
  reason: 'missing' | 'stale';
  /** The label the marker carried, for the line the repair prints. */
  replaced: string | null;
}

export function claimMarkerRepair(
  marker: string | undefined,
  claim: PlanClaim | null
): ClaimMarkerRepair | null {
  if (!claim) return null;
  if (marker === claim.label) return null;
  return marker
    ? { label: claim.label, reason: 'stale', replaced: marker }
    : { label: claim.label, reason: 'missing', replaced: null };
}

export function planClaimState(
  marker: string | undefined,
  claim: PlanClaim | null,
  now: number
): PlanClaimVerdict {
  if (!marker) {
    return claim
      ? { state: 'orphan-claim', ageHours: planClaimAgeHours(claim, now) }
      : { state: 'free', ageHours: 0 };
  }
  if (!claim) return { state: 'unclaimed', ageHours: 0 };
  if (claim.label !== marker) return { state: 'mismatch', ageHours: planClaimAgeHours(claim, now) };
  const ageHours = planClaimAgeHours(claim, now);
  return { state: ageHours > PLAN_CLAIM_QUIET_HOURS ? 'quiet' : 'claimed', ageHours };
}
