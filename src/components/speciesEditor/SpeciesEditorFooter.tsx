/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Edits the biological schedule of a species - gestation length, milestones - and its master task list.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Custom Livestock & Species Biological Schedule / Master Task List Milestone Editor Modal.
 *
 * Portable UI Note: Maps cleanly to React Native `Modal` + `ScrollView` + `TextInput` + `Pressable`.
 */

import { useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import { SpeciesProfile } from '../../domain/models';
import {
  BORDER_CLASS,
  CANVAS_BG_CLASS,
  HOVER_SUBTLE_CLASS,
  INK_TEXT_CLASS,
  MUTED_11_CLASS,
  MUTED_TEXT_CLASS,
} from './speciesEditorClasses';
import type { SpeciesEditorFormState } from './useSpeciesEditorForm';

interface SpeciesEditorFooterProps {
  form: SpeciesEditorFormState;
  initialProfile: SpeciesProfile | null;
  onDelete?: (profile: SpeciesProfile) => void;
  onDownloadTimestampedBackup?: (speciesName: string) => void;
  onClose: () => void;
  canDeleteEmptySpecies: boolean;
  recordCount: number;
}

export function SpeciesEditorFooter({
  form,
  initialProfile,
  onDelete,
  onDownloadTimestampedBackup,
  onClose,
  canDeleteEmptySpecies,
  recordCount,
}: SpeciesEditorFooterProps) {
  const { isEditing, submitLock, heldCodeOwner } = form;
  const [confirmRemoveSpecies, setConfirmRemoveSpecies] = useState(false);
  return (
    <>
          {confirmRemoveSpecies && initialProfile && onDelete && (
            <div className={`p-3.5 rounded-xl ${CANVAS_BG_CLASS} border border-[var(--workspace-danger)]/60 space-y-2.5 text-xs`}>
              <div className={`font-semibold ${INK_TEXT_CLASS}`}>
                Recommend Backing Up Before Removing {initialProfile.name}
              </div>
              <p className={`${MUTED_TEXT_CLASS}`}>
                Save a timestamped backup first so prior Backup Copies are never overwritten if you ever
                want {initialProfile.name} records or settings back.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {onDownloadTimestampedBackup && (
                  <button
                    type="button"
                    onClick={() => onDownloadTimestampedBackup(initialProfile.name)}
                    className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    Download Timestamped {initialProfile.name} Backup
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    onDelete(initialProfile);
                    onClose();
                  }}
                  className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-[var(--workspace-danger)] text-[var(--workspace-on-danger)] text-xs font-semibold"
                >
                  Confirm Remove {initialProfile.name}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmRemoveSpecies(false)}
                  className={`min-h-[36px] px-3 py-1.5 rounded-lg border ${BORDER_CLASS} text-xs`}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          <div className={`flex items-center justify-between gap-3 pt-4 border-t ${BORDER_CLASS}`}>
            {isEditing && onDelete ? (
              <div className="flex flex-col gap-1">
                <button
                  type="button"
                  disabled={!canDeleteEmptySpecies}
                  onClick={() => setConfirmRemoveSpecies(true)}
                  className={`min-h-[42px] px-4 py-2 rounded-lg border ${BORDER_CLASS} text-xs font-medium text-[var(--workspace-danger)] ${HOVER_SUBTLE_CLASS} disabled:opacity-45 disabled:pointer-events-none self-start`}
                >
                  Remove Empty Species
                </button>
                {!canDeleteEmptySpecies && (
                  <span className={`${MUTED_11_CLASS}`}>
                    {recordCount > 0
                      ? `Only empty species can be fully removed (${recordCount} record${recordCount === 1 ? '' : 's'} left).`
                      : 'At least one species must stay in this app.'}
                  </span>
                )}
              </div>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={submitLock.isSubmitting}
                onClick={onClose}
                className={`min-h-[42px] px-4 py-2 rounded-lg border ${BORDER_CLASS} text-xs font-medium ${HOVER_SUBTLE_CLASS} disabled:opacity-50`}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitLock.isSubmitting || Boolean(heldCodeOwner)}
                aria-busy={submitLock.isSubmitting}
                className="min-h-[42px] px-5 py-2 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold hover:opacity-95 inline-flex items-center gap-1.5 disabled:opacity-65"
              >
                {submitLock.isSubmitting && (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                )}
                {submitLock.isSubmitting
                  ? 'Saving...'
                  : isEditing
                  ? 'Save Livestock Schedule'
                  : 'Add Livestock'}
              </button>
            </div>
          </div>
    </>
  );
}
