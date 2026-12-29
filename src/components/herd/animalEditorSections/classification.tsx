/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The animal editor's herd status and ownership classification fields.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Exports `AnimalEditorSexAndStatusFields` and `AnimalEditorOwnershipFields`.
 */
import {ANIMAL_STATUSES, AnimalStatus, BiologicalSex, CageAssignmentCapacityWarning, EDITOR_ACTIVE_FILL_CLASS, EDITOR_FORM_GRID_4_CLASS, EDITOR_OWNERSHIP_GROUP_CLASS, EDITOR_SEGMENT_GROUP_CLASS, FIELD_LABEL_CLASS, ModuleOwned, OWNERSHIP_TYPES, OwnershipType, RecordField, SpeciesProfile, WithdrawalDispositionWarning, todayDateIso,} from './shared';

const ARCHIVED_FINAL_STATUSES: AnimalStatus[] = ['Archived', 'Deceased'];

export function AnimalEditorSexAndStatusFields({
  baseId,
  sex,
  setSex,
  forcedSex,
  speciesProfile,
  sexChangeMismatchError,
  setSubmitGuardError,
  status,
  setStatus,
  breedingStatusesLocked = false,
  setArchived,
  setForSale,
  setPendingWithdrawalWarning,
  setPendingCapacityWarning,
  soldDateIso,
  setSoldDateIso,
  deceasedDateIso,
  setDeceasedDateIso,
}: {
  baseId: string;
  sex: BiologicalSex;
  setSex: (value: BiologicalSex) => void;
  forcedSex: BiologicalSex | undefined;
  speciesProfile: SpeciesProfile;
  sexChangeMismatchError: string | null;
  setSubmitGuardError: (value: string | null) => void;
  status: AnimalStatus;
  setStatus: (value: AnimalStatus) => void;
  /** A finished hard cull is done: no breeding status can be picked for it again. */
  breedingStatusesLocked?: boolean;
  setArchived: (value: boolean) => void;
  setForSale: (value: boolean) => void;
  setPendingWithdrawalWarning: (value: WithdrawalDispositionWarning | null) => void;
  setPendingCapacityWarning: (value: CageAssignmentCapacityWarning | null) => void;
  soldDateIso: string;
  setSoldDateIso: (value: string) => void;
  deceasedDateIso: string;
  setDeceasedDateIso: (value: string) => void;
}) {
  return (
          <div className={EDITOR_FORM_GRID_4_CLASS}>
            <div>
              {/* The visible label is the group's name, not a second copy of it: a group with its own
                  aria-label and a label above it says "Sex" twice to a screen reader. */}
              <span
                id={`${baseId}-sex-label`}
                className={FIELD_LABEL_CLASS}
              >
                Sex{forcedSex ? ` (Locked to ${forcedSex} for pedigree slot)` : ''}
              </span>
              <div
                role="group"
                aria-labelledby={`${baseId}-sex-label`}
                aria-describedby={sexChangeMismatchError ? `${baseId}-sex-error` : undefined}
                className={EDITOR_SEGMENT_GROUP_CLASS}
              >
                {(
                  [
                    ['Male', speciesProfile.maleLabel],
                    ['Female', speciesProfile.femaleLabel],
                    ['Unknown', 'Unknown'],
                  ] as const
                ).map(([val, label]) => {
                  const lockedOut = Boolean(forcedSex && forcedSex !== val);
                  return (
                    <button
                      key={val}
                      type="button"
                      disabled={lockedOut}
                      aria-pressed={sex === val}
                      onClick={() => {
                        setSex(val);
                        setSubmitGuardError(null);
                      }}
                      className={`min-h-11 px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                        sex === val
                          ? EDITOR_ACTIVE_FILL_CLASS
                          : lockedOut
                          ? 'opacity-40 cursor-not-allowed'
                          : 'hover:bg-[var(--workspace-subtle)]'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
              {sexChangeMismatchError && (
                <p
                  id={`${baseId}-sex-error`}
                  role="alert"
                  className="text-[11px] text-[var(--workspace-danger)] font-medium mt-1"
                >
                  {sexChangeMismatchError}
                </p>
              )}
            </div>

            <RecordField
              htmlFor={`${baseId}-status`}
              labelClassName={FIELD_LABEL_CLASS}
              label={<>Herd Status</>}
            >
              <select
                id={`${baseId}-status`}
                value={status}
                onChange={(e) => {
                  const next = e.target.value as AnimalStatus;
                  setStatus(next);
                  setPendingWithdrawalWarning(null);
                  setPendingCapacityWarning(null);
                  if (next === 'Deceased' || next === 'Sold' || next === 'Archived') {
                    setArchived(true);
                    setForSale(false);
                  } else if (
                    next === 'Active' ||
                    next === 'Junior' ||
                    next === 'Kit' ||
                    next === 'Retired'
                  ) {
                    setArchived(false);
                  }
                  if (next === 'Sold' && !soldDateIso) {
                    setSoldDateIso(todayDateIso());
                  }
                  if (next === 'Deceased' && !deceasedDateIso) {
                    setDeceasedDateIso(todayDateIso());
                  }
                }}
                className="w-full min-h-11 px-3 py-2 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm"
              >
                {(breedingStatusesLocked ? ARCHIVED_FINAL_STATUSES : ANIMAL_STATUSES).map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-[11px] text-[var(--workspace-muted)]">
                Age is computed from Birth Date when set; Kit/Junior here apply only without one.
              </p>
            </RecordField>
          </div>
  );
}


export function AnimalEditorOwnershipFields({
  baseId,
  ownershipType,
  setOwnershipType,
  purchaseCostInput,
  setPurchaseCostInput,
  resolvedCurrency,
}: {
  baseId: string;
  ownershipType: OwnershipType;
  setOwnershipType: (value: OwnershipType) => void;
  purchaseCostInput: string;
  setPurchaseCostInput: (value: string) => void;
  resolvedCurrency: string;
}) {
  return (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
            <div className="sm:col-span-2">
              <span
                id={`${baseId}-ownership-label`}
                className={FIELD_LABEL_CLASS}
              >
                Ownership Classification
              </span>
              <div
                role="group"
                aria-labelledby={`${baseId}-ownership-label`}
                className={EDITOR_OWNERSHIP_GROUP_CLASS}
              >
                {OWNERSHIP_TYPES.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={ownershipType === opt.value}
                    onClick={() => setOwnershipType(opt.value)}
                    className={`min-h-11 flex-auto px-2 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                      ownershipType === opt.value
                        ? EDITOR_ACTIVE_FILL_CLASS
                        : 'hover:bg-[var(--workspace-subtle)]'
                    }`}
                  >
                    {opt.value === 'Owned'
                      ? 'Owned'
                      : opt.value === 'Reference'
                      ? 'Reference'
                      : 'Outside'}
                  </button>
                ))}
              </div>
            </div>

            {/* The acquisition cost belongs to Economics, which is hidden today. A hidden module
                must not keep collecting: the input disappears, and the value the animal already
                holds is carried through untouched because the form starts from that value. */}
            <ModuleOwned moduleId="economics" label="Acquisition Cost">
              <RecordField
                htmlFor={`${baseId}-purchase-cost`}
                labelClassName={FIELD_LABEL_CLASS}
                label={<>Acquisition Cost ({resolvedCurrency}, opt.)</>}
              >
                <input
                  id={`${baseId}-purchase-cost`}
                  type="text"
                  inputMode="decimal"
                  placeholder="0.00"
                  value={purchaseCostInput}
                  onChange={(e) => setPurchaseCostInput(e.target.value)}
                  className="privacy-sensitive w-full min-h-11 px-3 py-2 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm font-mono tabular-nums"
                />
              </RecordField>
            </ModuleOwned>
          </div>
  );
}

