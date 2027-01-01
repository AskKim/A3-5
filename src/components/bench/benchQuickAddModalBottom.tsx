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
import { useBenchQuickAddModalState, setQuickAddSessionWeightUnit } from './useBenchQuickAddModalState';

export function renderBenchQuickAddModalBottom(s: ReturnType<typeof useBenchQuickAddModalState>) {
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
          {damId && recentDamLitters.length > 0 && (
            <div className="bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] rounded-xl p-3 space-y-2">
              <div className="text-xs font-semibold flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
                <span>Recent Litters for Dam (tap to link Sire &amp; Birth Date)</span>
              </div>
              <div className="space-y-1.5">
                {recentDamLitters.map((litter) => {
                  const litterDate = litter.actualBirthDateIso || litter.expectedDueDateIso;
                  const matchesBirthDate = Boolean(birthDateIso && litterDate && litterDate === birthDateIso);
                  const isPicked = selectedLitterId === litter.id;
                  const sireLabel =
                    animalNameById.get(litter.sireId) || litter.sireName || 'Unknown Sire';
                  const bornCount = (litter.liveCount || 0) + (litter.stillbornCount || 0);
                  return (
                    <button
                      key={litter.id}
                      type="button"
                      onClick={() => handleSelectLitter(litter)}
                      className={`w-full min-h-[44px] px-3 py-2 rounded-lg border text-left text-xs flex flex-wrap items-center justify-between gap-2 transition-colors ${
                        isPicked
                          ? 'bg-[var(--workspace-sage-tint)] border-[var(--workspace-sage)] font-semibold'
                          : matchesBirthDate
                            ? 'bg-[var(--workspace-sage-tint)]/55 border-[var(--workspace-sage)]/60'
                            : 'bg-[var(--workspace-surface)] border-[var(--workspace-border)] hover:border-[var(--workspace-sage)]'
                      }`}
                    >
                      <span className="truncate">
                        {litterDate ? formatReadableDate(litterDate) : `Bred ${formatReadableDate(litter.bredDateIso)}`}
                        {' · '}Sire: {sireLabel}
                        {bornCount > 0 ? ` · ${bornCount} born` : ''}
                      </span>
                      <span className="flex items-center gap-1 text-[11px] font-semibold text-[var(--workspace-sage)] shrink-0">
                        {matchesBirthDate && <span>Matches date</span>}
                        {isPicked && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className={FIELD_GRID_CLASS}>
            <div>
              <label htmlFor={`${baseId}-weight`} className={FIELD_LABEL_CLASS}>
                Weight
              </label>
              <WeightField
                id={`${baseId}-weight`}
                value={weightInput}
                unit={entryWeightUnit}
                onValueChange={setWeightInput}
                onUnitChange={(nextUnit) => {
                  setEntryWeightUnit(nextUnit);
                  setQuickAddSessionWeightUnit(nextUnit);
                }}
                placeholder={weightMeta.placeholder}
              />
            </div>

            {cages.length > 0 && (
              <div>
                <label htmlFor={`${baseId}-cage`} className={FIELD_LABEL_CLASS}>
                  Cage / Pen (optional)
                </label>
                <select
                  id={`${baseId}-cage`}
                  value={cageLocation}
                  onChange={(e) => setCageLocation(e.target.value)}
                  className={FIELD_INPUT_CLASS}
                >
                  <option value="">Unassigned</option>
                  {cages.map((c) => (
                    <option key={c.id} value={c.label}>
                      {c.section ? `${c.section} · ` : ''}
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {cloneStatusMessage && (
            <p
              role="status"
              aria-live="polite"
              className="px-3 py-2 rounded-lg bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)] text-xs font-medium text-[var(--workspace-ink)]"
            >
              {cloneStatusMessage}
            </p>
          )}

          <div
            data-dialog-footer=""
            className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-[var(--workspace-border)]"
          >
            <button
              type="button"
              disabled={submitLock.isSubmitting}
              onClick={onClose}
              className="min-h-11 px-4 py-2.5 rounded-xl border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold disabled:opacity-45"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={submitLock.isSubmitting}
              onClick={() => {
                if (submitLock.isSubmitting) return;
                cloneAfterSaveRef.current = true;
                formRef.current?.requestSubmit();
              }}
              className="min-h-11 px-4 py-2.5 rounded-xl border border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)] text-[var(--workspace-ink)] text-xs font-semibold hover:bg-[var(--workspace-subtle)] disabled:opacity-45"
            >
              Save &amp; Add Littermate
            </button>
            <button
              type="submit"
              disabled={submitLock.isSubmitting}
              onClick={() => {
                cloneAfterSaveRef.current = false;
              }}
              className="min-h-11 px-5 py-2.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-sm font-semibold inline-flex items-center gap-1.5 disabled:opacity-45"
            >
              <Check className="w-4 h-4" aria-hidden="true" />
              <span>{submitLock.isSubmitting ? 'Adding...' : 'Add & Open in Clipboard'}</span>
            </button>
          </div>
    </>
  );
}
