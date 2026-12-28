/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Bench walkthrough queue: the tappable list of animals with cage, name, ID, sex, weight and session status.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Bench walkthrough queue list (`src/components/bench/BenchQueueList.tsx`).
 *
 * Markup moved verbatim from `src/components/BenchScreen.tsx`; state stays in the host.
 */

import type { RefObject } from 'react';
import { Check } from 'lucide-react';
import { buildBenchQueue } from '../../domain/bench';
import { formatSexForSpecies, formatWeight, type WeightUnit } from '../../domain/models';
import { hasVeryLongWord } from '../../utils/browserUiHelpers';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import { CLASSES } from './benchClasses';
import { ICON_PROPS, BUTTON_PROPS } from './benchHelpers';




type BenchQueueListArgs = readonly [
  ReturnType<typeof buildBenchQueue>,
  RefObject<HTMLElement | null>,
  boolean,
  ReturnType<typeof buildBenchQueue>[number]['animal'] | null,
  Record<string, string[]>,
  (nextIdx: number) => void,
  ActiveSpeciesData['speciesProfile'],
  WeightUnit,
];


export function renderBenchQueueList([
  queue,
  queueSectionRef,
  hasCagesInUse,
  activeAnimal,
  loggedSessionMap,
  handleSelectIndex,
  speciesProfile,
  weightUnit,
]: BenchQueueListArgs) {
  return (
    <section
      ref={queueSectionRef}
      className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 sm:p-5 space-y-3"
    >
      <div className={CLASSES.w}>
        <h2 className="font-display text-base font-semibold">
          {hasCagesInUse ? 'Cage Walkthrough Queue' : 'Animal Walkthrough Queue'} ({queue.length})
        </h2>
        <span className={CLASSES.n}>
          Tap a rabbit to jump to its entry above · Tap Open Profile to view saved logs
        </span>
      </div>

      <div className="divide-y divide-[var(--workspace-border)] border border-[var(--workspace-border)] rounded-xl overflow-hidden bg-[var(--workspace-canvas)] space-y-2 p-1.5">
        {queue.map((row, idx) => {
          const isSelected = activeAnimal?.id === row.animal.id;
          const sessionSummaries = loggedSessionMap[row.animal.id];
          const isLogged = Boolean(sessionSummaries && sessionSummaries.length > 0);
          return (
            <button
              key={row.animal.id}
              {...BUTTON_PROPS}
              onClick={() => handleSelectIndex(idx)}
              aria-current={isSelected ? 'true' : undefined}
              className={`w-full min-h-[56px] text-left px-3.5 py-3 flex flex-wrap items-center justify-between gap-2 transition-colors ${
                isSelected
                  ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] ring-2 ring-inset ring-[var(--workspace-on-sage)]/70'
                  : 'hover:bg-[var(--workspace-subtle)]'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className={`w-6 h-6 rounded-lg text-[11px] font-mono font-bold inline-flex items-center justify-center shrink-0 ${
                    isSelected
                      ? 'bg-[var(--workspace-on-sage)] text-[var(--workspace-sage)]'
                      : isLogged
                        ? CLASSES.h
                        : 'bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-[var(--workspace-muted)]'
                  }`}
                >
                  {isLogged ? <Check className="w-3.5 h-3.5" {...ICON_PROPS} /> : idx + 1}
                </span>

                <div className="min-w-0">
                  <div className={CLASSES.u}>
                    {(row.hasAssignedCage || hasCagesInUse) && (
                      <span
                        className={`font-mono text-xs font-bold ${
                          isSelected
                            ? 'text-[var(--workspace-on-sage)]'
                            : 'text-[var(--workspace-sage)]'
                        }`}
                      >
                        {row.hasAssignedCage ? row.cageLabel.trim() : 'Unassigned'}
                      </span>
                    )}
                    <span
                      title={row.animal.name}
                      className={`text-xs font-semibold ${hasVeryLongWord(row.animal.name) ? 'min-w-0 max-w-full break-words' : 'truncate'}`}
                    >
                      {row.animal.name}
                    </span>
                    {row.animal.tattoo && (
                      <span
                        title={row.animal.tattoo}
                        className={`text-[11px] font-mono min-w-0 max-w-full break-words ${
                          isSelected
                            ? CLASSES.v
                            : CLASSES.x
                        }`}
                      >
                        ({row.animal.tattoo})
                      </span>
                    )}
                  </div>
                  <div
                    className={`text-[11px] ${
                      isSelected
                        ? CLASSES.v
                        : CLASSES.x
                    }`}
                  >
                    {hasCagesInUse ? `${row.sectionLabel} · ` : ''}
                    {formatSexForSpecies(row.animal.sex, speciesProfile)} ·{' '}
                    {formatWeight(row.animal.weightGrams, weightUnit)}
                    {row.latestBcs > 0 ? ` · BCS ${row.latestBcs}/${row.latestBcsScale}` : ''}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 text-[11px]">
                {isSelected && (
                  <span className="px-2 py-0.5 rounded-md bg-[var(--workspace-on-sage)] text-[var(--workspace-sage)] font-semibold">
                    Selected
                  </span>
                )}
                {isLogged ? (
                  <span
                    className={`px-2 py-0.5 rounded-md font-semibold ${
                      isSelected
                        ? 'bg-[var(--workspace-on-sage)]/15 text-[var(--workspace-on-sage)] border border-[var(--workspace-on-sage)]/40'
                        : 'bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)]/40 text-[var(--workspace-sage)]'
                    }`}
                  >
                    {sessionSummaries.join(' · ')}
                  </span>
                ) : (
                  <span
                    className={
                      isSelected
                        ? CLASSES.v
                        : CLASSES.x
                    }
                  >
                    Pending
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
