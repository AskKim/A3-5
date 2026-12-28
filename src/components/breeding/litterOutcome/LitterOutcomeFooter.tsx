/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The litter outcome notes, the zero-kits confirmation and the dialog action buttons.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Split out of `LitterOutcomeModal.tsx`; renders the notes field, the zero-kits ask and the footer actions.
 */
import type { Dispatch, RefObject, SetStateAction } from 'react';
import { FileText, Loader2 } from 'lucide-react';
import { formatKeeperBreedingStatus } from '../../../domain/pairingLabel';
import { inkSemibold, mutedSmall } from './shared';
import type { LitterOutcomeModalProps } from './shared';

interface LitterOutcomeFooterProps {
  outNotes: LitterOutcomeModalProps['outNotes'];
  setOutNotes: LitterOutcomeModalProps['setOutNotes'];
  zeroKitsAsk: boolean;
  setZeroKitsAsk: Dispatch<SetStateAction<boolean>>;
  zeroKits: boolean;
  young: string;
  speciesProfile: LitterOutcomeModalProps['speciesProfile'];
  zeroKitsConfirmedRef: RefObject<boolean>;
  outcomeFormRef: RefObject<HTMLFormElement | null>;
  editingRecord: NonNullable<LitterOutcomeModalProps['editingRecord']>;
  setBreedingCertPreview: LitterOutcomeModalProps['setBreedingCertPreview'];
  closeOutcomeModal: LitterOutcomeModalProps['closeOutcomeModal'];
  outcomeSubmitLock: LitterOutcomeModalProps['outcomeSubmitLock'];
}

export function LitterOutcomeFooter({
  outNotes,
  setOutNotes,
  zeroKitsAsk,
  setZeroKitsAsk,
  zeroKits,
  young,
  speciesProfile,
  zeroKitsConfirmedRef,
  outcomeFormRef,
  editingRecord,
  setBreedingCertPreview,
  closeOutcomeModal,
  outcomeSubmitLock,
}: LitterOutcomeFooterProps) {
  return (
    <>
          <textarea
            rows={4}
            aria-label="Litter outcome notes"
            placeholder="Litter outcome notes (fostering details, nest quality, weights)"
            value={outNotes}
            onChange={(e) => setOutNotes(e.target.value)}
            className="w-full max-h-48 overflow-y-auto px-3 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
          />

          {zeroKitsAsk && zeroKits && (
            <div
              role="alertdialog"
              aria-label="No kits at all?"
              className="rounded-xl border border-[var(--workspace-terracotta)] bg-[var(--workspace-terracotta-tint)]/40 p-3 space-y-2 text-xs"
            >
              <p className={inkSemibold}>
                0 live and 0 stillborn means no {young} at all. Is that what happened?
              </p>
              <p className={mutedSmall}>
                Nothing has been saved yet. It will be recorded as{' '}
                {formatKeeperBreedingStatus('Born', speciesProfile)} with 0 live and 0 stillborn. If
                that is wrong, go back and type the counts.
              </p>
              <div className="flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setZeroKitsAsk(false)}
                  className="min-h-[36px] px-3 py-1 rounded-lg border border-[var(--workspace-border)] text-xs font-medium"
                >
                  Go back and fix the counts
                </button>
                <button
                  type="button"
                  onClick={() => {
                    zeroKitsConfirmedRef.current = true;
                    setZeroKitsAsk(false);
                    outcomeFormRef.current?.requestSubmit();
                  }}
                  className="min-h-[36px] px-3 py-1 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold"
                >
                  Yes, no {young} — save it
                </button>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            {editingRecord ? (
              <button
                type="button"
                onClick={() =>
                  setBreedingCertPreview({ breeding: editingRecord, customNotes: outNotes })
                }
                className="min-h-[40px] px-3.5 py-2 rounded-lg border border-[var(--workspace-border)] text-xs font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5"
              >
                <FileText className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
                Breeding Certificate
              </button>
            ) : (
              <span />
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={outcomeSubmitLock.isSubmitting}
                onClick={closeOutcomeModal}
                className="min-h-[40px] px-4 py-2 rounded-lg border border-[var(--workspace-border)] text-xs font-medium disabled:opacity-55"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={outcomeSubmitLock.isSubmitting}
                aria-busy={outcomeSubmitLock.isSubmitting}
                className="min-h-[40px] px-5 py-2 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold disabled:opacity-60 inline-flex items-center justify-center gap-1.5"
              >
                {outcomeSubmitLock.isSubmitting && (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                )}
                {outcomeSubmitLock.isSubmitting
                  ? `Saving ${speciesProfile.birthEventLabel.toLowerCase()} outcome...`
                  : `Save ${speciesProfile.birthEventLabel.toLowerCase()} outcome`}
              </button>
            </div>
          </div>
    </>
  );
}
