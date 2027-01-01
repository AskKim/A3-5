/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The care journal heading, action buttons and weight trend.
 * PART 2 — FOR AI / DEVELOPERS: Header markup split from `HerdCareJournalContent.tsx`.
 */
import type { Dispatch, RefObject, SetStateAction } from 'react';
import { HeartPulse, Plus, TrendingUp } from 'lucide-react';
import { isAppRouteEnabled } from '@app/ModuleHider';
import { WeightTrendSvg } from './WeightTrendSvg';
import { CLASSES, type HerdCareJournalProps } from './herdCareJournalShared';

export function HerdCareJournalHeader(
  journal: HerdCareJournalProps,
  journalHeading: string,
  journalEntryLabel: string,
  logToggleRef: RefObject<HTMLButtonElement | null>,
  setWeightRefusal: Dispatch<SetStateAction<boolean>>,
  setDateRefusal: Dispatch<SetStateAction<string | null>>
) {
  const {
    activeAnimal,
    weightPoints,
    effectiveWeightUnit,
    showLogForm,
    editingCareLogId,
    setShowLogForm,
    resetLogFields,
    onOpenHealthReference,
    onCompareGrowthForAnimals,
  } = journal;

  return (
    <>
      <div className={`care-journal-head ${CLASSES.u} justify-between gap-3`}>
        <div>
          <h3 className="text-sm font-semibold">
            {journalHeading} (
            {journalEntryLabel})
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isAppRouteEnabled('healthReference') && onOpenHealthReference && (
            <button
              type="button"
              onClick={() => onOpenHealthReference('all')}
              className={CLASSES.b}
            >
              <HeartPulse className={CLASSES.i} aria-hidden="true" />
              Health Wikis &amp; Vet PDFs
            </button>
          )}
          {isAppRouteEnabled('growth') && onCompareGrowthForAnimals && (
            <button
              type="button"
              onClick={() => onCompareGrowthForAnimals([activeAnimal.id])}
              className={CLASSES.b}
            >
              <TrendingUp className={CLASSES.i} aria-hidden="true" />
              Growth Chart
            </button>
          )}
          <button
            ref={logToggleRef}
            type="button"
            aria-expanded={showLogForm}
            onClick={() => {
              setWeightRefusal(false);
              setDateRefusal(null);
              if (showLogForm || editingCareLogId) resetLogFields();
              setShowLogForm((v) => !v);
            }}
            className={CLASSES.b}
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            Log weight or care
          </button>
        </div>
      </div>

      {isAppRouteEnabled('growth') && weightPoints.length >= 2 && (
        <WeightTrendSvg points={weightPoints} unit={effectiveWeightUnit} />
      )}
    </>
  );
}
