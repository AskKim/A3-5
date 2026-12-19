/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: This test is what stops the Admin Run page from showing old numbers. It reads
 * the real plan and claim files, counts them again, and fails when the page's saved counts disagree.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Staleness test for `src/app/adminPlanRunSummary.ts`.
 *
 * The Run page ships a committed snapshot because the browser cannot read `docs/plans/`. This test
 * is the only thing keeping that snapshot honest: it re-reads the same files and calls the same
 * pure rule (`summarisePlans`) as `scripts/plan-run-summary.ts`.
 *
 * `claimState` and therefore `claimedNow` depend on the clock — a live claim goes quiet after
 * `PLAN_CLAIM_QUIET_HOURS` with no file changing — so they are pinned by an internal-consistency
 * check instead of an equality check. Everything a merge can change (the plan list, titles,
 * targets, blockers, open steps, markers, claim problems, totals) is compared exactly. Fix a
 * failure with `npm run plan-run-summary -- --write`.
 */

import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { findPlansRoot, plansClaimsDir } from '../../../scripts/lib/plans-root';
import { ADMIN_PLAN_RUN_SUMMARY } from '../adminPlanRunSummary';
import {
  NEXT_RELEASE_MILESTONE,
  PLAN_FILE_NAME,
  summarisePlans,
  type PlanSummaryClaimInput,
  type PlanSummaryInput,
  type PlanSummaryRow,
} from '@domain/planSummary';

const ROOT = fileURLToPath(new URL('../../..', import.meta.url));
const plansRoot = findPlansRoot(ROOT);
const PLANS_DIR = plansRoot?.root ?? '';
const CLAIMS_DIR = plansClaimsDir(ROOT);

function readInputs(): { plans: PlanSummaryInput[]; claims: PlanSummaryClaimInput[] } {
  const plans = readdirSync(PLANS_DIR)
    .filter((file) => PLAN_FILE_NAME.test(file))
    .map((file) => ({ fileName: file, text: readFileSync(path.join(PLANS_DIR, file), 'utf8') }));

  let claimFiles: string[] = [];
  try {
    claimFiles = readdirSync(CLAIMS_DIR).filter((file) => /\.json$/.test(file));
  } catch {
    // No claims folder means no claim is held; the summary reports it as "free" either way.
    claimFiles = [];
  }
  const claims: PlanSummaryClaimInput[] = claimFiles.map((file) => ({
    fileName: file,
    raw: JSON.parse(readFileSync(path.join(CLAIMS_DIR, file), 'utf8')) as unknown,
  }));

  return { plans, claims };
}

type SummaryRow = Pick<
  PlanSummaryRow,
  'name' | 'title' | 'targetRelease' | 'blockedByMilestone' | 'openSteps' | 'claimedBy' | 'claimState'
>;

describe.skipIf(plansRoot === null)('ADMIN_PLAN_RUN_SUMMARY', () => {
  const { plans, claims } = readInputs();
  const rows: readonly SummaryRow[] = ADMIN_PLAN_RUN_SUMMARY.rows;
  // The newest heartbeat puts every claim at age zero, so the quiet window cannot colour the run.
  const now = claims.reduce((newest, claim) => {
    const record = claim.raw as { heartbeatAt?: string; claimedAt?: string };
    const stamp = Date.parse(record.heartbeatAt ?? record.claimedAt ?? '') || 0;
    return Math.max(newest, stamp);
  }, 0);
  const fresh = summarisePlans(plans, claims, now);

  it('counts the plan files in the active plans folder', () => {
    expect(ADMIN_PLAN_RUN_SUMMARY.totalPlans).toBe(fresh.totalPlans);
    expect(ADMIN_PLAN_RUN_SUMMARY.totalPlans).toBe(plans.length);
  });

  it('agrees with the queue on every fact a merge can change', () => {
    expect(ADMIN_PLAN_RUN_SUMMARY.milestone).toBe(NEXT_RELEASE_MILESTONE);
    expect(ADMIN_PLAN_RUN_SUMMARY.notBlocked).toBe(fresh.notBlocked);
    // `freePlans` folds a quiet claim in with a free plan, so it cannot be compared to `fresh` at a
    // pinned clock; it is checked against the committed rows instead.
    expect(ADMIN_PLAN_RUN_SUMMARY.gatedPlans).toBe(fresh.gatedPlans);
    expect(ADMIN_PLAN_RUN_SUMMARY.gatedPlans).toBe(
      rows.filter((row) => row.blockedByMilestone).length
    );
    expect(ADMIN_PLAN_RUN_SUMMARY.claimProblems).toEqual(fresh.claimProblems);
    expect(
      rows.map((row) => ({
        name: row.name,
        title: row.title,
        targetRelease: row.targetRelease,
        blockedByMilestone: row.blockedByMilestone,
        openSteps: row.openSteps,
        claimedBy: row.claimedBy,
      }))
    ).toEqual(
      fresh.rows.map((row) => ({
        name: row.name,
        title: row.title,
        targetRelease: row.targetRelease,
        blockedByMilestone: row.blockedByMilestone,
        openSteps: row.openSteps,
        claimedBy: row.claimedBy,
      }))
    );
  });

  it('keeps its claimed count consistent with its own rows', () => {
    // `String()` keeps the comparison honest when the generated rows are all one literal state:
    // a queue with no live claim narrows `claimState` to `"free"`, and a direct comparison with
    // `"claimed"` then fails to typecheck on a tree that has nothing wrong with it.
    const claimedRows = rows.filter(
      (row) => String(row.claimState) === 'claimed'
    );
    expect(ADMIN_PLAN_RUN_SUMMARY.claimedNow).toBe(claimedRows.length);
    expect(ADMIN_PLAN_RUN_SUMMARY.claimedNow).toBeLessThanOrEqual(ADMIN_PLAN_RUN_SUMMARY.totalPlans);
    // Every committed state is one the rule can produce, so the page cannot print a word no parser
    // emits.
    // `quiet` is time-dependent: a claim that was live when the file was generated can be past the
    // quiet window by the time this test runs, so `fresh` cannot reproduce it. The row still names
    // its claimer, and the queue comparison above already pins `claimedBy`.
    const known = new Set([...fresh.rows.map((row) => row.claimState), 'quiet']);
    for (const row of rows) expect(known.has(row.claimState)).toBe(true);
  });

  it('counts the plans a chat can take from its own rows', () => {
    const takeable = rows.filter(
      (row) => String(row.claimState) === 'free' || String(row.claimState) === 'quiet'
    ).length;
    expect(ADMIN_PLAN_RUN_SUMMARY.freePlans).toBe(takeable);
    expect(ADMIN_PLAN_RUN_SUMMARY.freePlans + ADMIN_PLAN_RUN_SUMMARY.claimedNow).toBeLessThanOrEqual(
      ADMIN_PLAN_RUN_SUMMARY.totalPlans
    );
  });

  it('carries a whole, non-negative count of plans finished today', () => {
    // Read from git history when the generator ran; `0` is the honest answer without it.
    expect(Number.isInteger(ADMIN_PLAN_RUN_SUMMARY.finishedToday)).toBe(true);
    expect(ADMIN_PLAN_RUN_SUMMARY.finishedToday).toBeGreaterThanOrEqual(0);
  });

  it('names a real plan file on every row', () => {
    const names = new Set(plans.map((plan) => plan.fileName.replace(/\.yaml$/, '')));
    for (const row of rows) expect(names.has(row.name)).toBe(true);
    expect(rows.length).toBe(names.size);
  });
});
