/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The amber warning in the show editor when a medication withdrawal period
 * overlaps the show date, with its Adjust Selection and Save Show Anyway buttons.
 * PART 2 — FOR AI / DEVELOPERS: IMP-512, carved from the show editor panel body. Presentational:
 * the pending warning and the submit lock stay in the screen.
 */

import { ShieldAlert } from 'lucide-react';
import type { ShowWithdrawalConflictEvaluation } from '../../domain/alerts';
import { formatReadableDate } from '../../domain/models';
import { formatWithdrawalHoldLabel } from '../../domain/withdrawalHoldLabel';

interface SpeciesShowWithdrawalWarningProps {
  warning: ShowWithdrawalConflictEvaluation | null;
  isSubmitting: boolean;
  onAdjustSelection: () => void;
  onSaveAnyway: () => void;
}

export function SpeciesShowWithdrawalWarning({
  warning,
  isSubmitting,
  onAdjustSelection,
  onSaveAnyway,
}: SpeciesShowWithdrawalWarningProps) {
  if (!warning?.hasConflict) return null;
  return (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] space-y-2 text-base"
                >
                  <div className="flex items-start gap-2">
                    <ShieldAlert
                      className="w-4 h-4 text-[var(--workspace-terracotta)] mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                    <div className="space-y-1 min-w-0">
                      <div className="font-semibold text-[var(--workspace-ink)]">
                        Medication Withdrawal Overlaps Show Date (
                        {formatReadableDate(warning.showDateIso)})
                      </div>
                      <p className="text-[var(--workspace-muted)]">
                        {warning.conflicts
                          .map(
                            (c) =>
                              `${c.animal.name} (${c.evaluation.medicationSummary}, ${formatWithdrawalHoldLabel(
                                c.evaluation.clearDateIso
                              )})`
                          )
                          .join(' · ')}
                        . Confirm show rules / health fitness before saving.
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={onAdjustSelection}
                      className="min-h-[44px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-base font-medium hover:bg-[var(--workspace-subtle)] disabled:opacity-50"
                    >
                      Adjust Selection
                    </button>
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={onSaveAnyway}
                      className="min-h-[44px] px-3 py-1 rounded-lg bg-[var(--workspace-accent-fill)] text-[var(--workspace-accent-on-fill)] text-base font-semibold hover:opacity-95 disabled:opacity-65"
                    >
                      {isSubmitting ? 'Saving...' : 'Save Show Anyway'}
                    </button>
                  </div>
                </div>
  );
}
