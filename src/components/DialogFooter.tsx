/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Cancel and Save button row at the bottom of a dialog, shared so every
 * form keeps the same buttons, labels and spacing.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `DialogFooter` renders the `Cancel` button and the form's submit button inside one row. Call
 * sites pass the wrapper classes and size they already used, so the rendered element tree and
 * class names stay exactly as they were before the extraction. `size` picks the 38px/px-4 pair
 * used by the CRM forms or the 42px/px-5 pair used by the judge modals.
 */

export type DialogFooterSize = 'sm' | 'md';

export interface DialogFooterProps {
  /** Closes the dialog; wired to the Cancel button's click. */
  onCancel: () => void;
  /** The submit button's label while idle. */
  submitLabel: string;
  /** The submit button's label while the submit lock is held. */
  busyLabel: string;
  /** True while a submit is in flight; disables the submit button. */
  isSubmitting?: boolean;
  /** Cancel button text; defaults to "Cancel". */
  cancelLabel?: string;
  /** Classes for the footer row itself. */
  className?: string;
  /** `sm` = min-h 38px / px-4 submit; `md` = min-h 42px / px-5 submit. */
  size?: DialogFooterSize;
}

export function DialogFooter({
  onCancel,
  submitLabel,
  busyLabel,
  isSubmitting = false,
  cancelLabel = 'Cancel',
  className = 'flex justify-end gap-2',
  size = 'sm',
}: DialogFooterProps) {
  const heightClass = size === 'sm' ? 'min-h-[38px]' : 'min-h-[42px]';
  const submitWidthClass = size === 'sm' ? 'px-4' : 'px-5';
  return (
    <div className={className}>
      <button
        type="button"
        onClick={onCancel}
        className={`${heightClass} px-4 py-2 rounded-xl border border-[var(--workspace-border)] text-xs font-medium`}
      >
        {cancelLabel}
      </button>
      <button
        type="submit"
        disabled={isSubmitting}
        className={`${heightClass} ${submitWidthClass} py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold disabled:opacity-60`}
      >
        {isSubmitting ? busyLabel : submitLabel}
      </button>
    </div>
  );
}
