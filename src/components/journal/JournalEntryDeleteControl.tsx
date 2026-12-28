/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The delete button and ConfirmDeletePrompt for a Journal entry.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Delete and confirm control moved verbatim from `JournalScreen.tsx`.
 */
import { Trash2 } from 'lucide-react';
import type { Dispatch, SetStateAction } from 'react';
import type { useAsyncKeyedLock } from '@utils/useAsyncSubmitLock';
import type { JournalEntry } from '../../domain/models';
import { ConfirmDeletePrompt } from '../ConfirmDeletePrompt';

interface JournalEntryDeleteControlProps {
  entry: JournalEntry;
  confirmDeleteId: string | null;
  setConfirmDeleteId: Dispatch<SetStateAction<string | null>>;
  entryActionLock: ReturnType<typeof useAsyncKeyedLock>;
  onDeleteJournalEntry: (id: string) => Promise<void> | void;
}

export function JournalEntryDeleteControl({
  entry,
  confirmDeleteId,
  setConfirmDeleteId,
  entryActionLock,
  onDeleteJournalEntry,
}: JournalEntryDeleteControlProps) {
  return (
    <>
      {confirmDeleteId === entry.id ? (
        <ConfirmDeletePrompt
          message={`Delete the journal entry “${entry.title}”? Only this entry is removed. This cannot be undone.`}
          busy={entryActionLock.isKeyLocked(`del:${entry.id}`)}
          onConfirm={() =>
            void entryActionLock.runKeyLocked(
              `del:${entry.id}`,
              async () => {
                await onDeleteJournalEntry(entry.id);
                setConfirmDeleteId(null);
              }
            )
          }
          onCancel={() => setConfirmDeleteId(null)}
        />
      ) : (
        <button
          type="button"
          onClick={() => setConfirmDeleteId(entry.id)}
          aria-label={`Delete ${entry.title}`}
          className="min-h-[32px] min-w-[32px] rounded-lg border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] text-[var(--workspace-terracotta)] flex items-center justify-center"
        >
          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      )}
    </>
  );
}
