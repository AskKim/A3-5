/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The herd screen's search, filter tabs, saved views and breed, sex and age filters.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Renders the filter controls from the herd screen view state.
 */
import { Search, X } from 'lucide-react';
import { isAppRouteEnabled } from '../../../app/ModuleHider';
import { HerdSavedViewsBar } from '../HerdSavedViewsBar';
import { HERD_AGE_BRACKETS } from '../herdSelectors';
import { SHARED_CLASS_1, SHARED_CLASS_2 } from './shared';
import type { HerdAgeFilter } from '../herdSelectors';
import type { HerdStatusFilter } from '../useHerdFilterState';

import type { HerdScreenViewState } from './useHerdScreenView';

export function HerdFilterBar({ v }: { v: HerdScreenViewState }) {
const { sexFilter, setSexFilter, ageFilter, setAgeFilter, filteredAnimals, ageCountByGroup, activeCount, cullCount, archivedOptionCount, maleCount, femaleCount, forSaleCount, sampleCount, withdrawalCount, needsAttentionCount, needsFixCount, conflictsCount, missingPhotoCount, pendingPedigreeCount, speciesProfile, query, setQuery, statusFilter, setStatusFilter, filterKey, setFilterKey, speciesSampleRecordCount, animals, cages, herdViewsScope, missingPhotoOnly, setMissingPhotoOnly, pendingPedigreeOnly, setPendingPedigreeOnly, savedPresets, activePresetId, savedViewWarning, saveCurrentAsPreset, applyPreset, deletePreset, identifierSearchTerm } = v;
return (<>
<div className="herd-search max-sm:order-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1 min-w-[220px]">
{/* The desktop row has free space beside this field, so it grows there; the
      placeholder itself stays short enough for the 356 px phone field. */}
<div className="relative flex-1 min-w-[220px] max-w-md lg:max-w-lg">
<Search
className="w-4 h-4 text-[var(--workspace-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
aria-hidden="true"
/>
<input
type="text"
// One clean phrase: each field the search covers is named once. The species'
// identifier keeps its own first name (for a rabbit, "Ear Number") and the
// generic "ID" that used to lead the sentence is gone, because it said the
// same field twice. The visible hint is what a 356 px field holds.
aria-label={`Search ${speciesProfile.name} by name, ${identifierSearchTerm}, registration, GC number, breed, variety, notes${isAppRouteEnabled('cages') ? ', or cage' : ''}`}
placeholder={`Name, ${identifierSearchTerm}, reg, breed…`}
value={query}
onChange={(e) => setQuery(e.target.value)}
className="w-full min-h-11 pl-9 pr-9 py-2 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-sm"
/>
{query && (
<button
type="button"
onClick={() => setQuery('')}
aria-label="Clear herd search"
className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-11 min-w-11 rounded-lg text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)] flex items-center justify-center"
      >
<X className="w-3.5 h-3.5" aria-hidden="true" />
</button>
)}
</div>
</div>

<HerdSavedViewsBar
scopeKey={herdViewsScope}
presets={savedPresets}
activePresetId={activePresetId}
currentQuery={query}
warning={savedViewWarning}
onSavePreset={saveCurrentAsPreset}
onApplyPreset={applyPreset}
onDeletePreset={deletePreset}
/>

<div className="max-sm:order-2 max-sm:gap-2 max-sm:p-0 w-full lg:w-auto flex flex-wrap items-center gap-2 p-0.5 sm:p-1 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)]">
<label htmlFor="herd-status-select" className="sr-only">
      Herd Status
</label>
<select
id="herd-status-select"
aria-label="Herd Status"
value={statusFilter}
onChange={(e) => setStatusFilter(e.target.value as HerdStatusFilter)}
className="min-h-11 px-2 py-0.5 rounded-lg bg-[var(--workspace-accent-fill)] text-[var(--workspace-accent-on-fill)] text-[11px] font-medium shrink-0 tabular-nums"
    >
<option value="Active">Active ({activeCount})</option>
{cullCount > 0 || statusFilter === 'Cull' ? (
<option value="Cull">Cull list ({cullCount})</option>
) : null}
<option value="Archived">Archived ({archivedOptionCount})</option>
</select>
{/* Sex and age are unlabelled compact dropdowns: the closed value names the
        current choice, and the counts still follow the selected status scope. */}
<select
id="herd-sex-select"
aria-label="Sex"
value={sexFilter}
onChange={(e) =>
        setSexFilter(e.target.value as 'all' | 'Male' | 'Female')
}
className={SHARED_CLASS_1}
    >
<option value="all">All</option>
<option value="Male">{`${speciesProfile.maleLabel}s (${maleCount})`}</option>
<option value="Female">{`${speciesProfile.femaleLabel}s (${femaleCount})`}</option>
</select>
<select
id="herd-age-select"
aria-label="Age"
value={ageFilter}
onChange={(e) => setAgeFilter(e.target.value as HerdAgeFilter)}
className={SHARED_CLASS_1}
    >
<option value="all">All ages</option>
{HERD_AGE_BRACKETS.map((bracket) => (
<option key={bracket.key} value={bracket.key}>
{`${bracket.label} (${ageCountByGroup[bracket.key]})`}
</option>
))}
</select>
{(
[
        ...(forSaleCount > 0 || filterKey === 'ForSale'
? ([['ForSale', `For Sale (${forSaleCount})`]] as const)
: []),
        ...(speciesSampleRecordCount > 0
? ([['Sample', `Sample only (${sampleCount})`]] as const)
: []),
        ...(withdrawalCount > 0 || filterKey === 'Withdrawal'
? ([['Withdrawal', `Withdrawal (${withdrawalCount})`]] as const)
: []),
        ...(needsAttentionCount > 0 || filterKey === 'NeedsAttention'
? ([['NeedsAttention', `Needs Attention (${needsAttentionCount})`]] as const)
: []),
        ...(needsFixCount > 0 || filterKey === 'NeedsFix'
? ([['NeedsFix', `Needs Fix (${needsFixCount})`]] as const)
: []),
        ...(conflictsCount > 0 || filterKey === 'Conflicts'
? ([['Conflicts', `Conflicts (${conflictsCount})`]] as const)
: []),
] as const
).map(([key, label]) => (
<button
key={key}
type="button"
aria-pressed={filterKey === key}
onClick={() => setFilterKey(filterKey === key ? 'all' : key)}
className={`min-h-11 px-2 py-0.5 rounded-lg text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                      filterKey === key
                        ? SHARED_CLASS_2
                        : key === 'Withdrawal' || key === 'NeedsAttention' || key === 'NeedsFix' || key === 'Conflicts'
                        ? 'text-[var(--workspace-terracotta)] hover:bg-[var(--workspace-terracotta-tint)]'
                        : key === 'ForSale'
                        ? 'text-[var(--workspace-sage)] hover:bg-[var(--workspace-sage-tint)]'
                        : 'text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
                    }`}
      >
{label}
</button>
))}
{(missingPhotoCount > 0 || missingPhotoOnly) && (
<button
type="button"
aria-pressed={missingPhotoOnly}
onClick={() => setMissingPhotoOnly((prev) => !prev)}
className={`min-h-11 px-2 py-0.5 rounded-lg text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-sage)] ${
                      missingPhotoOnly
                        ? SHARED_CLASS_2
                        : 'text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
                    }`}
      >
{`No Photo Yet (${missingPhotoCount})`}
</button>
)}
{missingPhotoOnly && (
<span aria-live="polite" className="sr-only">
{`Showing ${filteredAnimals.length} ${filteredAnimals.length === 1 ? 'animal' : 'animals'} with no photo yet.`}
</span>
)}
{(pendingPedigreeCount > 0 || pendingPedigreeOnly) && (
<button
type="button"
aria-pressed={pendingPedigreeOnly}
onClick={() => setPendingPedigreeOnly((prev) => !prev)}
className={`min-h-11 px-2 py-0.5 rounded-lg text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-sage)] ${
                      pendingPedigreeOnly
                        ? SHARED_CLASS_2
                        : 'text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
                    }`}
      >
{`Pending Pedigree (${pendingPedigreeCount})`}
</button>
)}
{pendingPedigreeOnly && (
<span aria-live="polite" className="sr-only">
{`Showing ${filteredAnimals.length} ${filteredAnimals.length === 1 ? 'animal' : 'animals'} waiting on a paper pedigree.`}
</span>
)}
</div>
</>);
}
