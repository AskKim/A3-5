/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The show editor footer — the entry summary hint, Cancel and Save.
 * PART 2 — FOR AI / DEVELOPERS: IMP-514, carved from the show editor panel body. Moved verbatim; it reads only the submit lock, the photo busy marker, the edit-mode id and the entered animals.
 */

import { FileText, Loader2, Printer } from 'lucide-react';
import type { ShowAnimalResult, ShowEvent, SpeciesProfile } from '../../domain/models';

export interface SpeciesShowFooterProps {
  showAnimalIds: string[];
  showSubmitLock: { isSubmitting: boolean };
  showPhotoBusyAnimalId: string | null;
  editingShowId: string | null;
  closeShowEditor: () => void;
  openShowDocumentPreview: (show: ShowEvent, kind: 'entry_form' | 'remark_cards') => void;
  speciesProfile: SpeciesProfile;
  showName: string;
  showLocation: string;
  showSanction: string;
  showDateIso: string;
  showDeadlineIso: string;
  showNotes: string;
  today: string;
  showResultsByAnimalId: Record<string, ShowAnimalResult>;
}

export function SpeciesShowFooter({
  showAnimalIds,
  showSubmitLock,
  showPhotoBusyAnimalId,
  editingShowId,
  closeShowEditor,
  openShowDocumentPreview,
  speciesProfile,
  showName,
  showLocation,
  showSanction,
  showDateIso,
  showDeadlineIso,
  showNotes,
  today,
  showResultsByAnimalId,
}: SpeciesShowFooterProps) {
  return (
            <div data-dialog-footer=""
            className="aad-foot px-5 py-3.5 border-t border-[var(--workspace-border)] bg-[var(--workspace-canvas)]/60 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {showAnimalIds.length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        openShowDocumentPreview(
                          {
                            id: editingShowId || 'draft-show',
                            species: speciesProfile.name,
                            name: showName.trim() || `${speciesProfile.name} Show`,
                            location: showLocation.trim(),
                            sanctioningBody: showSanction,
                            eventDateIso: showDateIso || today,
                            entryDeadlineIso: showDeadlineIso || '',
                            enteredAnimalIds: showAnimalIds,
                            results: Object.values(showResultsByAnimalId),
                            notes: showNotes.trim(),
                            createdAt: today,
                            updatedAt: today,
                          },
                          'entry_form'
                        )
                      }
                      className="min-h-[36px] px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-base font-medium inline-flex items-center gap-1.5"
                    >
                      <FileText className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
                      Entry Form
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        openShowDocumentPreview(
                          {
                            id: editingShowId || 'draft-show',
                            species: speciesProfile.name,
                            name: showName.trim() || `${speciesProfile.name} Show`,
                            location: showLocation.trim(),
                            sanctioningBody: showSanction,
                            eventDateIso: showDateIso || today,
                            entryDeadlineIso: showDeadlineIso || '',
                            enteredAnimalIds: showAnimalIds,
                            results: Object.values(showResultsByAnimalId),
                            notes: showNotes.trim(),
                            createdAt: today,
                            updatedAt: today,
                          },
                          'remark_cards'
                        )
                      }
                      className="min-h-[36px] px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-base font-medium inline-flex items-center gap-1.5"
                    >
                      <Printer className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
                      Remark Cards
                    </button>
                  </>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2 ml-auto">
                <button
                  type="button"
                  disabled={showSubmitLock.isSubmitting}
                  onClick={closeShowEditor}
                  className="min-h-[38px] px-4 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-base font-medium disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={showSubmitLock.isSubmitting || Boolean(showPhotoBusyAnimalId)}
                  aria-busy={showSubmitLock.isSubmitting}
                  className="min-h-[38px] px-4 py-1.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-base font-semibold inline-flex items-center gap-1.5 disabled:opacity-65"
                >
                  {showSubmitLock.isSubmitting && (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  )}
                  {showSubmitLock.isSubmitting
                    ? 'Saving...'
                    : editingShowId
                      ? 'Save Show & Results'
                      : 'Save Show'}
                </button>
              </div>
            </div>
  );
}
