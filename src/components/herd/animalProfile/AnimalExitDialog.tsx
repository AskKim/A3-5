/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: One calm dialog to record an exit — Sold, Deceased, Culled or Rehomed.
 * It shows what will change before the keeper confirms, never deletes the record, and keeps the
 * optional sale price and loss note in the animal's exit note.
 * PART 2 — FOR AI / DEVELOPERS: Section of `src/components/herd/AnimalProfileView.tsx` (WO-78).
 * Escape, focus trap and focus return come from `useAccessibleDialog`; every control reaches 44px.
 */
import { useState, type FormEvent } from 'react';
import { Archive, X } from 'lucide-react';
import { useAccessibleDialog } from '@utils/useAccessibleDialog';
import { DialogShell } from '../../DialogShell';
import type { Animal } from '../../../domain/models';
import {
  ANIMAL_EXIT_REASONS,
  buildAnimalExitPatch,
  type AnimalExitPatch,
  type AnimalExitReason,
} from '../../../domain/animalExit';

interface AnimalExitDialogProps {
  animal: Animal;
  onClose: () => void;
  onRecordExit: (
    patch: AnimalExitPatch,
    reason: AnimalExitReason,
    exitDateIso: string
  ) => Promise<string | null>;
}

const FIELD_CLASS =
  'min-h-11 w-full rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] px-3 text-sm';

export function AnimalExitDialog({ animal, onClose, onRecordExit }: AnimalExitDialogProps) {
  const dialogRef = useAccessibleDialog({ isOpen: true, onClose });
  const [reason, setReason] = useState<AnimalExitReason>('Sold');
  const [exitDateIso, setExitDateIso] = useState('');
  const [clearCage, setClearCage] = useState(true);
  const [priceText, setPriceText] = useState('');
  const [note, setNote] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [busy, setBusy] = useState(false);

  let preview: AnimalExitPatch | null = null;
  if (exitDateIso) {
    try {
      preview = buildAnimalExitPatch({
        animal,
        reason,
        exitDateIso,
        clearCage,
        priceText,
        note,
        nowIso: 'preview',
      });
    } catch {
      // Preview only: submit validates the same date and shows the error beside the field.
      preview = null;
    }
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaveError('');
    let patch: AnimalExitPatch;
    try {
      patch = buildAnimalExitPatch({
        animal,
        reason,
        exitDateIso,
        clearCage,
        priceText,
        note,
      });
    } catch (error) {
      // Form validation: the refusal shows beside the date field, so it is not swallowed.
      setFieldError(
        error instanceof Error ? error.message : 'Enter a real exit date (YYYY-MM-DD).'
      );
      return;
    }
    setFieldError('');
    setBusy(true);
    try {
      const error = await onRecordExit(patch, reason, exitDateIso);
      if (error) {
        setSaveError(error);
        return;
      }
      onClose();
    } finally {
      setBusy(false);
    }
  };

  const clearCageVisible = clearCage && Boolean((animal.cageLocation ?? '').trim());
  const priceLine = priceText.trim();
  const noteLine = note.trim();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-4">
      <DialogShell
        dialogRef={dialogRef}
        ariaLabelledBy="animal-exit-title"
        onBackdropDismiss={onClose}
        className="flex max-h-[92dvh] w-full max-w-lg flex-col overflow-y-auto rounded-2xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-4 sm:p-5 text-[var(--workspace-ink)] shadow-xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id="animal-exit-title" className="text-base font-semibold">
              Record Exit — {animal.name || 'this animal'}
            </h2>
            <p className="mt-1 text-xs text-[var(--workspace-muted)]">
              This archives the record and keeps its pedigree links. Nothing is deleted.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close record exit dialog"
            className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form className="mt-4 space-y-3" noValidate onSubmit={(e) => void handleSubmit(e)}>
          <div>
            <label htmlFor="animal-exit-reason" className="mb-1 block text-xs font-medium">
              Exit reason
            </label>
            <select
              id="animal-exit-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value as AnimalExitReason)}
              className={FIELD_CLASS}
            >
              {ANIMAL_EXIT_REASONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="animal-exit-date" className="mb-1 block text-xs font-medium">
              Exit date (YYYY-MM-DD)
            </label>
            <input
              id="animal-exit-date"
              type="date"
              value={exitDateIso}
              onChange={(e) => {
                setExitDateIso(e.target.value);
                setFieldError('');
              }}
              aria-invalid={fieldError ? true : undefined}
              aria-describedby={fieldError ? 'animal-exit-date-error' : undefined}
              className={FIELD_CLASS}
            />
            {fieldError && (
              <p
                id="animal-exit-date-error"
                role="alert"
                className="mt-1 text-xs text-[var(--workspace-danger)]"
              >
                {fieldError}
              </p>
            )}
          </div>

          <label
            htmlFor="animal-exit-clear-cage"
            className="flex min-h-11 items-center gap-2 text-sm cursor-pointer"
          >
            <input
              id="animal-exit-clear-cage"
              type="checkbox"
              checked={clearCage}
              onChange={(e) => setClearCage(e.target.checked)}
              className="accent-[var(--workspace-sage)]"
            />
            <span>Clear cage/pen assignment</span>
          </label>

          <div>
            <label htmlFor="animal-exit-price" className="mb-1 block text-xs font-medium">
              Sale price note (optional)
            </label>
            <input
              id="animal-exit-price"
              type="text"
              value={priceText}
              onChange={(e) => setPriceText(e.target.value)}
              maxLength={120}
              placeholder="For example: $250 to a 4-H family"
              className={FIELD_CLASS}
            />
          </div>

          <div>
            <label htmlFor="animal-exit-note" className="mb-1 block text-xs font-medium">
              Cause of loss or other note (optional)
            </label>
            <textarea
              id="animal-exit-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={400}
              rows={2}
              className={`${FIELD_CLASS} py-2`}
            />
          </div>

          <div className="rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-3 text-xs space-y-1">
            <p className="font-semibold">What will change</p>
            {preview ? (
              <>
                <p>
                  {animal.name || 'This animal'} is recorded as {reason} on {exitDateIso} and
                  archived. Its record and pedigree links stay.
                </p>
                {clearCageVisible && (
                  <p>Cage/pen assignment &ldquo;{animal.cageLocation}&rdquo; will be cleared.</p>
                )}
                {(priceLine || noteLine) && (
                  <p>
                    One timestamped exit note line will be added
                    {priceLine ? ` with price note: ${priceLine}` : ''}
                    {priceLine && noteLine ? ' and' : ''}
                    {noteLine ? ` note: ${noteLine}` : ''}.
                  </p>
                )}
              </>
            ) : (
              <p className="text-[var(--workspace-muted)]">
                Enter a real exit date (YYYY-MM-DD) to see what will change.
              </p>
            )}
          </div>

          {saveError && (
            <p role="alert" className="text-xs text-[var(--workspace-danger)]">
              {saveError}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              autoFocus
              className="min-h-11 px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-medium hover:bg-[var(--workspace-subtle)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="min-h-11 px-4 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <Archive className="h-3.5 w-3.5" aria-hidden="true" />
              {busy ? 'Recording…' : 'Record Exit'}
            </button>
          </div>
        </form>
      </DialogShell>
    </div>
  );
}
