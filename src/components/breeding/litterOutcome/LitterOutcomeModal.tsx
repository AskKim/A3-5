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

import { useEffect, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import {
  dueBeforeBredError,
  kindlingAfterTodayError,
  kindlingBeforeBreedingError,
  weaningBeforeKindlingError,
} from '../../../domain/models/breedingDateRules';
import { litterKitCountMessage } from '../../../domain/litterKitCount';
import { formatPairingLabel } from '../../../domain/pairingLabel';
import { formatFosterSummary } from '../../../domain/fosterPairing';
import {
  calculateSplitSexGrowout,
  countOffspringDraftSexes,
  sanitizeMaxPerPen,
} from '../../../domain/growoutSpaceCalc';
import {
  collectExistingSpeciesAnimalNames,
  fillBlankLitterNames,
  isFillableLitterDraftName,
} from '../../../domain/litterNameThemes';
import {
  collectSampleManagedAnimalIds,
  formatReadableDate,
  normalizeUltrasoundResult,
  pluralizeSpeciesLabel,
  todayDateIso,
} from '../../../domain/models';
import { DialogScrollBody, DialogShell } from '../../DialogShell';
import { RecordField } from '../../RecordField';
import { applyAnimalNamePrefix } from '../../../domain/models/helpers';
import { hintRelaxed, mutedLabel, panelCanvas } from './shared';
import type { LitterOutcomeModalProps } from './shared';
import { LitterMilestonesPanel } from './LitterMilestonesPanel';
import { LitterOutcomeDateFields } from './LitterOutcomeDateFields';
import { LitterOutcomeCountsPanel } from './LitterOutcomeCountsPanel';
import { LitterOutcomeHerdToggle } from './LitterOutcomeHerdToggle';
import { LitterOutcomeOffspringPanel } from './LitterOutcomeOffspringPanel';
import { LitterOutcomeGrowoutPanel } from './LitterOutcomeGrowoutPanel';
import { LitterOutcomeFooter } from './LitterOutcomeFooter';

export function LitterOutcomeModal(props: LitterOutcomeModalProps) {
  const { animals, onGoToHerd, outAddKitsToHerd, setAddKitsToHerd, baseId, closeOutcomeModal, editingRecord, effectiveWeightUnit, hasLitterTattooConflict, idLabels, litterTattooConflicts, outBirthIso, outConflictError, outExistingLitterKitCount, outFostered, outFosterCandidates, outNurseDamId, setOutNurseDamId, outKitCount, outKitInheritance, outLive, outMilestones, outNotes, outOffspringDrafts, outOverrideInput, outShiftPostBirthTasks, outStatus, outStillborn, outUltrasoundDateIso, outUltrasoundFetalCount, outUltrasoundProjectedDueIso, outUltrasoundResult, outWeaned, outWeanedDateIso, outcomeDialogRef, outcomeMissedCleanupCount, outcomeStalePostBirth, outcomeSubmitLock, setBreedingCertPreview, setOutBirthIso, setOutConflictError, setOutFostered, setOutLive, setOutMilestones, setOutNotes, setOutOffspringDrafts, setOutOverrideInput, setOutShiftPostBirthTasks, setOutStatus, setOutStillborn, setOutUltrasoundDateIso, setOutUltrasoundFetalCount, setOutUltrasoundProjectedDueIso, setOutUltrasoundResult, setOutWeaned, setOutWeanedDateIso, speciesProfile, submitOutcome, weightInputMeta } = props;
  const sampleManagedIds = collectSampleManagedAnimalIds(animals);
  const sampleParentLitter = Boolean(
    editingRecord &&
      (sampleManagedIds.has(editingRecord.sireId) || sampleManagedIds.has(editingRecord.damId))
  );
  // The counts are animals, not grams: each label names the species' own word for its young
  // (Kit for a rabbit), so no field can be read as a weight.
  const young = pluralizeSpeciesLabel(speciesProfile.offspringLabel).toLowerCase();
  // WO-80: the optional foster pair only appears while a non-zero foster count is typed. It links
  // a nurse dam for barn checks; the kits' genetic dam and sire are never rewritten.
  const fosteredDelta = Number(outFostered) || 0;
  const showFosterPair = fosteredDelta !== 0;
  const fosterPairId = `${baseId}-out-foster-nurse`;
  const fosterNoteId = `${baseId}-out-foster-note`;
  const fosterOptions = useMemo(() => {
    const options = outFosterCandidates.map((animal) => ({
      id: animal.id,
      label: animal.name.trim() || animal.tattoo || 'Unnamed',
    }));
    if (outNurseDamId && !options.some((opt) => opt.id === outNurseDamId)) {
      const saved = animals.find((animal) => animal.id === outNurseDamId);
      if (saved) options.unshift({ id: saved.id, label: saved.name.trim() || saved.tattoo || 'Unnamed' });
    }
    return options;
  }, [outFosterCandidates, outNurseDamId, animals]);
  const linkedNurseName = fosterOptions.find((opt) => opt.id === outNurseDamId)?.label || '';
  const fosterSummary = formatFosterSummary({
    fosteredCount: fosteredDelta,
    nurseDamName: linkedNurseName,
    geneticDamName: editingRecord?.damName ?? '',
  });
  const editingRecordId = editingRecord?.id ?? '';
  const [outcomeTriedToSave, setOutcomeTriedToSave] = useState(false);
  const [birthDateTouched, setBirthDateTouched] = useState(false);
  const [themeHelperOpen, setThemeHelperOpen] = useState(false);
  const [selectedThemeId, setSelectedThemeId] = useState<string>('herbs');
  const [selectedThemeLetter, setSelectedThemeLetter] = useState<string>('A');
  const [customThemePrefix, setCustomThemePrefix] = useState<string>('');
  const [themeFillStatus, setThemeFillStatus] = useState<string>('');
  const [weanSplitOpen, setWeanSplitOpen] = useState(false);
  const themePanelId = `${baseId}-name-theme-panel`;
  const themeSelectId = `${baseId}-name-theme-select`;
  const themeLetterId = `${baseId}-name-theme-letter`;
  const themeCustomId = `${baseId}-name-theme-custom`;
  const [growoutMaxPerPenInput, setGrowoutMaxPerPenInput] = useState<string>('4');
  const [previewMaleInput, setPreviewMaleInput] = useState<string>('0');
  const [previewFemaleInput, setPreviewFemaleInput] = useState<string>('0');
  const [previewUnknownInput, setPreviewUnknownInput] = useState<string>('0');
  const growoutMaxPerPenId = `${baseId}-growout-max-per-pen`;
  const growoutPreviewMaleId = `${baseId}-growout-preview-male`;
  const growoutPreviewFemaleId = `${baseId}-growout-preview-female`;
  const growoutPreviewUnknownId = `${baseId}-growout-preview-unknown`;
  const parsePreviewCount = (raw: string): number => {
    const trimmed = raw.trim();
    if (!trimmed) return 0;
    const parsed = Number(trimmed);
    return Number.isFinite(parsed) && parsed > 0 ? Math.min(999, Math.floor(parsed)) : 0;
  };
  const parsedMaxPerPen = growoutMaxPerPenInput.trim()
    ? Math.min(999, sanitizeMaxPerPen(Number(growoutMaxPerPenInput)))
    : 4;
  const parsedPreviewMale = parsePreviewCount(previewMaleInput);
  const parsedPreviewFemale = parsePreviewCount(previewFemaleInput);
  const parsedPreviewUnknown = parsePreviewCount(previewUnknownInput);
  const usingDraftSexes = outOffspringDrafts.length > 0;
  const growoutResult = useMemo(() => {
    const counts = usingDraftSexes
      ? countOffspringDraftSexes(outOffspringDrafts)
      : {
          maleCount: parsedPreviewMale,
          femaleCount: parsedPreviewFemale,
          unknownCount: parsedPreviewUnknown,
        };
    return calculateSplitSexGrowout(
      {
        ...counts,
        maxPerPen: parsedMaxPerPen,
      },
      {
        maleSingular: speciesProfile.maleLabel,
        malePlural: pluralizeSpeciesLabel(speciesProfile.maleLabel),
        femaleSingular: speciesProfile.femaleLabel,
        femalePlural: pluralizeSpeciesLabel(speciesProfile.femaleLabel),
        offspringPlural: pluralizeSpeciesLabel(speciesProfile.offspringLabel),
      }
    );
  }, [
    usingDraftSexes,
    outOffspringDrafts,
    parsedPreviewMale,
    parsedPreviewFemale,
    parsedPreviewUnknown,
    parsedMaxPerPen,
    speciesProfile.maleLabel,
    speciesProfile.femaleLabel,
    speciesProfile.offspringLabel,
  ]);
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
        } the due date (${formatReadableDate(dueDateIso)}). Check both dates.`
      : null;
  const needsBirthDate = outStatus === 'Born' || outStatus === 'Weaned';
  // The dates that cannot be true, named once next to the field they belong to rather than in a
  // paragraph at the top of the form. `submitOutcome` refuses on the same sentences.
  const bredDateIso = editingRecord?.bredDateIso ?? '';
  const kindlingDateMessage = kindlingBeforeBreedingError(bredDateIso, outBirthIso);
  const kindlingFutureMessage = kindlingAfterTodayError(outBirthIso, todayDateIso());
  const emptyBirthDateMessage =
    needsBirthDate && !outBirthIso && (outcomeTriedToSave || birthDateTouched)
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
    ? litterKitCountMessage(outKitCount, speciesProfile.offspringLabel.toLowerCase() || 'kit')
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
  // Zero live and zero stillborn is a real outcome for some litters and a slipped key for others.
  // The save waits for the keeper's word, and a count that changes asks again.
  const zeroKits =
    (outStatus === 'Born' || outStatus === 'Weaned') &&
    Math.max(0, Math.round(Number(outLive) || 0)) === 0 &&
    Math.max(0, Math.round(Number(outStillborn) || 0)) === 0;
  const [zeroKitsAsk, setZeroKitsAsk] = useState(false);
  const zeroKitsConfirmedRef = useRef(false);
  const editingRecordRef = useRef(editingRecord);
  editingRecordRef.current = editingRecord;
  const outcomeFormRef = useRef<HTMLFormElement | null>(null);
  useEffect(() => {
    setOutcomeTriedToSave(false);
    setBirthDateTouched(false);
    setThemeHelperOpen(false);
    setThemeFillStatus('');
    setWeanSplitOpen(false);
    setGrowoutMaxPerPenInput('4');
    setPreviewMaleInput('0');
    setPreviewFemaleInput('0');
    setPreviewUnknownInput('0');
  }, [editingRecordId]);
  useEffect(() => {
    zeroKitsConfirmedRef.current = false;
    setZeroKitsAsk(false);
  }, [editingRecordId, outLive, outStillborn, outStatus]);
  useEffect(() => {
    const record = editingRecordRef.current;
    if (!editingRecordId || !record) return;
    const recordHasUltrasound = Boolean(
      record.ultrasoundDateIso ||
        normalizeUltrasoundResult(record.ultrasoundResult) ||
        (record.ultrasoundFetalCount ?? 0) > 0 ||
        record.ultrasoundProjectedDueIso
    );
    const isRabbitWorkspace = speciesProfile.name.trim().toLowerCase() === 'rabbit';
    setUltrasoundOpen(recordHasUltrasound || !isRabbitWorkspace);
    // `editingRecord` is read fresh through the ref; only the record identity may re-seed the fold state.
  }, [editingRecordId, speciesProfile.name]);
  const updateOutcomeDraft = (idx: number, patch: Partial<LitterOutcomeModalProps['outOffspringDrafts'][number]>) => {
    setOutOffspringDrafts((prev) =>
      prev.map((r, rIdx) => (rIdx === idx ? { ...r, ...patch } : r))
    );
  };
  const handleFillBlankNames = () => {
    if (!editingRecord) return;
    // Dedupe against all active and archived names for this species (skip tombstones).
    const existingSpeciesNames = collectExistingSpeciesAnimalNames(animals, speciesProfile.name);
    const result = fillBlankLitterNames({
      rows: outOffspringDrafts,
      isSlotFillable: (row) =>
        isFillableLitterDraftName({
          currentName: row.name,
          defaultPlaceholderName: applyAnimalNamePrefix(
            `${editingRecord.damName} ${speciesProfile.offspringLabel} #${row.index + 1}`,
            speciesProfile.defaultAnimalPrefix
          ),
          isExistingSavedKit: row.index < outExistingLitterKitCount,
        }),
      existingNames: existingSpeciesNames,
      themeId: selectedThemeId,
      letter: selectedThemeLetter,
      customPrefix: customThemePrefix,
    });
    if (result.filledCount > 0) {
      setOutOffspringDrafts(result.rows);
    }
    const offspringSingular = speciesProfile.offspringLabel.toLowerCase() || 'kit';
    const nameNoun =
      result.filledCount === 1
        ? `${offspringSingular} name`
        : `${offspringSingular} names`;
    setThemeFillStatus(
      result.filledCount > 0
        ? `Filled ${result.filledCount} blank ${nameNoun}.`
        : `Filled 0 blank ${offspringSingular} names — typed and saved names stayed untouched.`
    );
  };

  return (
    <>
    {/* Litter / Birth Outcome Modal */}
    {editingRecord && (
      <DialogShell
        dialogRef={outcomeDialogRef}
        ariaLabel={`Update ${speciesProfile.birthEventLabel}`}
        onBackdropDismiss={closeOutcomeModal}
        className="fixed inset-0 kb-overlay z-(--z-modal) bg-black/55 backdrop-blur-xs flex items-center justify-center"
      >
        <form
          ref={outcomeFormRef}
          onSubmit={(event) => {
            setOutcomeTriedToSave(true);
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

          <LitterOutcomeDateFields
            baseId={baseId}
            speciesProfile={speciesProfile}
            editingRecord={editingRecord}
            outStatus={outStatus}
            setOutStatus={setOutStatus}
            outBirthIso={outBirthIso}
            setOutBirthIso={setOutBirthIso}
            setOutConflictError={setOutConflictError}
            outConflictError={outConflictError}
            outWeanedDateIso={outWeanedDateIso}
            setOutWeanedDateIso={setOutWeanedDateIso}
            outShiftPostBirthTasks={outShiftPostBirthTasks}
            setOutShiftPostBirthTasks={setOutShiftPostBirthTasks}
            outcomeStalePostBirth={outcomeStalePostBirth}
            outcomeMissedCleanupCount={outcomeMissedCleanupCount}
            outOffspringDrafts={outOffspringDrafts}
            hasLitterTattooConflict={hasLitterTattooConflict}
            setBirthDateTouched={setBirthDateTouched}
            birthDateFieldMessage={birthDateFieldMessage}
            birthDateErrorId={birthDateErrorId}
            birthDateMessageIsError={birthDateMessageIsError}
            birthGapWarning={birthGapWarning}
            kindlingFutureMessage={kindlingFutureMessage}
            kindlingDateMessage={kindlingDateMessage}
            emptyBirthDateMessage={emptyBirthDateMessage}
            weaningDateMessage={weaningDateMessage}
            weaningDateErrorId={weaningDateErrorId}
          />

          <LitterOutcomeCountsPanel
            baseId={baseId}
            young={young}
            outLive={outLive}
            setOutLive={setOutLive}
            outStillborn={outStillborn}
            setOutStillborn={setOutStillborn}
            outFostered={outFostered}
            setOutFostered={setOutFostered}
            outWeaned={outWeaned}
            setOutWeaned={setOutWeaned}
            ultrasoundOpen={ultrasoundOpen}
            setUltrasoundOpen={setUltrasoundOpen}
            ultrasoundPanelId={ultrasoundPanelId}
            outUltrasoundDateIso={outUltrasoundDateIso}
            setOutUltrasoundDateIso={setOutUltrasoundDateIso}
            outUltrasoundResult={outUltrasoundResult}
            setOutUltrasoundResult={setOutUltrasoundResult}
            outUltrasoundFetalCount={outUltrasoundFetalCount}
            setOutUltrasoundFetalCount={setOutUltrasoundFetalCount}
            outUltrasoundProjectedDueIso={outUltrasoundProjectedDueIso}
            setOutUltrasoundProjectedDueIso={setOutUltrasoundProjectedDueIso}
            usDueDateMessage={usDueDateMessage}
            usDueErrorId={usDueErrorId}
          />

          {showFosterPair && (
            <div className={panelCanvas}>
              <RecordField
                htmlFor={fosterPairId}
                labelClassName={mutedLabel}
                label={<>Foster Pair (optional)</>}
              >
                <select
                  id={fosterPairId}
                  value={outNurseDamId}
                  onChange={(e) => setOutNurseDamId(e.target.value)}
                  aria-describedby={fosterNoteId}
                  className="w-full min-w-0 min-h-11 px-2.5 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)]"
                >
                  <option value="">No linked nurse dam</option>
                  {fosterOptions.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </RecordField>
              <p id={fosterNoteId} role="status" className={hintRelaxed}>
                {fosterSummary}
              </p>
              {outFosterCandidates.length === 0 && (
                <p className={hintRelaxed}>
                  No other same-species mothers gave birth within 10 days of this litter date.
                </p>
              )}
            </div>
          )}

          {/* Litter Weight-Gain Milestones (3-week, 6-week, 8-week / Weaning) — Growth owns this
              data collection: hidden, the dialog stops collecting milestones for the lab. */}
          <LitterMilestonesPanel
            outMilestones={outMilestones}
            setOutMilestones={setOutMilestones}
            outLive={outLive}
            effectiveWeightUnit={effectiveWeightUnit}
            weightInputMeta={weightInputMeta}
            speciesProfile={speciesProfile}
            baseId={baseId}
          />

          <div className="space-y-2.5 text-xs">
          <LitterOutcomeHerdToggle
            outAddKitsToHerd={outAddKitsToHerd}
            setAddKitsToHerd={setAddKitsToHerd}
            outExistingLitterKitCount={outExistingLitterKitCount}
            kitCountPrompt={kitCountPrompt}
            keptKitsForCopy={keptKitsForCopy}
            addedKitsForCopy={addedKitsForCopy}
            offeredKitsForCopy={offeredKitsForCopy}
            sampleParentLitter={sampleParentLitter}
          />

          <LitterOutcomeOffspringPanel
            baseId={baseId}
            speciesProfile={speciesProfile}
            outOffspringDrafts={outOffspringDrafts}
            outStatus={outStatus}
            weanSplitOpen={weanSplitOpen}
            setWeanSplitOpen={setWeanSplitOpen}
            idLabels={idLabels}
            outKitInheritance={outKitInheritance}
            onGoToHerd={onGoToHerd}
            closeOutcomeModal={closeOutcomeModal}
            litterTattooConflicts={litterTattooConflicts}
            hasLitterTattooConflict={hasLitterTattooConflict}
            outOverrideInput={outOverrideInput}
            setOutOverrideInput={setOutOverrideInput}
            outConflictError={outConflictError}
            setOutConflictError={setOutConflictError}
            emptyBirthDateMessage={emptyBirthDateMessage}
            kindlingDateMessage={kindlingDateMessage}
            kindlingFutureMessage={kindlingFutureMessage}
            weaningDateMessage={weaningDateMessage}
            themeHelperOpen={themeHelperOpen}
            setThemeHelperOpen={setThemeHelperOpen}
            themePanelId={themePanelId}
            themeSelectId={themeSelectId}
            selectedThemeId={selectedThemeId}
            setSelectedThemeId={setSelectedThemeId}
            themeLetterId={themeLetterId}
            selectedThemeLetter={selectedThemeLetter}
            setSelectedThemeLetter={setSelectedThemeLetter}
            themeCustomId={themeCustomId}
            customThemePrefix={customThemePrefix}
            setCustomThemePrefix={setCustomThemePrefix}
            themeFillStatus={themeFillStatus}
            setThemeFillStatus={setThemeFillStatus}
            handleFillBlankNames={handleFillBlankNames}
            updateOutcomeDraft={updateOutcomeDraft}
          />
          </div>

          <LitterOutcomeGrowoutPanel
            outStatus={outStatus}
            speciesProfile={speciesProfile}
            growoutMaxPerPenId={growoutMaxPerPenId}
            growoutMaxPerPenInput={growoutMaxPerPenInput}
            setGrowoutMaxPerPenInput={setGrowoutMaxPerPenInput}
            parsedMaxPerPen={parsedMaxPerPen}
            growoutResult={growoutResult}
            usingDraftSexes={usingDraftSexes}
            growoutPreviewMaleId={growoutPreviewMaleId}
            previewMaleInput={previewMaleInput}
            setPreviewMaleInput={setPreviewMaleInput}
            parsedPreviewMale={parsedPreviewMale}
            growoutPreviewFemaleId={growoutPreviewFemaleId}
            previewFemaleInput={previewFemaleInput}
            setPreviewFemaleInput={setPreviewFemaleInput}
            parsedPreviewFemale={parsedPreviewFemale}
            growoutPreviewUnknownId={growoutPreviewUnknownId}
            previewUnknownInput={previewUnknownInput}
            setPreviewUnknownInput={setPreviewUnknownInput}
            parsedPreviewUnknown={parsedPreviewUnknown}
          />

          <LitterOutcomeFooter
            outNotes={outNotes}
            setOutNotes={setOutNotes}
            zeroKitsAsk={zeroKitsAsk}
            setZeroKitsAsk={setZeroKitsAsk}
            zeroKits={zeroKits}
            young={young}
            speciesProfile={speciesProfile}
            zeroKitsConfirmedRef={zeroKitsConfirmedRef}
            outcomeFormRef={outcomeFormRef}
            editingRecord={editingRecord}
            setBreedingCertPreview={setBreedingCertPreview}
            closeOutcomeModal={closeOutcomeModal}
            outcomeSubmitLock={outcomeSubmitLock}
          />
          </DialogScrollBody>
        </form>
      </DialogShell>
    )}

    </>
  );
}
