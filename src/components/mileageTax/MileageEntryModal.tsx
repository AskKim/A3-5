/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The add/edit business mileage trip dialog.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Wraps the top and bottom form halves in `DialogShell` and submits through the panel hook.
 */
import { X } from 'lucide-react';
import { DialogShell } from '../DialogShell';
import { MileageEntryFormTop } from './MileageEntryFormTop';
import { MileageEntryFormBottom } from './MileageEntryFormBottom';
import type { MileageTaxPanelHandle } from './useMileageTaxPanel';
export function MileageEntryModal({ ctx }: { ctx: MileageTaxPanelHandle }) {
  const { baseId, form, formError, setFormError, setModalOpen, submitLock, closeModal, submitMileageEntry } = ctx;
  return (
    <DialogShell
      dialogRef={ctx.dialogRef}
      ariaLabelledBy={`${baseId}-modal-title`}
      onBackdropDismiss={closeModal}
      className="fixed inset-0 kb-overlay z-(--z-modal) bg-black/60 backdrop-blur-xs flex items-center justify-center"
    >
      <form
        onSubmit={(e) => void submitMileageEntry(e)}
        className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl w-full max-w-2xl kb-sheet-90vh overflow-y-auto p-5 space-y-4 shadow-2xl scrollbar-themed"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id={`${baseId}-modal-title`} className="font-display text-lg font-bold">
              {form.id ? 'Edit Business Mileage Trip' : 'Log Business Mileage Trip'}
            </h2>
            <p className="text-xs text-[var(--workspace-muted)]">
              Record dates, route, odometer readings, and applicable IRS mileage rate.
            </p>
          </div>
          <button
            type="button"
            onClick={closeModal}
            aria-label="Close mileage modal"
            className="min-h-[36px] min-w-[36px] rounded-lg hover:bg-[var(--workspace-subtle)] flex items-center justify-center"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
        {formError && (
          <div
            id={`${baseId}-form-error`}
            role="alert"
            className="p-2.5 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-xs font-semibold text-[var(--workspace-danger)]"
          >
            {formError}
          </div>
        )}
        <MileageEntryFormTop ctx={ctx} />
        <MileageEntryFormBottom ctx={ctx} />
        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={closeModal}
            className="min-h-[38px] px-4 py-1.5 rounded-xl border border-[var(--workspace-border)] text-xs font-medium"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitLock.isSubmitting}
            className="min-h-[38px] px-5 py-1.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold disabled:opacity-60"
          >
            {submitLock.isSubmitting
              ? 'Saving...'
              : form.id
              ? 'Save Trip Changes'
              : 'Save Mileage Trip'}
          </button>
        </div>
      </form>
    </DialogShell>
  );
}
