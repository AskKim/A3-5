/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The add/edit meat and pelt processing log modal.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Processing log modal part split out of `EconomicsModals.tsx`; body, labels and handlers are
 * unchanged.
 */
import { Check, X } from 'lucide-react';
import { PELT_GRADE_OPTIONS } from '../../../domain/models';
import type { PeltGrade, ProcessingStatus } from '../../../domain/models';
import { DialogShell } from '../../DialogShell';
import { WeightField } from '../../WeightUnitSelect';
import type { EconomicsModalsModel } from './useEconomicsModals';
import {
  ERROR_BOX, FIELD, FIELD_GRID, FIELD_NOTES, FIELD_WIDE, INPUT, MODAL_FOOTER,
  MODAL_FORM, MODAL_HEADER, MODAL_TITLE, OVERLAY_60, TEXTAREA,
} from './shared';

export function ProcessingModal({ model }: { model: EconomicsModalsModel }) {
  const {
    animals, breedings, closeProc, currencyCode, dressedExceedsLive, dressedWeightError,
    dressedWeightMeta, dressedWeightUnit, draftDressOutPreview, handleSubmitProcessing,
    liveWeightError, liveWeightMeta, liveWeightUnit, patchProcDraft, procDialogRef,
    procDraft, procError, procSubmitLock, swapProcWeights,
  } = model;
  return (
  <DialogShell dialogRef={procDialogRef} ariaLabelledBy="proc-modal-title"
    onBackdropDismiss={closeProc} className={OVERLAY_60}>
    <form onSubmit={(e) => void handleSubmitProcessing(e)} className={MODAL_FORM}>
      <div className={MODAL_HEADER}>
        <h2 id="proc-modal-title" className={MODAL_TITLE}>
          {procDraft.id ? 'Edit Meat & Pelt Processing Log' : 'Log Meat & Pelt Processing'}
        </h2>
        <button type="button" onClick={closeProc} aria-label="Close processing modal"
          className="min-h-[36px] min-w-[36px] rounded-lg hover:bg-[var(--workspace-subtle)] flex items-center justify-center">
          <X className="w-4 h-4" />
        </button>
      </div>

      {procError && (
        <div id="proc-error" role="alert" className={ERROR_BOX}>
          {procError}
        </div>
      )}

      <div className={FIELD_GRID}>
        <label className={FIELD_WIDE}>
          <span className="font-semibold">Batch or Animal Title *</span>
          <input type="text" required value={procDraft.title}
            onChange={(e) => patchProcDraft({ title: e.target.value })}
            aria-describedby={procError ? 'proc-error' : undefined}
            aria-invalid={Boolean(procError)}
            placeholder="e.g. October Grow-Out Fryer Pen #4" className={INPUT} />
        </label>

        <label className={FIELD}>
          <span className="font-semibold">Status</span>
          <select value={procDraft.status}
            onChange={(e) => patchProcDraft({ status: e.target.value as ProcessingStatus })}
            className={INPUT}>
            <option value="Scheduled">Scheduled (Future Butcher Date)</option>
            <option value="Processed">Processed (Harvested)</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </label>

        <label className={FIELD}>
          <span className="font-semibold">Animal Count</span>
          <input type="number" min="1" value={procDraft.animalCount}
            onChange={(e) => patchProcDraft({ animalCount: e.target.value })}
            className={`${INPUT} font-mono`} />
        </label>

        <label className={FIELD}>
          <span className="font-semibold">Scheduled Butcher Date</span>
          <input type="date" value={procDraft.scheduledDateIso}
            onChange={(e) => patchProcDraft({ scheduledDateIso: e.target.value })}
            aria-describedby={procError ? 'proc-error' : undefined}
            aria-invalid={Boolean(procError)} className={INPUT} />
        </label>

        <label className={FIELD}>
          <span className="font-semibold">Actual Harvest Date</span>
          <input type="date" value={procDraft.harvestDateIso}
            onChange={(e) => patchProcDraft({ harvestDateIso: e.target.value })}
            className={INPUT} />
        </label>

        <div className={FIELD}>
          <label htmlFor="proc-live-weight" className="font-semibold">
            Live Weight
          </label>
          <WeightField id="proc-live-weight" value={procDraft.liveWeightInput}
            unit={liveWeightUnit} placeholder={liveWeightMeta.placeholder}
            ariaLabel={`Live Weight (${liveWeightMeta.shortUnit})`}
            ariaInvalid={Boolean(liveWeightError)}
            ariaDescribedBy={liveWeightError ? 'proc-live-weight-error' : undefined}
            onValueChange={(value) => patchProcDraft({ liveWeightInput: value })}
            onUnitChange={(unit) => patchProcDraft({ liveWeightUnit: unit })} />
          {liveWeightError && (
            <span id="proc-live-weight-error" role="alert"
              className="block text-xs text-[var(--workspace-terracotta)]">
              {liveWeightError}
            </span>
          )}
        </div>

        <div className={FIELD}>
          <label htmlFor="proc-dressed-weight" className="font-semibold">
            Dressed Carcass Weight
            {draftDressOutPreview !== undefined && (
              <span className="ml-2 text-[var(--workspace-sage)] font-mono">
                ({draftDressOutPreview.toFixed(1)}% yield)
              </span>
            )}
          </label>
          <WeightField id="proc-dressed-weight" value={procDraft.dressedWeightInput}
            unit={dressedWeightUnit} placeholder={dressedWeightMeta.placeholder}
            ariaLabel={`Dressed Carcass Weight (${dressedWeightMeta.shortUnit})`}
            ariaInvalid={Boolean(dressedWeightError)}
            ariaDescribedBy={dressedWeightError ? 'proc-dressed-weight-error' : undefined}
            onValueChange={(value) => patchProcDraft({ dressedWeightInput: value })}
            onUnitChange={(unit) => patchProcDraft({ dressedWeightUnit: unit })} />
          {dressedWeightError && (
            <span id="proc-dressed-weight-error" role="alert"
              className="block text-xs text-[var(--workspace-terracotta)]">
              {dressedWeightError}
            </span>
          )}
        </div>

        {dressedExceedsLive && (
          <div id="proc-dressed-above-live-warning" role="alert"
            className="sm:col-span-2 rounded-xl border border-[var(--workspace-terracotta)] bg-[var(--workspace-terracotta-tint)] px-3 py-2 text-xs space-y-2">
            <p className="font-medium">
              Dressed weight is greater than live weight. Check the two weights; you can still save.
            </p>
            <button type="button" onClick={swapProcWeights}
              className="min-h-[36px] px-3 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] font-semibold">
              Swap live and dressed weights
            </button>
          </div>
        )}

        <label className={FIELD}>
          <span className="font-semibold">Pelts Saved Count</span>
          <input type="number" min="0" value={procDraft.peltCount}
            onChange={(e) => patchProcDraft({ peltCount: e.target.value })}
            className={`${INPUT} font-mono`} />
        </label>

        <label className={FIELD}>
          <span className="font-semibold">Pelt Grade</span>
          <select value={procDraft.peltGrade}
            onChange={(e) => patchProcDraft({ peltGrade: e.target.value as PeltGrade })}
            className={INPUT}>
            {PELT_GRADE_OPTIONS.map((opt) => (
              <option key={opt.value || 'none'} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>

        <label className={FIELD_WIDE}>
          <span className="font-semibold">Pelt Color &amp; Fur Density Notes</span>
          <input type="text" value={procDraft.peltColorNotes}
            onChange={(e) => patchProcDraft({ peltColorNotes: e.target.value })}
            placeholder="e.g. Castors prime density, clean prime winter coat"
            className={INPUT} />
        </label>

        <label className={FIELD}>
          <span className="font-semibold">Link Animal (optional)</span>
          <select value={procDraft.linkedAnimalId}
            onChange={(e) => patchProcDraft({ linkedAnimalId: e.target.value })}
            className={INPUT}>
            <option value="">None</option>
            {animals.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} {a.tattoo ? `(${a.tattoo})` : ''}
              </option>
            ))}
          </select>
        </label>

        <label className={FIELD}>
          <span className="font-semibold">Link Litter / Breeding (optional)</span>
          <select value={procDraft.linkedBreedingId}
            onChange={(e) => patchProcDraft({ linkedBreedingId: e.target.value })}
            className={INPUT}>
            <option value="">None</option>
            {breedings.map((b) => (
              <option key={b.id} value={b.id}>
                {b.damName || 'Dam'} × {b.sireName || 'Sire'} (
                {b.actualBirthDateIso || b.bredDateIso})
              </option>
            ))}
          </select>
        </label>

        <label className={FIELD}>
          <span className="font-semibold">Processing Cost ({currencyCode})</span>
          <input type="text" inputMode="decimal" value={procDraft.processingCost}
            onChange={(e) => patchProcDraft({ processingCost: e.target.value })}
            placeholder="0.00" className={`${INPUT} font-mono`} />
        </label>

        <div className="grid grid-cols-2 gap-2">
          <label className={FIELD}>
            <span className="font-semibold">Meat Value ({currencyCode})</span>
            <input type="text" inputMode="decimal" value={procDraft.meatValue}
              onChange={(e) => patchProcDraft({ meatValue: e.target.value })}
              placeholder="0.00" className={`${INPUT} font-mono`} />
          </label>
          <label className={FIELD}>
            <span className="font-semibold">Pelt Value ({currencyCode})</span>
            <input type="text" inputMode="decimal" value={procDraft.peltValue}
              onChange={(e) => patchProcDraft({ peltValue: e.target.value })}
              placeholder="0.00" className={`${INPUT} font-mono`} />
          </label>
        </div>
      </div>

      <label className={FIELD_NOTES}>
        <span className="font-semibold">Notes</span>
        <textarea rows={2} value={procDraft.notes}
          onChange={(e) => patchProcDraft({ notes: e.target.value })}
          className={TEXTAREA} />
      </label>

      <div className={MODAL_FOOTER}>
        <button type="button" onClick={closeProc}
          className="min-h-[38px] px-4 py-1.5 rounded-xl border border-[var(--workspace-border)] text-xs font-medium">
          Cancel
        </button>
        <button type="submit" disabled={procSubmitLock.isSubmitting}
          className="min-h-[38px] px-5 py-1.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold disabled:opacity-60 inline-flex items-center gap-1.5">
          <Check className="w-4 h-4" aria-hidden="true" />
          {procSubmitLock.isSubmitting ? 'Saving...' : 'Save Processing Log'}
        </button>
      </div>
    </form>
  </DialogShell>
  );
}
