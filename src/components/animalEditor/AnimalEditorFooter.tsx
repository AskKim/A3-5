/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The animal editor footer: age warning, Delete Animal flow, unsaved-changes ask row and Cancel/Save buttons.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `AnimalEditorModal`; the modal keeps the state and save lock and passes props.
 */

import React, { type RefObject } from 'react';
import { Loader2 } from 'lucide-react';
import { DeleteAnimalDialog } from './DeleteAnimalDialog';
import { countAnimalUsage, type AnimalUsage } from '../../domain/animalUsage';
import type { Animal, WorkspaceSnapshot } from '../../domain/models';
import type { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';

/** H4: the one line a keeper reads after a delete. Short, exact, and never a rollback claim. */
function describeDeletedAnimal(name: string, usage: AnimalUsage | null, weightGrams: number): string {
  const cleared: string[] = [];
  const linked: string[] = [];
  const addUsageCount = (target: string[], count: number, one: string, many: string) => {
    if (count > 0) target.push(`${count} ${count === 1 ? one : many}`);
  };
  addUsageCount(cleared, usage?.photos ?? 0, 'photo', 'photos');
  addUsageCount(cleared, usage?.careRecords ?? 0, 'care log', 'care logs');
  addUsageCount(cleared, weightGrams > 0 ? 1 : 0, 'weight', 'weights');
  addUsageCount(linked, usage?.breedingRecords ?? 0, 'breeding record', 'breeding records');
  addUsageCount(linked, usage?.ledgerEntries ?? 0, 'expense record', 'expense records');
  const descendants = (usage?.activePedigrees ?? 0) + (usage?.archivedPedigrees ?? 0);
  const below =
    descendants > 0
      ? ` ${descendants} animal${descendants === 1 ? '' : 's'} below it keep${descendants === 1 ? 's' : ''} a parent marker.`
      : '';
  return `${name} moved to Deleted. Cleared with it: ${cleared.join(', ') || 'none'}. Still linked to its marker: ${linked.join(', ') || 'none'}. Restore to Active brings the row back, but cleared details stay cleared.${below} Backups: Hub → System Backup.`;
}

export interface AnimalEditorFooterProps {
  ageWarning: string | null;
  speciesName: string;
  name: string;
  isEditing: boolean;
  initialAnimal: Animal | null;
  confirmDelete: boolean;
  setConfirmDelete: (open: boolean) => void;
  confirmDiscard: boolean;
  setConfirmDiscard: (open: boolean) => void;
  confirmDiscardRowRef: RefObject<HTMLDivElement | null>;
  returnToEditedField: () => void;
  requestClose: () => void;
  onClose: () => void;
  submitLock: ReturnType<typeof useAsyncSubmitLock>;
  onDelete?: (animal: Animal) => Promise<boolean | void> | boolean | void;
  deleteSnapshot?: () => WorkspaceSnapshot;
  onArchive?: (animal: Animal) => Promise<void> | void;
  setDeletedNotice: (message: string) => void;
}

export function AnimalEditorFooter({
  ageWarning,
  speciesName,
  name,
  isEditing,
  initialAnimal,
  confirmDelete,
  setConfirmDelete,
  confirmDiscard,
  setConfirmDiscard,
  confirmDiscardRowRef,
  returnToEditedField,
  requestClose,
  onClose,
  submitLock,
  onDelete,
  deleteSnapshot,
  onArchive,
  setDeletedNotice,
}: AnimalEditorFooterProps): React.ReactElement {
  return (
          <div
            data-dialog-footer=""
            className="aad-foot shrink-0 border-t border-[var(--workspace-border)] bg-[var(--workspace-surface)] px-6 py-4 flex flex-col"
          >
            {ageWarning && (
              <p
                role="status"
                style={{ order: 1 }}
                className="mb-3 text-xs text-[var(--workspace-terracotta)]"
              >
                {ageWarning}
              </p>
            )}
            <div
              style={{ order: 3 }}
              className="flex flex-wrap items-center justify-between gap-3"
            >
            {isEditing && onDelete ? (
              confirmDelete && initialAnimal ? (
                <DeleteAnimalDialog
                  animalName={initialAnimal.name || 'this animal'}
                  animalId={initialAnimal.id}
                  snapshot={deleteSnapshot?.()}
                  busy={submitLock.isSubmitting}
                  onKeep={() => setConfirmDelete(false)}
                  onArchive={
                    onArchive
                      ? () => {
                          void submitLock.runLocked(async () => {
                            await onArchive(initialAnimal);
                            onClose();
                          });
                        }
                      : undefined
                  }
                  onDeleteAnyway={() => {
                    void submitLock.runLocked(async () => {
                      const liveSnapshot = deleteSnapshot?.();
                      const usage = liveSnapshot
                        ? countAnimalUsage(liveSnapshot, initialAnimal.id)
                        : null;
                      const finished = (await onDelete(initialAnimal)) !== false;
                      const label = initialAnimal.name || 'That animal';
                      setDeletedNotice(
                        finished
                          ? describeDeletedAnimal(label, usage, initialAnimal.weightGrams ?? 0)
                          : `The delete did not finish. ${label} may still be in the herd. Check the herd list and try again.`
                      );
                    });
                  }}
                />
              ) : (
                <button
                  type="button"
                  disabled={submitLock.isSubmitting}
                  onClick={() => setConfirmDelete(true)}
                  className="min-h-[42px] px-4 py-2 rounded-lg border border-[var(--workspace-border)] text-xs font-medium text-[var(--workspace-danger)] hover:bg-[var(--workspace-subtle)] disabled:opacity-55"
                >
                  Delete Animal
                </button>
              )
            ) : (
              <div />
            )}

            {confirmDiscard && (
              // The same ask row the list screens use (ConfirmDeletePrompt), drawn here so the editor
              // chunk graph gains no chunk of its own.
              <div
                ref={confirmDiscardRowRef}
                tabIndex={-1}
                className="basis-full flex flex-wrap items-center gap-2 rounded-lg border border-[var(--workspace-danger)]/60 bg-[var(--workspace-terracotta-tint)]/40 p-2 outline-none"
              >
                <span
                  role="alert"
                  className="flex-1 min-w-[180px] text-[11px] font-medium text-[var(--workspace-danger)]"
                >
                  {`Close without saving? The changes to "${name.trim() || initialAnimal?.name || `this ${speciesName}`}" will be lost.`}
                </span>
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[32px] px-2.5 py-1 rounded-lg bg-[var(--workspace-danger)] text-[var(--workspace-on-danger)] text-[11px] font-semibold"
                >
                  Discard changes
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmDiscard(false);
                    returnToEditedField();
                  }}
                  className="min-h-[32px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] text-[11px]"
                >
                  Keep editing
                </button>
              </div>
            )}
            <div className="aad-act flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={submitLock.isSubmitting}
                onClick={requestClose}
                className="min-h-[48px] px-4 py-2 rounded-lg border border-[var(--workspace-border)] text-xs font-medium hover:bg-[var(--workspace-subtle)] disabled:opacity-55"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitLock.isSubmitting}
                aria-busy={submitLock.isSubmitting}
                aria-label={`Save ${speciesName}`}
                className="min-h-[48px] px-5 py-2 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold hover:opacity-95 disabled:opacity-60 inline-flex items-center justify-center gap-1.5"
              >
                {submitLock.isSubmitting && (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                )}
                {submitLock.isSubmitting
                  ? `Saving ${speciesName}...`
                  : `Save ${speciesName}`}
              </button>
            </div>
            </div>
          </div>
  );
}
