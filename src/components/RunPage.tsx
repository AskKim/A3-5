/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The run page. It used to show the plan queue: how many plans wait, how many
 * are claimed right now, and every plan row. The plans left this repo on 2026-12-19 (Kim's ruling,
 * defect `PLANS-RUN-DROP-1`) and live in `AskKim/staging` now, so the page says that and holds no
 * plan data of its own.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Run Page (`RunPage`, Admin cluster).
 *
 * Rendered by `AdminScreen` in place, the way `HumanAttentionRegisterPage` is, so it inherits the
 * admin module's visibility and never becomes a route or a module id of its own.
 *
 * - No plan data: it imports no snapshot, no plan rule and no claim type. A3-5 holds no work-order
 *   plans, so a count computed here could only be wrong. The generator, the count cards, the plan
 *   table and the generated snapshot were removed with the queue.
 * - Read-only by construction: no store, no `localStorage`, no writes.
 */

import { ArrowLeft, ClipboardList } from 'lucide-react';
import React from 'react';

interface RunPageProps {
  onBackToAdmin: () => void;
}

const CARD_CLASS =
  'rounded-2xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-4 sm:p-5';

export function RunPage({ onBackToAdmin }: RunPageProps) {
  return (
    <section className="space-y-4" aria-labelledby="admin-run-title">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2">
            <ClipboardList className="h-5 w-5 shrink-0 text-[var(--workspace-sage)]" aria-hidden="true" />
            <h1
              id="page-title"
              className="font-display text-xl font-bold text-[var(--workspace-ink)]"
            >
              Run page
            </h1>
          </div>
          <p className="max-w-2xl text-xs leading-relaxed text-[var(--workspace-muted)]">
            This page used to show the plan counts and the plan list.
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

      <div className={CARD_CLASS}>
        <p className="text-xs leading-relaxed text-[var(--workspace-muted)]">
          They came out on 2026-12-19 because the work-order plans moved to `AskKim/staging`. This
          repo keeps the ideas backlog only, so nothing on this page reads plan data.
        </p>
      </div>
    </section>
  );
}
