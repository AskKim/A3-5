/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The care and weight log entry form and its type-specific fields.
 * PART 2 — FOR AI / DEVELOPERS: Form markup split from `HerdCareJournalContent.tsx`.
 */
import type { Dispatch, RefObject, SetStateAction } from 'react';
import { Award, Loader2 } from 'lucide-react';
import { formatLegCount } from '@askkim/pedigree-shows/showResults';
import { ActionNotice } from '../ActionNotice';
import { WeightField } from '../WeightUnitSelect';
import {
  ULTRASOUND_RESULTS,
  addDaysIso,
  formatReadableDate,
  formatWeight,
  recordDateRefusalMessage,
  recordDateUpperBoundIso,
  todayDateIso,
} from '../../domain/models';
import type { CareLogType, UltrasoundResult, WeightUnit } from '../../domain/models';
import { parseWeightInputToGrams } from '../../domain/models/weightInput';
import type { useActionNotice } from '@utils/useActionNotice';
import { CLASSES, type HerdCareJournalProps } from './herdCareJournalShared';

export function HerdCareJournalForm(
  journal: HerdCareJournalProps,
  activeWeightUnit: WeightUnit,
  activeWeightMeta: { placeholder: string; shortUnit: string },
  weightInputError: string | null,
  weightRefusal: boolean,
  setWeightRefusal: Dispatch<SetStateAction<boolean>>,
  dateRefusal: string | null,
  setDateRefusal: Dispatch<SetStateAction<string | null>>,
  dateInputRef: RefObject<HTMLInputElement | null>,
  weightInputRef: RefObject<HTMLInputElement | null>,
  logToggleRef: RefObject<HTMLButtonElement | null>,
  showsEnabled: boolean,
  careLogTypes: readonly CareLogType[],
  recordCareJournalShowLeg: () => Promise<void>,
  showLegSubmitLock: HerdCareJournalProps['careLogSubmitLock'],
  showLegNotice: ReturnType<typeof useActionNotice>,
  dictationSupported: boolean,
  dictating: boolean,
  dictationPreview: string,
  setDictationPreview: (value: string) => void,
  dictationStatus: string,
  startDictation: () => void,
  stopDictation: () => void,
  insertDictation: () => void
) {
  const {
    activeAnimal,
    setShowLogForm,
    logType,
    setLogType,
    logDateIso,
    setLogDateIso,
    logWeightInput,
    setLogWeightInput,
    setLogWeightUnit,
    logTitle,
    setLogTitle,
    currentLegCount,
    logNotes,
    setLogNotes,
    logMedicationName,
    setLogMedicationName,
    logDosage,
    setLogDosage,
    logAdministrationRoute,
    setLogAdministrationRoute,
    logWithdrawalDays,
    setLogWithdrawalDays,
    logBodyConditionScore,
    setLogBodyConditionScore,
    logFamachaScore,
    setLogFamachaScore,
    editingCareLogId,
    logFecalEggCount,
    setLogFecalEggCount,
    logUltrasoundResult,
    setLogUltrasoundResult,
    logUltrasoundFetalCount,
    setLogUltrasoundFetalCount,
    careLogSubmitLock,
    resetLogFields,
    submitCareLog,
  } = journal;

  return (
    <form
      noValidate
      aria-label="Log weight or care"
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          resetLogFields();
          setShowLogForm(false);
          logToggleRef.current?.focus();
        }
      }}
      onSubmit={(event) => {
        const dateMessage = recordDateRefusalMessage(
          logDateIso,
          activeAnimal.birthDateIso,
          undefined,
          +logWithdrawalDays
        );
        if (dateMessage) {
          event.preventDefault();
          setDateRefusal(dateMessage);
          dateInputRef.current?.focus();
          return;
        }
        if (
          logType === 'Weight Check' &&
          (weightInputError !== null ||
            parseWeightInputToGrams(logWeightInput, activeWeightUnit) <= 0)
        ) {
          event.preventDefault();
          setWeightRefusal(true);
          weightInputRef.current?.focus();
          return;
        }
        void submitCareLog(event);
      }}
      className={`k p-1 sm:p-4 rounded-xl ${CLASSES.m} ${CLASSES.k} space-y-3 text-xs`}
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
        <label className={CLASSES.j}>
          Care or weight log entry type
          <select
            value={logType}
            onChange={(e) => setLogType(e.target.value as CareLogType)}
            className={CLASSES.c}
          >
            {careLogTypes.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>
        <div>
          <label htmlFor="care-log-date" className={CLASSES.j}>
            Entry date
          </label>
          <input
            id="care-log-date"
            ref={dateInputRef}
            type="date"
            min={activeAnimal.birthDateIso || undefined}
            max={recordDateUpperBoundIso()}
            value={logDateIso}
            aria-invalid={dateRefusal ? true : undefined}
            aria-describedby={dateRefusal ? 'care-log-date-error' : undefined}
            onChange={(e) => {
              setDateRefusal(null);
              setLogDateIso(e.target.value);
            }}
            className={`block w-full ${CLASSES.q} px-2.5 py-1 ${CLASSES.t} ${CLASSES.n} ${CLASSES.k} font-mono`}
          />
          {dateRefusal && (
            <p
              id="care-log-date-error"
              role="alert"
              className={`mt-1 ${CLASSES.s} ${CLASSES.p}`}
            >
              {dateRefusal}
            </p>
          )}
        </div>
        <div>
          <label htmlFor="care-log-weight" className={CLASSES.j}>
            Weight
          </label>
          <WeightField
            id="care-log-weight"
            inputRef={weightInputRef}
            value={logWeightInput}
            unit={activeWeightUnit}
            onValueChange={(value) => {
              setWeightRefusal(false);
              setLogWeightInput(value);
            }}
            onUnitChange={(nextUnit) => {
              setLogWeightUnit?.(nextUnit);
              setWeightRefusal(false);
            }}
            placeholder={activeWeightMeta.placeholder}
            ariaInvalid={weightRefusal || Boolean(weightInputError)}
            ariaDescribedBy={
              weightRefusal || weightInputError ? 'care-log-weight-error' : undefined
            }
          />
        </div>
      </div>
      {(() => {
        // One line under the weight box: the refusal when the save was held back, or the plain
        // reading of what was typed. The stored value stays in grams either way.
        if (weightInputError) {
          return (
            <p id="care-log-weight-error" role="alert" className={CLASSES.g}>
              {weightInputError}
            </p>
          );
        }
        if (weightRefusal) {
          return (
            <p id="care-log-weight-error" role="alert" className={CLASSES.g}>
              {`Type a weight in ${activeWeightMeta.shortUnit} (for example ${activeWeightMeta.placeholder.replace('e.g. ', '')}). Nothing saved.`}
            </p>
          );
        }
        const grams = parseWeightInputToGrams(logWeightInput, activeWeightUnit);
        if (!(/(oz|ounce|lb|pound|kg|g\b)/i.test(logWeightInput) && grams > 0)) return null;
        return (
          <p className={CLASSES.h}>
            {logWeightInput.trim()} = {formatWeight(grams, activeWeightUnit)}
          </p>
        );
      })()}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
        <label className={CLASSES.j}>
          Short note (optional)
          <input
            type="text"
            placeholder="Short note (e.g. 12-week weight check)"
            value={logTitle}
            onChange={(e) => setLogTitle(e.target.value)}
            className={CLASSES.c}
          />
        </label>
        {showsEnabled && !editingCareLogId && (
          <div className="flex flex-wrap items-center gap-2 px-2">
            <button
              type="button"
              disabled={showLegSubmitLock.isSubmitting}
              aria-busy={showLegSubmitLock.isSubmitting}
              aria-describedby="show-leg-save-note"
              onClick={() => void recordCareJournalShowLeg()}
              className={`${CLASSES.q} px-3 py-2 ${CLASSES.t} border border-[var(--workspace-terracotta)] bg-[var(--workspace-terracotta-tint)]/50 text-[var(--workspace-ink)] hover:brightness-105 text-xs font-semibold inline-${CLASSES.u} justify-center gap-1.5 text-left disabled:opacity-65 disabled:pointer-events-none`}
            >
              {showLegSubmitLock.isSubmitting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
              ) : (
                <Award
                  className="w-3.5 h-3.5 text-[var(--workspace-terracotta)] shrink-0"
                  aria-hidden="true"
                />
              )}
              <span>Earned Official Show Leg (+1 leg)</span>
            </button>
            <span className={`${CLASSES.s} font-medium tabular-nums ${CLASSES.l}`}>
              {formatLegCount(currentLegCount)} now
            </span>
            <p
              id="show-leg-save-note"
              className={`w-full ${CLASSES.s} leading-relaxed ${CLASSES.l}`}
            >
              Saves the leg now as its own entry. Save Entry saves the form; leaving this alone
              adds no leg.
            </p>
          </div>
        )}
      </div>
      {showsEnabled && !editingCareLogId && (
        <ActionNotice notice={showLegNotice.notice} onDismiss={showLegNotice.dismiss} />
      )}
      <label className={CLASSES.j}>
        More details (optional)
        <input
          type="text"
          placeholder="Anything else to remember"
          value={logNotes}
          onChange={(e) => setLogNotes(e.target.value)}
          className={CLASSES.c}
        />
      </label>

      {dictationSupported && (
        <div className={`space-y-2 ${CLASSES.t} ${CLASSES.k} ${CLASSES.m} p-2.5`}>
          <div className="flex flex-wrap items-center gap-2">
            <span className={`text-xs font-medium ${CLASSES.l}`}>Dictate a note</span>
            <button
              type="button"
              onClick={dictating ? stopDictation : startDictation}
              className={`${CLASSES.q} px-3 py-1.5 ${CLASSES.t} ${CLASSES.k} ${CLASSES.n} text-xs font-semibold`}
            >
              {dictating ? 'Stop dictation' : 'Dictate'}
            </button>
            <button
              type="button"
              onClick={insertDictation}
              disabled={!dictationPreview.trim()}
              className={`${CLASSES.q} px-3 py-1.5 ${CLASSES.t} bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold disabled:opacity-50`}
            >
              Use dictated text
            </button>
          </div>
          <label htmlFor="care-dictation-preview" className={`block text-xs font-medium ${CLASSES.l}`}>
            Dictated preview (review and edit before saving)
          </label>
          <textarea
            id="care-dictation-preview"
            value={dictationPreview}
            onChange={(e) => setDictationPreview(e.target.value)}
            rows={3}
            className={`w-full ${CLASSES.q} px-2.5 py-1.5 ${CLASSES.t} ${CLASSES.n} ${CLASSES.k} text-xs`}
          />
          <p role="status" aria-live="polite" className={`text-xs ${CLASSES.l}`}>
            {dictationStatus}
          </p>
        </div>
      )}

      {logType === 'Health / Vet' && (
        <div className={CLASSES.e}>
          <div className={CLASSES.f}>
            Medication &amp; Withdrawal Details
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
            <input
              type="text"
              aria-label="Medication or vaccine name"
              placeholder="Medication / vaccine name"
              value={logMedicationName}
              onChange={(e) => setLogMedicationName(e.target.value)}
              className={CLASSES.d}
            />
            <input
              type="text"
              aria-label="Dosage"
              placeholder="Dosage (e.g. 0.5 mL)"
              value={logDosage}
              onChange={(e) => setLogDosage(e.target.value)}
              className={CLASSES.d}
            />
            <div>
              <input
                type="text"
                aria-label="Administration route"
                list="care-admin-route-suggestions"
                placeholder="Route (e.g. Oral, SubQ)"
                value={logAdministrationRoute}
                onChange={(e) => setLogAdministrationRoute(e.target.value)}
                className={`w-full ${CLASSES.q} px-2.5 py-1 ${CLASSES.t} ${CLASSES.m} ${CLASSES.k}`}
              />
              <datalist id="care-admin-route-suggestions">
                <option value="Oral" />
                <option value="SubQ" />
                <option value="IM" />
                <option value="Topical" />
                <option value="Ear / Drops" />
              </datalist>
            </div>
            <input
              type="number"
              aria-label="Withdrawal days"
              min="0"
              max="365"
              placeholder="Withdrawal days"
              value={logWithdrawalDays}
              onChange={(e) => setLogWithdrawalDays(e.target.value)}
              className={CLASSES.a}
            />
          </div>
          {(Number(logWithdrawalDays) || 0) > 0 && (logDateIso || todayDateIso()) && (
            <div className={`${CLASSES.s} font-mono text-[var(--workspace-terracotta)]`}>
              Withdrawal clears:{' '}
              {formatReadableDate(
                addDaysIso(
                  logDateIso || todayDateIso(),
                  Math.round(Number(logWithdrawalDays) || 0)
                )
              )}
            </div>
          )}
        </div>
      )}

      {logType === 'Health Score / BCS' && (
        <div className={CLASSES.e}>
          <div className={CLASSES.f}>
            Body Condition &amp; Parasite Scores
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="number"
              aria-label="Body condition score"
              aria-describedby="care-log-bcs-scale"
              step="0.5"
              min="0"
              max="9"
              placeholder="BCS (1–9 scale)"
              value={logBodyConditionScore}
              onChange={(e) => setLogBodyConditionScore(e.target.value)}
              className={CLASSES.a}
            />
            <input
              type="number"
              aria-label="FAMACHA eye score"
              step="1"
              min="0"
              max="5"
              placeholder="FAMACHA eye score (1–5)"
              value={logFamachaScore}
              onChange={(e) => setLogFamachaScore(e.target.value)}
              className={CLASSES.a}
            />
            <input
              type="number"
              aria-label="Fecal Egg Count (EPG)"
              step="1"
              min="0"
              placeholder="Fecal Egg Count (EPG)"
              value={logFecalEggCount}
              onChange={(e) => setLogFecalEggCount(e.target.value)}
              className={CLASSES.a}
            />
          </div>
          <p id="care-log-bcs-scale" className={CLASSES.h}>
            1–9 scale: 1 = thin, 5 = ideal, 9 = obese
          </p>
        </div>
      )}

      {(logType === 'Ultrasound' || logType === 'Palpation') && (
        <div className={CLASSES.e}>
          <div className={CLASSES.f}>
            {logType === 'Ultrasound' ? 'Ultrasound Scan Result' : 'Palpation Finding'}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <select
              aria-label="Scan or palpation result"
              value={logUltrasoundResult}
              onChange={(e) =>
                setLogUltrasoundResult(e.target.value as UltrasoundResult)
              }
              className={CLASSES.d}
            >
              {ULTRASOUND_RESULTS.map((opt) => (
                <option key={opt.value || 'none'} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <input
              type="number"
              aria-label="Estimated offspring count"
              min="0"
              max="30"
              placeholder="Estimated offspring count (optional)"
              value={logUltrasoundFetalCount}
              onChange={(e) => setLogUltrasoundFetalCount(e.target.value)}
              className={CLASSES.a}
            />
          </div>
        </div>
      )}

      <div className={`sticky l z-(--z-sticky) flex justify-end gap-3 rounded-xl ${CLASSES.m}/95 backdrop-blur-sm p-1 shadow-md`}>
        <button
          type="button"
          disabled={careLogSubmitLock.isSubmitting}
          onClick={() => {
            resetLogFields();
            setShowLogForm(false);
          }}
          className={`min-h-[48px] px-4 py-2 ${CLASSES.t} ${CLASSES.k} disabled:opacity-50`}
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={careLogSubmitLock.isSubmitting}
          aria-busy={careLogSubmitLock.isSubmitting}
          className={`min-h-[48px] px-4 py-2 ${CLASSES.t} bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] font-semibold inline-${CLASSES.u} gap-1.5 disabled:opacity-65`}
        >
          {careLogSubmitLock.isSubmitting && (
            <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
          )}
          {careLogSubmitLock.isSubmitting ? 'Saving...' : 'Save Entry'}
        </button>
      </div>
    </form>
  );
}
