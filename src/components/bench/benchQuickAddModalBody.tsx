import { BreedPicker } from '../BreedPicker';
import { NextTattooChip } from '../common/NextTattooChip';
import { DuplicateAnimalHint } from '../common/DuplicateAnimalHint';
import { SampleParentWarning } from '../SampleParentWarning';
import type { BiologicalSex } from '../../domain/models';
import type { BenchQuickAddModalProps } from './useBenchQuickAddModalState';
import { Check, Sparkles } from 'lucide-react';
import { WeightField } from '../WeightUnitSelect';
import { useBenchQuickAddModalState, setQuickAddSessionWeightUnit } from './useBenchQuickAddModalState';
export function renderBenchQuickAddModalTop(s: ReturnType<typeof useBenchQuickAddModalState>) {
  const {
    baseId, submitLock, parentLabels, nameInputRef, dialogRef, name, setName, tattoo, setTattoo, breed,
    setBreed, sex, setSex, birthDateIso, setBirthDateIso, damId, setDamId, sireId, setSireId, selectedLitterId,
    setSelectedLitterId, weightInput, setWeightInput, entryWeightUnit, setEntryWeightUnit, cageLocation, setCageLocation, errorMessage, setErrorMessage, cloneStatusMessage,
    setCloneStatusMessage, cloneAfterSaveRef, formRef, idLabels, weightMeta, breedSuggestions, speciesAnimals, damCandidates, sireCandidates, sampleManagedIds,
    deferredName, deferredTattoo, duplicateSuggestions, sampleParentSelected, recentDamLitters, animalNameById, parsedWeightGrams, weightError, handleSelectLitter, submitBenchQuickAdd,
    open, onClose, speciesProfile, animals, breedings, cages, weightUnit, onSaveAnimal, onCreated, onOpenExistingAnimal,
    FIELD_LABEL_CLASS, FIELD_INPUT_CLASS, FIELD_INPUT_MONO_CLASS, FIELD_GRID_CLASS, formatReadableDate, formatSexForSpecies, getSpeciesIdentifierLabels, getSpeciesParentLabels, isSameSpecies, YMD_DATE,
    collectSampleManagedAnimalIds, breedSuggestionsForSpecies, findSimilarExistingAnimals, isSampleParentId, buildLittermateDraft, getWeightInputError, getWeightInputMeta, parseWeightInputToGrams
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
export function renderBenchQuickAddModalBottom(s: ReturnType<typeof useBenchQuickAddModalState>) {
  const {
    baseId, submitLock, parentLabels, nameInputRef, dialogRef, name, setName, tattoo, setTattoo, breed,
    setBreed, sex, setSex, birthDateIso, setBirthDateIso, damId, setDamId, sireId, setSireId, selectedLitterId,
    setSelectedLitterId, weightInput, setWeightInput, entryWeightUnit, setEntryWeightUnit, cageLocation, setCageLocation, errorMessage, setErrorMessage, cloneStatusMessage,
    setCloneStatusMessage, cloneAfterSaveRef, formRef, idLabels, weightMeta, breedSuggestions, speciesAnimals, damCandidates, sireCandidates, sampleManagedIds,
    deferredName, deferredTattoo, duplicateSuggestions, sampleParentSelected, recentDamLitters, animalNameById, parsedWeightGrams, weightError, handleSelectLitter, submitBenchQuickAdd,
    open, onClose, speciesProfile, animals, breedings, cages, weightUnit, onSaveAnimal, onCreated, onOpenExistingAnimal,
    FIELD_LABEL_CLASS, FIELD_INPUT_CLASS, FIELD_INPUT_MONO_CLASS, FIELD_GRID_CLASS, formatReadableDate, formatSexForSpecies, getSpeciesIdentifierLabels, getSpeciesParentLabels, isSameSpecies, YMD_DATE,
    collectSampleManagedAnimalIds, breedSuggestionsForSpecies, findSimilarExistingAnimals, isSampleParentId, buildLittermateDraft, getWeightInputError, getWeightInputMeta, parseWeightInputToGrams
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
              <span>{submitLock.isSubmitting ? 'Adding...' : 'Add & Open in Bench'}</span>
            </button>
          </div>
    </>
  );
}
