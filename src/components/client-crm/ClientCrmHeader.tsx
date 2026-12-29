/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: the page header, the five KPI cards and the follow-up/deposit reminder board.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Header, KPI summary and reminder board for the Client CRM screen.
 *
 * Split out of `src/components/ClientCrmScreen.tsx`; the screen keeps every hook, handler,
 * lock and dialog ref and passes a `Pick<CrmBindings, …>` slice in. Move markup between the
 * panels and the screen freely, but keep the pick list honest — it is the module's inputs.
 */

import type { CrmBindings } from './crmTypes';
import { formatCurrencyCents, formatReadableDate } from '../../domain/models';
import { ArrowLeft, BellRing, Check, ClipboardList, DollarSign, FileBarChart2, ListChecks, Plus, UserPlus } from 'lucide-react';

export function ClientCrmHeader({ bindings }: { bindings: Pick<
    CrmBindings,
    | 'animalReservations'
    | 'crmSummary'
    | 'currencyCode'
    | 'onBackToHub'
    | 'onCreateReminderTask'
    | 'onOpenReports'
    | 'onSaveWaitlistEntry'
    | 'openNewClientModal'
    | 'openNewReservationModal'
    | 'openNewWaitlistModal'
    | 'openRecordPaymentModal'
    | 'quickActionLock'
    | 'reminderActionLock'
    | 'speciesName'
    | 'todayIso'
    | 'waitlistEntries'
  > }) {
  const { animalReservations, crmSummary, currencyCode, onBackToHub, onCreateReminderTask, onOpenReports, onSaveWaitlistEntry, openNewClientModal, openNewReservationModal, openNewWaitlistModal, openRecordPaymentModal, quickActionLock, reminderActionLock, speciesName, todayIso, waitlistEntries } = bindings;
  return (
    <>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onBackToHub}
                className="min-h-[44px] px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-xs font-medium inline-flex items-center gap-1.5"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                Back to {speciesName}
              </button>
              <span className="px-2.5 py-1 rounded-lg bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)]/40 text-[11px] font-semibold text-[var(--workspace-sage)]">
                {speciesName} Buyer CRM
              </span>
            </div>
            <h1
              id="page-title"
              className="font-display text-2xl sm:text-3xl font-semibold tracking-tight"
            >
              Client CRM, Waitlist &amp; Deposits
            </h1>
            <p className="text-xs text-[var(--workspace-muted)]">
              Track buyer inquiries, ranked waitlist matches, animal/litter holds, deposit reminders, and printable sales agreements strictly inside {speciesName}.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenReports}
              className="min-h-[44px] px-3 py-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-xs font-medium inline-flex items-center gap-1.5"
            >
              <FileBarChart2 className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
              CRM Reports
            </button>
            <button
              type="button"
              onClick={openNewClientModal}
              className="min-h-[44px] px-3 py-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <UserPlus className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
              New Client
            </button>
            <button
              type="button"
              onClick={() => openNewWaitlistModal()}
              className="min-h-[44px] px-3 py-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <ListChecks className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
              Add Waitlist
            </button>
            <button
              type="button"
              onClick={() => openNewReservationModal()}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] hover:brightness-105 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              New Reservation
            </button>
          </div>
        </div>

        {/* KPI Summary Cards */}
        <section aria-label="CRM KPI summary" className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 space-y-1">
            <div className="text-[11px] font-medium text-[var(--workspace-muted)]">Clients</div>
            <div className="text-xl font-bold font-mono tabular-nums">{crmSummary.totalClients}</div>
            <div className="text-[11px] text-[var(--workspace-muted)]">Saved buyer profiles</div>
          </div>
          <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 space-y-1">
            <div className="text-[11px] font-medium text-[var(--workspace-muted)]">Active Waitlist</div>
            <div className="text-xl font-bold font-mono tabular-nums">{crmSummary.activeWaitlistCount}</div>
            <div className="text-[11px] text-[var(--workspace-muted)]">
              {crmSummary.matchedWaitlistCount} matched to stock
            </div>
          </div>
          <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 space-y-1">
            <div className="text-[11px] font-medium text-[var(--workspace-muted)]">Reservations</div>
            <div className="text-xl font-bold font-mono tabular-nums">{crmSummary.activeReservationsCount}</div>
            <div className="text-[11px] text-[var(--workspace-muted)]">
              {crmSummary.completedReservationsCount} completed
            </div>
          </div>
          <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 space-y-1">
            <div className="text-[11px] font-medium text-[var(--workspace-muted)]">Collected Deposits</div>
            <div className="privacy-sensitive text-xl font-bold font-mono tabular-nums text-[var(--workspace-sage)]">
              {formatCurrencyCents(crmSummary.collectedDepositsCents, currencyCode)}
            </div>
            <div className="text-[11px] text-[var(--workspace-muted)]">
              of <span className="privacy-sensitive">{formatCurrencyCents(crmSummary.reservedRevenueCents, currencyCode)}</span> reserved
            </div>
          </div>
          <div className="col-span-2 lg:col-span-1 bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 space-y-1">
            <div className="text-[11px] font-medium text-[var(--workspace-muted)]">Balances Due</div>
            <div className="privacy-sensitive text-xl font-bold font-mono tabular-nums">
              {formatCurrencyCents(crmSummary.outstandingBalancesCents, currencyCode)}
            </div>
            <div className="privacy-sensitive text-[11px] text-[var(--workspace-muted)]">
              {formatCurrencyCents(crmSummary.outstandingDepositsCents, currencyCode)} deposits pending
            </div>
          </div>
        </section>

        {/* Automated Deposit, Hold & Waitlist Follow-Up Reminders */}
        {crmSummary.reminders.length > 0 && (
          <section
            aria-label="CRM Follow-Up and Deposit Reminders"
            className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 sm:p-5 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BellRing className="w-4 h-4 text-[var(--workspace-terracotta)]" aria-hidden="true" />
                <h2 className="text-sm font-semibold">
                  Follow-Up &amp; Deposit Reminders ({crmSummary.reminders.length})
                </h2>
                {crmSummary.overdueReminderCount > 0 && (
                  <span className="px-2 py-0.5 rounded-md bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)]/50 text-[11px] font-semibold text-[var(--workspace-terracotta)]">
                    {crmSummary.overdueReminderCount} overdue
                  </span>
                )}
                {crmSummary.dueSoonReminderCount > 0 && (
                  <span className="px-2 py-0.5 rounded-md bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)]/40 text-[11px] font-semibold text-[var(--workspace-sage)]">
                    {crmSummary.dueSoonReminderCount} due now
                  </span>
                )}
              </div>
              <span className="text-[11px] text-[var(--workspace-muted)]">
                Auto-evaluated from deposit due dates, temporary holds, pickups, and waitlist check-ins
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {crmSummary.reminders.map((rem) => {
                const targetReservation =
                  rem.entityType === 'reservation'
                    ? animalReservations.find((r) => r.id === rem.entityId)
                    : undefined;
                const targetWaitlist =
                  rem.entityType === 'waitlist'
                    ? waitlistEntries.find((w) => w.id === rem.entityId)
                    : undefined;
                const isBusyTask = reminderActionLock.isKeyLocked(rem.id);

                return (
                  <div
                    key={rem.id}
                    className={`rounded-xl border p-3 flex flex-col justify-between gap-2.5 ${
                      rem.urgency === 'overdue'
                        ? 'bg-[var(--workspace-terracotta-tint)]/70 border-[var(--workspace-terracotta)]/60'
                        : rem.urgency === 'due_soon'
                          ? 'bg-[var(--workspace-sage-tint)]/70 border-[var(--workspace-sage)]/50'
                          : 'bg-[var(--workspace-canvas)] border-[var(--workspace-border)]'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="text-xs font-semibold text-[var(--workspace-ink)]">
                          {rem.title}
                        </div>
                        <span className="text-base font-mono tabular-nums text-[var(--workspace-muted)] shrink-0">
                          {formatReadableDate(rem.targetDateIso)}
                        </span>
                      </div>
                      <p className="text-[11px] text-[var(--workspace-muted)]">{rem.detail}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={isBusyTask}
                        onClick={() =>
                          void reminderActionLock.runKeyLocked(rem.id, () =>
                            onCreateReminderTask(speciesName, rem)
                          )
                        }
                        className="min-h-[44px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-[11px] font-semibold inline-flex items-center gap-1 disabled:opacity-60"
                      >
                        <ClipboardList className="w-3 h-3 text-[var(--workspace-sage)]" aria-hidden="true" />
                        {isBusyTask ? 'Adding...' : 'Add Task'}
                      </button>

                      {targetReservation &&
                        (rem.kind === 'deposit_overdue' ||
                          rem.kind === 'deposit_due_soon' ||
                          rem.kind === 'balance_due' ||
                          rem.kind === 'hold_expiring') && (
                          <button
                            type="button"
                            onClick={() => openRecordPaymentModal(targetReservation)}
                            className="min-h-[44px] px-2.5 py-1 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-[11px] font-semibold inline-flex items-center gap-1"
                          >
                            <DollarSign className="w-3 h-3" aria-hidden="true" />
                            Record Payment
                          </button>
                        )}

                      {targetWaitlist && (
                        <button
                          type="button"
                          disabled={quickActionLock.isKeyLocked(`contacted-${targetWaitlist.id}`)}
                          onClick={() =>
                            void quickActionLock.runKeyLocked(`contacted-${targetWaitlist.id}`, async () => {
                              await onSaveWaitlistEntry({
                                ...targetWaitlist,
                                lastContactedDateIso: todayIso,
                              });
                            })
                          }
                          className="min-h-[44px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-[11px] font-semibold inline-flex items-center gap-1"
                        >
                          <Check className="w-3 h-3 text-[var(--workspace-sage)]" aria-hidden="true" />
                          Contacted Today
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Workspace Navigation Tabs & Filters */}
    </>
  );
}
