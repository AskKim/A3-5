/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The status, birth date and weaning date fields plus the post-birth task shift and missed-litter notices in the litter outcome dialog.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Split out of `LitterOutcomeModal.tsx`; renders the outcome dates and the notices tied to them.
 */
import {
  BREEDING_STATUSES,
  BreedingStatus,
  formatReadableDate,
  todayDateIso,
} from '../../../domain/models';
import { keeperBreedingStatus as keeperKindlingStatus } from '../BreedingLedgerSection';
import { RecordField } from '../../RecordField';
import { mutedLabel, errorText } from './shared';
import type { LitterOutcomeModalProps } from './shared';

interface LitterOutcomeDateFieldsProps {
  baseId: LitterOutcomeModalProps['baseId'];
  speciesProfile: LitterOutcomeModalProps['speciesProfile'];
  editingRecord: NonNullable<LitterOutcomeModalProps['editingRecord']>;
  outStatus: LitterOutcomeModalProps['outStatus'];
  setOutStatus: LitterOutcomeModalProps['setOutStatus'];
  outBirthIso: LitterOutcomeModalProps['outBirthIso'];
  setOutBirthIso: LitterOutcomeModalProps['setOutBirthIso'];
  setOutConflictError: LitterOutcomeModalProps['setOutConflictError'];
  outConflictError: LitterOutcomeModalProps['outConflictError'];
  outWeanedDateIso: LitterOutcomeModalProps['outWeanedDateIso'];
  setOutWeanedDateIso: LitterOutcomeModalProps['setOutWeanedDateIso'];
  outShiftPostBirthTasks: LitterOutcomeModalProps['outShiftPostBirthTasks'];
  setOutShiftPostBirthTasks: LitterOutcomeModalProps['setOutShiftPostBirthTasks'];
  outcomeStalePostBirth: LitterOutcomeModalProps['outcomeStalePostBirth'];
  outcomeMissedCleanupCount: LitterOutcomeModalProps['outcomeMissedCleanupCount'];
  outOffspringDrafts: LitterOutcomeModalProps['outOffspringDrafts'];
  hasLitterTattooConflict: LitterOutcomeModalProps['hasLitterTattooConflict'];
  setBirthDateTouched: (touched: boolean) => void;
  birthDateFieldMessage: string | null;
  birthDateErrorId: string;
  birthDateMessageIsError: boolean;
  birthGapWarning: string | null;
  kindlingFutureMessage: string | null;
  kindlingDateMessage: string | null;
  emptyBirthDateMessage: string | null;
  weaningDateMessage: string | null;
  weaningDateErrorId: string;
}

export function LitterOutcomeDateFields({
  baseId,
  speciesProfile,
  editingRecord,
  outStatus,
  setOutStatus,
  outBirthIso,
  setOutBirthIso,
  setOutConflictError,
  outConflictError,
  outWeanedDateIso,
  setOutWeanedDateIso,
  outShiftPostBirthTasks,
  setOutShiftPostBirthTasks,
  outcomeStalePostBirth,
  outcomeMissedCleanupCount,
  outOffspringDrafts,
  hasLitterTattooConflict,
  setBirthDateTouched,
  birthDateFieldMessage,
  birthDateErrorId,
  birthDateMessageIsError,
  birthGapWarning,
  kindlingFutureMessage,
  kindlingDateMessage,
  emptyBirthDateMessage,
  weaningDateMessage,
  weaningDateErrorId,
}: LitterOutcomeDateFieldsProps) {
  return (
    <>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <RecordField
              htmlFor={`${baseId}-out-status`}
              labelClassName={mutedLabel}
              label={<>Status</>}
            >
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
                    {keeperKindlingStatus(st, speciesProfile)}
                  </option>
                ))}
              </select>
            </RecordField>
            <RecordField
              htmlFor={`${baseId}-out-birth`}
              labelClassName={mutedLabel}
              label={<>{speciesProfile.birthEventLabel} date</>}
            >
              <input
                id={`${baseId}-out-birth`}
                type="date"
                value={outBirthIso}
                onChange={(e) => {
                  setOutBirthIso(e.target.value);
                  setBirthDateTouched(true);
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
                    className={errorText}
                  >
                    {outConflictError}
                  </p>
                )}
            </RecordField>
            <RecordField
              className="col-span-2 min-w-0 sm:col-span-1"
              htmlFor={`${baseId}-out-weaned-date`}
              labelClassName={mutedLabel}
              label={<>Weaning Date</>}
            >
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
                  className={errorText}
                >
                  {weaningDateMessage}
                </p>
              )}
            </RecordField>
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
    </>
  );
}
