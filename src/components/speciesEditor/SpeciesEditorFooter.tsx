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

import React from 'react';
import { Download, Loader2 } from 'lucide-react';
import { SpeciesProfile } from '../../domain/models';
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
}: SpeciesEditorFooterProps): React.ReactElement {
  const { confirmRemoveSpecies, setConfirmRemoveSpecies, isEditing, submitLock } = form;
  return (
    <>
          {confirmRemoveSpecies && initialProfile && onDelete && (
            <div className="p-3.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-danger)]/60 space-y-2.5 text-xs">
              <div className="font-semibold text-[var(--workspace-ink)]">
                Recommend Backing Up Before Removing {initialProfile.name}
              </div>
              <p className="text-[var(--workspace-muted)]">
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
                  className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] text-xs"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between gap-3 pt-4 border-t border-[var(--workspace-border)]">
            {isEditing && onDelete ? (
              <div className="flex flex-col gap-1">
                <button
                  type="button"
                  disabled={!canDeleteEmptySpecies}
                  onClick={() => setConfirmRemoveSpecies(true)}
                  className="min-h-[42px] px-4 py-2 rounded-lg border border-[var(--workspace-border)] text-xs font-medium text-[var(--workspace-danger)] hover:bg-[var(--workspace-subtle)] disabled:opacity-45 disabled:pointer-events-none self-start"
                >
                  Remove Empty Species
                </button>
                {!canDeleteEmptySpecies && (
                  <span className="text-[11px] text-[var(--workspace-muted)]">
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
                className="min-h-[42px] px-4 py-2 rounded-lg border border-[var(--workspace-border)] text-xs font-medium hover:bg-[var(--workspace-subtle)] disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitLock.isSubmitting}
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
