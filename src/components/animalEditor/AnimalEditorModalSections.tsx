/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Scrollable form sections of the animal editor modal (identity through save feedback).
 *
 * PART 1 — FOR HUMANS: The scrollable form sections of the animal editor modal, from identity through save feedback.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Composes the extracted field sections in the modal's form order.
 */
import { AnimalEditorSpeciesFields } from './AnimalEditorSpeciesFields';
import { AnimalEditorCustomFieldsSection } from './AnimalEditorCustomFieldsSection';
import { AnimalEditorOptionalDetailsFields, AnimalEditorDetailsFields } from './AnimalEditorDetailsFields';
import { AnimalEditorBasicsFields, AnimalEditorParentsFields } from './AnimalEditorBasicFields';
import { Ownership } from './Ownership';
import { AnimalEditorPhotoSection } from './AnimalEditorPhotoSection';
import { AnimalEditorSaveFeedback } from './AnimalEditorSaveFeedback';
import {
  AnimalEditorRemoteUpdateBanner, AnimalEditorIdentityFields,
  AnimalEditorDuplicateNote, AnimalEditorSexAndStatusFields,
} from '../herd/AnimalEditorSections';
import { NextTattooChip } from '../common/NextTattooChip';
import { DuplicateAnimalHint } from '../common/DuplicateAnimalHint';
import type { AnimalEditorModalModel } from './useAnimalEditorModalController';

export function AnimalEditorModalSections({ m, n }: { m: AnimalEditorModalModel; n: string }) {
  const {
    props, form, state, rules, speciesCustomFields, customFieldDraft, customFieldErrors,
    handleCustomFieldChange, cloneStatusMessage, cloneAfterSaveRef, duplicateSuggestions,
    checkCapacityThenSave, executeSave, reloadConflictAnimal,
  } = m;
  const {
    initialAnimal, speciesProfile, speciesAnimals, speciesCages, forcedSex,
    onOpenExistingAnimal, onOpenRecoveryBackups,
  } = props;
  const { name, setName, tattoo, setTattoo, archived, cullKind, status, culled } = form;
  const {
    C: idLabels, d: pendingWithdrawalWarning, e: setPendingWithdrawalWarning,
    f: pendingCapacityWarning, g: setPendingCapacityWarning, G: pendingEarNumberCollisions,
    H: setPendingEarNumberCollisions, I: submitGuardError, J: setSubmitGuardError,
    K: saveFailureAlertRef, L: concurrentConflict, l: submitLock, m: activeWithdrawal,
    N: nameInputRef, O: nameFieldError, P: setNameFieldError, U: pendingDuplicateTattoo,
    V: setPendingDuplicateTattoo, W: duplicateTattooAlertRef, X: duplicateTattooSaveAnywayRef,
    c1: remoteUpdatedWhileOpen, e1: applyLatestRemoteAnimalToForm, f1: stagedPhotos,
    g1: setStagedPhotos, h1: photosOffNotice, i1: isOptimizingPhotos, j1: photoError,
    k1: photoInputRef, l1: activePreset, m1: baseId, w1: handleSelectModalPhotos,
  } = state;
  const {
    b: cagesEnabled, c: cagesOccupancySummary, d: matchedCageEval, g: liveCageCapacityWarning,
    k: currentSireObj, l: currentDamObj, o: breedSpellingSuggestion, q: sexChangeMismatchError,
    t: earNumberCollisions, u: allSameSpeciesTattooPeers,
  } = rules;
  return (
    <>
      {cloneStatusMessage && (
        <p role="status" aria-live="polite" className="p-3 rounded-xl bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)]/60 text-xs font-medium text-[var(--workspace-ink)]">
          {cloneStatusMessage}
        </p>
      )}
      {m.draftRestored && (
        <p role="status" className="p-3 rounded-xl bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)]/50 text-xs font-medium text-[var(--workspace-ink)]">
          Draft restored — your typed entries are back. Save to keep them, or Discard changes to throw them away.
        </p>
      )}
      {remoteUpdatedWhileOpen && initialAnimal && !concurrentConflict && (
        <AnimalEditorRemoteUpdateBanner initialAnimal={initialAnimal} applyLatestRemoteAnimalToForm={applyLatestRemoteAnimalToForm} />
      )}
      <AnimalEditorIdentityFields
        baseId={baseId} name={name} setName={setName} nameInputRef={nameInputRef}
        idLabels={idLabels} tattoo={tattoo} setTattoo={setTattoo}
        setSubmitGuardError={setSubmitGuardError} nameError={nameFieldError}
        onTattooChange={() => { setPendingDuplicateTattoo(null); setNameFieldError(null); }}
        onTattooBlur={() => {
          if (!pendingEarNumberCollisions && earNumberCollisions.length > 0) {
            setPendingEarNumberCollisions(earNumberCollisions);
          }
        }}
        tattooHelper={
          <NextTattooChip
            species={speciesProfile.name} animals={speciesAnimals} isNewAnimal={!initialAnimal}
            tattoo={tattoo}
            onFillTattoo={(nextValue) => {
              setTattoo(nextValue); setSubmitGuardError(null);
              setPendingDuplicateTattoo(null); setNameFieldError(null);
            }}
          />
        }
      />

      {allSameSpeciesTattooPeers.length > 0 && (
        <AnimalEditorDuplicateNote tattoo={tattoo} allSameSpeciesTattooPeers={allSameSpeciesTattooPeers} speciesProfile={speciesProfile} />
      )}

      {!initialAnimal && duplicateSuggestions.length > 0 && (
        <DuplicateAnimalHint suggestions={duplicateSuggestions} onOpenExistingAnimal={onOpenExistingAnimal} />
      )}

      {pendingDuplicateTattoo && (
        <div ref={duplicateTattooAlertRef} role="alert" className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-xs font-medium text-[var(--workspace-ink)] flex flex-wrap items-center gap-2">
          <span>{pendingDuplicateTattoo}</span>
          <button
            ref={duplicateTattooSaveAnywayRef} type="button" disabled={submitLock.isSubmitting}
            onClick={() => void checkCapacityThenSave()}
            className="min-h-[32px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[11px] font-semibold hover:bg-[var(--workspace-subtle)] disabled:opacity-55"
          >
            Save anyway
          </button>
        </div>
      )}

      <AnimalEditorSexAndStatusFields
        {...form} baseId={baseId}
        breedingStatusesLocked={Boolean(archived) && cullKind === 'Hard'}
        forcedSex={forcedSex} speciesProfile={speciesProfile}
        sexChangeMismatchError={sexChangeMismatchError}
        setSubmitGuardError={setSubmitGuardError}
        setPendingWithdrawalWarning={setPendingWithdrawalWarning}
        setPendingCapacityWarning={setPendingCapacityWarning}
      />

      {/* The basics come first; paperwork a keeper may never need is folded away and labeled
          optional, so nothing is required that was not required before. */}
      <AnimalEditorOptionalDetailsFields f={form} s={state} />

      <AnimalEditorSpeciesFields
        {...form} speciesProfile={speciesProfile} speciesCages={speciesCages}
        cagesOccupancySummary={cagesOccupancySummary} matchedCageEval={matchedCageEval}
        liveCageCapacityWarning={liveCageCapacityWarning} baseId={baseId}
        sireVariety={currentSireObj?.variety} damVariety={currentDamObj?.variety}
        breedSpellingSuggestion={breedSpellingSuggestion}
        setPendingCapacityWarning={setPendingCapacityWarning}
      />

      <AnimalEditorBasicsFields f={form} s={state} />

      <AnimalEditorParentsFields f={form} r={rules} s={state} i={initialAnimal} p={speciesProfile} />

      <AnimalEditorDetailsFields f={form} r={rules} s={state} p={speciesProfile} n={n} />

      <AnimalEditorCustomFieldsSection
        fields={speciesCustomFields} values={customFieldDraft}
        errors={customFieldErrors} onChange={handleCustomFieldChange}
      />

      <Ownership p={[baseId, initialAnimal]} />

      <AnimalEditorPhotoSection
        inputRef={photoInputRef} stagedPhotos={stagedPhotos}
        isOptimizingPhotos={isOptimizingPhotos} photoError={photoError}
        maxDimension={activePreset.maxDimension} onSelectFiles={handleSelectModalPhotos}
        onRemovePhoto={(idx) => setStagedPhotos((prev) => prev.filter((_, i) => i !== idx))}
        photosOff={Boolean(photosOffNotice)}
      />

      <AnimalEditorSaveFeedback
        aw={activeWithdrawal} st={status} ia={initialAnimal} cu={culled}
        pww={pendingWithdrawalWarning} pcw={pendingCapacityWarning}
        ce={cagesEnabled} is={submitLock.isSubmitting} cc={concurrentConflict}
        sge={submitGuardError} sfar={saveFailureAlertRef}
        ocww={() => { cloneAfterSaveRef.current = false; setPendingWithdrawalWarning(null); }}
        ocws={() => void checkCapacityThenSave()}
        occw={() => { cloneAfterSaveRef.current = false; setPendingCapacityWarning(null); }}
        occsv={() => void executeSave()}
        orca={reloadConflictAnimal}
        ooca={() => void executeSave(true)}
        oorb={onOpenRecoveryBackups}
      />
    </>
  );
}
