/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: One Journal timeline card with its rating, pin, edit, delete, body, tags and linked animals.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Entry card section moved verbatim from `JournalScreen.tsx`.
 */
import { Edit3, Pin, Star } from 'lucide-react';
import type { Dispatch, SetStateAction } from 'react';
import type { useAsyncKeyedLock } from '@utils/useAsyncSubmitLock';
import { getJournalCategoryMeta } from '@askkim/pedigree-journal/journal';
import type { JournalEntry } from '../../domain/models';
import { toggleMemoChecklistLine } from '../../domain/speciesMemo';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import { JournalEntryDeleteControl } from './JournalEntryDeleteControl';
import { JournalEntryPhotoControl } from './JournalEntryPhotoControl';
import { JournalRichTextBody } from './JournalRichTextBody';

interface JournalEntryCardProps {
  entry: JournalEntry;
  herdById: ActiveSpeciesData['herdById'];
  handleQuickUpdateEntry: (
    entry: JournalEntry,
    patch: Partial<JournalEntry>
  ) => Promise<void>;
  handleOpenEdit: (entry: JournalEntry) => void;
  confirmDeleteId: string | null;
  setConfirmDeleteId: Dispatch<SetStateAction<string | null>>;
  entryActionLock: ReturnType<typeof useAsyncKeyedLock>;
  onDeleteJournalEntry: (id: string) => Promise<void> | void;
  setQuery: Dispatch<SetStateAction<string>>;
  onOpenAnimal: (animalId: string) => void;
}

export function JournalEntryCard({
  entry,
  herdById,
  handleQuickUpdateEntry,
  handleOpenEdit,
  confirmDeleteId,
  setConfirmDeleteId,
  entryActionLock,
  onDeleteJournalEntry,
  setQuery,
  onOpenAnimal,
}: JournalEntryCardProps) {
  const catMeta = getJournalCategoryMeta(entry.colorCategory);
  // Keep a link to an animal that left the herd visible as Unknown Animal
  // instead of dropping it without a note.
  const linkedAnimals = (entry.linkedAnimalIds ?? []).map((id) => ({
    id,
    animal: herdById.get(id),
  }));
  const busy =
    entryActionLock.isKeyLocked(entry.id) ||
    entryActionLock.isKeyLocked(`del:${entry.id}`);

  return (
    <article
      style={{ borderLeftWidth: '5px', borderLeftColor: catMeta.hexAccent }}
      className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 sm:p-5 space-y-3"
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="px-2 py-0.5 rounded-md text-[10px] font-semibold border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] inline-flex items-center gap-1"
            >
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: catMeta.hexAccent }}
                aria-hidden="true"
              />
              {catMeta.label}
            </span>
            {entry.pinned && (
              <span className="px-2 py-0.5 rounded-md bg-[var(--workspace-sage-tint)] text-[var(--workspace-sage)] text-[10px] font-semibold inline-flex items-center gap-1">
                <Pin className="w-3 h-3" aria-hidden="true" />
                Pinned
              </span>
            )}
            <div
              role="group"
              aria-label={`Star rating for ${entry.title}`}
              className="inline-flex items-center gap-0.5"
            >
              {([1, 2, 3, 4, 5] as const).map((star) => {
                const filled = entry.starRating >= star;
                return (
                  <button
                    key={star}
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void handleQuickUpdateEntry(
                        entry,
                        {
                          starRating:
                            entry.starRating === star ? 0 : star,
                        }
                      )
                    }
                    aria-label={`Set ${star} star rating`}
                    className="p-1.5 rounded hover:bg-[var(--workspace-subtle)] inline-flex items-center justify-center"
                  >
                    <Star
                      className={`w-3.5 h-3.5 ${
                        filled
                          ? 'fill-amber-500 text-amber-500'
                          : 'text-[var(--workspace-muted)]/50'
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
            </div>
          </div>

          <h3 className="font-display text-base sm:text-lg font-semibold text-[var(--workspace-ink)]">
            {entry.title}
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              void handleQuickUpdateEntry(
                entry,
                { pinned: !entry.pinned }
              )
            }
            aria-label={entry.pinned ? 'Unpin entry' : 'Pin entry'}
            className={`min-h-[32px] px-2.5 py-1 rounded-lg border text-xs inline-flex items-center gap-1 ${
              entry.pinned
                ? 'border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)] text-[var(--workspace-sage)]'
                : 'border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] text-[var(--workspace-muted)]'
            }`}
          >
            <Pin className="w-3.5 h-3.5" aria-hidden="true" />
            {entry.pinned ? 'Pinned' : 'Pin'}
          </button>

          <button
            type="button"
            onClick={() => handleOpenEdit(entry)}
            className="min-h-[32px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] text-xs inline-flex items-center gap-1"
          >
            <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
            Edit
          </button>

          <JournalEntryDeleteControl
            entry={entry}
            confirmDeleteId={confirmDeleteId}
            setConfirmDeleteId={setConfirmDeleteId}
            entryActionLock={entryActionLock}
            onDeleteJournalEntry={onDeleteJournalEntry}
          />
        </div>
      </div>

      <JournalRichTextBody
        body={entry.body}
        onToggleChecklist={(lineIdx) => {
          const nextBody = toggleMemoChecklistLine(entry.body, lineIdx);
          void handleQuickUpdateEntry(
            entry,
            { body: nextBody }
          );
        }}
      />

      <JournalEntryPhotoControl entryId={entry.id} entryTitle={entry.title} />

      {(entry.tags.length > 0 || linkedAnimals.length > 0) && (
        <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-[var(--workspace-border)]/70">
          {entry.tags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => setQuery(tag)}
              className="px-2 py-0.5 rounded-md bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-[11px] font-mono text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]"
            >
              #{tag}
            </button>
          ))}
          {linkedAnimals.map(({ id, animal: a }) =>
            a ? (
              <button
                key={id}
                type="button"
                onClick={() => onOpenAnimal(a.id)}
                className="px-2 py-0.5 rounded-md bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)]/40 text-[11px] font-medium text-[var(--workspace-sage)] hover:underline"
              >
                {a.name}
                {a.tattoo ? ` (${a.tattoo})` : ''}
              </button>
            ) : (
              <span
                key={id}
                title="This animal is no longer in the herd"
                className="px-2 py-0.5 rounded-md bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-[11px] font-medium text-[var(--workspace-muted)]"
              >
                Unknown Animal
              </span>
            )
          )}
        </div>
      )}
    </article>
  );
}
