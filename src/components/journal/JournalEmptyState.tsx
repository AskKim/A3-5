/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Personal Journal empty or no-match panel with its create or reset button.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Empty state section moved verbatim from `JournalScreen.tsx`.
 */
import { BookOpen, Plus } from 'lucide-react';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import type { JournalEntry } from '../../domain/models';
import { SampleDataModuleNote } from '../SampleDataModuleNote';

interface JournalEmptyStateProps {
  journalEntries: JournalEntry[];
  speciesProfile: ActiveSpeciesData['speciesProfile'];
  handleOpenCreate: () => void;
  resetAllFilters: () => void;
}

export function JournalEmptyState({
  journalEntries,
  speciesProfile,
  handleOpenCreate,
  resetAllFilters,
}: JournalEmptyStateProps) {
  return (
    <section className="bg-[var(--workspace-surface)] border border-dashed border-[var(--workspace-border)] rounded-2xl p-8 text-center space-y-3">
      <BookOpen className="w-7 h-7 text-[var(--workspace-muted)] mx-auto" aria-hidden="true" />
      <p className="text-sm text-[var(--workspace-muted)]">
        {journalEntries.length === 0
          ? `No ${speciesProfile.name.toLowerCase()} personal journal entries yet. Start a date-organized log of herd observations, show reflections, or breeding notes.`
          : 'No journal entries matched your search or filter criteria.'}
      </p>
      {journalEntries.length === 0 ? <SampleDataModuleNote /> : null}
      {journalEntries.length === 0 ? (
        <button
          type="button"
          onClick={handleOpenCreate}
          className="min-h-[38px] px-4 py-1.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          Write First Journal Entry
        </button>
      ) : (
        <button
          type="button"
          onClick={resetAllFilters}
          className="min-h-[36px] px-3 py-1 rounded-xl border border-[var(--workspace-border)] text-xs font-medium hover:bg-[var(--workspace-subtle)]"
        >
          Reset All Filters
        </button>
      )}
    </section>
  );
}
