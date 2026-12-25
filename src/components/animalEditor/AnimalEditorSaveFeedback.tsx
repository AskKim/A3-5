/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The animal editor save-time messages: withdrawal st, withdrawal and capacity warnings, concurrent-conflict alert and save-failure alert.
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
  aw: AnimalWithdrawalEvaluation | null;
  st: AnimalStatus;
  ia: Animal | null;
  cu: boolean;
  pww: WithdrawalDispositionWarning | null;
  pcw: CageAssignmentCapacityWarning | null;
  ce: boolean;
  is: boolean;
  cc: {
    conflictingFields: AnimalConcurrentConflictField[];
    mergedRemoteFields: AnimalConcurrentConflictField[];
    overwriteFields: AnimalConcurrentConflictField[];
    remoteAnimal: Animal | null;
    message: string;
    reloadOnly: boolean;
  } | null;
  sge: string | null;
  sfar: RefObject<HTMLDivElement | null>;
  ocww: () => void;
  ocws: () => void;
  occw: () => void;
  occsv: () => void;
  orca: () => void;
  ooca: () => void;
  oorb?: () => void;
}

export function AnimalEditorSaveFeedback({
  aw,
  st,
  ia,
  cu,
  pww,
  pcw,
  ce,
  is,
  cc,
  sge,
  sfar,
  ocww,
  ocws,
  occw,
  occsv,
  orca,
  ooca,
  oorb,
}: AnimalEditorSaveFeedbackProps): React.ReactElement {
  return (
    <>
          {aw?.isActive &&
            !pww &&
            ((st === 'Sold' && ia?.status !== 'Sold') ||
              (cu && !ia?.culled)) && (
              <div
                role="st"
                className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)]/75 border border-[var(--workspace-terracotta)]/70 flex items-start gap-2.5 text-xs"
              >
                <ShieldAlert
                  className="w-4 h-4 text-[var(--workspace-terracotta)] mt-0.5 shrink-0"
                  aria-hidden="true"
                />
                <div className="space-y-0.5">
                  <div className="font-semibold text-[var(--workspace-ink)] font-mono tabular-nums">
                    Active Medication Withdrawal ({aw.countdownLabel} · clears{' '}
                    {formatReadableDate(aw.clearDateIso)})
                  </div>
                  <p className="text-[var(--workspace-muted)]">
                    Medications: <strong className="text-[var(--workspace-ink)]">{aw.medicationSummary}</strong>.
                    You will be asked to confirm before saving this change.
                  </p>
                </div>
              </div>
            )}

          {pww && (
            <EditorWarning
              icon={ShieldAlert}
              headline={pww.headline}
              detail={pww.detail}
              disabled={is}
              actions={[
                {
                  label: 'Keep Editing',
                  onClick: ocww,
                },
                {
                  label: is
                    ? 'Saving...'
                    : 'Confirm Withdrawal Hold & Save',
                  onClick: ocws,
                  primary: true,
                },
              ]}
            />
          )}

          {ce && pcw && (
            <EditorWarning
              icon={AlertTriangle}
              tone="danger"
              headline={pcw.headline}
              detail={pcw.detail}
              disabled={is}
              actions={[
                {
                  label: 'Keep Editing',
                  onClick: occw,
                },
                {
                  label: is
                    ? 'Saving...'
                    : 'Confirm Over-Capacity & Save',
                  onClick: occsv,
                  primary: true,
                },
              ]}
            />
          )}

          {cc && (
            <div
              role="alert"
              className="p-4 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-danger)] space-y-3 text-xs"
            >
              {cc.reloadOnly ? (
                <>
                  <div className="flex items-start gap-2.5">
                    <AlertCircle
                      className="w-5 h-5 text-[var(--workspace-danger)] mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                    <p className="text-[var(--workspace-ink)] leading-relaxed font-semibold">
                      {cc.message}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <button
                      type="button"
                      disabled={is}
                      onClick={orca}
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
                          {cc.overwriteFields.map((f) => f.label).join(', ')}
                        </strong>
                        .
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <button
                      type="button"
                      disabled={is}
                      onClick={orca}
                      className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-medium hover:bg-[var(--workspace-subtle)] disabled:opacity-55"
                    >
                      Reload This Animal
                    </button>
                    <button
                      type="button"
                      disabled={is}
                      onClick={ooca}
                      className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-[var(--workspace-danger)] text-[var(--workspace-on-danger)] text-xs font-semibold hover:opacity-95 disabled:opacity-55"
                    >
                      {is ? 'Saving...' : 'Overwrite With My Edits'}
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {sge && (
            <div ref={sfar} className="space-y-2">
              <div
                role="alert"
                className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-xs font-medium text-[var(--workspace-ink)]"
              >
                {sge}
              </div>
              {oorb &&
                sge.includes('Open Recovery & Backups') && (
                  <button
                    type="button"
                    onClick={oorb}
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
