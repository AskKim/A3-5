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

import { AlertTriangle } from 'lucide-react';
import React from 'react';
import { CageAssignmentCapacityWarning, CageOccupancyEvaluation } from '../../domain/alerts';
import {
  breedSuggestionsForSpecies,
  shouldWarnBrokenFromSolidParents,
  suggestVarietiesForBreed,
} from '../../domain/arbaBreeds';
import { SpeciesProfile } from '../../domain/models';
import { CageLocation } from '../../domain/models';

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

  return (
    <div className="space-y-2">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="sm:col-span-2">
              <label
                htmlFor={`${baseId}-breed`}
                className="block text-xs font-medium text-[var(--workspace-muted)] mb-1"
              >
                Breed
              </label>
              <input
                id={`${baseId}-breed`}
                type="text"
                list={`${baseId}-breed-suggestions`}
                value={breed}
                onChange={(e) => setBreed(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm"
              />
              <datalist id={`${baseId}-breed-suggestions`}>
                {breedSuggestions.map((b) => (
                  <option key={b} value={b} />
                ))}
              </datalist>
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
