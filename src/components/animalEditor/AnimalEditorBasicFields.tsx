/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The animal editor's basic field group — birth date, weight and show legs — and the open parents block.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `AnimalEditorModal`; each component receives the shared form, rules and state objects, so the rendered DOM is unchanged.
 */

import { CalendarDays } from 'lucide-react';
import type { useAnimalEditorForm } from './useAnimalEditorForm';
import type { useAnimalEditorRules } from './useAnimalEditorRules';
import type { useAnimalEditorModalState } from './useAnimalEditorModalState';
import { splitIsoDateParts } from './useAnimalEditorModalState';
import {
  DETAILS_CLASS,
  FIELD_ERROR_CLASS,
  FIELD_LABEL_CLASS,
  INK_XS_SEMIBOLD_CLASS,
} from './animalEditorClasses';
import { AnimalEditorLineageParents } from '../herd/AnimalEditorSections';
import { RecordField } from '../RecordField';
import { WeightField } from '../WeightUnitSelect';
import { Animal, SpeciesProfile } from '../../domain/models';
import { isSampleTestingId } from '../../domain/models/helpers';

type Form = ReturnType<typeof useAnimalEditorForm>;
type Rules = ReturnType<typeof useAnimalEditorRules>;
type ModalState = ReturnType<typeof useAnimalEditorModalState>['state'];

export function AnimalEditorBasicsFields({ form, state }: { form: Form; state: ModalState }) {
const {
    birthDateIso, setBirthDateIso, weightInput,
    setWeightInput, legsCount, setLegsCount
  } = form;
const {
    m1: baseId, r: birthDateParts, s: setBirthDateParts,
    t: lastEmittedBirthDateIsoRef, u: birthPickerInputRef, v: birthMonthInputRef,
    w: birthDayInputRef, x: birthYearInputRef, y: selectBirthDatePart,
    z: handleBirthDatePartChange, A: openBirthDatePicker, n: weightUnit,
    o: setWeightUnit, p: weightMeta, q: weightError,
    B: showsEnabled, S: legsFieldError, T: setLegsFieldError
  } = state;
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <div>
        <div role="group" aria-labelledby={`${baseId}-birth-date-label`}>
          <label
            id={`${baseId}-birth-date-label`}
            htmlFor={`${baseId}-birth-date`}
            className={FIELD_LABEL_CLASS}
          >
            Birth Date
          </label>
          <div className="aad-date flex items-center w-full min-h-[42px] px-3 py-2 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm font-mono focus-within:ring-2 focus-within:ring-[var(--workspace-sage)]/40">
            <input
              id={`${baseId}-birth-date`}
              ref={birthMonthInputRef}
              type="text"
              inputMode="numeric"
              maxLength={2}
              placeholder="mm"
              aria-label="Birth month"
              value={birthDateParts.month}
              onFocus={selectBirthDatePart}
              onChange={(e) => handleBirthDatePartChange('month', e.target.value)}
              className="w-[2.5ch] min-h-6 min-w-6 bg-transparent text-center outline-none"
            />
            <span aria-hidden="true" className="px-0.5 text-[var(--workspace-muted)]">
              /
            </span>
            <input
              ref={birthDayInputRef}
              type="text"
              inputMode="numeric"
              maxLength={2}
              placeholder="dd"
              aria-label="Birth day"
              value={birthDateParts.day}
              onFocus={selectBirthDatePart}
              onChange={(e) => handleBirthDatePartChange('day', e.target.value)}
              className="w-[2.5ch] min-h-6 min-w-6 bg-transparent text-center outline-none"
            />
            <span aria-hidden="true" className="px-0.5 text-[var(--workspace-muted)]">
              /
            </span>
            <input
              ref={birthYearInputRef}
              type="text"
              inputMode="numeric"
              maxLength={4}
              placeholder="yyyy"
              aria-label="Birth year"
              value={birthDateParts.year}
              onFocus={selectBirthDatePart}
              onChange={(e) => handleBirthDatePartChange('year', e.target.value)}
              className="w-[4.5ch] min-h-6 bg-transparent outline-none"
            />
            <button
              type="button"
              aria-label="Choose a birth date"
              onClick={openBirthDatePicker}
              className="ml-auto min-h-[32px] min-w-[32px] -my-1 -mr-1 flex items-center justify-center rounded-md hover:bg-[var(--workspace-subtle)]"
            >
              <CalendarDays className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
          <input
            ref={birthPickerInputRef}
            type="date"
            tabIndex={-1}
            aria-hidden="true"
            value={birthDateIso}
            onChange={(e) => {
              lastEmittedBirthDateIsoRef.current = e.target.value;
              setBirthDateIso(e.target.value);
              setBirthDateParts(splitIsoDateParts(e.target.value));
            }}
            className="sr-only"
          />
        </div>
      </div>

      <RecordField
        htmlFor={`${baseId}-weight`}
        labelClassName={FIELD_LABEL_CLASS}
        label={<>Weight</>}
      >
        <WeightField
          id={`${baseId}-weight`}
          value={weightInput}
          unit={weightUnit}
          onValueChange={setWeightInput}
          onUnitChange={setWeightUnit}
          placeholder={weightMeta.placeholder}
          ariaInvalid={Boolean(weightError)}
          ariaDescribedBy={weightError ? `${baseId}-weight-error` : undefined}
        />
        {weightError && (
          <p
            id={`${baseId}-weight-error`}
            role="alert"
            className={FIELD_ERROR_CLASS}
          >
            {weightError}
          </p>
        )}
      </RecordField>

      {showsEnabled && (
        <RecordField
          htmlFor={`${baseId}-legs`}
          labelClassName={FIELD_LABEL_CLASS}
          label={<>Show Legs Won</>}
        >
          <input
            id={`${baseId}-legs`}
            type="number"
            min="0"
            max="99"
            value={legsCount}
            onChange={(e) => {
              setLegsCount(e.target.value);
              setLegsFieldError(null);
            }}
            aria-invalid={legsFieldError ? true : undefined}
            aria-describedby={legsFieldError ? `${baseId}-legs-error` : undefined}
            className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm font-mono tabular-nums"
          />
          {legsFieldError && (
            <p
              id={`${baseId}-legs-error`}
              role="alert"
              className={FIELD_ERROR_CLASS}
            >
              {legsFieldError}
            </p>
          )}
        </RecordField>
      )}
    </div>
  );
}

export function AnimalEditorParentsFields({
  form,
  rules,
  state,
  initialAnimal,
  speciesProfile,
}: {
  form: Form;
  rules: Rules;
  state: ModalState;
  initialAnimal: Animal | null;
  speciesProfile: SpeciesProfile;
}) {
const {
    includeArchivedParents, setIncludeArchivedParents, sireId,
    setSireId, damId, setDamId
  } = form;
const {
    m1: baseId, d1: sampleManagedIds
  } = state;
const {
    h: archivedParentCount, v: projectedCoi, i: sireCandidates,
    j: damCandidates, k: currentSireObj, l: currentDamObj,
    m: hasMismatchedCurrentSire, n: hasMismatchedCurrentDam
  } = rules;
  return (
    <>
      {/*
        Parents stay on the open form. They used to sit inside "More details (optional)",
        collapsed and about 1,048 px down the dialog, under a summary that never said the word
        "parent", so a keeper adding a second animal as the first one's parent could not find
        where a parent goes. The rest of that group (genetics, registry numbers and notes) stays
        folded.
      */}
      <section className={`${DETAILS_CLASS} px-4 pb-4 pt-3 space-y-1`}>
        <h3 className={INK_XS_SEMIBOLD_CLASS}>Parents</h3>
        <AnimalEditorLineageParents
          baseId={baseId}
          editingSampleAnimal={Boolean(initialAnimal && isSampleTestingId(initialAnimal.id))}
          sampleManagedIds={sampleManagedIds}
          speciesProfile={speciesProfile}
          archivedParentCount={archivedParentCount}
          includeArchivedParents={includeArchivedParents}
          setIncludeArchivedParents={setIncludeArchivedParents}
          projectedCoi={projectedCoi}
          sireId={sireId}
          setSireId={setSireId}
          sireCandidates={sireCandidates}
          currentSireObj={currentSireObj}
          hasMismatchedCurrentSire={hasMismatchedCurrentSire}
          damId={damId}
          setDamId={setDamId}
          damCandidates={damCandidates}
          currentDamObj={currentDamObj}
          hasMismatchedCurrentDam={hasMismatchedCurrentDam}
        />
      </section>
    </>
  );
}
