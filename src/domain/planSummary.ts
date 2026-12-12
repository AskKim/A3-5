/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Turns the plan files and their claim files into the four numbers the Admin Run
 * page shows: how many plans there are, how many are claimed right now, and how many are not blocked
 * by the next release. It reads text only, so the same rule drives the page, the generator and its test.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Plan run summary (`@domain/planSummary.ts`).
 *
 * The Admin Run page must not hold a number of its own: `docs/plans/*.yaml` and
 * `docs/plans/claims/*.json` are the only source, and this module is the only place that turns
 * them into counts. It is pure — no `fs`, no clock, no React — so
 * `scripts/plan-run-summary.ts` writes the committed snapshot the browser imports.
 *
 * Rules it keeps, each of which is a way the page could otherwise lie:
 * - A plan is a `workorder-*`, `handoff-*` or `plan-*` YAML file; a `*.md` or the claims folder is not.
 * - "Claimed right now" reuses `parsePlanClaim` and `PLAN_CLAIM_QUIET_HOURS` from
 *   `./planClaims.ts`, so a claim whose heartbeat lapsed scores free here exactly as
 *   `verify:plans` scores it — the page cannot show a claim the gate has already scored out.
 * - "Not blocked by the milestone" is `target_release`: absent means the current milestone, a
 *   release number that differs from it (including "…or later") means blocked. A missing field is
 *   never counted as blocked, because most plans do not carry one.
 * - A malformed claim is reported, never thrown on: this runs against files any chat can write.
 *
 * The scalar reader mirrors the shape `scripts/plans-list.ts` reads (one-line quoted or plain YAML
 * values), which `verify:plans` already enforces for the keys named here.
 */

import {
  PLAN_CLAIM_QUIET_HOURS,
  parsePlanClaim,
  planClaimAgeHours,
  type PlanClaim,
  type PlanClaimState,
} from './planClaims';

/** The milestone the Run page counts against: plans aimed later are "blocked" by it. */
export const NEXT_RELEASE_MILESTONE = 'v0.1.0-alpha.3';

/** A plan file name this summary counts. `docs/plans/suggestions-backlog.md` is not one. */
export const PLAN_FILE_NAME = /^(?:workorder|handoff|plan)(?:-[^/]*)?\.yaml$/;

/** One plan file as the summary sees it, before it is counted. */
export interface PlanSummaryInput {
  /** File name, e.g. `workorder-admin-run-page.yaml`. */
  readonly fileName: string;
  /** The whole file as text. */
  readonly text: string;
}

/** One claim file as the summary sees it: its file name and the parsed JSON, or the text to parse. */
export interface PlanSummaryClaimInput {
  /** File name, e.g. `workorder-admin-run-page.json`. */
  readonly fileName: string;
  /** Raw claim JSON. A parse failure is reported on the row, never thrown. */
  readonly raw: unknown;
}

/** One row of the Run page's plan list. */
export interface PlanSummaryRow {
  /** Plan name without the extension, e.g. `workorder-admin-run-page`. */
  readonly name: string;
  /** The first sentence of `goal`, or the name when a plan carries none. */
  readonly title: string;
  /** `target_release` as written, or null when the plan does not say. */
  readonly targetRelease: string | null;
  /** True when that release is not the milestone being counted. */
  readonly blockedByMilestone: boolean;
  /** `[TODO]`/`[WIP]` rows left in the file. */
  readonly openSteps: number;
  /** The `claimed_by:` marker, or null. */
  readonly claimedBy: string | null;
  /** What the marker plus its claim file mean, using the gate's own classification. */
  readonly claimState: PlanClaimState;
  /** The claim itself when one parsed, for the page's age line. */
  readonly claim: PlanClaim | null;
}

/** The four numbers the Run page leads with, plus the rows behind them. */
export interface PlanRunSummary {
  /** The milestone this summary counted against. */
  readonly milestone: string;
  /** Plan files in `docs/plans/`. */
  readonly totalPlans: number;
  /** Plans whose claim is live inside `PLAN_CLAIM_QUIET_HOURS`. */
  readonly claimedNow: number;
  /**
   * Plans a chat can take now: no claim, or a claim whose heartbeat lapsed. A quiet claim is free
   * to the gate, so the Admin page counts it here rather than inventing a fifth number.
   */
  readonly freePlans: number;
  /** Plans aimed past the milestone, i.e. gated until that release lands. */
  readonly gatedPlans: number;
  /** Plans whose `target_release` is the milestone or absent. */
  readonly notBlocked: number;
  /**
   * Plan files deleted since local midnight, counted from git history: a finished plan is deleted in
   * the run that finishes it, so a deletion is the repo's own record of work done that day.
   */
  readonly finishedToday: number;
  /** Every plan, sorted by name. */
  readonly rows: readonly PlanSummaryRow[];
  /** Claim files that failed to parse, as `file: reason`, so the page never hides bad data. */
  readonly claimProblems: readonly string[];
}

const OPEN_STEP = /^\s*-\s*\[(?:WIP|TODO)\]/gm;

/** A one-line YAML scalar, quoted or plain — the shape `scripts/plans-list.ts` reads. */
function scalar(text: string, key: string): string | null {
  const match = new RegExp(`^${key}:[ \\t]*(.*)$`, 'm').exec(text);
  if (!match) return null;
  let value = match[1].trim();
  if (value.startsWith('"')) {
    const end = value.lastIndexOf('"');
    if (end > 0) value = value.slice(1, end).replace(/\\"/g, '"').replace(/\\\\/g, '\\');
  }
  return value || null;
}

/** The first sentence of `goal`, shortened for a list row. */
function titleFor(goal: string | null, name: string): string {
  if (!goal) return name;
  const [firstSentence] = goal.split(/(?<=[.!?])\s+/);
  const title = firstSentence.length > 150 ? `${firstSentence.slice(0, 147)}…` : firstSentence;
  return title.replace(/\s+/g, ' ').trim();
}

/** The release number named by a `target_release` value, e.g. `v0.1.0-alpha.4 or later`. */
function releaseVersion(value: string): string | null {
  return /v?\d+\.\d+\.\d+(?:-[a-z]+\.\d+)?/i.exec(value)?.[0] ?? null;
}

/**
 * Summarise the plan queue.
 *
 * @param plans Plan files, in any order
 * @param claims Claim files, in any order; a claim with no plan is reported, not counted
 * @param now Milliseconds since the epoch, injected so the quiet window is testable
 * @param milestone Release being counted against, defaulting to `NEXT_RELEASE_MILESTONE`
 * @param finishedToday Plans deleted from `docs/plans/` today, read from git by the generator; `0`
 *   when the caller has no history to read (a test, or a tarball with no `.git`)
 * @returns Counts plus one row per plan, sorted by name
 */
export function summarisePlans(
  plans: readonly PlanSummaryInput[],
  claims: readonly PlanSummaryClaimInput[],
  now: number,
  milestone: string = NEXT_RELEASE_MILESTONE,
  finishedToday = 0
): PlanRunSummary {
  const claimProblems: string[] = [];
  const claimByName = new Map<string, PlanClaim>();
  for (const input of claims) {
    const planName = input.fileName.replace(/\.json$/, '');
    const parsed = parsePlanClaim(input.raw, planName);
    if (typeof parsed === 'string') {
      claimProblems.push(`${input.fileName}: ${parsed}`);
      continue;
    }
    claimByName.set(planName, parsed);
  }

  const planNames = new Set<string>();
  const rows: PlanSummaryRow[] = plans
    .filter((plan) => PLAN_FILE_NAME.test(plan.fileName))
    .map((plan) => {
      const name = plan.fileName.replace(/\.yaml$/, '');
      planNames.add(name);
      const claimedBy = scalar(plan.text, 'claimed_by');
      const claim = claimByName.get(name) ?? null;
      return {
        name,
        title: titleFor(scalar(plan.text, 'goal'), name),
        targetRelease: scalar(plan.text, 'target_release'),
        blockedByMilestone: false,
        openSteps: plan.text.match(OPEN_STEP)?.length ?? 0,
        claimedBy,
        claimState: classifyClaim(claimedBy, claim, now),
        claim,
      };
    })
    .map((row) => ({
      ...row,
      blockedByMilestone: isBlockedByMilestone(row.targetRelease, milestone),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));

  for (const name of claimByName.keys()) {
    if (!planNames.has(name)) claimProblems.push(`${name}.json: claim names no plan file in docs/plans/`);
  }

  return {
    milestone,
    totalPlans: rows.length,
    claimedNow: rows.filter((row) => row.claimState === 'claimed').length,
    freePlans: rows.filter((row) => row.claimState === 'free' || row.claimState === 'quiet')
      .length,
    gatedPlans: rows.filter((row) => row.blockedByMilestone).length,
    notBlocked: rows.filter((row) => !row.blockedByMilestone).length,
    finishedToday: Math.max(0, Math.trunc(finishedToday)),
    rows,
    claimProblems: claimProblems.sort(),
  };
}

/** True when a `target_release` names a release other than the one being counted. */
export function isBlockedByMilestone(targetRelease: string | null, milestone: string): boolean {
  if (!targetRelease) return false;
  const version = releaseVersion(targetRelease);
  if (!version) return false;
  return version !== releaseVersion(milestone);
}

/**
 * The gate's claim vocabulary, reused so the page and `verify:plans` cannot disagree about "claimed".
 *
 * A marker with no claim file is `unclaimed`; both with a live heartbeat is `claimed`; an old
 * heartbeat is `quiet`; a claim whose plan carries no marker is `orphan-claim`; different labels
 * are `mismatch`. Absence of both is `free`.
 */
export function classifyClaim(
  claimedBy: string | null,
  claim: PlanClaim | null,
  now: number
): PlanClaimState {
  if (!claimedBy && !claim) return 'free';
  if (!claim) return 'unclaimed';
  if (!claimedBy) return 'orphan-claim';
  if (claim.label !== claimedBy) return 'mismatch';
  return planClaimAgeHours(claim, now) > PLAN_CLAIM_QUIET_HOURS ? 'quiet' : 'claimed';
}
