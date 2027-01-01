/**
 * PART 1 — FOR HUMANS: /
 * PART 2 — FOR AI / DEVELOPERS: /
 */
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import React from 'react';
import { Check, Plus, Sparkles, X } from 'lucide-react';
import type { AnimalSaveDraft } from '../../domain/animalConflicts';
import { formatReadableDate, formatSexForSpecies, getSpeciesIdentifierLabels, getSpeciesParentLabels, isSameSpecies, YMD_DATE, collectSampleManagedAnimalIds, type Animal, type BiologicalSex, type BreedingRecord, type CageLocation, type SpeciesProfile, type WeightUnit } from '../../domain/models';
import { buildLittermateDraft } from '../../domain/cloneLittermateDraft';
import { getWeightInputError, getWeightInputMeta, parseWeightInputToGrams } from '../../domain/models/weightInput';
import { WeightField } from '../WeightUnitSelect';
import { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import { useAccessibleDialog } from '@utils/useAccessibleDialog';
import { breedSuggestionsForSpecies } from '../../domain/arbaBreeds';
import { BreedPicker } from '../BreedPicker';
import { NextTattooChip } from '../common/NextTattooChip';
import { DuplicateAnimalHint } from '../common/DuplicateAnimalHint';
import { findSimilarExistingAnimals } from '../../domain/duplicateAnimalHint';
import { SampleParentWarning, isSampleParentId } from '../SampleParentWarning';
import type { BenchQuickAddModalProps } from './useBenchQuickAddModalState';
import { useBenchQuickAddModalState } from './useBenchQuickAddModalState';

export function renderBenchQuickAddModalTop(s: ReturnType<typeof useBenchQuickAddModalState>) {
  const {
    baseId, submitLock, parentLabels, nameInputRef, dialogRef,
    name, setName, tattoo, setTattoo, breed, setBreed, sex, setSex,
    birthDateIso, setBirthDateIso, damId, setDamId, sireId, setSireId,
    selectedLitterId, setSelectedLitterId, weightInput, setWeightInput,
    entryWeightUnit, setEntryWeightUnit, cageLocation, setCageLocation,
    errorMessage, setErrorMessage, cloneStatusMessage, setCloneStatusMessage,
    cloneAfterSaveRef, formRef,
    idLabels, weightMeta, breedSuggestions, speciesAnimals, damCandidates,
    sireCandidates, sampleManagedIds, deferredName, deferredTattoo,
    duplicateSuggestions, sampleParentSelected, recentDamLitters, animalNameById,
    parsedWeightGrams, weightError, handleSelectLitter, submitBenchQuickAdd,
    open, onClose, speciesProfile, animals, breedings, cages, weightUnit,
    onSaveAnimal, onCreated, onOpenExistingAnimal,
    FIELD_LABEL_CLASS, FIELD_INPUT_CLASS, FIELD_INPUT_MONO_CLASS, FIELD_GRID_CLASS,
  } = s;
  return (
    <>
          {errorMessage && (
            <div
              role="alert"
              className="px-3 py-2 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-xs font-medium text-[var(--workspace-terracotta)]"
            >
              {errorMessage}
            </div>
          )}

          <div className={FIELD_GRID_CLASS}>
            <div>
              <label htmlFor={`${baseId}-name`} className={FIELD_LABEL_CLASS}>
                Name
              </label>
              <input
                ref={nameInputRef}
                id={`${baseId}-name`}
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Clover"
                className={FIELD_INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor={`${baseId}-tattoo`} className={FIELD_LABEL_CLASS}>
                {idLabels.shortLabel}
              </label>
              <input
                id={`${baseId}-tattoo`}
                type="text"
                value={tattoo}
                onChange={(e) => setTattoo(e.target.value)}
                placeholder={idLabels.placeholder}
                className={FIELD_INPUT_MONO_CLASS}
              />
              <NextTattooChip
                species={speciesProfile.name}
                animals={animals}
                isNewAnimal
                tattoo={tattoo}
                onFillTattoo={(nextValue) => setTattoo(nextValue)}
              />
            </div>
          </div>

          {duplicateSuggestions.length > 0 && (
            <DuplicateAnimalHint
              suggestions={duplicateSuggestions}
              onOpenExistingAnimal={onOpenExistingAnimal}
            />
          )}

          <div className={FIELD_GRID_CLASS}>
            <div className="sm:col-span-2">
              <BreedPicker
                baseId={`${baseId}-animal`}
                label="Breed"
                value={breed}
                onChange={setBreed}
                suggestions={breedSuggestions}
              />
            </div>

            <div>
              <label htmlFor={`${baseId}-sex`} className={FIELD_LABEL_CLASS}>
                Sex
              </label>
              <select
                id={`${baseId}-sex`}
                value={sex}
                onChange={(e) => setSex(e.target.value as BiologicalSex)}
                className={FIELD_INPUT_CLASS}
              >
                <option value="Female">{formatSexForSpecies('Female', speciesProfile)}</option>
                <option value="Male">{formatSexForSpecies('Male', speciesProfile)}</option>
                <option value="Unknown">{formatSexForSpecies('Unknown', speciesProfile)}</option>
              </select>
            </div>

            <div>
              <label htmlFor={`${baseId}-dob`} className={FIELD_LABEL_CLASS}>
                Birth Date
              </label>
              <input
                id={`${baseId}-dob`}
                type="date"
                value={birthDateIso}
                onChange={(e) => setBirthDateIso(e.target.value)}
                className={FIELD_INPUT_MONO_CLASS}
              />
            </div>
          </div>

          <div className={FIELD_GRID_CLASS}>
            <div>
              <label htmlFor={`${baseId}-dam`} className={FIELD_LABEL_CLASS}>
                {parentLabels.dam}
              </label>
              <select
                id={`${baseId}-dam`}
                value={damId}
                onChange={(e) => {
                  setDamId(e.target.value);
                  setSelectedLitterId('');
                }}
                className={FIELD_INPUT_CLASS}
              >
                <option value="">Unknown / Unset</option>
                {damCandidates.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} {d.tattoo ? `(${d.tattoo})` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor={`${baseId}-sire`} className={FIELD_LABEL_CLASS}>
                {parentLabels.sire}
              </label>
              <select
                id={`${baseId}-sire`}
                value={sireId}
                onChange={(e) => setSireId(e.target.value)}
                className={FIELD_INPUT_CLASS}
              >
                <option value="">Unknown / Unset</option>
                {sireCandidates.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} {s.tattoo ? `(${s.tattoo})` : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {sampleParentSelected && <SampleParentWarning />}

    </>
  );
}
