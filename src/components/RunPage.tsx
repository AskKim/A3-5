/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The run page. It shows one run at a glance: how many plans wait, how many are
 * held right now, how many are not waiting on the next release, and the plan list behind those
 * numbers. It also points a new teammate at the decision table and says whose permissions the page
 * talks about. Nothing here changes a record — it is read-only.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Run Page (`RunPage`, Admin cluster).
 *
 * Rendered by `AdminScreen` in place, the way `HumanAttentionRegisterPage` is, so it inherits the
 * admin module's visibility and never becomes a route or a module id of its own.
 *
 * - Counts come from `@app/adminPlanRunSummary`, a committed snapshot that
 *   `npm run plan-run-summary` rebuilds from `docs/plans/*.yaml` and `docs/plans/claims/*.json` with
 *   the one rule in `@domain/planSummary`. `src/app/__tests__/adminPlanRunSummary.test.ts` re-runs
 *   that call and fails when the snapshot drifts, so this page cannot describe a queue that moved.
 * - Prose comes from `src/app/adminDocs/RUN_RULES.md`, `SOURCES_AND_TRAPS.md` and
 *   `RUN_PERMISSIONS.md`, imported with `?raw` and rendered through `MarkdownLite`. They point at
 *   `docs/decisions/decisions.json` instead of copying it: a decision changes in one place or not at
 *   all. The ladder and the traps sit beside the run rules, because a source mistake is caught by
 *   reading, not by a failing gate.
 * - Read-only by construction: no store, no `localStorage`, no writes. The only cost it adds is this
 *   chunk's, and the admin module is off in the live build.
 */

import { ArrowLeft, CircleDot, ClipboardList, FileText, ListChecks, ShieldCheck } from 'lucide-react';
import React, { useMemo } from 'react';
import { ADMIN_PLAN_RUN_SUMMARY } from '../app/adminPlanRunSummary';
import RUN_PERMISSIONS from '../app/adminDocs/RUN_PERMISSIONS.md?raw';
import RUN_RULES from '../app/adminDocs/RUN_RULES.md?raw';
import SOURCES_AND_TRAPS from '../app/adminDocs/SOURCES_AND_TRAPS.md?raw';
import type { PlanClaimState } from '../domain/planClaims';
import type { PlanSummaryRow } from '../domain/planSummary';
import { MarkdownLite } from './MarkdownLite';

interface RunPageProps {
  onBackToAdmin: () => void;
}

const CARD_CLASS =
  'rounded-2xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-4 sm:p-5';
const BADGE_CLASS =
  'inline-flex items-center rounded-full border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap text-[var(--workspace-muted)]';

/** Plain words for the gate's claim vocabulary, so a reader needs no glossary. */
const CLAIM_STATE_LABEL: Record<PlanClaimState, string> = {
  free: 'free',
  claimed: 'claimed now',
  quiet: 'claim went quiet',
  unclaimed: 'marker, no claim',
  'orphan-claim': 'claim, no marker',
  mismatch: 'marker and claim disagree',
};

interface CountCardProps {
  label: string;
  value: number;
  detail: string;
  icon: React.ElementType;
}

function CountCard({ label, value, detail, icon: Icon }: CountCardProps) {
  return (
    <div className={CARD_CLASS}>
      <div className="flex items-center gap-2">
        <Icon className="h-4 w-4 shrink-0 text-[var(--workspace-sage)]" aria-hidden="true" />
        <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--workspace-muted)]">
          {label}
        </span>
      </div>
      <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[var(--workspace-ink)]">
        {value}
      </p>
      <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--workspace-muted)]">{detail}</p>
    </div>
  );
}

export function RunPage({ onBackToAdmin }: RunPageProps) {
  const { rows, totalPlans, claimedNow, notBlocked, milestone, claimProblems } =
    ADMIN_PLAN_RUN_SUMMARY;
  // Widened from the generated file's literal types so a row is an ordinary row here. The snapshot
  // carries no claim object (the page needs no live age), so `claim` is left out on purpose.
  const planRows: readonly Omit<PlanSummaryRow, 'claim'>[] = rows;
  const openSteps = useMemo(() => planRows.reduce((sum, row) => sum + row.openSteps, 0), [planRows]);

  return (
    <section className="space-y-4" aria-labelledby="admin-run-title">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2">
            <ClipboardList className="h-5 w-5 shrink-0 text-[var(--workspace-sage)]" aria-hidden="true" />
            <h1
              id="admin-run-title"
              className="font-display text-xl font-bold text-[var(--workspace-ink)]"
            >
              Run page
            </h1>
          </div>
          <p className="max-w-2xl text-xs leading-relaxed text-[var(--workspace-muted)]">
            The plan queue as the repo holds it, read-only. Counts are rebuilt from
            {' '}
            <code className="font-mono">docs/plans/</code>
            {' '}
            and its claim files by
            {' '}
            <code className="font-mono">npm run plan-run-summary</code>
            , and a test fails when they drift. Nothing here changes a record.
          </p>
        </div>
        <button
          type="button"
          onClick={onBackToAdmin}
          className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
        >
          <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Back to Admin</span>
        </button>
      </header>

      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        <CountCard
          label="Plans"
          value={totalPlans}
          detail="Open plan files in docs/plans/."
          icon={FileText}
        />
        <CountCard
          label="Claimed now"
          value={claimedNow}
          detail="Held by a chat whose heartbeat is inside the 8-hour window."
          icon={CircleDot}
        />
        <CountCard
          label="Not blocked"
          value={notBlocked}
          detail={`Aimed at ${milestone} or carrying no target release.`}
          icon={ShieldCheck}
        />
        <CountCard
          label="Open steps"
          value={openSteps}
          detail="Unfinished rows across every plan."
          icon={ListChecks}
        />
      </div>

      {claimProblems.length > 0 ? (
        <div className={`${CARD_CLASS} border-[var(--workspace-terracotta)]`} role="alert">
          <h2 className="text-sm font-semibold text-[var(--workspace-ink)]">Claim files to fix</h2>
          <ul className="mt-1 space-y-1 text-[11px] leading-relaxed text-[var(--workspace-muted)]">
            {claimProblems.map((problem) => (
              <li key={problem} className="font-mono">
                {problem}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="grid gap-3 lg:grid-cols-2">
        <div className={CARD_CLASS}>
          <MarkdownLite source={RUN_RULES} />
        </div>
        <div className={CARD_CLASS}>
          <MarkdownLite source={SOURCES_AND_TRAPS} />
        </div>
        <div className={`${CARD_CLASS} lg:col-span-2`}>
          <MarkdownLite source={RUN_PERMISSIONS} />
        </div>
      </div>

      <section className="space-y-2" aria-labelledby="admin-run-plans-title">
        <h2
          id="admin-run-plans-title"
          className="font-display text-sm font-bold text-[var(--workspace-ink)]"
        >
          The queue, plan by plan
        </h2>
        <ul className="space-y-2">
          {planRows.map((row) => (
            <li key={row.name} className={`${CARD_CLASS} py-3`}>
              {/* Stacked on a phone: three badges beside a title leave it one word wide. */}
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-sm font-semibold text-[var(--workspace-ink)]">{row.title}</span>
                <div className="flex flex-wrap items-center gap-1.5 sm:shrink-0 sm:justify-end">
                  <span className={BADGE_CLASS}>{CLAIM_STATE_LABEL[row.claimState]}</span>
                  <span className={BADGE_CLASS}>
                    {row.blockedByMilestone ? 'blocked by milestone' : 'in milestone'}
                  </span>
                  <span className={BADGE_CLASS}>
                    {row.openSteps} open {row.openSteps === 1 ? 'step' : 'steps'}
                  </span>
                </div>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-[var(--workspace-muted)]">
                <code className="font-mono">docs/plans/{row.name}.yaml</code>
                {' · '}
                {row.targetRelease ? `target ${row.targetRelease}` : 'no target release'}
                {row.claimedBy ? ` · claimed_by ${row.claimedBy}` : ''}
              </p>
            </li>
          ))}
        </ul>
      </section>
    </section>
  );
}
