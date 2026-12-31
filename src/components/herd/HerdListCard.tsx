/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The herd list card — the empty state, the select-all row, the virtualised
 * animal rows with their photos and badges, and the "viewing x–y of z" footer.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Section extracted verbatim from `HerdScreen.tsx` on 2026-12-02 (IMP-559). The screen owns the
 * windowing, the ticked-id set and the row handlers; this module renders the same element tree and
 * keeps the same guards and formatting. Per-row rendering lives in `HerdListCardRow.tsx`.
 */
import React, { useEffect, useState } from 'react';
import { isAppRouteEnabled } from '../../app/ModuleHider';
import { useVirtualWindow } from '@utils/useVirtualWindow';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import type { Animal, WorkspaceSnapshot } from '../../domain/models';
import { isAnimalArchived, todayDateIso } from '../../domain/models';
import type { AnimalCarrierLineageAnalysis } from '../../domain/carrierGenetics';
import type { AnimalWithdrawalEvaluation } from '../../domain/alerts';
import type { HerdScreenStore } from '../herdScreenStoreProps';
import type { HerdStatusFilter } from './useHerdFilterState';
import { renderHerdListCardRow } from './HerdListCardRow';
import type { HerdListCardProps } from './herdListCardProps';

const SHARED_CLASS_1 = 'min-h-11 px-4 py-1.5 rounded-lg border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] text-xs font-medium';
const SHARED_CLASS_3 = 'min-w-11 min-h-11 accent-[var(--workspace-sage)]';

export function HerdListCard(props: HerdListCardProps) {
  const {
    allShownChecked,
    animals,
    carrierAnalysisById,
    checkedIdSet,
    conflictsByAnimalId,
    effectiveWeightUnit,
    filteredAnimals,
    hasActiveHerdFilters,
    herdVirtual,
    pedigreeKnown3GenById,
    photosByAnimalId,
    primaryPhotoByAnimalId,
    query,
    setQuery,
    settings,
    speciesProfile,
    statusFilter,
    onResetHerdFilters,
    store,
    toggleChecked,
    toggleSelectAllShown,
    visibleAnimals,
    visibleCoiByAnimalId,
    withdrawalByAnimalId,
    isSampleAnimal,
    setEditingAnimal,
    setShowAnimalModal,
  } = props;

  const speciesName = speciesProfile.name.toLowerCase();
  const todayIso = todayDateIso();
  const showPedigreeCompleteness =
    isAppRouteEnabled('pedigree') && settings.showShowBreederTerms !== false;
  const [announcedCount, setAnnouncedCount] = useState('');
  useEffect(() => {
    const count = filteredAnimals.length;
    const timer = window.setTimeout(() => {
      setAnnouncedCount(`${count} ${count === 1 ? 'animal' : 'animals'}`);
    }, 400);
    return () => window.clearTimeout(timer);
  }, [filteredAnimals.length]);
  const matchedFields = (a: Animal): string[] => {
    const q = query.trim().toLowerCase();
    if (!q || a.name.toLowerCase().includes(q) || a.tattoo.toLowerCase().includes(q)) return [];
    const fields: string[] = [];
    if (a.breed.toLowerCase().includes(q)) fields.push('breed');
    if (a.variety.toLowerCase().includes(q)) fields.push('variety');
    if (a.registrationNumber.toLowerCase().includes(q)) fields.push('registration');
    if (a.grandChampionNumber.toLowerCase().includes(q)) fields.push('GC number');
    if ((a.notes || '').toLowerCase().includes(q)) fields.push('notes');
    if (cagesEnabled && a.cageLocation.toLowerCase().includes(q)) fields.push('cage');
    return fields;
  };
  const cagesEnabled = isAppRouteEnabled('cages');
  const nothingArchived = statusFilter === 'Archived' && !animals.some(isAnimalArchived);

  return (
    <>
  <div className="max-sm:order-4 bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl overflow-hidden">
    <h2 id="hl" tabIndex={-1} className="sr-only">
      Herd list
    </h2>
    {filteredAnimals.length === 0 ? (
      <div className="p-8 text-center space-y-3">
        <p className="text-sm text-(--workspace-muted)">
          {nothingArchived && !query.trim()
            ? `No ${speciesName} has been archived yet. Open a ${speciesName} and press Move to Archived to keep its record here.`
            : animals.length === 0
            ? `No ${speciesName} in your herd yet. Add the first one to start.`
            : query.trim()
            ? `No ${speciesName} animals match this filter. Change the search, or clear it to see all your ${speciesName}s. This search looks at ${speciesName}s only, and Quick jump search searches every species.`
            : `No ${speciesName} animals match this filter. Change the Herd Status, sex, age or breed filter above, or press Reset Herd Filters to see all ${speciesName}s.`}
        </p>
        {animals.length > 0 && query.trim() && (
          <button
            type="button"
            onClick={() => setQuery('')}
            className={SHARED_CLASS_1}
          >
            Clear Search &ldquo;{query.trim()}&rdquo;
          </button>
        )}
        {animals.length > 0 && query.trim() && hasActiveHerdFilters && (
          <button
            type="button"
            onClick={onResetHerdFilters}
            className={SHARED_CLASS_1}
          >
            Reset Herd Filters
          </button>
        )}
        {animals.length > 0 && !query.trim() && !nothingArchived && (
          <button
            type="button"
            onClick={onResetHerdFilters}
            className={SHARED_CLASS_1}
          >
            Reset Herd Filters
          </button>
        )}
        {animals.length === 0 && !nothingArchived && (
          <button
            type="button"
            onClick={() => {
              setEditingAnimal(null);
              setShowAnimalModal(true);
            }}
            className="min-h-11 px-4 py-2 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold"
          >
            Add {speciesProfile.name}
          </button>
        )}
      </div>
    ) : (
      <>
        <div className="max-sm:py-0 px-4 py-1 sm:py-2.5 border-b border-[var(--workspace-border)] bg-[var(--workspace-canvas)]/50 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 sm:gap-2 text-xs text-(--workspace-muted)">
          <label style={{ minWidth: 44, minHeight: 44 }} className="inline-flex items-center gap-2.5 cursor-pointer font-medium text-[var(--workspace-ink)]">
            <input
              type="checkbox"
              checked={allShownChecked}
              onChange={toggleSelectAllShown}
              className={SHARED_CLASS_3}
            />
            <span>Select All Shown ({filteredAnimals.length})</span>
          </label>
          <div className="hidden sm:flex flex-wrap items-center gap-3">
            <span className="hidden sm:inline">
              Tap any animal row to open its full page, or press Tab to move to a row and press
              Enter to open it.
            </span>
          </div>
          <span className="sm:hidden">Tap a row to open, or press Tab to move and Enter to open.</span>
        </div>

        <div
          ref={herdVirtual.scrollContainerRef}
          role="region"
          tabIndex={0}
          aria-label={`${speciesProfile.name} herd list`}
        >
          {herdVirtual.windowRange.paddingTop > 0 && (
            <div
              aria-hidden="true"
              style={{ height: `${herdVirtual.windowRange.paddingTop}px` }}
            />
          )}
          <div className="divide-y divide-[var(--workspace-border)]">
            {visibleAnimals.map((a, localIdx) =>
              renderHerdListCardRow({
                ...props,
                a,
                localIdx,
                cagesEnabled,
                showPedigreeCompleteness,
                todayIso,
                matchedFields,
              })
            )}
          </div>
          {herdVirtual.windowRange.paddingBottom > 0 && (
            <div
              aria-hidden="true"
              style={{ height: `${herdVirtual.windowRange.paddingBottom}px` }}
            />
          )}
        </div>

        <p className="px-4 py-2 text-[11px] text-(--workspace-muted) border-t border-[var(--workspace-border)] bg-[var(--workspace-canvas)]/30">
          3G counts the ancestors known in 3 generations out of 14, and COI is the inbreeding
          percent, where a low number such as 0.0% means no shared ancestor was found in the
          recorded pedigree.
        </p>

        <div className="px-4 py-2.5 border-t border-[var(--workspace-border)] bg-[var(--workspace-canvas)]/50 flex items-center justify-between gap-3 text-xs">
          <span className="sr-only" aria-live="polite">
            {announcedCount}
          </span>
          <span className="text-(--workspace-muted) font-mono tabular-nums">
            {filteredAnimals.length} {filteredAnimals.length === 1 ? 'animal' : 'animals'}
            {filteredAnimals.length > herdVirtual.windowRange.endIndex + 1 ? ' · scroll for more' : ''}
          </span>
          {herdVirtual.windowRange.startIndex > 0 && (
            <button
              type="button"
              onClick={herdVirtual.scrollToTop}
              className="min-h-11 px-3 py-1 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-semibold hover:bg-[var(--workspace-subtle)] whitespace-nowrap"
            >
              Back to Top
            </button>
          )}
        </div>
      </>
    )}
  </div>
    </>
  );
}