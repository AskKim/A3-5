/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: One small confirm row for a delete. It names the record, says what else goes
 * and whether it can be undone, then waits for "Yes, delete". "Keep" backs out with nothing lost.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Shared by the list screens that used to show a bare `Confirm` / `Cancel` pair: Journal, Mileage,
 * Economics ledger, processing and projects, Feed ledger batches and allocations, the Judge notebook,
 * Archived Herds and the backup Vault. Each caller keeps its own delete lock and passes the write in
 * `onConfirm`; this component only carries the sentence and the two buttons, so one wording rule holds
 * on every screen. The message must name the record and what else disappears with it, and must say
 * "This cannot be undone" unless the caller writes a safety backup first.
 */

export interface ConfirmDeletePromptProps {
  /** Sentence naming the record, what else goes with it, and whether it can be undone. */
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
  busy?: boolean;
  confirmLabel?: string;
  cancelLabel?: string;
}

export function ConfirmDeletePrompt({
  message,
  onConfirm,
  onCancel,
  busy = false,
  confirmLabel = 'Yes, delete',
  cancelLabel = 'Keep',
}: ConfirmDeletePromptProps) {
  return (
    <div className="basis-full flex flex-wrap items-center gap-2 rounded-lg border border-[var(--workspace-danger)]/60 bg-[var(--workspace-terracotta-tint)]/40 p-2">
      <span
        role="alert"
        className="flex-1 min-w-[180px] text-[11px] font-medium text-[var(--workspace-danger)]"
      >
        {message}
      </span>
      <button
        type="button"
        disabled={busy}
        onClick={onConfirm}
        className="min-h-[32px] px-2.5 py-1 rounded-lg bg-[var(--workspace-danger)] text-[var(--workspace-on-danger)] text-[11px] font-semibold disabled:opacity-60"
      >
        {busy ? 'Deleting…' : confirmLabel}
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={onCancel}
        className="min-h-[32px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] text-[11px] disabled:opacity-60"
      >
        {cancelLabel}
      </button>
    </div>
  );
}
