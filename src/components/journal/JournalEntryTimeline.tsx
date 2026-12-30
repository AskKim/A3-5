/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The month-and-date grouped Journal entry list.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Timeline list section moved verbatim from `JournalScreen.tsx`.
 */
import { Calendar } from 'lucide-react';
import type { Dispatch, SetStateAction } from 'react';
import type { useAsyncKeyedLock } from '@utils/useAsyncSubmitLock';
import type { groupJournalEntriesByMonthAndDate } from '@askkim/pedigree-journal/journal';
import type { JournalEntry } from '../../domain/models';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import { JournalEntryCard } from './JournalEntryCard';

interface JournalEntryTimelineProps {
  monthGroups: ReturnType<typeof groupJournalEntriesByMonthAndDate>;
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

export function JournalEntryTimeline({
  monthGroups,
  herdById,
  handleQuickUpdateEntry,
  handleOpenEdit,
  confirmDeleteId,
  setConfirmDeleteId,
  entryActionLock,
  onDeleteJournalEntry,
  setQuery,
  onOpenAnimal,
}: JournalEntryTimelineProps) {
  return (
    <div className="space-y-6">
      {monthGroups.map((month) => (
        <section key={month.monthKey} className="space-y-3">
          <div className="flex items-center justify-between border-b border-[var(--workspace-border)] pb-1.5">
            <h2 className="font-display text-lg font-semibold text-[var(--workspace-ink)]">
              {month.monthLabel}
            </h2>
            <span className="text-xs font-mono text-[var(--workspace-muted)]">
              {month.entryCount} entr{month.entryCount === 1 ? 'y' : 'ies'}
            </span>
          </div>

          <div className="space-y-4">
            {month.dates.map((dateGroup) => (
              <div key={dateGroup.dateIso} className="space-y-2.5">
                <div className="text-xs font-semibold uppercase tracking-wide text-[var(--workspace-muted)] flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{dateGroup.dateLabel}</span>
                </div>

                <div className="space-y-3">
                  {dateGroup.entries.map((entry) => (
                    <JournalEntryCard
                      key={entry.id}
                      entry={entry}
                      herdById={herdById}
                      handleQuickUpdateEntry={handleQuickUpdateEntry}
                      handleOpenEdit={handleOpenEdit}
                      confirmDeleteId={confirmDeleteId}
                      setConfirmDeleteId={setConfirmDeleteId}
                      entryActionLock={entryActionLock}
                      onDeleteJournalEntry={onDeleteJournalEntry}
                      setQuery={setQuery}
                      onOpenAnimal={onOpenAnimal}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
