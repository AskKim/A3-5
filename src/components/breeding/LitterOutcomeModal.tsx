/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The litter and birth outcome dialog: status, counts, ultrasound, milestones, offspring drafts, tattoo-conflict override and post-birth task shifting.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `BreedingScreen`; every hook, handler, lock and gate stays in the screen's
 * bindings hook, and this panel takes a `Pick<BreedingBindings, …>` slice. Its one piece of local
 * state is the ultrasound disclosure's open flag, derived from the record it opens on.
 */

import { useEffect, useRef, useState, type FocusEvent } from 'react';
import { AlertTriangle, ChevronDown, FileText, Loader2, Plus, Trash2, X } from 'lucide-react';
import {
  dueBeforeBredError,
  kindlingAfterTodayError,
  kindlingBeforeBreedingError,
  weaningBeforeKindlingError,
} from '../../domain/models/breedingDateRules';
import { litterKitCountMessage, type LitterKitCountResult } from '../../domain/animalConflicts';
import { formatPairingLabel } from '../../domain/pairingLabel';
import {
  BiologicalSex,
  BREEDING_STATUSES,
  BreedingStatus,
  formatBreedingStatusForSpecies,
  formatReadableDate,
  formatSexForSpecies,
  formatWeight,
  normalizeUltrasoundResult,
  pluralizeSpeciesLabel,
  todayDateIso,
  ULTRASOUND_RESULTS,
  UltrasoundResult,
} from '../../domain/models';
import { getWeightInputMeta, parseWeightInputToGrams } from '../../domain/models/weightInput';

import { isAppRouteEnabled } from '../../app/ModuleHider';
import { DialogScrollBody, DialogShell } from '../DialogShell';
import { WeightField } from '../WeightUnitSelect';
import { ModuleOwned } from '../ModuleOwned';

import type { BreedingBindings } from './useBreedingBindings';
import { juniorAgeMonthsForSpecies } from '../../domain/models/helpers';

export type LitterOutcomeModalProps = Pick<
  BreedingBindings,
  | 'baseId'
  | 'closeOutcomeModal'
  | 'editingRecord'
  | 'effectiveWeightUnit'
  | 'hasLitterTattooConflict'
  | 'idLabels'
  | 'litterTattooConflicts'
  | 'notes'
  | 'outBirthIso'
  | 'outConflictError'
  | 'onGoToHerd'
  | 'outExistingLitterKitCount'
  | 'outFostered'
  | 'outKitCount'
  | 'outKitInheritance'
  | 'outLive'
  | 'outAddKitsToHerd'
  | 'setAddKitsToHerd'
  | 'outMilestones'
  | 'outNotes'
  | 'outOffspringDrafts'
  | 'outOverrideInput'
  | 'outRegisterCount'
  | 'outShiftPostBirthTasks'
  | 'outStatus'
  | 'outStillborn'
  | 'outUltrasoundDateIso'
  | 'outUltrasoundFetalCount'
  | 'outUltrasoundProjectedDueIso'
  | 'outUltrasoundResult'
  | 'outWeaned'
  | 'outWeanedDateIso'
  | 'outcomeDialogRef'
  | 'outcomeMissedCleanupCount'
  | 'outcomeStalePostBirth'
  | 'outcomeSubmitLock'
  | 'setBreedingCertPreview'
  | 'setOutBirthIso'
  | 'setOutConflictError'
  | 'setOutFostered'
  | 'setOutLive'
  | 'setOutMilestones'
  | 'setOutNotes'
  | 'setOutOffspringDrafts'
  | 'setOutOverrideInput'
  | 'setOutShiftPostBirthTasks'
  | 'setOutStatus'
  | 'setOutStillborn'
  | 'setOutUltrasoundDateIso'
  | 'setOutUltrasoundFetalCount'
  | 'setOutUltrasoundProjectedDueIso'
  | 'setOutUltrasoundResult'
  | 'setOutWeaned'
  | 'setOutWeanedDateIso'
  | 'speciesProfile'
  | 'status'
  | 'submitOutcome'
  | 'syncOffspringDraftCount'
  | 'weightInputMeta'
>;

export function LitterOutcomeModal(props: LitterOutcomeModalProps) {
  const { onGoToHerd, outAddKitsToHerd, setAddKitsToHerd, baseId, closeOutcomeModal, editingRecord, effectiveWeightUnit, hasLitterTattooConflict, idLabels, litterTattooConflicts, notes, outBirthIso, outConflictError, outExistingLitterKitCount, outFostered, outKitCount, outKitInheritance, outLive, outMilestones, outNotes, outOffspringDrafts, outOverrideInput, outRegisterCount, outShiftPostBirthTasks, outStatus, outStillborn, outUltrasoundDateIso, outUltrasoundFetalCount, outUltrasoundProjectedDueIso, outUltrasoundResult, outWeaned, outWeanedDateIso, outcomeDialogRef, outcomeMissedCleanupCount, outcomeStalePostBirth, outcomeSubmitLock, setBreedingCertPreview, setOutBirthIso, setOutConflictError, setOutFostered, setOutLive, setOutMilestones, setOutNotes, setOutOffspringDrafts, setOutOverrideInput, setOutShiftPostBirthTasks, setOutStatus, setOutStillborn, setOutUltrasoundDateIso, setOutUltrasoundFetalCount, setOutUltrasoundProjectedDueIso, setOutUltrasoundResult, setOutWeaned, setOutWeanedDateIso, speciesProfile, status, submitOutcome, syncOffspringDraftCount, weightInputMeta } = props;
  // A numeric box should let the keeper type straight over the old number on a tap.
  const selectAllOnFocus = (event: FocusEvent<HTMLInputElement>) => {
    event.currentTarget.select();
  };
  // The counts are animals, not grams: each label names the species' own word for its young
  // (Kit for a rabbit), so no field can be read as a weight.
  const young = pluralizeSpeciesLabel(speciesProfile.offspringLabel).toLowerCase();
  // A birth far from the projected due date is usually a typo in one of the two dates. It is a
  // warning, never a block: a keeper with a genuinely early or late litter keeps their date.
  const dueDateIso = editingRecord?.expectedDueDateIso ?? '';
  const birthGapDays =
    dueDateIso && outBirthIso
      ? Math.round((Date.parse(outBirthIso) - Date.parse(dueDateIso)) / 86_400_000)
      : Number.NaN;
  const gapDays = Math.abs(birthGapDays);
  const birthGapWarning =
    gapDays > 7
      ? `${formatReadableDate(outBirthIso)} is ${gapDays} days ${
          birthGapDays > 0 ? 'after' : 'before'
        } the due date (${formatReadableDate(dueDateIso)}).`
      : null;
  const needsBirthDate = outStatus === 'Born' || outStatus === 'Weaned';
  // The dates that cannot be true, named once next to the field they belong to rather than in a
  // paragraph at the top of the form. `submitOutcome` refuses on the same sentences.
  const bredDateIso = editingRecord?.bredDateIso ?? '';
  const kindlingDateMessage = kindlingBeforeBreedingError(bredDateIso, outBirthIso);
  const kindlingFutureMessage = kindlingAfterTodayError(outBirthIso, todayDateIso());
  const emptyBirthDateMessage =
    needsBirthDate && !outBirthIso
      ? `Pick the actual ${speciesProfile.birthEventLabel.toLowerCase()} date before saving.`
      : null;
  const birthDateFieldMessage =
    kindlingDateMessage || kindlingFutureMessage || emptyBirthDateMessage;
  const birthDateMessageIsError = Boolean(
    kindlingDateMessage ||
      kindlingFutureMessage ||
      (emptyBirthDateMessage && outConflictError === emptyBirthDateMessage)
  );
  const usDueDateMessage = dueBeforeBredError(bredDateIso, outUltrasoundProjectedDueIso);
  const weaningDateMessage = weaningBeforeKindlingError(outBirthIso, outWeanedDateIso);
  const weaningDateErrorId = `${baseId}-out-weaned-date-error`;
  const offeredKitsForCopy = Math.min(16, outKitCount.recordCount ?? 0);
  const kitCountPrompt = outKitCount.needsAnswer
    ? litterKitCountMessage(outKitCount as LitterKitCountResult, speciesProfile.offspringLabel.toLowerCase() || 'kit')
    : null;
  const keptKitsForCopy = Math.min(outExistingLitterKitCount, offeredKitsForCopy);
  const addedKitsForCopy = Math.max(0, offeredKitsForCopy - outExistingLitterKitCount);
  const birthDateErrorId = `${baseId}-out-birth-error`;
  const usDueErrorId = `${baseId}-out-us-due-error`;
  const ultrasoundPanelId = `${baseId}-out-us-panel`;
  // Folded closed for a rabbit workspace, open for every other species, and always open when the
  // record already carries a scan so a saved ultrasound is never hidden. Keyed on the record id so
  // opening a second record never inherits the first one's fold state.
  const [ultrasoundOpen, setUltrasoundOpen] = useState(false);
  const editingRecordId = editingRecord?.id ?? '';
  // Zero live and zero stillborn is a real outcome for some litters and a slipped key for others.
  // The save waits for the keeper's word, and a count that changes asks again.
  const zeroKits =
    (outStatus === 'Born' || outStatus === 'Weaned') &&
    Math.max(0, Math.round(Number(outLive) || 0)) === 0 &&
    Math.max(0, Math.round(Number(outStillborn) || 0)) === 0;
  const [zeroKitsAsk, setZeroKitsAsk] = useState(false);
  const zeroKitsConfirmedRef = useRef(false);
  const outcomeFormRef = useRef<HTMLFormElement | null>(null);
  useEffect(() => {
    zeroKitsConfirmedRef.current = false;
    setZeroKitsAsk(false);
  }, [editingRecordId, outLive, outStillborn, outStatus]);
  useEffect(() => {
    if (!editingRecord) return;
    const recordHasUltrasound = Boolean(
      editingRecord.ultrasoundDateIso ||
        normalizeUltrasoundResult(editingRecord.ultrasoundResult) ||
        (editingRecord.ultrasoundFetalCount ?? 0) > 0 ||
        editingRecord.ultrasoundProjectedDueIso
    );
    const isRabbitWorkspace = speciesProfile.name.trim().toLowerCase() === 'rabbit';
    setUltrasoundOpen(recordHasUltrasound || !isRabbitWorkspace);
    // `editingRecord` is read fresh; only the record identity may re-seed the fold state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editingRecordId, speciesProfile.name]);
  return (
    <>
    {/* Litter / Birth Outcome Modal */}
    {editingRecord && (
      <DialogShell
        dialogRef={outcomeDialogRef}
        ariaLabel="Update Kindling"
        onBackdropDismiss={closeOutcomeModal}
        className="fixed inset-0 kb-overlay z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center"
      >
        <form
          ref={outcomeFormRef}
          onSubmit={(event) => {
            if (zeroKits && !zeroKitsConfirmedRef.current) {
              event.preventDefault();
              setZeroKitsAsk(true);
              return;
            }
            void submitOutcome(event);
          }}
          className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl w-full max-w-lg kb-sheet-90vh flex flex-col overflow-hidden"
        >
          <div className="flex items-start justify-between gap-3 px-6 py-4 border-b border-[var(--workspace-border)] shrink-0">
            <h3 className="font-display text-lg font-semibold">
              Update {speciesProfile.birthEventLabel}:{' '}
              {formatPairingLabel(editingRecord.damName, editingRecord.sireName)}
            </h3>
            <button
              type="button"
              disabled={outcomeSubmitLock.isSubmitting}
              onClick={closeOutcomeModal}
              aria-label="Close Update Kindling dialog"
              className="min-h-[40px] min-w-[40px] rounded-lg hover:bg-[var(--workspace-subtle)] flex items-center justify-center shrink-0 disabled:opacity-55"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          <DialogScrollBody className="p-2 sm:p-6" contentClassName="space-y-4">

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label
                htmlFor={`${baseId}-out-status`}
                className="block text-[var(--workspace-muted)] mb-1"
              >
                Status
              </label>
              <select
                id={`${baseId}-out-status`}
                value={outStatus}
                onChange={(e) => {
                  const next = e.target.value as BreedingStatus;
                  setOutStatus(next);
                  // Fill today, never the future due date: the due date is a projection, not a fact.
                  if ((next === 'Born' || next === 'Weaned') && !outBirthIso) {
                    setOutBirthIso(editingRecord.actualBirthDateIso || todayDateIso());
                    setOutConflictError(null);
                  }
                }}
                className="w-full min-h-[40px] px-2.5 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
              >
                {BREEDING_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {formatBreedingStatusForSpecies(st, speciesProfile)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor={`${baseId}-out-birth`}
                className="block text-[var(--workspace-muted)] mb-1"
              >
                Actual {speciesProfile.birthEventLabel} Date
              </label>
              <input
                id={`${baseId}-out-birth`}
                type="date"
                value={outBirthIso}
                onChange={(e) => {
                  setOutBirthIso(e.target.value);
                  setOutConflictError(null);
                }}
                aria-invalid={birthDateFieldMessage ? true : undefined}
                aria-describedby={birthDateFieldMessage ? birthDateErrorId : undefined}
                className="w-full min-h-[40px] px-2.5 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] font-mono"
              />
              {birthDateFieldMessage && (
                <p
                  id={birthDateErrorId}
                  role={birthDateMessageIsError ? 'alert' : undefined}
                  className={`mt-1 text-[11px] ${
                    birthDateMessageIsError
                      ? 'font-semibold text-[var(--workspace-danger)]'
                      : 'text-[var(--workspace-muted)]'
                  }`}
                >
                  {birthDateFieldMessage}
                </p>
              )}
              {birthGapWarning && !kindlingFutureMessage && !kindlingDateMessage && (
                <p role="status" className="mt-1 text-[11px] text-[var(--workspace-terracotta)]">
                  {birthGapWarning}
                </p>
              )}
              {outConflictError &&
                outConflictError !== emptyBirthDateMessage &&
                outConflictError !== kindlingDateMessage &&
                outConflictError !== kindlingFutureMessage &&
                outConflictError !== weaningDateMessage &&
                !(outOffspringDrafts.length > 0 && hasLitterTattooConflict) && (
                  <p
                    role="alert"
                    className="mt-1 text-[11px] font-semibold text-[var(--workspace-danger)]"
                  >
                    {outConflictError}
                  </p>
                )}
            </div>
            <div className="col-span-2 min-w-0 sm:col-span-1">
              <label
                htmlFor={`${baseId}-out-weaned-date`}
                className="block text-[var(--workspace-muted)] mb-1"
              >
                Weaning Date
              </label>
              <input
                id={`${baseId}-out-weaned-date`}
                type="date"
                value={outWeanedDateIso}
                onChange={(e) => {
                  setOutWeanedDateIso(e.target.value);
                  setOutConflictError(null);
                }}
                aria-invalid={weaningDateMessage ? true : undefined}
                aria-describedby={weaningDateMessage ? weaningDateErrorId : undefined}
                className="w-full min-w-0 min-h-[40px] px-2.5 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] font-mono"
              />
              {weaningDateMessage && (
                <p
                  id={weaningDateErrorId}
                  role="alert"
                  className="mt-1 text-[11px] font-semibold text-[var(--workspace-danger)]"
                >
                  {weaningDateMessage}
                </p>
              )}
            </div>
          </div>

          {outcomeStalePostBirth.staleEntries.length > 0 && (
            <label className="flex items-start gap-2.5 p-3 rounded-xl bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)]/50 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={outShiftPostBirthTasks}
                onChange={(e) => setOutShiftPostBirthTasks(e.target.checked)}
                className="mt-0.5 accent-[var(--workspace-sage)]"
              />
              <span>
                <strong>
                  Shift {outcomeStalePostBirth.staleEntries.length} uncompleted post-birth task
                  {outcomeStalePostBirth.staleEntries.length === 1 ? '' : 's'}
                </strong>{' '}
                (weaning, rebreed &amp; post-birth milestones) to{' '}
                <span className="font-mono font-semibold">
                  {formatReadableDate(outBirthIso)}
                </span>
              </span>
            </label>
          )}

          {outStatus === 'Missed' && outcomeMissedCleanupCount > 0 && (
            <div className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)]/70 text-xs text-[var(--workspace-ink)]">
              Saving as <strong>Missed</strong> will automatically clear{' '}
              <strong className="font-mono">{outcomeMissedCleanupCount}</strong> pending
              nestbox, {speciesProfile.birthEventLabel.toLowerCase()}, weaning, and rebreed
              task{outcomeMissedCleanupCount === 1 ? '' : 's'} linked to this pairing.
            </div>
          )}

          <div className="grid grid-cols-4 gap-2 text-xs">
            <div>
              <label
                htmlFor={`${baseId}-out-live`}
                className="block text-[var(--workspace-muted)] mb-1"
              >
                Live Born ({young})
              </label>
              <input
                id={`${baseId}-out-live`}
                type="number"
                min={0}
                value={outLive}
                onChange={(e) => setOutLive(e.target.value)}
                onFocus={selectAllOnFocus}
                className="w-full min-h-[40px] px-2 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] font-mono tabular-nums"
              />
            </div>
            <div>
              <label
                htmlFor={`${baseId}-out-stillborn`}
                className="block text-[var(--workspace-muted)] mb-1"
              >
                Stillborn ({young})
              </label>
              <input
                id={`${baseId}-out-stillborn`}
                type="number"
                min={0}
                value={outStillborn}
                onChange={(e) => setOutStillborn(e.target.value)}
                onFocus={selectAllOnFocus}
                className="w-full min-h-[40px] px-2 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] font-mono tabular-nums"
              />
            </div>
            <div>
              <label
                htmlFor={`${baseId}-out-fostered`}
                className="block text-[var(--workspace-muted)] mb-1"
              >
                Fostered ({young}, +in/−out)
              </label>
              <input
                id={`${baseId}-out-fostered`}
                type="number"
                inputMode="numeric"
                value={outFostered}
                onChange={(e) => setOutFostered(e.target.value)}
                onFocus={selectAllOnFocus}
                className="w-full min-h-[40px] px-2 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] font-mono tabular-nums"
              />
            </div>
            <div>
              <label
                htmlFor={`${baseId}-out-weaned`}
                className="block text-[var(--workspace-muted)] mb-1"
              >
                Weaned ({young})
              </label>
              <input
                id={`${baseId}-out-weaned`}
                type="number"
                min={0}
                value={outWeaned}
                onChange={(e) => setOutWeaned(e.target.value)}
                onFocus={selectAllOnFocus}
                className="w-full min-h-[40px] px-2 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] font-mono tabular-nums"
              />
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-2.5 text-xs">
            <button
              type="button"
              onClick={() => setUltrasoundOpen(!ultrasoundOpen)}
              aria-expanded={ultrasoundOpen}
              aria-controls={ultrasoundPanelId}
              className="w-full min-h-[44px] flex items-center justify-between gap-2 text-left font-semibold text-[var(--workspace-ink)] rounded-lg hover:bg-[var(--workspace-subtle)]"
            >
              <span>Ultrasound Confirmation (Optional)</span>
              <ChevronDown
                className={`w-4 h-4 shrink-0 transition-transform ${
                  ultrasoundOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>
            <div id={ultrasoundPanelId} hidden={!ultrasoundOpen} className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="min-w-0">
                <label
                  htmlFor={`${baseId}-out-us-date`}
                  className="block text-[var(--workspace-muted)] mb-1"
                >
                  Scan Date
                </label>
                <input
                  id={`${baseId}-out-us-date`}
                  type="date"
                  value={outUltrasoundDateIso}
                  onChange={(e) => setOutUltrasoundDateIso(e.target.value)}
                  className="w-full min-w-0 min-h-[38px] px-2.5 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] font-mono"
                />
              </div>
              <div className="min-w-0">
                <label
                  htmlFor={`${baseId}-out-us-result`}
                  className="block text-[var(--workspace-muted)] mb-1"
                >
                  Scan Result
                </label>
                <select
                  id={`${baseId}-out-us-result`}
                  value={outUltrasoundResult}
                  onChange={(e) => setOutUltrasoundResult(e.target.value as UltrasoundResult)}
                  className="w-full min-w-0 min-h-[38px] px-2.5 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)]"
                >
                  {ULTRASOUND_RESULTS.map((opt) => (
                    <option key={opt.value || 'none'} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="min-w-0">
                <label
                  htmlFor={`${baseId}-out-us-fetal`}
                  className="block text-[var(--workspace-muted)] mb-1"
                >
                  Est. Fetal Count
                </label>
                <input
                  id={`${baseId}-out-us-fetal`}
                  type="number"
                  min={0}
                  max={30}
                  placeholder="Optional"
                  value={outUltrasoundFetalCount}
                  onChange={(e) => setOutUltrasoundFetalCount(e.target.value)}
                  onFocus={selectAllOnFocus}
                  className="w-full min-w-0 min-h-[38px] px-2.5 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] font-mono tabular-nums"
                />
              </div>
              <div className="min-w-0">
                <label
                  htmlFor={`${baseId}-out-us-due`}
                  className="block text-[var(--workspace-muted)] mb-1"
                >
                  Ultrasound Due Date Override
                </label>
                <input
                  id={`${baseId}-out-us-due`}
                  type="date"
                  value={outUltrasoundProjectedDueIso}
                  onChange={(e) => setOutUltrasoundProjectedDueIso(e.target.value)}
                  aria-invalid={usDueDateMessage ? true : undefined}
                  aria-describedby={usDueDateMessage ? usDueErrorId : undefined}
                  className="w-full min-w-0 min-h-[38px] px-2.5 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] font-mono"
                />
                {usDueDateMessage && (
                  <p
                    id={usDueErrorId}
                    role="alert"
                    className="mt-1 text-[11px] font-semibold text-[var(--workspace-danger)]"
                  >
                    {usDueDateMessage}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Litter Weight-Gain Milestones (3-week, 6-week, 8-week / Weaning) — Growth owns this
              data collection: hidden, the dialog stops collecting milestones for the lab. */}
          <ModuleOwned moduleId="growth" label="Litter Weight-Gain Milestones">
          <div className="p-3 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-2.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-semibold text-[var(--workspace-ink)]">
                Litter Weight-Gain Milestones ({weightInputMeta.shortUnit})
              </div>
              <div className="flex flex-wrap gap-1">
                {[
                  { age: 21, label: '3-Week (21d)' },
                  { age: 42, label: '6-Week (42d)' },
                  { age: 56, label: '8-Week Weaning' },
                ].map((preset) => (
                  <button
                    key={preset.age}
                    type="button"
                    onClick={() =>
                      setOutMilestones((prev) => [
                        ...prev,
                        {
                          id: `lwm-${preset.age}-${Date.now()}`,
                          ageDaysInput: String(preset.age),
                          label: preset.label,
                          liveCountInput: outLive || '1',
                          weightInput: '',
                          weightUnit: effectiveWeightUnit,
                          entryMode: 'total',
                        },
                      ])
                    }
                    className="min-h-[28px] px-2 py-0.5 rounded-md border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[11px] hover:bg-[var(--workspace-subtle)]"
                  >
                    +{preset.age}d
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    setOutMilestones((prev) => [
                      ...prev,
                      {
                        id: `lwm-custom-${Date.now()}`,
                        ageDaysInput: '',
                        label: 'Custom Check',
                        liveCountInput: outLive || '1',
                        weightInput: '',
                        weightUnit: effectiveWeightUnit,
                        entryMode: 'total',
                      },
                    ])
                  }
                  className="min-h-[28px] px-2 py-0.5 rounded-md border border-[var(--workspace-sage)]/60 bg-[var(--workspace-sage-tint)] text-[11px] font-medium inline-flex items-center gap-0.5"
                >
                  <Plus className="w-3 h-3" aria-hidden="true" />
                  Custom
                </button>
              </div>
            </div>

            {outMilestones.length === 0 ? (
              <p className="text-[11px] text-[var(--workspace-muted)]">
                Track litter totals at 21d, 42d, or 56d weaning to chart maternal milking &amp;
                sire growth curves across seasons.
              </p>
            ) : (
              <div className="space-y-2">
                {outMilestones.map((row, idx) => {
                  const rowWeightMeta = getWeightInputMeta(row.weightUnit);
                  const parsedGrams = parseWeightInputToGrams(row.weightInput, row.weightUnit);
                  const countNum = Math.max(1, Number(row.liveCountInput) || Number(outLive) || 1);
                  const avgGrams =
                    parsedGrams > 0
                      ? row.entryMode === 'avg'
                        ? parsedGrams
                        : Math.round(parsedGrams / countNum)
                      : 0;
                  return (
                    <div
                      key={row.id}
                      className="p-1 sm:p-2 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] space-y-1.5"
                    >
                      <div className="grid grid-cols-12 gap-1.5 items-center">
                        <input
                          type="number"
                          min={0}
                          max={365}
                          placeholder="Days"
                          aria-label={`Milestone ${idx + 1} age in days`}
                          value={row.ageDaysInput}
                          onChange={(e) => {
                            const val = e.target.value;
                            setOutMilestones((prev) =>
                              prev.map((m) =>
                                m.id === row.id ? { ...m, ageDaysInput: val } : m
                              )
                            );
                          }}
                          onFocus={selectAllOnFocus}
                          className="col-span-2 min-h-[34px] px-2 py-1 rounded-md bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] font-mono tabular-nums"
                        />
                        <input
                          type="text"
                          placeholder="Label"
                          aria-label={`Milestone ${idx + 1} label`}
                          value={row.label}
                          onChange={(e) => {
                            const val = e.target.value;
                            setOutMilestones((prev) =>
                              prev.map((m) => (m.id === row.id ? { ...m, label: val } : m))
                            );
                          }}
                          className="col-span-7 min-h-[34px] px-2 py-1 rounded-md bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
                        />
                        <input
                          type="number"
                          min={1}
                          max={50}
                          placeholder="Count"
                          aria-label={`Milestone ${idx + 1} live offspring weighed`}
                          value={row.liveCountInput}
                          onChange={(e) => {
                            const val = e.target.value;
                            setOutMilestones((prev) =>
                              prev.map((m) =>
                                m.id === row.id ? { ...m, liveCountInput: val } : m
                              )
                            );
                          }}
                          onFocus={selectAllOnFocus}
                          className="col-span-2 min-h-[34px] px-2 py-1 rounded-md bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] font-mono tabular-nums"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setOutMilestones((prev) => prev.filter((m) => m.id !== row.id))
                          }
                          aria-label={`Remove milestone ${idx + 1}`}
                          className="col-span-1 min-h-[34px] flex items-center justify-center rounded-md text-[var(--workspace-muted)] hover:text-[var(--workspace-danger)]"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                      <WeightField
                        id={`${baseId}-out-milestone-${row.id}`}
                        value={row.weightInput}
                        unit={row.weightUnit}
                        placeholder={rowWeightMeta.placeholder}
                        ariaLabel={`Milestone ${idx + 1} weight in ${rowWeightMeta.shortUnit}`}
                        onValueChange={(val) =>
                          setOutMilestones((prev) =>
                            prev.map((m) =>
                              m.id === row.id ? { ...m, weightInput: val } : m
                            )
                          )
                        }
                        onUnitChange={(unit) =>
                          setOutMilestones((prev) =>
                            prev.map((m) => (m.id === row.id ? { ...m, weightUnit: unit } : m))
                          )
                        }
                      />
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--workspace-muted)]">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setOutMilestones((prev) =>
                                prev.map((m) =>
                                  m.id === row.id
                                    ? {
                                        ...m,
                                        entryMode: m.entryMode === 'total' ? 'avg' : 'total',
                                      }
                                    : m
                                )
                              )
                            }
                            className="underline hover:text-[var(--workspace-ink)]"
                          >
                            Input: {row.entryMode === 'total' ? 'Total Litter' : `Avg per ${speciesProfile.offspringLabel}`}
                          </button>
                        </div>
                        {avgGrams > 0 && (
                          <span className="font-mono tabular-nums">
                            Avg/{speciesProfile.offspringLabel}:{' '}
                            {formatWeight(avgGrams, row.weightUnit)}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
          </ModuleOwned>

          <div className="space-y-2.5 text-xs">
            <div>
              {/* No second number to read: the box says in words what the save will create. */}
              <label className="flex w-full min-h-[56px] items-center gap-3 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] px-4 py-4 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={outAddKitsToHerd}
                  onChange={(e) => setAddKitsToHerd(e.target.checked)}
                  className="h-6 w-6 shrink-0 accent-[var(--workspace-sage)] rounded"
                />
                <span className="text-base font-semibold leading-snug text-[var(--workspace-ink)]">
                  {outExistingLitterKitCount > 0
                    ? 'Keep these kits in the herd as animals'
                    : 'Add these kits to the herd as animals'}
                </span>
              </label>
              {kitCountPrompt ? (
                <p
                  role="alert"
                  className="mt-1 text-[11px] font-semibold text-[var(--workspace-terracotta)]"
                >
                  {kitCountPrompt}
                </p>
              ) : (
                <p className="mt-1 text-[11px] text-[var(--workspace-muted)]">
                  {outAddKitsToHerd
                    ? outExistingLitterKitCount > 0
                      ? keptKitsForCopy === 0
                        ? 'No kit records will be changed. The counts are kept on the litter.'
                        : addedKitsForCopy > 0
                          ? `${keptKitsForCopy} kit record${keptKitsForCopy === 1 ? '' : 's'} in your herd will be updated and ${addedKitsForCopy} added.`
                          : `${keptKitsForCopy} kit record${keptKitsForCopy === 1 ? '' : 's'} in your herd will be updated.`
                      : `${offeredKitsForCopy} kit record${
                          offeredKitsForCopy === 1 ? '' : 's'
                        } will be added to your herd.`
                    : outExistingLitterKitCount > 0
                      ? 'No animal records will be changed. The counts are kept on the litter.'
                      : 'No animal records will be added. The counts are kept on the litter.'}
                </p>
              )}
              {outExistingLitterKitCount > 0 && (
                <p className="mt-1 text-[11px] text-[var(--workspace-muted)]">
                  {outExistingLitterKitCount} kit record{outExistingLitterKitCount === 1 ? '' : 's'}{' '}
                  already in the herd — kept, nothing deleted.
                </p>
              )}
            </div>

            {outOffspringDrafts.length > 0 && (
              <div className="p-3 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-2.5">
                <div className="font-semibold text-[var(--workspace-ink)]">
                  Review {speciesProfile.offspringLabel} Names, {idLabels.shortLabel}s &amp; Sex
                </div>
                <p className="text-[11px] leading-relaxed text-[var(--workspace-muted)]">
                  These are quick placeholder {pluralizeSpeciesLabel(speciesProfile.offspringLabel).toLowerCase()}.
                  Finish names, breeds, colours and details on the Herd page.
                </p>
                {outKitInheritance && (
                  <p className="text-[11px] leading-relaxed text-[var(--workspace-muted)]">
                    {outKitInheritance}
                  </p>
                )}
                {onGoToHerd && (
                  <button
                    type="button"
                    onClick={() => {
                      closeOutcomeModal();
                      onGoToHerd();
                    }}
                    className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-semibold hover:bg-[var(--workspace-subtle)]"
                  >
                    Go to the Herd page
                  </button>
                )}
                <div className="space-y-2 max-h-56 overflow-y-auto pr-0.5 scrollbar-themed">
                  {outOffspringDrafts.map((row, idx) => {
                    const rowConflict = litterTattooConflicts.find((c) => c.rowIndex === idx);
                    return (
                      <div
                        key={idx}
                        className={`grid grid-cols-1 sm:grid-cols-12 gap-1.5 items-center p-2 rounded-lg border ${
                          rowConflict
                            ? 'bg-[var(--workspace-terracotta-tint)]/70 border-[var(--workspace-terracotta)]'
                            : 'bg-[var(--workspace-surface)] border-[var(--workspace-border)]'
                        }`}
                      >
                        <textarea
                          rows={3}
                          aria-label={`${speciesProfile.offspringLabel} #${idx + 1} name`}
                          placeholder="Name"
                          value={row.name}
                          onChange={(e) => {
                            const val = e.target.value;
                            setOutOffspringDrafts((prev) =>
                              prev.map((r, rIdx) => (rIdx === idx ? { ...r, name: val } : r))
                            );
                          }}
                          className="sm:col-span-5 min-h-[44px] px-2 py-2 rounded-md bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
                        />
                        <input
                          type="text"
                          aria-label={`${speciesProfile.offspringLabel} #${idx + 1} ${idLabels.shortLabel}`}
                          placeholder={idLabels.shortLabel}
                          value={row.tattoo}
                          onChange={(e) => {
                            const val = e.target.value;
                            setOutConflictError(null);
                            setOutOffspringDrafts((prev) =>
                              prev.map((r, rIdx) => (rIdx === idx ? { ...r, tattoo: val } : r))
                            );
                          }}
                          className={`sm:col-span-4 min-h-[34px] px-2 py-1 rounded-md bg-[var(--workspace-canvas)] border font-mono text-xs ${
                            rowConflict
                              ? 'border-[var(--workspace-terracotta)]'
                              : 'border-[var(--workspace-border)]'
                          }`}
                        />
                        <select
                          aria-label={`${speciesProfile.offspringLabel} #${idx + 1} sex`}
                          value={row.sex}
                          onChange={(e) => {
                            const val = e.target.value as BiologicalSex;
                            setOutConflictError(null);
                            setOutOffspringDrafts((prev) =>
                              prev.map((r, rIdx) => (rIdx === idx ? { ...r, sex: val } : r))
                            );
                          }}
                          className="sm:col-span-3 min-h-[34px] px-2 py-1 rounded-md bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
                        >
                          <option value="Female">
                            {formatSexForSpecies('Female', speciesProfile)}
                          </option>
                          <option value="Male">
                            {formatSexForSpecies('Male', speciesProfile)}
                          </option>
                          <option value="Unknown">Unknown</option>
                        </select>
                      </div>
                    );
                  })}
                </div>

                <p className="text-[11px] leading-relaxed text-[var(--workspace-muted)]">
                  Each {speciesProfile.offspringLabel.toLowerCase()} joins the Herd as{' '}
                  <strong className="font-semibold text-[var(--workspace-ink)]">Kit</strong> on the
                  birth date
                  {isAppRouteEnabled('cages')
                    ? ", in the dam's cage or pen when one is recorded"
                    : ''}
                  , and becomes{' '}
                  <strong className="font-semibold text-[var(--workspace-ink)]">Junior</strong> at{' '}
                  {juniorAgeMonthsForSpecies(speciesProfile)} months for{' '}
                  {speciesProfile.name} (set per species in Settings).
                </p>

                {hasLitterTattooConflict && (
                  <div
                    role="alert"
                    className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] space-y-2"
                  >
                    <div className="flex items-start gap-2">
                      <AlertTriangle
                        className="w-4 h-4 text-[var(--workspace-terracotta)] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <div className="space-y-1 text-[11px]">
                        <div className="font-semibold text-[var(--workspace-ink)]">
                          Duplicate {idLabels.shortLabel} detected for same sex within{' '}
                          {speciesProfile.name}
                        </div>
                        <ul className="list-disc pl-4 space-y-0.5 text-[var(--workspace-muted)]">
                          {litterTattooConflicts.map((c) => {
                            const existingNames = c.existingMatches
                              .map((m) => `${m.name} (${m.tattoo})`)
                              .join(', ');
                            const peerNums = c.batchPeerIndices.map((pi) => `#${pi + 1}`).join(', ');
                            return (
                              <li key={c.rowIndex}>
                                Row #{c.rowIndex + 1} (
                                <span className="font-mono font-semibold text-[var(--workspace-ink)]">
                                  {c.tattoo}
                                </span>
                                , {formatSexForSpecies(c.sex, speciesProfile)}):
                                {existingNames ? ` matches existing ${existingNames}` : ''}
                                {existingNames && peerNums ? ' and' : ''}
                                {peerNums ? ` duplicates litter row ${peerNums}` : ''}.
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    </div>

                    <div className="space-y-1 pt-1">
                      <label
                        htmlFor={`${baseId}-litter-override`}
                        className="block text-[11px] font-medium text-[var(--workspace-ink)]"
                      >
                        Type <span className="font-mono font-bold">override</span> to allow
                        duplicate {idLabels.shortLabel}(s), or change the IDs above:
                      </label>
                      <input
                        id={`${baseId}-litter-override`}
                        type="text"
                        value={outOverrideInput}
                        onChange={(e) => {
                          setOutOverrideInput(e.target.value);
                          setOutConflictError(null);
                        }}
                        placeholder="Type override to confirm"
                        className="w-full min-h-[36px] px-2.5 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] font-mono text-xs"
                      />
                    </div>
                  </div>
                )}

                {outConflictError &&
                  outConflictError !== emptyBirthDateMessage &&
                  outConflictError !== kindlingDateMessage &&
                  outConflictError !== kindlingFutureMessage &&
                  outConflictError !== weaningDateMessage && (
                  <div
                    role="alert"
                    className="text-[11px] font-semibold text-[var(--workspace-danger)]"
                  >
                    {outConflictError}
                  </div>
                )}
              </div>
            )}
          </div>

          <textarea
            rows={4}
            aria-label="Litter outcome notes"
            placeholder="Litter notes (fostering details, nest quality, weights)"
            value={outNotes}
            onChange={(e) => setOutNotes(e.target.value)}
            className="w-full max-h-48 overflow-y-auto px-3 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
          />

          {zeroKitsAsk && zeroKits && (
            <div
              role="alertdialog"
              aria-label="No kits at all?"
              className="rounded-xl border border-[var(--workspace-terracotta)] bg-[var(--workspace-terracotta-tint)]/40 p-3 space-y-2 text-xs"
            >
              <p className="font-semibold text-[var(--workspace-ink)]">
                0 live and 0 stillborn means no {young} at all. Is that what happened?
              </p>
              <p className="text-[11px] text-[var(--workspace-muted)]">
                Nothing has been saved yet. It will be recorded as{' '}
                {formatBreedingStatusForSpecies('Born', speciesProfile)} with 0 live and 0 stillborn. If
                that is wrong, go back and type the counts.
              </p>
              <div className="flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setZeroKitsAsk(false)}
                  className="min-h-[36px] px-3 py-1 rounded-lg border border-[var(--workspace-border)] text-xs font-medium"
                >
                  Go back and fix the counts
                </button>
                <button
                  type="button"
                  onClick={() => {
                    zeroKitsConfirmedRef.current = true;
                    setZeroKitsAsk(false);
                    outcomeFormRef.current?.requestSubmit();
                  }}
                  className="min-h-[36px] px-3 py-1 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold"
                >
                  Yes, no {young} — save it
                </button>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            {editingRecord ? (
              <button
                type="button"
                onClick={() =>
                  setBreedingCertPreview({ breeding: editingRecord, customNotes: outNotes })
                }
                className="min-h-[40px] px-3.5 py-2 rounded-lg border border-[var(--workspace-border)] text-xs font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5"
              >
                <FileText className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
                Breeding Cert
              </button>
            ) : (
              <span />
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={outcomeSubmitLock.isSubmitting}
                onClick={closeOutcomeModal}
                className="min-h-[40px] px-4 py-2 rounded-lg border border-[var(--workspace-border)] text-xs font-medium disabled:opacity-55"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={outcomeSubmitLock.isSubmitting}
                aria-busy={outcomeSubmitLock.isSubmitting}
                className="min-h-[40px] px-5 py-2 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold disabled:opacity-60 inline-flex items-center justify-center gap-1.5"
              >
                {outcomeSubmitLock.isSubmitting && (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                )}
                {outcomeSubmitLock.isSubmitting ? 'Saving Outcome...' : 'Save Outcome'}
              </button>
            </div>
          </div>
          </DialogScrollBody>
        </form>
      </DialogShell>
    )}

    </>
  );
}
