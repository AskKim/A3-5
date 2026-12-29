/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The add/edit youth project record book modal.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Youth project book modal part split out of `EconomicsModals.tsx`; body, labels and handlers
 * are unchanged.
 */
import { Check, X } from 'lucide-react';
import { YOUTH_ORG_OPTIONS } from '../../../domain/models';
import type { YouthOrgType } from '../../../domain/models';
import { DialogShell } from '../../DialogShell';
import type { EconomicsModalsModel } from './useEconomicsModals';
import {
  ERROR_BOX, FIELD, FIELD_GRID, FIELD_NOTES, FIELD_WIDE, INPUT, INPUT_DATE,
  MODAL_FOOTER, MODAL_FORM, MODAL_HEADER, MODAL_TITLE, OVERLAY_60, TEXTAREA,
} from './shared';

export function ProjectBookModal({ model }: { model: EconomicsModalsModel }) {
  const {
    animals, closeProject, currencyCode, handleSubmitProject, patchProjectDraft,
    projectDialogRef, projectDraft, projectError, projectOrgFieldLabel, projectSubmitLock,
    speciesProfile, toggleProjectAnimal, youthBooksLabel, youth4hBooksEnabled,
    youthFfaBooksEnabled,
  } = model;
  return (
  <DialogShell dialogRef={projectDialogRef} ariaLabelledBy="project-modal-title"
    onBackdropDismiss={closeProject} className={OVERLAY_60}>
    <form onSubmit={(e) => void handleSubmitProject(e)} className={MODAL_FORM}>
      <div className={MODAL_HEADER}>
        <h2 id="project-modal-title" className={MODAL_TITLE}>
          {`${projectDraft.id ? 'Edit' : 'Create'} ${youthBooksLabel ? `${youthBooksLabel} ` : ''}Project Book`}
        </h2>
        <button type="button" onClick={closeProject} aria-label="Close youth project modal"
          className="min-h-[36px] min-w-[36px] rounded-lg hover:bg-[var(--workspace-subtle)] flex items-center justify-center">
          <X className="w-4 h-4" />
        </button>
      </div>

      {projectError && (
        <div id="project-error" role="alert" className={ERROR_BOX}>
          {projectError}
        </div>
      )}

      <div className={FIELD_GRID}>
        <label className={FIELD}>
          <span className="font-semibold">Youth Organization</span>
          <select value={projectDraft.organization}
            onChange={(e) => patchProjectDraft({ organization: e.target.value as YouthOrgType })}
            className={INPUT}>
            {YOUTH_ORG_OPTIONS.filter((opt) =>
              opt.value === '4-H' ? youth4hBooksEnabled : youthFfaBooksEnabled
            ).map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>

        <label className={FIELD}>
          <span className="font-semibold">Project Year &amp; Status</span>
          <div className="flex gap-2">
            <input type="text" value={projectDraft.projectYear}
              onChange={(e) => patchProjectDraft({ projectYear: e.target.value })}
              className="w-24 min-h-[38px] px-3 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] font-mono" />
            <select value={projectDraft.status}
              onChange={(e) =>
                patchProjectDraft({ status: e.target.value as 'Active' | 'Completed' })
              }
              className="flex-1 min-w-0 min-h-[38px] px-3 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]">
              <option value="Active">Active</option>
              <option value="Completed">Completed</option>
            </select>
          </div>
        </label>

        <label className={FIELD_WIDE}>
          <span className="font-semibold">Project Title *</span>
          <input type="text" required value={projectDraft.projectTitle}
            onChange={(e) => patchProjectDraft({ projectTitle: e.target.value })}
            aria-describedby={projectError ? 'project-error' : undefined}
            aria-invalid={Boolean(projectError)}
            placeholder={`e.g. ${speciesProfile.name} Market & Breeding SAE Project`}
            className={INPUT} />
        </label>

        <label className={FIELD}>
          <span className="font-semibold">Youth Member Name</span>
          <input type="text" value={projectDraft.memberName}
            onChange={(e) => patchProjectDraft({ memberName: e.target.value })}
            className={INPUT} />
        </label>

        <label className={FIELD}>
          <span className="font-semibold">{projectOrgFieldLabel}</span>
          <input type="text" value={projectDraft.clubOrChapter}
            onChange={(e) => patchProjectDraft({ clubOrChapter: e.target.value })}
            className={INPUT} />
        </label>

        <label className={FIELD}>
          <span className="font-semibold">Leader / Advisor</span>
          <input type="text" value={projectDraft.leaderOrAdvisor}
            onChange={(e) => patchProjectDraft({ leaderOrAdvisor: e.target.value })}
            className={INPUT} />
        </label>

        <div className="grid grid-cols-2 gap-2">
          <label className={FIELD}>
            <span className="font-semibold">Start Date</span>
            <input type="date" value={projectDraft.startDateIso}
              onChange={(e) => patchProjectDraft({ startDateIso: e.target.value })}
              className={INPUT_DATE} />
          </label>
          <label className={FIELD}>
            <span className="font-semibold">End Date</span>
            <input type="date" value={projectDraft.endDateIso}
              onChange={(e) => patchProjectDraft({ endDateIso: e.target.value })}
              className={INPUT_DATE} />
          </label>
        </div>

        <label className={FIELD}>
          <span className="font-semibold">Starting Inventory Value ({currencyCode})</span>
          <input type="text" inputMode="decimal" value={projectDraft.startingInventoryValue}
            onChange={(e) => patchProjectDraft({ startingInventoryValue: e.target.value })}
            placeholder="0.00" className={`${INPUT} font-mono`} />
        </label>

        <label className={FIELD}>
          <span className="font-semibold">Ending Inventory Value ({currencyCode})</span>
          <input type="text" inputMode="decimal" value={projectDraft.endingInventoryValue}
            onChange={(e) => patchProjectDraft({ endingInventoryValue: e.target.value })}
            placeholder="0.00" className={`${INPUT} font-mono`} />
        </label>
      </div>

      {/* Enrolled Animals Checkboxes */}
      {animals.length === 0 && (
        <p className="text-xs text-[var(--workspace-muted)]">
          No {speciesProfile.name} animals are in the herd yet. Add one in the Herd tab to enroll it
          in this project book.
        </p>
      )}
      {animals.length > 0 && (
        <div className="space-y-1.5 text-xs">
          <span className="font-semibold">
            Enrolled {speciesProfile.name} Livestock ({projectDraft.linkedAnimalIds.length}{' '}
            selected)
          </span>
          <div className="max-h-32 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 p-2.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] scrollbar-themed">
            {animals.map((a) => {
              const checked = projectDraft.linkedAnimalIds.includes(a.id);
              return (
                <label key={a.id}
                  className="inline-flex items-center gap-2 min-w-0 max-w-full cursor-pointer select-none">
                  <input type="checkbox" checked={checked}
                    onChange={(e) => toggleProjectAnimal(a.id, e.target.checked)}
                    className="rounded border-[var(--workspace-border)] accent-[var(--workspace-sage)] shrink-0" />
                  <span className="min-w-0 truncate"
                    title={`${a.name}${a.tattoo ? ` (${a.tattoo})` : ''}`}>
                    {a.name} {a.tattoo ? `(${a.tattoo})` : ''}
                  </span>
                </label>
              );
            })}
          </div>
        </div>
      )}

      <label className={FIELD_NOTES}>
        <span className="font-semibold">Project Goals &amp; Reflection</span>
        <textarea rows={2} value={projectDraft.goalsAndReflection}
          onChange={(e) => patchProjectDraft({ goalsAndReflection: e.target.value })}
          placeholder="Learning objectives, husbandry skills mastered, and project takeaways..."
          className={TEXTAREA} />
      </label>

      <label className={FIELD_NOTES}>
        <span className="font-semibold">Fair, Showmanship &amp; Service Notes</span>
        <textarea rows={2} value={projectDraft.showAndCommunityNotes}
          onChange={(e) => patchProjectDraft({ showAndCommunityNotes: e.target.value })}
          placeholder="County fair classes, demonstrations, showmanship placements..."
          className={TEXTAREA} />
      </label>

      <div className={MODAL_FOOTER}>
        <button type="button" onClick={closeProject}
          className="min-h-[38px] px-4 py-1.5 rounded-xl border border-[var(--workspace-border)] text-xs font-medium">
          Cancel
        </button>
        <button type="submit" disabled={projectSubmitLock.isSubmitting}
          className="min-h-[38px] px-5 py-1.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold disabled:opacity-60 inline-flex items-center gap-1.5">
          <Check className="w-4 h-4" aria-hidden="true" />
          {projectSubmitLock.isSubmitting ? 'Saving...' : 'Save Project Book'}
        </button>
      </div>
    </form>
  </DialogShell>
  );
}
