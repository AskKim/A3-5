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
import { isAppRouteEnabled } from '@app/ModuleHider';
import { CageAssignmentCapacityWarning, CageOccupancyEvaluation } from '../../domain/alerts';
import {
  breedSuggestionsForSpecies,
  shouldWarnBrokenFromSolidParents,
  suggestVarietiesForBreed,
} from '../../domain/arbaBreeds';
import { SpeciesProfile } from '../../domain/models';
import { CageLocation } from '../../domain/models';
import { AnimalEditorCageField } from './AnimalEditorCageField';
import { BreedPicker } from '../BreedPicker';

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
  breedSpellingSuggestion,
  setPendingCapacityWarning,
}) => {
  const breedSuggestions = breedSuggestionsForSpecies(
    speciesProfile.name,
    speciesProfile.exampleBreeds
  );
  const varietySuggestions = suggestVarietiesForBreed(speciesProfile.name, breed);
  const brokenParentWarning = shouldWarnBrokenFromSolidParents(variety, sireVariety, damVariety);

  const cagesEnabled = isAppRouteEnabled('cages');

  return (
    <div className="space-y-2">
          <div className={`grid grid-cols-1 ${cagesEnabled ? 'sm:grid-cols-4' : 'sm:grid-cols-3'} gap-4`}>
            <div className="sm:col-span-2">
              <BreedPicker
                baseId={baseId}
                label="Breed"
                value={breed}
                onChange={setBreed}
                suggestions={breedSuggestions}
              />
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

            {cagesEnabled && (
              <AnimalEditorCageField
                baseId={baseId}
                speciesCages={speciesCages}
                cagesOccupancySummary={cagesOccupancySummary}
                matchedCageEval={matchedCageEval}
                liveCageCapacityWarning={liveCageCapacityWarning}
                cageLocation={cageLocation}
                setCageLocation={setCageLocation}
                setPendingCapacityWarning={setPendingCapacityWarning}
              />
            )}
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
