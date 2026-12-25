/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The animal editor save-time messages: withdrawal status, withdrawal and capacity warnings, concurrent-conflict alert and save-failure alert.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Presentational only; the modal keeps the conflict reload closure and save handlers and passes props.
 */

import React, { type RefObject } from 'react';
import { AlertCircle, AlertTriangle, ShieldAlert } from 'lucide-react';
import { EditorWarning } from './EditorWarning';
import { formatReadableDate } from '../../domain/models';
import type { Animal, AnimalStatus } from '../../domain/models';
import type {
  AnimalWithdrawalEvaluation,
  CageAssignmentCapacityWarning,
  WithdrawalDispositionWarning,
} from '../../domain/alerts';
import type { AnimalConcurrentConflictField } from '../../domain/animalConflicts';

export interface AnimalEditorSaveFeedbackProps {
  activeWithdrawal: AnimalWithdrawalEvaluation | null;
  status: AnimalStatus;
  initialAnimal: Animal | null;
  speciesAnimals: Animal[];
  culled: boolean;
  pendingWithdrawalWarning: WithdrawalDispositionWarning | null;
  pendingCapacityWarning: CageAssignmentCapacityWarning | null;
  cagesEnabled: boolean;
  isSubmitting: boolean;
  concurrentConflict: {
    conflictingFields: AnimalConcurrentConflictField[];
    mergedRemoteFields: AnimalConcurrentConflictField[];
    overwriteFields: AnimalConcurrentConflictField[];
    remoteAnimal: Animal | null;
    message: string;
    reloadOnly: boolean;
  } | null;
  submitGuardError: string | null;
  saveFailureAlertRef: RefObject<HTMLDivElement | null>;
  onClearWithdrawalWarning: () => void;
  onConfirmWithdrawalSave: () => void;
  onClearCapacityWarning: () => void;
  onConfirmCapacitySave: () => void;
  onReloadConflictAnimal: () => void;
  onOverwriteConflictAnimal: () => void;
  onOpenRecoveryBackups?: () => void;
}

export function AnimalEditorSaveFeedback({
  activeWithdrawal,
  status,
  initialAnimal,
  speciesAnimals,
  culled,
  pendingWithdrawalWarning,
  pendingCapacityWarning,
  cagesEnabled,
  isSubmitting,
  concurrentConflict,
  submitGuardError,
  saveFailureAlertRef,
  onClearWithdrawalWarning,
  onConfirmWithdrawalSave,
  onClearCapacityWarning,
  onConfirmCapacitySave,
  onReloadConflictAnimal,
  onOverwriteConflictAnimal,
  onOpenRecoveryBackups,
}: AnimalEditorSaveFeedbackProps): React.ReactElement {
  return (
    <>
          {activeWithdrawal?.isActive &&
            !pendingWithdrawalWarning &&
            ((status === 'Sold' && initialAnimal?.status !== 'Sold') ||
              (culled && !initialAnimal?.culled)) && (
              <div
                role="status"
                className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)]/75 border border-[var(--workspace-terracotta)]/70 flex items-start gap-2.5 text-xs"
              >
                <ShieldAlert
                  className="w-4 h-4 text-[var(--workspace-terracotta)] mt-0.5 shrink-0"
                  aria-hidden="true"
                />
                <div className="space-y-0.5">
                  <div className="font-semibold text-[var(--workspace-ink)] font-mono tabular-nums">
                    Active Medication Withdrawal ({activeWithdrawal.countdownLabel} · clears{' '}
                    {formatReadableDate(activeWithdrawal.clearDateIso)})
                  </div>
                  <p className="text-[var(--workspace-muted)]">
                    Medications: <strong className="text-[var(--workspace-ink)]">{activeWithdrawal.medicationSummary}</strong>.
                    You will be asked to confirm before saving this change.
                  </p>
                </div>
              </div>
            )}

          {pendingWithdrawalWarning && (
            <EditorWarning
              icon={ShieldAlert}
              headline={pendingWithdrawalWarning.headline}
              detail={pendingWithdrawalWarning.detail}
              disabled={isSubmitting}
              actions={[
                {
                  label: 'Keep Editing',
                  onClick: onClearWithdrawalWarning,
                },
                {
                  label: isSubmitting
                    ? 'Saving...'
                    : 'Confirm Withdrawal Hold & Save',
                  onClick: onConfirmWithdrawalSave,
                  primary: true,
                },
              ]}
            />
          )}

          {cagesEnabled && pendingCapacityWarning && (
            <EditorWarning
              icon={AlertTriangle}
              tone="danger"
              headline={pendingCapacityWarning.headline}
              detail={pendingCapacityWarning.detail}
              disabled={isSubmitting}
              actions={[
                {
                  label: 'Keep Editing',
                  onClick: onClearCapacityWarning,
                },
                {
                  label: isSubmitting
                    ? 'Saving...'
                    : 'Confirm Over-Capacity & Save',
                  onClick: onConfirmCapacitySave,
                  primary: true,
                },
              ]}
            />
          )}

          {concurrentConflict && (
            <div
              role="alert"
              className="p-4 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-danger)] space-y-3 text-xs"
            >
              {concurrentConflict.reloadOnly ? (
                <>
                  <div className="flex items-start gap-2.5">
                    <AlertCircle
                      className="w-5 h-5 text-[var(--workspace-danger)] mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                    <p className="text-[var(--workspace-ink)] leading-relaxed font-semibold">
                      {concurrentConflict.message}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={onReloadConflictAnimal}
                      className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-medium hover:bg-[var(--workspace-subtle)] disabled:opacity-55"
                    >
                      Reload This Animal
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-start gap-2.5">
                    <AlertCircle
                      className="w-5 h-5 text-[var(--workspace-danger)] mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                    <div className="space-y-1">
                      <div className="font-semibold text-[var(--workspace-ink)]">
                        This animal changed in another tab.
                      </div>
                      <p className="text-[var(--workspace-ink)] leading-relaxed">
                        Reload This Animal throws away what you typed and loads the saved copy.
                      </p>
                      <p className="text-[var(--workspace-ink)] leading-relaxed">
                        Overwrite With My Edits saves what you typed. Your typed entries are kept.
                      </p>
                      <p className="text-[var(--workspace-muted)] leading-relaxed">
                        Changed here too:{' '}
                        <strong>
                          {concurrentConflict.overwriteFields.map((f) => f.label).join(', ')}
                        </strong>
                        .
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={onReloadConflictAnimal}
                      className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-medium hover:bg-[var(--workspace-subtle)] disabled:opacity-55"
                    >
                      Reload This Animal
                    </button>
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={onOverwriteConflictAnimal}
                      className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-[var(--workspace-danger)] text-[var(--workspace-on-danger)] text-xs font-semibold hover:opacity-95 disabled:opacity-55"
                    >
                      {isSubmitting ? 'Saving...' : 'Overwrite With My Edits'}
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {submitGuardError && (
            <div ref={saveFailureAlertRef} className="space-y-2">
              <div
                role="alert"
                className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-xs font-medium text-[var(--workspace-ink)]"
              >
                {submitGuardError}
              </div>
              {onOpenRecoveryBackups &&
                submitGuardError.includes('Open Recovery & Backups') && (
                  <button
                    type="button"
                    onClick={onOpenRecoveryBackups}
                    className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold hover:opacity-95"
                  >
                    Open Recovery &amp; Backups
                  </button>
                )}
            </div>
          )}
    </>
  );
}
