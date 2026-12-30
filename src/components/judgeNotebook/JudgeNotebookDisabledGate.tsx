/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The gate shown when the Judge Notebook is disabled for a species, with Back to Hub and Enable actions.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Presentational component module; state and handlers stay in its host or hook.
 */
import { ArrowLeft, CheckCircle2, Gavel } from 'lucide-react';
export function JudgeNotebookDisabledGate({
  speciesProfile, onBackToHub, enableBusy, onEnableNotebook,
}: {
  speciesProfile: { name: string };
  onBackToHub: () => void;
  enableBusy: boolean;
  onEnableNotebook: () => void;
}) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button type="button" onClick={onBackToHub} className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-xs font-medium inline-flex items-center gap-2" >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to {speciesProfile.name} Hub</span>
          </button>
        </div>
        <section className="max-w-2xl mx-auto bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-6 sm:p-8 space-y-5">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)]/40 text-[var(--workspace-sage)] flex items-center justify-center shrink-0">
              <Gavel className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <h1 id="page-title" className="font-display text-2xl font-semibold">
                The Judge&apos;s Notebook
              </h1>
              <p className="text-xs sm:text-sm text-[var(--workspace-muted)]">
                Optional workspace for licensed show judges officiating {speciesProfile.name} events.
                Keep your judging calendar, club contacts, bid pipeline, contracts, travel mileage,
                and judging expenses cleanly organized offline alongside your workspace records.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-1">
              <div className="font-semibold text-[var(--workspace-ink)]">Show Schedule &amp; Conflict Alerts</div>
              <p className="text-[var(--workspace-muted)]">
                Track inquiries, bids, and contracted weekends with automatic double-booking overlap checks.
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-1">
              <div className="font-semibold text-[var(--workspace-ink)]">Contracts &amp; Fee Ledger</div>
              <p className="text-[var(--workspace-muted)]">
                Store contract numbers, judging fees, per diem, lodging terms, and print/PDF agreements.
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-1">
              <div className="font-semibold text-[var(--workspace-ink)]">Travel Mileage &amp; Reimbursements</div>
              <p className="text-[var(--workspace-muted)]">
                Link assignments to Mileage Tax trips and separate reimbursable club expenses from tax deductions.
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-1">
              <div className="font-semibold text-[var(--workspace-ink)]">Host Club Directory</div>
              <p className="text-[var(--workspace-muted)]">
                Keep show secretary contacts, venue addresses, and sanctioning bodies ready for quick bids.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button type="button" disabled={enableBusy} onClick={onEnableNotebook} className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold hover:opacity-95 disabled:opacity-60 inline-flex items-center gap-2" >
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>Enable The Judge&apos;s Notebook</span>
            </button>
            <button type="button" onClick={onBackToHub} className="min-h-[44px] px-4 py-2.5 rounded-xl border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] text-xs font-medium" >
              Not Right Now
            </button>
          </div>
        </section>
      </div>
    );
}