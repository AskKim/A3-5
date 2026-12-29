/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The care and show-leg journal on an animal's page — the weight chart, the
 * form for logging a weight or a vet visit, and the history of entries with their delete buttons.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Section extracted verbatim from `HerdScreen.tsx` on 2026-12-02. The screen still owns the log-form
 * state, the submit lock and the handlers; this module only renders the section, so its props carry
 * the exact names the JSX already used and the markup is unchanged apart from its indentation.
 */
import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import { Award, Edit3, HeartPulse, Loader2, Plus, Trash2, TrendingUp } from 'lucide-react';
import { isAppRouteEnabled } from '@app/ModuleHider';
import type { Animal, CareLog, CareLogType, UltrasoundResult, WeightUnit } from '../../domain/models';
import { formatLegCount } from '../../domain/showResults';
import { ActionNotice } from '../ActionNotice';
import { SaveFailureNotice } from '../SaveFailureNotice';
import {
  CARE_LOG_TYPES,
  ULTRASOUND_RESULTS,
  addDaysIso,
  formatReadableDate,
  formatWeight,
  recordDateRefusalMessage,
  recordDateUpperBoundIso,
  resolveSpeciesWeightUnit,
  todayDateIso,
} from '../../domain/models';
import {
  getWeightInputError,
  getWeightInputMeta,
  parseWeightInputToGrams,
} from '../../domain/models/weightInput';
import { WeightField } from '../WeightUnitSelect';
import { useActionNotice } from '@utils/useActionNotice';
import { localSaveNotice } from '../../app/localSaveNotice';
import { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import { WeightTrendSvg } from './WeightTrendSvg';
import {
  deleteTreatmentPreset,
  loadTreatmentPresets,
  saveTreatmentPreset,
  type TreatmentPreset,
} from '../../domain/treatmentPresets';
import {
  formatBodyConditionScore,
  OLD_BODY_CONDITION_NOTE,
  resolveBodyConditionScale,
} from '../../domain/bodyConditionScale';

const SHARED_CLASS_1 = 'min-h-[44px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] font-mono tabular-nums';
const SHARED_CLASS_2 = 'min-h-[44px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] text-xs font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1 whitespace-nowrap';
const SHARED_CLASS_3 = 'block w-full min-h-[44px] px-2.5 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)]';
const SHARED_CLASS_4 = 'min-h-[44px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]';
const SHARED_CLASS_5 = 'p-3 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] space-y-2';
const SHARED_CLASS_6 = 'font-semibold text-[var(--workspace-ink)]';
const SHARED_CLASS_7 = 'text-[11px] text-[var(--workspace-danger)]';
const SHARED_CLASS_8 = 'text-[11px] text-[var(--workspace-muted)]';
const SHARED_CLASS_9 = 'w-3.5 h-3.5 text-[var(--workspace-sage)]';

const CARE_FIELD_LABEL_CLASS = 'block text-xs font-medium text-[var(--workspace-muted)] mb-1';

export type ShowLegRecordResult =
  | { ok: true; legCount: number }
  | { ok: false; reason: string };

interface HerdCareJournalProps {
  activeAnimal: Animal;
  activeAnimalLogs: CareLog[];
  weightPoints: CareLog[];
  effectiveWeightUnit: ReturnType<typeof resolveSpeciesWeightUnit>;
  showLogForm: boolean;
  setShowLogForm: React.Dispatch<React.SetStateAction<boolean>>;
  logType: CareLogType;
  setLogType: React.Dispatch<React.SetStateAction<CareLogType>>;
  logDateIso: string;
  setLogDateIso: React.Dispatch<React.SetStateAction<string>>;
  logWeightInput: string;
  setLogWeightInput: React.Dispatch<React.SetStateAction<string>>;
  logWeightUnit?: WeightUnit;
  setLogWeightUnit?: React.Dispatch<React.SetStateAction<WeightUnit | null>>;
  logTitle: string;
  setLogTitle: React.Dispatch<React.SetStateAction<string>>;
  currentLegCount: number;
  onRecordShowLeg: () => Promise<ShowLegRecordResult>;
  logNotes: string;
  setLogNotes: React.Dispatch<React.SetStateAction<string>>;
  logMedicationName: string;
  setLogMedicationName: React.Dispatch<React.SetStateAction<string>>;
  logDosage: string;
  setLogDosage: React.Dispatch<React.SetStateAction<string>>;
  logAdministrationRoute: string;
  setLogAdministrationRoute: React.Dispatch<React.SetStateAction<string>>;
  logWithdrawalDays: string;
  setLogWithdrawalDays: React.Dispatch<React.SetStateAction<string>>;
  logBodyConditionScore: string;
  setLogBodyConditionScore: React.Dispatch<React.SetStateAction<string>>;
  logFamachaScore: string;
  setLogFamachaScore: React.Dispatch<React.SetStateAction<string>>;
  editingCareLogId?: string | null;
  onEditCareLog?: (log: CareLog) => void;
  logFecalEggCount: string;
  setLogFecalEggCount: React.Dispatch<React.SetStateAction<string>>;
  logUltrasoundResult: UltrasoundResult;
  setLogUltrasoundResult: React.Dispatch<React.SetStateAction<UltrasoundResult>>;
  logUltrasoundFetalCount: string;
  setLogUltrasoundFetalCount: React.Dispatch<React.SetStateAction<string>>;
  careLogSubmitLock: ReturnType<typeof useAsyncSubmitLock>;
  resetLogFields: () => void;
  submitCareLog: (event: React.FormEvent) => Promise<void>;
  visibleCareLogCount: number;
  setVisibleCareLogCount: React.Dispatch<React.SetStateAction<number>>;
  onDeleteCareLog: (id: string) => void;
  onCompareGrowthForAnimals?: (animalIds: string[]) => void;
  onOpenHealthReference?: (section?: 'all' | 'wikis' | 'pdfs') => void;
}

export function HerdCareJournal({
  activeAnimal,
  activeAnimalLogs,
  weightPoints,
  effectiveWeightUnit,
  showLogForm,
  setShowLogForm,
  logType,
  setLogType,
  logDateIso,
  setLogDateIso,
  logWeightInput,
  setLogWeightInput,
  logWeightUnit,
  setLogWeightUnit,
  logTitle,
  setLogTitle,
  currentLegCount,
  onRecordShowLeg,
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
  editingCareLogId = null,
  onEditCareLog,
  logFecalEggCount,
  setLogFecalEggCount,
  logUltrasoundResult,
  setLogUltrasoundResult,
  logUltrasoundFetalCount,
  setLogUltrasoundFetalCount,
  careLogSubmitLock,
  resetLogFields,
  submitCareLog,
  visibleCareLogCount,
  setVisibleCareLogCount,
  onDeleteCareLog,
  onCompareGrowthForAnimals,
  onOpenHealthReference,
}: HerdCareJournalProps) {
  const [pendingDeleteLogId, setPendingDeleteLogId] = useState<string | null>(null);
  // A weigh-in is the weight. A blank box, "7lb", "-1" or "abc" reads as no number, and a row
  // with no weight is a record the growth chart can never place: refuse it here, in words, and
  // leave every typed entry in place. Nothing is written until a number the app can read arrives.
  const [weightRefusal, setWeightRefusal] = useState(false);
  const [dateRefusal, setDateRefusal] = useState<string | null>(null);
  const [treatmentPresets, setTreatmentPresets] = useState<TreatmentPreset[]>(() =>
    loadTreatmentPresets(activeAnimal.species)
  );
  const [presetAnnouncement, setPresetAnnouncement] = useState('');
  const [pendingDeletePresetId, setPendingDeletePresetId] = useState<string | null>(null);
  const cancelDeletePresetRef = useRef<HTMLButtonElement | null>(null);
  const dateInputRef = useRef<HTMLInputElement | null>(null);
  const weightInputRef = useRef<HTMLInputElement | null>(null);
  const logToggleRef = useRef<HTMLButtonElement | null>(null);
  const logFormWasOpenRef = useRef(false);
  const returnFocusAfterDeleteRef = useRef(false);
  // Opening the panel puts focus on its first field; closing by save/cancel returns it to the toggle.
  useEffect(() => {
    if (showLogForm && !logFormWasOpenRef.current) weightInputRef.current?.focus({ preventScroll: true });
    if (!showLogForm && logFormWasOpenRef.current && document.activeElement === document.body) {
      logToggleRef.current?.focus({ preventScroll: true });
    }
    logFormWasOpenRef.current = showLogForm;
  }, [showLogForm]);
  const cancelCareDelete = () => {
    returnFocusAfterDeleteRef.current = true;
    setPendingDeleteLogId(null);
  };
  useEffect(() => {
    setTreatmentPresets(loadTreatmentPresets(activeAnimal.species));
  }, [activeAnimal.species]);
  useEffect(() => {
    if (!pendingDeletePresetId) return;
    cancelDeletePresetRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setPendingDeletePresetId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pendingDeletePresetId]);
  const activeWeightUnit = logWeightUnit ?? effectiveWeightUnit;
  const activeWeightMeta = getWeightInputMeta(activeWeightUnit);
  // The care log's own submit refusal names the unit and example, so only the ounces-overflow
  // message shows live here; unreadable text is refused in those words on Save.
  const rawWeightInputError = getWeightInputError(logWeightInput, activeWeightUnit);
  const weightInputError = rawWeightInputError?.startsWith('Ounces must be')
    ? rawWeightInputError
    : null;
  const showLegSubmitLock = useAsyncSubmitLock({ postSettleCooldownMs: 250 });
  const showLegNotice = useActionNotice({ paused: showLegSubmitLock.isSubmitting });
  const dismissShowLegNotice = showLegNotice.dismiss;
  useEffect(() => {
    if (!showLogForm) dismissShowLegNotice();
  }, [showLogForm, dismissShowLegNotice]);
  useEffect(() => {
    dismissShowLegNotice();
  }, [activeAnimal.id, dismissShowLegNotice]);
  const recordCareJournalShowLeg = async () => {
    const result = await showLegSubmitLock.runLocked(() => onRecordShowLeg());
    if (result.skipped || !result.value) return;
    if (result.value.ok) {
      const count = result.value.legCount;
      showLegNotice.showSuccess(
        `${localSaveNotice('Show leg recorded.', 'Show leg saved on this device only. Not sent.')} ${activeAnimal.name} now has ${formatLegCount(count)}.`
      );
    } else {
      showLegNotice.showError(result.value.reason);
    }
  };
  // The heading counts the journal entries this panel holds. A spreadsheet weight sits on the
  // animal with no date, so it is no entry and is not claimed by this number.
  const journalEntryLabel = `${activeAnimalLogs.length} ${
    activeAnimalLogs.length === 1 ? 'entry' : 'entries'
  }`;
  const showsEnabled = isAppRouteEnabled('shows');
  const applyTreatmentPreset = (preset: TreatmentPreset) => {
    setLogMedicationName(preset.medication);
    setLogDosage(preset.doseGuide);
    setLogAdministrationRoute(preset.route);
    setLogWithdrawalDays(String(preset.withdrawalDays ?? ''));
    setPresetAnnouncement(`Applied preset ${preset.label}.`);
  };
  const saveCurrentTreatmentPreset = () => {
    const label = logMedicationName.trim() || 'Preset';
    const ok = saveTreatmentPreset(activeAnimal.species, {
      id: '',
      label,
      medication: logMedicationName.trim(),
      doseGuide: logDosage.trim(),
      route: logAdministrationRoute.trim(),
      withdrawalDays: Number(logWithdrawalDays) || 0,
    });
    if (ok) {
      setTreatmentPresets(loadTreatmentPresets(activeAnimal.species));
      setPresetAnnouncement(`Saved preset ${label}.`);
    } else {
      setPresetAnnouncement('Could not save preset (limit reached or invalid).');
    }
  };
  const confirmDeleteTreatmentPreset = (id: string) => {
    deleteTreatmentPreset(activeAnimal.species, id);
    setTreatmentPresets(loadTreatmentPresets(activeAnimal.species));
    setPendingDeletePresetId(null);
    setPresetAnnouncement('Preset deleted.');
  };
  const careLogTypes = showsEnabled
    ? CARE_LOG_TYPES
    : CARE_LOG_TYPES.filter((type) => type !== 'Show / Leg');
  return (
    <div className="space-y-3">
      <div className="care-journal-head flex items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold">
            {showsEnabled ? 'Weights, Show Legs & Care Journal' : 'Weights & Care Journal'} (
            {journalEntryLabel})
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isAppRouteEnabled('healthReference') && onOpenHealthReference && (
            <button
              type="button"
              onClick={() => onOpenHealthReference('all')}
              className={SHARED_CLASS_2}
            >
              <HeartPulse className={SHARED_CLASS_9} aria-hidden="true" />
              Health Wikis &amp; Vet PDFs
            </button>
          )}
          {isAppRouteEnabled('growth') && onCompareGrowthForAnimals && (
            <button
              type="button"
              onClick={() => onCompareGrowthForAnimals([activeAnimal.id])}
              className={SHARED_CLASS_2}
            >
              <TrendingUp className={SHARED_CLASS_9} aria-hidden="true" />
              Growth Chart
            </button>
          )}
          <button
            ref={logToggleRef}
            type="button"
            aria-expanded={showLogForm}
            onClick={() => {
              setWeightRefusal(false);
              setDateRefusal(null);
              if (showLogForm || editingCareLogId) resetLogFields();
              setShowLogForm((v) => !v);
            }}
            className={SHARED_CLASS_2}
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            Log weight or care
          </button>
        </div>
      </div>

      {isAppRouteEnabled('growth') && weightPoints.length >= 2 && (
        <WeightTrendSvg points={weightPoints} unit={effectiveWeightUnit} />
      )}

      {showLogForm && (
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
          className="k p-1 sm:p-4 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-3 text-xs"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            <label className={CARE_FIELD_LABEL_CLASS}>
              Care or weight log entry type
              <select
                value={logType}
                onChange={(e) => setLogType(e.target.value as CareLogType)}
                className={SHARED_CLASS_3}
              >
                {careLogTypes.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>
            <div>
              <label htmlFor="care-log-date" className={CARE_FIELD_LABEL_CLASS}>
                Entry date
              </label>
              {/* A weight or care note cannot predate the animal or be in the future: a weigh-in the
                  growth chart can never place is refused in words, with the caret on this row. */}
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
                className="block w-full min-h-[44px] px-2.5 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] font-mono"
              />
              {dateRefusal && (
                <p
                  id="care-log-date-error"
                  role="alert"
                  className="mt-1 text-[11px] text-[var(--workspace-danger)]"
                >
                  {dateRefusal}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="care-log-weight" className={CARE_FIELD_LABEL_CLASS}>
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
                <p id="care-log-weight-error" role="alert" className={SHARED_CLASS_7}>
                  {weightInputError}
                </p>
              );
            }
            if (weightRefusal) {
              return (
                <p id="care-log-weight-error" role="alert" className={SHARED_CLASS_7}>
                  {`Type a weight in ${activeWeightMeta.shortUnit} (for example ${activeWeightMeta.placeholder.replace('e.g. ', '')}). Nothing saved.`}
                </p>
              );
            }
            const grams = parseWeightInputToGrams(logWeightInput, activeWeightUnit);
            if (!(/(oz|ounce|lb|pound|kg|g\b)/i.test(logWeightInput) && grams > 0)) return null;
            return (
              <p className={SHARED_CLASS_8}>
                {logWeightInput.trim()} = {formatWeight(grams, activeWeightUnit)}
              </p>
            );
          })()}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            <label className={CARE_FIELD_LABEL_CLASS}>
              Short note (optional)
              <input
                type="text"
                placeholder="Short note (e.g. 12-week weight check)"
                value={logTitle}
                onChange={(e) => setLogTitle(e.target.value)}
                className={SHARED_CLASS_3}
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
                  className="min-h-[44px] px-3 py-2 rounded-lg border border-[var(--workspace-terracotta)] bg-[var(--workspace-terracotta-tint)]/50 text-[var(--workspace-ink)] hover:brightness-105 text-xs font-semibold inline-flex items-center justify-center gap-1.5 text-left disabled:opacity-65 disabled:pointer-events-none"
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
                <span className="text-[11px] font-medium tabular-nums text-[var(--workspace-muted)]">
                  {formatLegCount(currentLegCount)} now
                </span>
                <p
                  id="show-leg-save-note"
                  className="w-full text-[11px] leading-relaxed text-[var(--workspace-muted)]"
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
          <label className={CARE_FIELD_LABEL_CLASS}>
            More details (optional)
            <input
              type="text"
              placeholder="Anything else to remember"
              value={logNotes}
              onChange={(e) => setLogNotes(e.target.value)}
              className={SHARED_CLASS_3}
            />
          </label>

          {logType === 'Health / Vet' && (
            <div className={SHARED_CLASS_5}>
              <div className={SHARED_CLASS_6}>
                Medication &amp; Withdrawal Details
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-[var(--workspace-muted)]">
                  Apply preset:
                </span>
                {treatmentPresets.length === 0 && (
                  <span className="text-[11px] text-[var(--workspace-muted)]">
                    None saved yet.
                  </span>
                )}
                {treatmentPresets.map((preset) =>
                  pendingDeletePresetId === preset.id ? (
                    <div
                      key={preset.id}
                      className="flex flex-wrap items-center gap-2 rounded-lg border border-[var(--workspace-danger)]/60 bg-[var(--workspace-terracotta-tint)]/40 p-2"
                    >
                      <span className="text-[11px] font-medium text-[var(--workspace-danger)]">
                        Delete preset {preset.label}?
                      </span>
                      <button
                        type="button"
                        onClick={() => confirmDeleteTreatmentPreset(preset.id)}
                        className="min-h-[44px] px-2.5 py-1 rounded-md bg-[var(--workspace-danger)] text-[var(--workspace-on-danger)] text-[11px] font-semibold"
                      >
                        Yes, delete
                      </button>
                      <button
                        ref={cancelDeletePresetRef}
                        autoFocus
                        type="button"
                        onClick={() => setPendingDeletePresetId(null)}
                        className="min-h-[44px] px-2.5 py-1 rounded-md border border-[var(--workspace-border)] text-[11px]"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <span key={preset.id} className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => applyTreatmentPreset(preset)}
                        className="min-h-11 px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-medium hover:bg-[var(--workspace-subtle)]"
                      >
                        {preset.label}
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete preset ${preset.label}`}
                        onClick={() => setPendingDeletePresetId(preset.id)}
                        className="min-h-11 min-w-11 rounded-lg text-[var(--workspace-muted)] hover:text-[var(--workspace-danger)] hover:bg-[var(--workspace-subtle)] flex items-center justify-center"
                      >
                        ×
                      </button>
                    </span>
                  )
                )}
                <button
                  type="button"
                  onClick={saveCurrentTreatmentPreset}
                  className="min-h-11 px-3 py-1.5 rounded-lg border border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)] text-xs font-medium"
                >
                  Save current as preset
                </button>
              </div>
              {presetAnnouncement && (
                <p role="status" aria-live="polite" className="text-[11px] text-[var(--workspace-muted)]">
                  {presetAnnouncement}
                </p>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                <input
                  type="text"
                  aria-label="Medication or vaccine name"
                  placeholder="Medication / vaccine name"
                  value={logMedicationName}
                  onChange={(e) => setLogMedicationName(e.target.value)}
                  className={SHARED_CLASS_4}
                />
                <input
                  type="text"
                  aria-label="Dosage"
                  placeholder="Dosage (e.g. 0.5 mL)"
                  value={logDosage}
                  onChange={(e) => setLogDosage(e.target.value)}
                  className={SHARED_CLASS_4}
                />
                <div>
                  <input
                    type="text"
                    aria-label="Administration route"
                    list="care-admin-route-suggestions"
                    placeholder="Route (e.g. Oral, SubQ)"
                    value={logAdministrationRoute}
                    onChange={(e) => setLogAdministrationRoute(e.target.value)}
                    className="w-full min-h-[44px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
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
                  className={SHARED_CLASS_1}
                />
              </div>
              {(Number(logWithdrawalDays) || 0) > 0 && (logDateIso || todayDateIso()) && (
                <div className="text-[11px] font-mono text-[var(--workspace-terracotta)]">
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
            <div className={SHARED_CLASS_5}>
              <div className={SHARED_CLASS_6}>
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
                  className={SHARED_CLASS_1}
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
                  className={SHARED_CLASS_1}
                />
                <input
                  type="number"
                  aria-label="Fecal Egg Count (EPG)"
                  step="1"
                  min="0"
                  placeholder="Fecal Egg Count (EPG)"
                  value={logFecalEggCount}
                  onChange={(e) => setLogFecalEggCount(e.target.value)}
                  className={SHARED_CLASS_1}
                />
              </div>
              <p id="care-log-bcs-scale" className={SHARED_CLASS_8}>
                1–9 scale: 1 = thin, 5 = ideal, 9 = obese
              </p>
            </div>
          )}

          {(logType === 'Ultrasound' || logType === 'Palpation') && (
            <div className={SHARED_CLASS_5}>
              <div className={SHARED_CLASS_6}>
                {logType === 'Ultrasound' ? 'Ultrasound Scan Result' : 'Palpation Finding'}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <select
                  aria-label="Scan or palpation result"
                  value={logUltrasoundResult}
                  onChange={(e) =>
                    setLogUltrasoundResult(e.target.value as UltrasoundResult)
                  }
                  className={SHARED_CLASS_4}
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
                  className={SHARED_CLASS_1}
                />
              </div>
            </div>
          )}

          <div className="sticky l z-(--z-sticky) flex justify-end gap-3 rounded-xl bg-[var(--workspace-canvas)]/95 backdrop-blur-sm p-1 shadow-md">
            <button
              type="button"
              disabled={careLogSubmitLock.isSubmitting}
              onClick={() => {
                resetLogFields();
                setShowLogForm(false);
              }}
              className="min-h-[48px] px-4 py-2 rounded-lg border border-[var(--workspace-border)] disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={careLogSubmitLock.isSubmitting}
              aria-busy={careLogSubmitLock.isSubmitting}
              className="min-h-[48px] px-4 py-2 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] font-semibold inline-flex items-center gap-1.5 disabled:opacity-65"
            >
              {careLogSubmitLock.isSubmitting && (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              )}
              {careLogSubmitLock.isSubmitting ? 'Saving...' : 'Save Entry'}
            </button>
          </div>
        </form>
      )}

      {/* The care-log, weight, wool and photo saves report here, beside the form they came from. */}
      <SaveFailureNotice scope="care" />

      {activeAnimalLogs.length === 0 ? (
        <p className="text-xs text-[var(--workspace-muted)]">
          No care or weight entries yet. Use Log weight or care above to add the first entry.
        </p>
      ) : (
        <div className="divide-y divide-[var(--workspace-border)]">
          {activeAnimalLogs.slice(0, visibleCareLogCount).map((log) => {
            const hasBcsScore = (log.bodyConditionScore ?? 0) > 0;
            const bcsScale = resolveBodyConditionScale(log);
            const rawLogTitle = log.title || log.type;
            const oldBcsTitle = hasBcsScore
              ? /^Body Condition Score \((\d+(?:\.\d+)?)\)$/.exec(rawLogTitle)
              : null;
            const displayLogTitle = oldBcsTitle
              ? `Body Condition Score (${oldBcsTitle[1]}/${bcsScale})`
              : rawLogTitle;
            const extraDetails = [
              log.medicationName
                ? `${log.medicationName}${log.dosage ? ` (${log.dosage})` : ''}${log.administrationRoute ? ` via ${log.administrationRoute}` : ''}`
                : '',
              (log.withdrawalDays ?? 0) > 0
                ? `Withdrawal ${log.withdrawalDays}d${log.withdrawalClearDateIso ? ` (clears ${formatReadableDate(log.withdrawalClearDateIso)})` : ''}`
                : '',
              typeof log.bodyConditionScore === 'number' && log.bodyConditionScore > 0
                ? formatBodyConditionScore(log.bodyConditionScore, bcsScale)
                : '',
              (log.famachaScore ?? 0) > 0 ? `FAMACHA ${log.famachaScore}` : '',
              (log.fecalEggCount ?? 0) > 0 ? `FEC ${log.fecalEggCount} EPG` : '',
              log.ultrasoundResult
                ? `Scan: ${log.ultrasoundResult}${(log.ultrasoundFetalCount ?? 0) > 0 ? ` (est. ${log.ultrasoundFetalCount})` : ''}`
                : '',
              log.notes || '',
            ]
              .filter(Boolean)
              .join(' · ');

            return (
              <div
                key={log.id}
                className="clr flex items-center justify-between gap-2 py-2.5 text-xs"
              >
                <div className="min-w-0 break-words">
                  <div className="font-medium">
                    {displayLogTitle}
                    {log.weightGrams > 0 && (
                      <>
                        {' '}
                        <span className="font-mono tabular-nums text-[var(--workspace-sage)]">
                          {formatWeight(log.weightGrams, effectiveWeightUnit)}
                        </span>
                      </>
                    )}
                    {log.showLegEarned && (
                      <>
                        {' '}
                        <span className="text-[var(--workspace-terracotta)] font-semibold">
                          +{formatLegCount(1)}
                        </span>
                      </>
                    )}
                  </div>
                  <div className="text-[var(--workspace-muted)]">
                    {formatReadableDate(log.dateIso)} · {log.type}
                    {extraDetails ? ` · ${extraDetails}` : ''}
                  </div>
                  {hasBcsScore && bcsScale === 5 && (
                    <div className="text-[11px] text-[var(--workspace-muted)] mt-0.5">
                      {OLD_BODY_CONDITION_NOTE}
                    </div>
                  )}
                </div>
                {pendingDeleteLogId === log.id ? (
                  <div
                    onKeyDown={(event) => {
                      if (event.key === 'Escape') {
                        event.preventDefault();
                        cancelCareDelete();
                      }
                    }}
                    className="basis-full flex flex-wrap items-center gap-2 rounded-lg border border-[var(--workspace-danger)]/60 bg-[var(--workspace-terracotta-tint)]/40 p-2"
                  >
                    <span role="alert" className="flex-1 min-w-[160px] text-[11px] font-medium text-[var(--workspace-danger)]">
                      Delete this {log.type.toLowerCase()} entry from {formatReadableDate(log.dateIso)}?
                      This cannot be undone.
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        returnFocusAfterDeleteRef.current = false;
                        setPendingDeleteLogId(null);
                        onDeleteCareLog(log.id);
                        logToggleRef.current?.focus();
                      }}
                      className="min-h-[44px] px-2.5 py-1 rounded-md bg-[var(--workspace-danger)] text-[var(--workspace-on-danger)] text-[11px] font-semibold"
                    >
                      Yes, delete
                    </button>
                    <button
                      autoFocus
                      type="button"
                      onClick={cancelCareDelete}
                      className="min-h-[44px] px-2.5 py-1 rounded-md border border-[var(--workspace-border)] text-[11px]"
                    >
                      Keep
                    </button>
                  </div>
                ) : (
                  <div className="cla flex items-center gap-2 shrink-0">
                    {onEditCareLog && (
                      <button
                        type="button"
                        onClick={() => {
                          setPendingDeleteLogId(null);
                          onEditCareLog(log);
                        }}
                        aria-label={`Edit ${log.type} entry from ${formatReadableDate(log.dateIso)}`}
                        className="min-h-[44px] min-w-[44px] rounded-lg text-[var(--workspace-muted)] hover:text-[var(--workspace-sage)] hover:bg-[var(--workspace-subtle)] flex items-center justify-center shrink-0"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      ref={(e) => {
                        if (e && returnFocusAfterDeleteRef.current) {
                          returnFocusAfterDeleteRef.current = false;
                          e.focus();
                        }
                      }}
                      type="button"
                      onClick={() => setPendingDeleteLogId(log.id)}
                      aria-label={`Delete ${log.type} entry from ${formatReadableDate(log.dateIso)}`}
                      className="min-h-[44px] min-w-[44px] rounded-lg text-[var(--workspace-muted)] hover:text-[var(--workspace-danger)] hover:bg-[var(--workspace-subtle)] flex items-center justify-center shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
          {activeAnimalLogs.length > visibleCareLogCount && (
            <div className="pt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-[var(--workspace-muted)]">
                Showing {visibleCareLogCount} of {activeAnimalLogs.length} care logs
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setVisibleCareLogCount((n) => n + 30)}
                  className="min-h-[44px] px-3 py-1 rounded-lg border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] font-medium"
                >
                  Show Next 30
                </button>
                <button
                  type="button"
                  onClick={() => setVisibleCareLogCount(activeAnimalLogs.length)}
                  className="min-h-[44px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] text-[var(--workspace-muted)]"
                >
                  Show All
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
