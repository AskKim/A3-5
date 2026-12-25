/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Warns that an ear number already belongs to another animal at this species'
 * uniqueness level, and lets the keeper fix the number, change the rule, or save anyway.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The collision dialog the animal editor opens instead of saving silently. It never blocks: `Edit`
 * returns to the field, `Open <species> settings` leaves the rule to the species screen, and
 * `Add anyway` saves as typed with the fix-later marker set. The level is shown in plain words from
 * `EAR_NUMBER_UNIQUENESS_EXAMPLES`, so the keeper sees why this pair clashed.
 */

import { AlertTriangle, X } from 'lucide-react';
import { useId } from 'react';
import type { Animal, EarNumberUniquenessLevel } from '../../domain/models';
import { EAR_NUMBER_UNIQUENESS_EXAMPLES } from '../../domain/models';
import { useAccessibleDialog } from '@utils/useAccessibleDialog';
import { DialogScrollBody, DialogShell } from '../DialogShell';
import { MUTED_TEXT_XS_CLASS } from './animalEditorClasses';

interface EarNumberCollisionDialogProps {
  tattoo: string;
  level: EarNumberUniquenessLevel;
  collisions: Animal[];
  idLabel: string;
  speciesName: string;
  onEdit: () => void;
  onOpenSpeciesSettings?: () => void;
  onAddAnyway: () => void;
  onClose: () => void;
}

const MAX_LISTED_COLLISIONS = 5;

function describeAnimal(animal: Animal): string {
  return [animal.name, animal.breed, animal.variety, animal.sex]
    .map((part) => (part || '').trim())
    .filter(Boolean)
    .join(' · ');
}

export function EarNumberCollisionDialog({
  tattoo,
  level,
  collisions,
  idLabel,
  speciesName,
  onEdit,
  onOpenSpeciesSettings,
  onAddAnyway,
  onClose,
}: EarNumberCollisionDialogProps) {
  const headingId = useId();
  const dialogRef = useAccessibleDialog({
    isOpen: true,
    onClose,
  });
  const listed = collisions.slice(0, MAX_LISTED_COLLISIONS);
  const hiddenCount = collisions.length - listed.length;

  return (
    <DialogShell
      dialogRef={dialogRef}
      ariaLabelledBy={headingId}
      className="fixed inset-0 kb-overlay z-(--z-modal) bg-black/55 backdrop-blur-xs flex items-center justify-center p-3"
    >
      <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl w-full max-w-md kb-sheet-90vh flex flex-col overflow-hidden">
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-[var(--workspace-border)]">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 shrink-0 text-amber-500" aria-hidden="true" />
            <div>
              <h2 id={headingId} className="font-display text-lg font-semibold">
                {idLabel} already used
              </h2>
              <p className={MUTED_TEXT_XS_CLASS}>
                {idLabel} “{tattoo.trim()}” in {speciesName}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="min-h-[40px] min-w-[40px] rounded-lg hover:bg-[var(--workspace-subtle)] flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <DialogScrollBody
          // The list is read-only, so the scroll region itself takes focus for keyboard scrolling.
          tabIndex={0}
          ariaLabel={`${idLabel} collisions`}
          className="px-5 py-4"
          contentClassName="space-y-3"
        >
          <p className="text-sm text-[var(--workspace-muted)]">
            {EAR_NUMBER_UNIQUENESS_EXAMPLES[level]}
          </p>
          <ul className="space-y-1 text-sm">
            {listed.map((animal) => (
              <li key={animal.id} className="break-words">
                {describeAnimal(animal)}
              </li>
            ))}
          </ul>
          {hiddenCount > 0 && (
            <p className={MUTED_TEXT_XS_CLASS}>+{hiddenCount} more</p>
          )}
        </DialogScrollBody>

        <div className="px-5 py-4 border-t border-[var(--workspace-border)] grid gap-2 sm:grid-cols-2">
          <button
            type="button"
            onClick={onEdit}
            className="min-h-[40px] rounded-lg bg-[var(--workspace-accent,#2563eb)] px-3 text-sm font-semibold text-white whitespace-nowrap"
          >
            Edit {idLabel}
          </button>
          <button
            type="button"
            onClick={onAddAnyway}
            className="min-h-[40px] rounded-lg border border-[var(--workspace-border)] px-3 text-sm font-semibold hover:bg-[var(--workspace-subtle)] whitespace-nowrap"
          >
            Add anyway
          </button>
          {onOpenSpeciesSettings && (
            <button
              type="button"
              onClick={onOpenSpeciesSettings}
              className="min-h-[40px] rounded-lg border border-[var(--workspace-border)] px-3 text-sm hover:bg-[var(--workspace-subtle)] whitespace-nowrap"
            >
              Open {speciesName} settings
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] rounded-lg border border-[var(--workspace-border)] px-3 text-sm hover:bg-[var(--workspace-subtle)] whitespace-nowrap"
          >
            Cancel
          </button>
        </div>
      </div>
    </DialogShell>
  );
}
