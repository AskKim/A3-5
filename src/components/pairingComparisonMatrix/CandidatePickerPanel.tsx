/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Candidate multi-selector panel with search, same-breed, select-all and clear actions for the pairing comparison matrix.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Candidate picker part of `src/components/pairingComparisonMatrix/`.
 */

import { Check, ChevronDown, ChevronUp, Search, X } from 'lucide-react';
import type { Dispatch, SetStateAction } from 'react';
import { isAnimalArchived, type Animal } from '../../domain/models';
import { UI_MAX_SELECTABLE_CANDIDATES } from './shared';

interface CandidatePickerPanelProps {
  candidatePluralLabel: string;
  isPickerOpen: boolean;
  setIsPickerOpen: Dispatch<SetStateAction<boolean>>;
  selectedCandidateIds: string[];
  setSelectedCandidateIds: Dispatch<SetStateAction<string[]>>;
  candidatePool: Animal[];
  anchorAnimal: Animal | null;
  selectSameBreedCandidates: () => void;
  selectAllVisibleCandidates: () => void;
  filteredCandidatePickerList: Animal[];
  candidateSearch: string;
  setCandidateSearch: Dispatch<SetStateAction<string>>;
  selectedIdSet: Set<string>;
  toggleCandidate: (id: string) => void;
}

export function CandidatePickerPanel({
  candidatePluralLabel,
  isPickerOpen,
  setIsPickerOpen,
  selectedCandidateIds,
  setSelectedCandidateIds,
  candidatePool,
  anchorAnimal,
  selectSameBreedCandidates,
  selectAllVisibleCandidates,
  filteredCandidatePickerList,
  candidateSearch,
  setCandidateSearch,
  selectedIdSet,
  toggleCandidate,
}: CandidatePickerPanelProps) {
  return (
    <>
        {/* Candidate Multi-Selector Panel */}
        <div className="rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setIsPickerOpen((v) => !v)}
              aria-expanded={isPickerOpen}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--workspace-ink)] hover:text-[var(--workspace-sage)]"
            >
              {isPickerOpen ? (
                <ChevronUp className="w-4 h-4" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-4 h-4" aria-hidden="true" />
              )}
              Candidate {candidatePluralLabel} Selected ({selectedCandidateIds.length} /{' '}
              {Math.min(candidatePool.length, UI_MAX_SELECTABLE_CANDIDATES)})
            </button>
  
            {selectedCandidateIds.length >= UI_MAX_SELECTABLE_CANDIDATES && (
              <p role="status" className="basis-full text-[11px] text-[var(--workspace-terracotta)]">
                Compare up to {UI_MAX_SELECTABLE_CANDIDATES} candidates — remove one to add
                another.
              </p>
            )}
  
            <div className="flex flex-wrap items-center gap-1.5">
              {anchorAnimal?.breed && (
                <button
                  type="button"
                  onClick={selectSameBreedCandidates}
                  className="min-h-11 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] px-2.5 py-1 text-[11px] font-medium hover:bg-[var(--workspace-subtle)] sm:min-h-[32px]"
                >
                  Same Breed ({anchorAnimal.breed})
                </button>
              )}
              <button
                type="button"
                onClick={selectAllVisibleCandidates}
                className="min-h-11 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] px-2.5 py-1 text-[11px] font-medium hover:bg-[var(--workspace-subtle)] sm:min-h-[32px]"
              >
                Select{' '}
                {filteredCandidatePickerList.length > UI_MAX_SELECTABLE_CANDIDATES
                  ? `Top ${UI_MAX_SELECTABLE_CANDIDATES}`
                  : `All (${filteredCandidatePickerList.length})`}
              </button>
              {selectedCandidateIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedCandidateIds([])}
                  className="min-h-[32px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[11px] font-medium text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
  
          {isPickerOpen && (
            <div className="space-y-2.5">
              {candidatePool.length > 6 && (
                <div className="relative max-w-sm">
                  <Search
                    className="w-3.5 h-3.5 text-[var(--workspace-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={candidateSearch}
                    onChange={(e) => setCandidateSearch(e.target.value)}
                    placeholder={`Filter candidate ${candidatePluralLabel.toLowerCase()} by name, ID, breed...`}
                    aria-label={`Filter candidate ${candidatePluralLabel.toLowerCase()}`}
                    className="w-full min-h-[36px] pl-8 pr-8 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs"
                  />
                  {candidateSearch && (
                    <button
                      type="button"
                      onClick={() => setCandidateSearch('')}
                      aria-label="Clear candidate search"
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[26px] min-w-[26px] rounded text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)] flex items-center justify-center"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              )}
  
              {filteredCandidatePickerList.length === 0 ? (
                <p className="text-xs text-[var(--workspace-muted)]">
                  No candidate {candidatePluralLabel.toLowerCase()} matched your filter.
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto pr-1 scrollbar-themed">
                  {filteredCandidatePickerList.map((cand) => {
                    const isSelected = selectedIdSet.has(cand.id);
                    const atCap =
                      !isSelected && selectedCandidateIds.length >= UI_MAX_SELECTABLE_CANDIDATES;
                    return (
                      <button
                        key={cand.id}
                        type="button"
                        disabled={atCap}
                        aria-pressed={isSelected}
                        onClick={() => toggleCandidate(cand.id)}
                        className={`min-h-[34px] px-2.5 py-1 rounded-lg border text-xs transition-colors inline-flex items-center gap-1.5 disabled:opacity-45 ${
                          isSelected
                            ? 'bg-[var(--workspace-sage-tint)] border-[var(--workspace-sage)] text-[var(--workspace-ink)] font-semibold'
                            : 'bg-[var(--workspace-surface)] border-[var(--workspace-border)] text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)]'
                        }`}
                      >
                        <span
                          className={`w-3.5 h-3.5 rounded flex items-center justify-center border ${
                            isSelected
                              ? 'bg-[var(--workspace-sage)] border-[var(--workspace-sage)] text-[var(--workspace-on-sage)]'
                              : 'border-[var(--workspace-border)] bg-[var(--workspace-canvas)]'
                          }`}
                          aria-hidden="true"
                        >
                          {isSelected && <Check className="w-2.5 h-2.5" />}
                        </span>
                        <span>{cand.name}</span>
                        {cand.tattoo && (
                          <span className="font-mono text-[10px] opacity-80">({cand.tattoo})</span>
                        )}
                        {isAnimalArchived(cand) && (
                          <span className="text-[10px] text-[var(--workspace-terracotta)]">[Arch]</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
    </>
  );
}

