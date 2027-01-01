/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The herd screen's toolbar actions: add animal, quick add, batch tools and QR scan entries.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Renders the route-gated action buttons from the herd screen view state.
 */
import { ChevronDown, ClipboardCheck, Plus, QrCode, Tag } from 'lucide-react';
import { isAppRouteEnabled } from '../../../app/ModuleHider';
import { ModuleOwned } from '../../ModuleOwned';
import { LegEntryButton } from '../LegEntryButton';
import { HERD_NO_BREED_FILTER } from '../herdSelectors';
import { buildBreederShowcaseFileName } from '../herdScreenViewPrintImports';
import { SHARED_CLASS_2, SHARED_CLASS_3, SHARED_CLASS_4, SHARED_CLASS_5 } from './shared';
import type { SpeciesHerdViewMode } from '../../../domain/models';
import type { HerdSortOption } from '../useHerdFilterState';

import type { HerdScreenViewState } from './useHerdScreenView';

export function HerdToolbarActions({ v }: { v: HerdScreenViewState }) {
const { breedFilter, setBreedFilter, breedMenuOpen, setBreedMenuOpen, breedMenuRef, breedMenuButtonRef, beginAddAnimal, setPreviewDoc, breedScopedAnimals, herdBreeds, noBreedCount, breedGroupCount, breedChoiceLabel, forSaleCount, onUpdateSettings, settings, speciesProfile, statusFilter, sortBy, setSortBy, herdViewMode, animals, shows, onOpenBench, onOpenELegs, setQrScannerOpen, qrTriggerRef, qrCodesEnabled, idLabels } = v;
return (
<div className="max-sm:contents flex flex-wrap items-center gap-2 max-w-full">
<div className="max-sm:order-3 flex flex-wrap items-center gap-2 sm:contents max-w-full">
<label htmlFor="herd-sort-select" className="sr-only">
    Sort Herd Animals
</label>
<select
id="herd-sort-select"
aria-label="Sort herd list"
value={sortBy}
onChange={(e) => setSortBy(e.target.value as HerdSortOption)}
className={SHARED_CLASS_3}
  >
<option value="default">Sort: Default Order</option>
<option value="conflicts_first">Sort: Conflicts First</option>
<option value="withdrawal_soonest">Sort: Withdrawal Clear Date</option>
<option value="name">Sort: Name (A–Z)</option>
<option value="tattoo">Sort: {idLabels.shortLabel}</option>
<option value="newest_dob">Sort: Newest Birth Date</option>
<option value="breed">Sort: Breed (A–Z)</option>
</select>

<label htmlFor="herd-breed-view-select" className="sr-only">
    Herd breed view
</label>
<select
id="herd-breed-view-select"
aria-label="Herd breed view"
value={herdViewMode}
onChange={(e) => {
      const mode = e.target.value as SpeciesHerdViewMode;
      setBreedFilter('');
      setSortBy(mode === 'by-breed' ? 'breed' : 'default');
      onUpdateSettings(
{
          speciesHerdView: {
            ...(settings.speciesHerdView ?? {}),
[speciesProfile.name]: mode,
},
},
{ silent: true }
);
}}
title={`Saved for ${speciesProfile.name}: another species keeps its own choice`}
className={SHARED_CLASS_3}
  >
<option value="together">Herd view: All breeds together</option>
<option value="by-breed">Herd view: One breed at a time</option>
</select>

{herdViewMode === 'by-breed' && breedGroupCount > 1 && (
<>
<div ref={breedMenuRef} className="relative max-w-full">
<button
ref={breedMenuButtonRef}
type="button"
aria-haspopup="listbox"
aria-expanded={breedMenuOpen}
aria-controls={breedMenuOpen ? 'herd-breed-filter-listbox' : undefined}
onClick={() => setBreedMenuOpen((open) => !open)}
className="min-h-11 max-w-full px-3 py-2 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs font-medium inline-flex items-center gap-1.5 shrink-0"
        >
<span>{breedChoiceLabel}</span>
<ChevronDown
className={`w-3.5 h-3.5 shrink-0 transition-transform ${breedMenuOpen ? 'rotate-180' : ''}`}
aria-hidden="true"
/>
</button>
{breedMenuOpen && (
<div
id="herd-breed-filter-listbox"
role="listbox"
aria-label="Breed filter"
className="absolute left-0 z-(--z-chrome) max-sm:bottom-full max-sm:mb-1 min-w-full max-w-[min(18rem,calc(100vw-2rem))] max-h-56 overflow-y-auto rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] shadow-lg py-1 scrollbar-themed sm:mt-1"
          >
<button
type="button"
role="option"
aria-selected={breedFilter === ''}
onClick={() => {
                setBreedFilter('');
                setBreedMenuOpen(false);
                breedMenuButtonRef.current?.focus();
}}
className={`w-full min-h-11 px-3 py-1.5 text-left text-xs font-medium whitespace-nowrap ${
                            breedFilter === ''
                              ? SHARED_CLASS_2
                              : SHARED_CLASS_4
                          }`}
            >
              All breeds ({breedScopedAnimals.length})
</button>
{herdBreeds.map((group) => (
<button
key={group.breed}
type="button"
role="option"
aria-selected={breedFilter === group.breed}
onClick={() => {
                  setBreedFilter(group.breed);
                  setBreedMenuOpen(false);
                  breedMenuButtonRef.current?.focus();
}}
className={`w-full min-h-11 px-3 py-1.5 text-left text-xs font-medium whitespace-nowrap ${
                              breedFilter === group.breed
                                ? SHARED_CLASS_2
                                : SHARED_CLASS_4
                            }`}
              >
{group.breed} ({group.count})
</button>
))}
{noBreedCount > 0 && (
<button
type="button"
role="option"
aria-selected={breedFilter === HERD_NO_BREED_FILTER}
onClick={() => {
                  setBreedFilter(HERD_NO_BREED_FILTER);
                  setBreedMenuOpen(false);
                  breedMenuButtonRef.current?.focus();
}}
className={`w-full min-h-11 px-3 py-1.5 text-left text-xs font-medium whitespace-nowrap ${
                              breedFilter === HERD_NO_BREED_FILTER
                                ? SHARED_CLASS_2
                                : SHARED_CLASS_4
                            }`}
              >
                No breed ({noBreedCount})
</button>
)}
</div>
)}
</div>
<span className="text-[11px] text-[var(--workspace-muted)] min-w-0">
        Not a herd boundary: every animal stays in this {speciesProfile.name} herd.
</span>
</>
)}

{forSaleCount > 0 && isAppRouteEnabled('pedigree-cards') && (
<button
type="button"
onClick={() =>
        setPreviewDoc({
          title: `For-Sale Catalog — ${speciesProfile.name} (${forSaleCount})`,
          filename: buildBreederShowcaseFileName(
            settings.workspaceName,
            speciesProfile.name
),
          html: '',
          isShowcase: true,
})
}
title="Preview, print stock sheet, or export a zero-server HTML For-Sale Catalog"
className="min-h-11 max-w-full px-3.5 py-2 rounded-xl border border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)]/55 text-[var(--workspace-ink)] hover:brightness-105 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
    >
<Tag className={SHARED_CLASS_5} aria-hidden="true" />
<span>For-Sale Catalog ({forSaleCount})</span>
</button>
)}

{isAppRouteEnabled('bench') && onOpenBench && (
<button
type="button"
onClick={onOpenBench}
title="Open fast sequential Clipboard entry mode (Shortcut: K)"
className="min-h-11 max-w-full px-3.5 py-2 rounded-xl border border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)] text-[var(--workspace-ink)] hover:brightness-105 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
    >
<ClipboardCheck className={SHARED_CLASS_5} aria-hidden="true" />
<span>Clipboard</span>
</button>
)}

{qrCodesEnabled && (
<button
ref={qrTriggerRef}
type="button"
onClick={() => setQrScannerOpen(true)}
className="min-h-11 max-w-full px-3.5 py-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold inline-flex items-center justify-center gap-1.5"
    >
<QrCode className={SHARED_CLASS_5} aria-hidden="true" />
<span>Scan Card</span>
</button>
)}

{/* The button belongs to the `e-legs` module, which is hidden today; one switch
      turns on the E-Legs screen and this Herd door together. */}
{onOpenELegs && (
<ModuleOwned moduleId="e-legs" label="E-Legs">
<LegEntryButton onOpen={onOpenELegs} />
</ModuleOwned>
)}

</div>

{/* An empty herd already shows its own Register First door in the list card; a
      second Add button here only repeats the same form. The empty Archived view keeps
      this toolbar button because its card has no Register First door. */}
{!(animals.length === 0 && statusFilter !== 'Archived') && (
<div className="max-sm:order-3 max-w-full">
<button
type="button"
onClick={beginAddAnimal}
className="min-h-11 max-w-full px-4 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center justify-center gap-1.5"
      >
<Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
<span>Add {speciesProfile.name}</span>
</button>
</div>
)}
</div>
);
}
