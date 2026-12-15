/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The species-specific identity fields of the animal editor — breed, variety
 * and cage/pen, with the species' breed suggestions and live cage-capacity reading.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Presentational only. Markup is the block moved verbatim out of `AnimalEditorModal` (IMP-523); the
 * modal keeps the form state, the occupancy evaluation and the capacity warning.
 */

import { AlertTriangle, Check, ChevronDown } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { CageAssignmentCapacityWarning, CageOccupancyEvaluation } from '../../domain/alerts';
import {
  breedSuggestionsForSpecies,
  shouldWarnBrokenFromSolidParents,
  suggestVarietiesForBreed,
} from '../../domain/arbaBreeds';
import { SpeciesProfile } from '../../domain/models';
import { CageLocation } from '../../domain/models';
import { clampComboboxIndex, stepEnabledComboboxIndex } from '../../utils/comboboxNav';

export interface AnimalEditorSpeciesFieldsProps {
  speciesProfile: SpeciesProfile;
  speciesCages: CageLocation[];
  cagesOccupancySummary: ReturnType<typeof import('../../domain/alerts').evaluateSpeciesCagesOccupancy>;
  matchedCageEval: CageOccupancyEvaluation | null;
  liveCageCapacityWarning: CageAssignmentCapacityWarning | null;
  baseId: string;
  breed: string;
  setBreed: React.Dispatch<React.SetStateAction<string>>;
  variety: string;
  setVariety: React.Dispatch<React.SetStateAction<string>>;
  /** The chosen sire's variety, when one is picked; used by the Broken-parent warning only. */
  sireVariety?: string | undefined;
  /** The chosen dam's variety, when one is picked; used by the Broken-parent warning only. */
  damVariety?: string | undefined;
  cageLocation: string;
  setCageLocation: React.Dispatch<React.SetStateAction<string>>;
  /**
   * The breed split while the animal's outcross ancestor is still on the pedigree, e.g.
   * `New Zealand 3/4 · Rex 1/4`. Empty when there is nothing to show.
   */
  crossbreedNote?: string;
  /**
   * The herd breed the keeper probably meant when the typed breed is a variety of it, e.g.
   * `New Zealand` beside a typed `New Zealand Red`. Null on edit and when nothing matches.
   */
  breedSpellingSuggestion?: string | null;
  setPendingCapacityWarning: React.Dispatch<
    React.SetStateAction<CageAssignmentCapacityWarning | null>
  >;
}

export const AnimalEditorSpeciesFields: React.FC<AnimalEditorSpeciesFieldsProps> = ({
  speciesProfile,
  speciesCages,
  cagesOccupancySummary,
  matchedCageEval,
  liveCageCapacityWarning,
  baseId,
  breed,
  setBreed,
  variety,
  setVariety,
  sireVariety,
  damVariety,
  cageLocation,
  setCageLocation,
  crossbreedNote,
  breedSpellingSuggestion,
  setPendingCapacityWarning,
}) => {
  const breedSuggestions = breedSuggestionsForSpecies(
    speciesProfile.name,
    speciesProfile.exampleBreeds
  );
  const varietySuggestions = suggestVarietiesForBreed(speciesProfile.name, breed);
  const brokenParentWarning = shouldWarnBrokenFromSolidParents(variety, sireVariety, damVariety);

  // The breed list is a typeable combobox: the field keeps the typed breed, the list filters as
  // the keeper types, and the arrow button opens or closes it on every tap.
  const [breedListOpen, setBreedListOpen] = useState(false);
  const [breedActiveIndex, setBreedActiveIndex] = useState(-1);
  const breedPickerRef = useRef<HTMLDivElement | null>(null);
  const breedInputRef = useRef<HTMLInputElement | null>(null);
  const breedListboxId = `${baseId}-breed-listbox`;
  const breedQuery = breed.trim().toLowerCase();
  const filteredBreedSuggestions = breedQuery
    ? breedSuggestions.filter((b) => b.toLowerCase().includes(breedQuery))
    : breedSuggestions;

  const closeBreedList = () => {
    setBreedListOpen(false);
    setBreedActiveIndex(-1);
  };

  const chooseBreed = (next: string) => {
    setBreed(next);
    closeBreedList();
  };

  useEffect(() => {
    if (!breedListOpen) {
      setBreedActiveIndex(-1);
      return;
    }
    setBreedActiveIndex((prev) => clampComboboxIndex(prev, filteredBreedSuggestions.length));
  }, [breedListOpen, filteredBreedSuggestions.length]);

  // Tapping outside dismisses the list on every host, including iOS Safari where a tap on a plain
  // area does not always blur the field.
  useEffect(() => {
    if (!breedListOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (!breedPickerRef.current?.contains(event.target as Node | null)) {
        closeBreedList();
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [breedListOpen]);

  const breedActiveOptionId =
    breedListOpen && breedActiveIndex >= 0 && filteredBreedSuggestions[breedActiveIndex]
      ? `${breedListboxId}-opt-${breedActiveIndex}`
      : undefined;

  return (
    <div className="space-y-2">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div
              ref={breedPickerRef}
              className="sm:col-span-2 relative"
              onBlur={(e) => {
                if (!breedPickerRef.current?.contains(e.relatedTarget as Node | null)) {
                  closeBreedList();
                }
              }}
            >
              <label
                htmlFor={`${baseId}-breed`}
                className="block text-xs font-medium text-[var(--workspace-muted)] mb-1"
              >
                Breed
              </label>
              <div className="relative flex items-center">
                <input
                  ref={breedInputRef}
                  id={`${baseId}-breed`}
                  type="text"
                  role="combobox"
                  aria-expanded={breedListOpen}
                  aria-controls={breedListOpen ? breedListboxId : undefined}
                  aria-activedescendant={breedActiveOptionId}
                  aria-autocomplete="list"
                  value={breed}
                  onFocus={() => setBreedListOpen(true)}
                  onClick={() => {
                    if (!breedListOpen) setBreedListOpen(true);
                  }}
                  onChange={(e) => {
                    setBreed(e.target.value);
                    setBreedActiveIndex(-1);
                    if (!breedListOpen) setBreedListOpen(true);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape' && breedListOpen) {
                      e.preventDefault();
                      e.stopPropagation();
                      closeBreedList();
                    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                      e.preventDefault();
                      const next = stepEnabledComboboxIndex(
                        breedListOpen ? breedActiveIndex : -1,
                        filteredBreedSuggestions.length,
                        e.key
                      );
                      if (!breedListOpen) setBreedListOpen(true);
                      setBreedActiveIndex(next);
                    } else if (
                      (e.key === 'Home' || e.key === 'End') &&
                      breedListOpen &&
                      filteredBreedSuggestions.length > 0
                    ) {
                      e.preventDefault();
                      setBreedActiveIndex(
                        stepEnabledComboboxIndex(
                          breedActiveIndex,
                          filteredBreedSuggestions.length,
                          e.key
                        )
                      );
                    } else if (e.key === 'Enter' && breedListOpen) {
                      const highlighted =
                        breedActiveIndex >= 0
                          ? filteredBreedSuggestions[breedActiveIndex]
                          : undefined;
                      if (highlighted) {
                        e.preventDefault();
                        chooseBreed(highlighted);
                      }
                    }
                  }}
                  className="w-full min-h-[42px] pl-3 pr-10 py-2 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--workspace-sage)]"
                />
                <button
                  type="button"
                  aria-label={breedListOpen ? 'Close Breed options' : 'Open Breed options'}
                  aria-haspopup="listbox"
                  aria-expanded={breedListOpen}
                  aria-controls={breedListOpen ? breedListboxId : undefined}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    if (breedListOpen) {
                      closeBreedList();
                    } else {
                      setBreedListOpen(true);
                      breedInputRef.current?.focus();
                      // Keep the open list clear of the dialog footer on a phone.
                      breedInputRef.current?.scrollIntoView?.({ block: 'center' });
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape' && breedListOpen) {
                      e.preventDefault();
                      e.stopPropagation();
                      closeBreedList();
                    }
                  }}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[32px] min-w-[32px] rounded-md flex items-center justify-center text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)]"
                >
                  <ChevronDown
                    className={`w-4 h-4 transition-transform ${breedListOpen ? 'rotate-180' : ''}`}
                    aria-hidden="true"
                  />
                </button>
              </div>
              {breedListOpen && (
                <div
                  id={breedListboxId}
                  role="listbox"
                  aria-label="Breed options"
                  className="absolute left-0 right-0 z-30 mt-1 max-h-56 overflow-y-auto rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] shadow-lg divide-y divide-[var(--workspace-border)] scrollbar-themed"
                >
                  {filteredBreedSuggestions.length === 0 ? (
                    <div className="px-3 py-3 text-xs text-[var(--workspace-muted)]">
                      No matching breed. Keep {breed.trim()} as typed, or clear the box to see all
                      breeds.
                    </div>
                  ) : (
                    filteredBreedSuggestions.map((option, idx) => {
                      const isSelected = option.toLowerCase() === breedQuery;
                      const isHighlighted = idx === breedActiveIndex;
                      return (
                        <button
                          key={option}
                          id={`${breedListboxId}-opt-${idx}`}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          onMouseDown={(e) => e.preventDefault()}
                          onMouseEnter={() => setBreedActiveIndex(idx)}
                          onClick={() => chooseBreed(option)}
                          className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between gap-2 transition-colors ${
                            isSelected
                              ? 'bg-[var(--workspace-sage-tint)]/75 font-semibold hover:bg-[var(--workspace-sage-tint)]'
                              : 'hover:bg-[var(--workspace-subtle)]'
                          } ${
                            isHighlighted
                              ? 'ring-2 ring-inset ring-[var(--workspace-sage)] bg-[var(--workspace-subtle)]'
                              : ''
                          }`}
                        >
                          <span className="min-w-0 truncate text-[var(--workspace-ink)]">{option}</span>
                          {isSelected && (
                            <Check
                              className="w-3.5 h-3.5 text-[var(--workspace-sage)] shrink-0"
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      );
                    })
                  )}
                </div>
              )}
              {breedSpellingSuggestion && (
                <p
                  role="note"
                  className="mt-1 flex items-start gap-1.5 text-[11px] text-[var(--workspace-terracotta)]"
                >
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    Did you mean {breedSpellingSuggestion}? Saving keeps {breed.trim()} as typed.
                  </span>
                </p>
              )}
              {crossbreedNote ? (
                <p className="mt-1 text-[11px] text-[var(--workspace-muted)] font-mono tabular-nums">
                  Crossbreed split: {crossbreedNote}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor={`${baseId}-variety`}
                className="block text-xs font-medium text-[var(--workspace-muted)] mb-1"
              >
                Variety / Color
              </label>
              <input
                id={`${baseId}-variety`}
                type="text"
                list={`${baseId}-variety-suggestions`}
                placeholder="e.g. Red"
                value={variety}
                onChange={(e) => setVariety(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm"
              />
              <datalist id={`${baseId}-variety-suggestions`}>
                {varietySuggestions.map((v) => (
                  <option key={v} value={v} />
                ))}
              </datalist>
            </div>

            <div>
              <label
                htmlFor={`${baseId}-cage`}
                className="block text-xs font-medium text-[var(--workspace-muted)] mb-1"
              >
                Cage / Pen Location
              </label>
              <input
                id={`${baseId}-cage`}
                type="text"
                list="cage-suggestions"
                placeholder="e.g. Hutch R-07"
                value={cageLocation}
                onChange={(e) => {
                  setCageLocation(e.target.value);
                  setPendingCapacityWarning(null);
                }}
                className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm font-mono"
              />
              <datalist id="cage-suggestions">
                {speciesCages.map((c) => {
                  const evalItem = cagesOccupancySummary.byCageId.get(c.id);
                  return (
                    <option key={c.id} value={c.label}>
                      {evalItem ? `${c.label} (${evalItem.ratioLabel})` : c.label}
                    </option>
                  );
                })}
              </datalist>
              {matchedCageEval && (
                <div
                  className={`mt-1 text-[11px] font-mono tabular-nums flex items-center gap-1 ${
                    liveCageCapacityWarning?.wouldExceed || matchedCageEval.isOverCapacity
                      ? 'text-[var(--workspace-danger)] font-semibold'
                      : matchedCageEval.isAtCapacity
                        ? 'text-[var(--workspace-terracotta)] font-medium'
                        : 'text-[var(--workspace-muted)]'
                  }`}
                >
                  {(liveCageCapacityWarning?.wouldExceed || matchedCageEval.isOverCapacity) && (
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  )}
                  <span>
                    {liveCageCapacityWarning?.wouldExceed
                      ? `${matchedCageEval.cage.label}: ${matchedCageEval.ratioLabel} — saving puts at ${liveCageCapacityWarning.projectedOccupantCount}/${liveCageCapacityWarning.capacity} (over capacity)`
                      : `${matchedCageEval.cage.label}: ${matchedCageEval.ratioLabel}`}
                  </span>
                </div>
              )}
            </div>
          </div>

      {brokenParentWarning && (
        <p
          role="note"
          className="flex items-start gap-1.5 text-[11px] text-[var(--workspace-terracotta)]"
        >
          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            Both parents are recorded as non-Broken. A Broken animal can still come from a
            solid-looking carrier — check the genetics before you register it. This is a warning,
            not a block.
          </span>
        </p>
      )}
    </div>
  );
};
