/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Bench empty state: a clear message when no animal matches the current filters, with Add and reset actions.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Bench empty queue panel (`src/components/bench/BenchEmptyQueue.tsx`).
 *
 * Markup moved verbatim from `src/components/BenchScreen.tsx`; state stays in the host.
 */

import type { Dispatch, SetStateAction } from 'react';
import { Plus } from 'lucide-react';
import { BENCH_SECTION_ALL, type BenchStatusFilter } from '../../domain/bench';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import type { AnimalSaveDraft } from '../../domain/animalConflicts';
import { CLASSES } from './benchClasses';
import { ICON_PROPS, BUTTON_PROPS } from './benchHelpers';




type BenchEmptyQueueArgs = readonly [
  ActiveSpeciesData['speciesProfile'],
  boolean,
  boolean,
  ((draft: AnimalSaveDraft) => Promise<string | null>) | undefined,
  Dispatch<SetStateAction<boolean>>,
  Dispatch<SetStateAction<string>>,
  Dispatch<SetStateAction<BenchStatusFilter>>,
  Dispatch<SetStateAction<string>>,
  Dispatch<SetStateAction<string>>,
];


export function renderBenchEmptyQueue([
  speciesProfile,
  benchFiltersActive,
  cagesEnabled,
  onQuickAddAnimal,
  setQuickAddOpen,
  setSectionFilter,
  setStatusFilter,
  setSearchQuery,
  setBreedFilter,
]: BenchEmptyQueueArgs) {
  return (
    <section className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-8 text-center space-y-3">
      <h2 className="font-display text-lg font-semibold">
        {benchFiltersActive
          ? `No ${speciesProfile.name} Animals Match This Clipboard Filter`
          : `No ${speciesProfile.name.toLowerCase()} records are ready for Clipboard yet`}
      </h2>
      <p className="text-xs text-[var(--workspace-muted)] max-w-md mx-auto">
        {benchFiltersActive
          ? cagesEnabled
            ? 'Try switching back to All Rows & Cages, clearing your search filter, or picking All breeds.'
            : 'Try switching back to All animals, clearing your search filter, or picking All breeds.'
          : `Use Add ${speciesProfile.name} to add your first ${speciesProfile.name.toLowerCase()}.`}
      </p>
      <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
        {!benchFiltersActive && onQuickAddAnimal && (
          <button
            {...BUTTON_PROPS}
            onClick={() => setQuickAddOpen(true)}
            className={CLASSES.c}
          >
            <Plus className="w-4 h-4" {...ICON_PROPS} />
            <span>Add {speciesProfile.name}</span>
          </button>
        )}
        {benchFiltersActive && (
          <button
            {...BUTTON_PROPS}
            onClick={() => {
              setSectionFilter(BENCH_SECTION_ALL);
              setStatusFilter('housing');
              setSearchQuery('');
              setBreedFilter('');
            }}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold"
          >
            Reset Clipboard Filters
          </button>
        )}
      </div>
    </section>
  );
}
