/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Journal editor Cancel and Save/Create action buttons.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Footer actions moved verbatim from `JournalScreen.tsx`.
 */
import type { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import type { JournalEditorState } from './editorState';

interface JournalEditorActionsProps {
  editor: JournalEditorState;
  closeEditor: () => void;
  submitLock: ReturnType<typeof useAsyncSubmitLock>;
}

export function JournalEditorActions({
  editor,
  closeEditor,
  submitLock,
}: JournalEditorActionsProps) {
  return (
    <div className="flex justify-end gap-2 pt-1">
      <button
        type="button"
        onClick={closeEditor}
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
          : editor.id
          ? 'Save Journal Entry'
          : 'Create Journal Entry'}
      </button>
    </div>
  );
}
