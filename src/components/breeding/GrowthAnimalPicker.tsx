/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The growth lab's multi-select animal picker: search, sex filter, archived toggle, quick presets and the candidate list with weight-log badges.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Presentational picker of `GrowthAndSurvivalLab`. The lab keeps the selection state, filters, presets and candidate list; the JSX here is the block cut out of the lab unchanged.
 */

import { Search } from 'lucide-react';
import type { ReactElement } from 'react';
import { GROWTH_CHART_COLORS } from '@askkim/pedigree-growth/growthAnalytics';
import {
  formatReadableDate,
  formatSexForSpecies,
  formatWeight,
  type Animal,
  type SpeciesProfile,
  type WeightUnit,
} from '../../domain/models';

const FILTER_CONTROL = 'min-h-[44px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-[11px] font-medium hover:bg-[var(--workspace-subtle)] whitespace-nowrap';
const FILTER_HELP_ID = 'growth-filter-help';

interface GrowthAnimalPickerProps {
  speciesProfile: SpeciesProfile;
  selectedAnimalIds: string[];
  selectedIdSet: Set<string>;
  candidateAnimals: Animal[];
  animals: Animal[];
  weightLogCountByAnimalId: Map<string, number>;
  growthPickerFilterActive: boolean;
  animalSearch: string;
  setAnimalSearch: (v: string) => void;
  animalSexFilter: 'all' | 'Male' | 'Female';
  setAnimalSexFilter: (v: 'all' | 'Male' | 'Female') => void;
  includeArchivedAnimals: boolean;
  setIncludeArchivedAnimals: (v: boolean) => void;
  selectionCapNotice: string | null;
  applyPresetSelection: (preset: 'multi' | 'juniors' | 'littermates' | 'clear') => void;
  toggleAnimalSelection: (id: string) => void;
  unit: WeightUnit;
  onGoToHerd?: () => void;
  onOpenHerd?: () => void;
}

export function GrowthAnimalPicker(props: GrowthAnimalPickerProps): ReactElement {
  const {
    speciesProfile,
    selectedAnimalIds,
    selectedIdSet,
    candidateAnimals,
    animals,
    weightLogCountByAnimalId,
    growthPickerFilterActive,
    animalSearch,
    setAnimalSearch,
    animalSexFilter,
    setAnimalSexFilter,
    includeArchivedAnimals,
    setIncludeArchivedAnimals,
    selectionCapNotice,
    applyPresetSelection,
    toggleAnimalSelection,
    unit,
  } = props;
  const openHerd = props.onGoToHerd ?? props.onOpenHerd;
  return (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-[var(--workspace-muted)]">
                  Select {speciesProfile.name}s to Compare ({selectedAnimalIds.length}/8)
                </h3>
                {selectedAnimalIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => applyPresetSelection('clear')}
                    style={{ whiteSpace: 'nowrap' }}
                    className="text-[11px] font-medium text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)] underline inline-flex items-center justify-center min-h-[44px] min-w-[44px]"
                  >
                    Clear Selection
                  </button>
                )}
              </div>

              {selectionCapNotice && (
                <p role="status" className="text-[11px] text-[var(--workspace-terracotta)]">
                  {selectionCapNotice}
                </p>
              )}

              {/* Quick selection presets */}
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  aria-describedby={FILTER_HELP_ID}
                  onClick={() => applyPresetSelection('multi')}
                  className={FILTER_CONTROL}
                >
                  Multi-Weighed
                </button>
                <button
                  type="button"
                  aria-describedby={FILTER_HELP_ID}
                  onClick={() => applyPresetSelection('juniors')}
                  className={FILTER_CONTROL}
                >
                  Active Juniors
                </button>
                <button
                  type="button"
                  aria-describedby={FILTER_HELP_ID}
                  onClick={() => applyPresetSelection('littermates')}
                  className={FILTER_CONTROL}
                >
                  Largest Litter Cohort
                </button>
              </div>
              <p
                id={FILTER_HELP_ID}
                className="text-[11px] leading-relaxed text-[var(--workspace-muted)]"
              >
                Multi-Weighed: up to 6 animals with two or more weight logs. Active Juniors: up to 6
                animals with Junior status that are not archived. Largest Litter Cohort: the biggest
                group with the same dam and birth date, up to 8.{' '}
                All Sexes shows every animal; choose {speciesProfile.maleLabel} or{' '}
                {speciesProfile.femaleLabel} to narrow the list.
              </p>

              <div className="flex gap-2">
                <div className="relative flex-1 min-w-0">
                  <Search
                    className="w-3.5 h-3.5 text-[var(--workspace-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    aria-label={`Search ${speciesProfile.name}s for growth chart`}
                    placeholder="Filter name, ID, breed..."
                    value={animalSearch}
                    onChange={(e) => setAnimalSearch(e.target.value)}
                    className="w-full min-h-[44px] pl-8 pr-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
                  />
                </div>
                <select
                  aria-label="Filter comparison candidates by sex"
                  aria-describedby={FILTER_HELP_ID}
                  value={animalSexFilter}
                  onChange={(e) =>
                    setAnimalSexFilter(e.target.value as 'all' | 'Male' | 'Female')
                  }
                  className="min-h-[44px] px-2 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
                >
                  <option value="all">All Sexes</option>
                  <option value="Male">{speciesProfile.maleLabel}</option>
                  <option value="Female">{speciesProfile.femaleLabel}</option>
                </select>
              </div>

              <label className="inline-flex items-center gap-1.5 min-h-[44px]! text-[11px] text-[var(--workspace-muted)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeArchivedAnimals}
                  onChange={(e) => setIncludeArchivedAnimals(e.target.checked)}
                  className="accent-[var(--workspace-sage)]"
                />
                Include Archived / Sold / Past Stock
              </label>

              <div className="max-h-64 overflow-y-auto overflow-x-hidden divide-y divide-[var(--workspace-border)] border border-[var(--workspace-border)] rounded-xl bg-[var(--workspace-canvas)] scrollbar-themed">
                {candidateAnimals.length === 0 ? (
                  <div className="p-4 text-xs text-[var(--workspace-muted)] text-center space-y-2">
                    {animals.length === 0
                      ? `No ${speciesProfile.name.toLowerCase()}s in your herd yet. Add one in the Herd Registry to compare growth.`
                      : growthPickerFilterActive
                        ? `No ${speciesProfile.name.toLowerCase()} records match this filter. Clear the search or choose All Sexes to see every ${speciesProfile.name.toLowerCase()}.`
                        : `No active ${speciesProfile.name.toLowerCase()} records to compare yet. Turn on Include Archived / Sold / Past Stock or add one in the Herd Registry.`}
                    {openHerd && (
                      <div className="flex justify-center">
                        <button
                          type="button"
                          onClick={openHerd}
                          className="min-h-[34px] px-3 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold text-[var(--workspace-ink)] inline-flex items-center gap-1.5"
                        >
                          Open Herd
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  candidateAnimals.map((a) => {
                    const isSelected = selectedIdSet.has(a.id);
                    const seriesIdx = selectedAnimalIds.indexOf(a.id);
                    const swatch =
                      seriesIdx >= 0
                        ? GROWTH_CHART_COLORS[seriesIdx % GROWTH_CHART_COLORS.length]
                        : undefined;
                    const logsCount = weightLogCountByAnimalId.get(a.id) || 0;
                    const hasData = logsCount > 0 || a.weightGrams > 0;
                    return (
                      <label
                        key={a.id}
                        className={`flex items-center justify-between gap-2 min-h-[44px] px-3 py-2 text-xs cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-[var(--workspace-sage-tint)]/65'
                            : 'hover:bg-[var(--workspace-subtle)]/40'
                        }`}
                      >
                        <div className="flex flex-1 items-center gap-2 min-w-0">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleAnimalSelection(a.id)}
                            className="accent-[var(--workspace-sage)] shrink-0"
                          />
                          {swatch && (
                            <span
                              aria-hidden="true"
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: swatch }}
                            />
                          )}
                          <div className="min-w-0">
                            <div className="font-medium break-words">{a.name}</div>
                            <div className="text-[10.5px] text-[var(--workspace-muted)] truncate">
                              {a.tattoo ? `${a.tattoo} · ` : ''}
                              {formatSexForSpecies(a.sex, speciesProfile)}
                              {' · '}
                              {a.birthDateIso ? `Birth Date ${formatReadableDate(a.birthDateIso)}` : 'No Birth Date'}
                            </div>
                          </div>
                        </div>
                        <span className="font-mono tabular-nums text-[10.5px] text-[var(--workspace-muted)] shrink-0">
                          {logsCount > 0
                            ? `${logsCount} log${logsCount === 1 ? '' : 's'}`
                            : hasData
                            ? formatWeight(a.weightGrams, unit)
                            : 'No wt'}
                        </span>
                      </label>
                    );
                  })
                )}
              </div>
            </div>
  );
}
