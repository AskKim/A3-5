/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Cancel and submit buttons at the bottom of a dialog form.
 * PART 2 — FOR AI / DEVELOPERS: One shared footer for the CRM dialogs and judge modals. It keeps
 * the original button order, classes, `type`, disabled state and visible words at every site.
 */

interface ModalFooterActionsProps {
  onCancel: () => void;
  isSubmitting: boolean;
  submitLabel: string;
  busyLabel?: string;
  variant?: 'client' | 'judge';
  topPadding?: boolean;
}

const WRAPPER_CLASS = {
  client: 'flex justify-end gap-2',
  judge: 'flex items-center justify-end gap-2 pt-2 border-t border-[var(--workspace-border)]',
} as const;

const CANCEL_CLASS = {
  client: 'min-h-[38px] px-4 py-2 rounded-xl border border-[var(--workspace-border)] text-xs font-medium',
  judge: 'min-h-[42px] px-4 py-2 rounded-xl border border-[var(--workspace-border)] text-xs font-medium',
} as const;

const SUBMIT_CLASS = {
  client: 'min-h-[38px] px-4 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold disabled:opacity-60',
  judge: 'min-h-[42px] px-5 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold disabled:opacity-60',
} as const;

export function ModalFooterActions({
  onCancel,
  isSubmitting,
  submitLabel,
  busyLabel = 'Saving...',
  variant = 'client',
  topPadding = false,
}: ModalFooterActionsProps) {
  const wrapperClass = `${WRAPPER_CLASS[variant]}${topPadding ? ' pt-2' : ''}`;
  return (
    <div className={wrapperClass}>
      <button type="button" onClick={onCancel} className={CANCEL_CLASS[variant]}>
        Cancel
      </button>
      <button type="submit" disabled={isSubmitting} className={SUBMIT_CLASS[variant]}>
        {isSubmitting ? busyLabel : submitLabel}
      </button>
    </div>
  );
}
