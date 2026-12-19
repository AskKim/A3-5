/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The labelled blocks of the animal editor form — who the animal is, how it is classified, its sale, loss and cull details, and its parents — split out so the modal reads as one page.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Presentational sections of `src/components/AnimalEditorModal.tsx`, moved unchanged: each takes the
 * values and setters the modal already holds, under the same names, so the JSX here is identical to
 * the block it replaced. No state, no storage access and no behaviour lives in this file; the modal
 * keeps every `data-testid`, ARIA label and focus ref, and passes them through unchanged.
 */

import type { RefObject } from 'react';
import { AlertCircle, AlertTriangle, ShieldAlert } from 'lucide-react';
import type {
  AnimalWithdrawalEvaluation,
  CageAssignmentCapacityWarning,
  WithdrawalDispositionWarning,
} from '../../domain/alerts';
import {
  ANIMAL_STATUSES,
  Animal,
  AnimalStatus,
  BiologicalSex,
  CullKind,
  OWNERSHIP_TYPES,
  SpeciesProfile,
  formatReadableDate,
  formatSexForSpecies,
  getSpeciesIdentifierLabels,
  isAnimalArchived,
  isSampleTestingId,
  normalizeOwnershipType,
  todayDateIso,
} from '../../domain/models';
import type { calculatePairingCoi } from '../../domain/pedigreeCalculator';
import { getPedigreeCompletenessSummary } from '../../domain/pedigreeCalculator';
import { SearchableParentPicker } from '../SearchableParentPicker';
import { ModuleOwned } from '../ModuleOwned';

type IdLabels = ReturnType<typeof getSpeciesIdentifierLabels>;
type OwnershipType = ReturnType<typeof normalizeOwnershipType>;
type CoiProjection = ReturnType<typeof calculatePairingCoi>;

export function AnimalEditorRemoteUpdateBanner({
  initialAnimal,
  applyLatestRemoteAnimalToForm,
}: {
  initialAnimal: Animal;
  applyLatestRemoteAnimalToForm: (animal: Animal) => void;
}) {
  return (
            <div
              role="status"
              className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)]/75 border border-[var(--workspace-terracotta)]/70 flex flex-wrap items-center justify-between gap-2 text-xs"
            >
              <div className="flex items-start gap-2 min-w-0">
                <AlertTriangle
                  className="w-4 h-4 text-[var(--workspace-terracotta)] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>
                  Another tab saved newer changes to <strong>{initialAnimal.name}</strong> while
                  this editor was open. Disjoint edits will merge automatically on save.
                </span>
              </div>
              <button
                type="button"
                onClick={() => applyLatestRemoteAnimalToForm(initialAnimal)}
                className="min-h-[32px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[11px] font-semibold hover:bg-[var(--workspace-subtle)] shrink-0"
              >
                Load Latest From Other Tab
              </button>
            </div>
  );
}

export function AnimalEditorIdentityFields({
  baseId,
  name,
  setName,
  nameInputRef,
  idLabels,
  tattoo,
  setTattoo,
  setSubmitGuardError,
  nameError,
  onTattooChange,
}: {
  baseId: string;
  name: string;
  setName: (value: string) => void;
  nameInputRef: RefObject<HTMLInputElement | null>;
  idLabels: IdLabels;
  tattoo: string;
  setTattoo: (value: string) => void;
  setSubmitGuardError: (value: string | null) => void;
  /** Refusal for the identity fields, rendered under the Name field and read by a screen reader. */
  nameError?: string | null;
  /** Re-arms the duplicate-tattoo warning when the number changes. */
  onTattooChange?: () => void;
}) {
  return (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label
                htmlFor={`${baseId}-name`}
                className="block text-xs font-medium text-[var(--workspace-muted)] mb-1"
              >
                Animal Name *
              </label>
              <input
                id={`${baseId}-name`}
                ref={nameInputRef}
                type="text"
                required
                placeholder="e.g. Copper Creek Ruby Rose"
                value={name}
                onChange={(e) => setName(e.target.value)}
                aria-invalid={nameError ? true : undefined}
                aria-describedby={nameError ? `${baseId}-name-error` : undefined}
                className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm"
              />
              {nameError && (
                <p
                  id={`${baseId}-name-error`}
                  role="alert"
                  className="mt-1 text-[11px] font-medium text-[var(--workspace-terracotta)]"
                >
                  {nameError}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor={`${baseId}-tattoo`}
                className="block text-xs font-medium text-[var(--workspace-muted)] mb-1"
              >
                {idLabels.fieldLabel}
              </label>
              <input
                id={`${baseId}-tattoo`}
                type="text"
                placeholder={idLabels.placeholder}
                value={tattoo}
                onChange={(e) => {
                  setTattoo(e.target.value);
                  setSubmitGuardError(null);
                  onTattooChange?.();
                }}
                className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm font-mono"
              />
            </div>
          </div>
  );
}

export function AnimalEditorDuplicateOverride({
  baseId,
  idLabels,
  speciesProfile,
  tattoo,
  sex,
  sameSexTattooCollisions,
  overrideInputRef,
  duplicateOverrideInput,
  setDuplicateOverrideInput,
  setSubmitGuardError,
  overrideConfirmed,
}: {
  baseId: string;
  idLabels: IdLabels;
  speciesProfile: SpeciesProfile;
  tattoo: string;
  sex: BiologicalSex;
  sameSexTattooCollisions: Animal[];
  overrideInputRef: RefObject<HTMLInputElement | null>;
  duplicateOverrideInput: string;
  setDuplicateOverrideInput: (value: string) => void;
  setSubmitGuardError: (value: string | null) => void;
  overrideConfirmed: boolean;
}) {
  return (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] space-y-2.5 text-xs"
            >
              <div className="flex items-start gap-2">
                <AlertTriangle
                  className="w-4 h-4 text-[var(--workspace-terracotta)] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="space-y-1">
                  <div className="font-semibold text-[var(--workspace-ink)]">
                    Duplicate {idLabels.shortLabel} for Same-Sex {speciesProfile.name}
                  </div>
                  <p className="text-[var(--workspace-ink)]/90">
                    <span className="font-mono font-semibold">{tattoo.trim()}</span> is already used by{' '}
                    {sameSexTattooCollisions
                      .slice(0, 3)
                      .map((c) => `${c.name}${isAnimalArchived(c) ? ' [Archived]' : ''}`)
                      .join(', ')}
                    {sameSexTattooCollisions.length > 3
                      ? ` (+${sameSexTattooCollisions.length - 3} more)`
                      : ''}{' '}
                    ({formatSexForSpecies(sex, speciesProfile)}). Please enter a unique{' '}
                    {idLabels.shortLabel.toLowerCase()} to avoid pedigree &amp; show mix-ups.
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-2 pt-0.5">
                <label
                  htmlFor={`${baseId}-dup-override`}
                  className="text-[11px] font-medium text-[var(--workspace-ink)] shrink-0"
                >
                  To reuse anyway, type <code className="font-mono font-semibold">override</code>:
                </label>
                <input
                  id={`${baseId}-dup-override`}
                  ref={overrideInputRef}
                  type="text"
                  autoComplete="off"
                  placeholder="Type override"
                  value={duplicateOverrideInput}
                  onChange={(e) => {
                    setDuplicateOverrideInput(e.target.value);
                    setSubmitGuardError(null);
                  }}
                  className="w-full sm:w-44 min-h-[36px] px-2.5 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs font-mono"
                />
                {overrideConfirmed && (
                  <span className="text-[11px] font-semibold text-[var(--workspace-sage)]">
                    Override confirmed
                  </span>
                )}
              </div>
            </div>
  );
}

export function AnimalEditorDuplicateNote({
  tattoo,
  allSameSpeciesTattooPeers,
  speciesProfile,
}: {
  tattoo: string;
  allSameSpeciesTattooPeers: Animal[];
  speciesProfile: SpeciesProfile;
}) {
  return (
            <div className="p-2.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-terracotta)]/50 text-xs text-[var(--workspace-muted)] flex items-start gap-2">
              <AlertTriangle
                className="w-4 h-4 text-[var(--workspace-terracotta)] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>
                Note: <span className="font-mono text-[var(--workspace-ink)]">{tattoo.trim()}</span> also
                appears on {allSameSpeciesTattooPeers.length} other {speciesProfile.name.toLowerCase()}{' '}
                record(s):{' '}
                {allSameSpeciesTattooPeers
                  .slice(0, 3)
                  .map((p) => `${p.name} (${formatSexForSpecies(p.sex, speciesProfile)})`)
                  .join(', ')}
                .
              </span>
            </div>
  );
}

/** The only statuses a finished hard cull may keep: the animal cannot return to breeding. */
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
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              {/* The visible label is the group's name, not a second copy of it: a group with its own
                  aria-label and a label above it says "Sex" twice to a screen reader. */}
              <span
                id={`${baseId}-sex-label`}
                className="block text-xs font-medium text-[var(--workspace-muted)] mb-1"
              >
                Sex{forcedSex ? ` (Locked to ${forcedSex} for pedigree slot)` : ''}
              </span>
              <div
                role="group"
                aria-labelledby={`${baseId}-sex-label`}
                aria-describedby={sexChangeMismatchError ? `${baseId}-sex-error` : undefined}
                className="grid grid-cols-3 gap-1.5 p-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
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
                      className={`min-h-[36px] px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                        sex === val
                          ? 'bg-[var(--workspace-accent-fill)] text-[var(--workspace-accent-on-fill)]'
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

            <div>
              <label
                htmlFor={`${baseId}-status`}
                className="block text-xs font-medium text-[var(--workspace-muted)] mb-1"
              >
                Herd Status
              </label>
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
                  }
                  if (next === 'Sold' && !soldDateIso) {
                    setSoldDateIso(todayDateIso());
                  }
                  if (next === 'Deceased' && !deceasedDateIso) {
                    setDeceasedDateIso(todayDateIso());
                  }
                }}
                className="w-full min-h-[44px] px-3 py-2 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm"
              >
                {(breedingStatusesLocked ? ARCHIVED_FINAL_STATUSES : ANIMAL_STATUSES).map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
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
                className="block text-xs font-medium text-[var(--workspace-muted)] mb-1"
              >
                Ownership Classification
              </span>
              <div
                role="group"
                aria-labelledby={`${baseId}-ownership-label`}
                className="grid grid-cols-3 gap-1.5 p-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
              >
                {OWNERSHIP_TYPES.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={ownershipType === opt.value}
                    onClick={() => setOwnershipType(opt.value)}
                    className={`min-h-[36px] px-2 py-1 rounded-md text-xs font-medium transition-colors truncate ${
                      ownershipType === opt.value
                        ? 'bg-[var(--workspace-accent-fill)] text-[var(--workspace-accent-on-fill)]'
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
            <ModuleOwned moduleId="economics" label="Acquisition cost">
              <div>
                <label
                  htmlFor={`${baseId}-purchase-cost`}
                  className="block text-xs font-medium text-[var(--workspace-muted)] mb-1"
                >
                  Acquisition Cost ({resolvedCurrency}, opt.)
                </label>
                <input
                  id={`${baseId}-purchase-cost`}
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  value={purchaseCostInput}
                  onChange={(e) => setPurchaseCostInput(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm font-mono tabular-nums"
                />
              </div>
            </ModuleOwned>
          </div>
  );
}

export function AnimalEditorSaleDetails({
  baseId,
  soldDateIso,
  setSoldDateIso,
  resolvedCurrency,
  salePriceInput,
  setSalePriceInput,
  buyerName,
  setBuyerName,
}: {
  baseId: string;
  soldDateIso: string;
  setSoldDateIso: (value: string) => void;
  resolvedCurrency: string;
  salePriceInput: string;
  setSalePriceInput: (value: string) => void;
  buyerName: string;
  setBuyerName: (value: string) => void;
}) {
  return (
            <div className="p-3.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-3">
              <div className="text-xs font-semibold text-[var(--workspace-ink)]">Sold Stock Details</div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label
                    htmlFor={`${baseId}-sold-date`}
                    className="block text-xs font-medium text-[var(--workspace-muted)] mb-1"
                  >
                    Sold Date
                  </label>
                  <input
                    id={`${baseId}-sold-date`}
                    type="date"
                    value={soldDateIso}
                    onChange={(e) => setSoldDateIso(e.target.value)}
                    className="w-full min-h-[40px] px-3 py-1.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-sm font-mono"
                  />
                </div>
                <div>
                  <label
                    htmlFor={`${baseId}-sale-price`}
                    className="block text-xs font-medium text-[var(--workspace-muted)] mb-1"
                  >
                    Sale Price ({resolvedCurrency})
                  </label>
                  <input
                    id={`${baseId}-sale-price`}
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    value={salePriceInput}
                    onChange={(e) => setSalePriceInput(e.target.value)}
                    className="w-full min-h-[40px] px-3 py-1.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-sm font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label
                    htmlFor={`${baseId}-buyer-name`}
                    className="block text-xs font-medium text-[var(--workspace-muted)] mb-1"
                  >
                    Buyer Name
                  </label>
                  <input
                    id={`${baseId}-buyer-name`}
                    type="text"
                    placeholder="Buyer / Farm name"
                    value={buyerName}
                    onChange={(e) => setBuyerName(e.target.value)}
                    className="w-full min-h-[40px] px-3 py-1.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-sm"
                  />
                </div>
              </div>
            </div>
  );
}

export function AnimalEditorLossDetails({
  baseId,
  deceasedDateIso,
  setDeceasedDateIso,
  deathCause,
  setDeathCause,
}: {
  baseId: string;
  deceasedDateIso: string;
  setDeceasedDateIso: (value: string) => void;
  deathCause: string;
  setDeathCause: (value: string) => void;
}) {
  return (
            <div className="p-3.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-3">
              <div className="text-xs font-semibold text-[var(--workspace-ink)]">
                Mortality / Loss Details
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor={`${baseId}-deceased-date`}
                    className="block text-xs font-medium text-[var(--workspace-muted)] mb-1"
                  >
                    Date Deceased
                  </label>
                  <input
                    id={`${baseId}-deceased-date`}
                    type="date"
                    value={deceasedDateIso}
                    onChange={(e) => setDeceasedDateIso(e.target.value)}
                    className="w-full min-h-[40px] px-3 py-1.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-sm font-mono"
                  />
                </div>
                <div>
                  <label
                    htmlFor={`${baseId}-death-cause`}
                    className="block text-xs font-medium text-[var(--workspace-muted)] mb-1"
                  >
                    Cause / Category
                  </label>
                  <input
                    id={`${baseId}-death-cause`}
                    type="text"
                    list="death-cause-suggestions"
                    placeholder="e.g. Illness, Predator, Birth Complication"
                    value={deathCause}
                    onChange={(e) => setDeathCause(e.target.value)}
                    className="w-full min-h-[40px] px-3 py-1.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-sm"
                  />
                  <datalist id="death-cause-suggestions">
                    <option value="Illness" />
                    <option value="Birth Complication" />
                    <option value="Predator" />
                    <option value="Injury" />
                    <option value="Heat / Weather Stress" />
                    <option value="Old Age" />
                    <option value="Unknown" />
                  </datalist>
                </div>
              </div>
            </div>
  );
}

export function AnimalEditorVisibilityToggles({
  archived,
  setArchived,
  setForSale,
  setPendingCapacityWarning,
  needsAttention,
  setNeedsAttention,
  idLabels,
}: {
  archived: boolean;
  setArchived: (value: boolean) => void;
  setForSale: (value: boolean) => void;
  setPendingCapacityWarning: (value: CageAssignmentCapacityWarning | null) => void;
  needsAttention: boolean;
  setNeedsAttention: (value: boolean) => void;
  idLabels: IdLabels;
}) {
  return (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex items-start gap-2.5 p-3 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={archived}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setArchived(checked);
                  if (checked) setForSale(false);
                  setPendingCapacityWarning(null);
                }}
                className="mt-0.5 rounded border-[var(--workspace-border)] accent-[var(--workspace-sage)]"
              />
              <span>
                <strong className="text-[var(--workspace-ink)]">
                  Archived (storage box for records)
                </strong>
                <span className="block text-[11px] text-[var(--workspace-muted)] mt-0.5">
                  Moves this animal's records to the Archived storage box and out of the working
                  herd while keeping its lineage available when linking pedigrees. Retired is a
                  separate flag on an active animal; Archived never competes with Retired.
                </span>
              </span>
            </label>

            <label
              className={`flex items-start gap-2.5 p-3 rounded-xl border text-xs cursor-pointer transition-colors ${
                needsAttention
                  ? 'bg-[var(--workspace-terracotta-tint)] border-[var(--workspace-terracotta)]'
                  : 'bg-[var(--workspace-canvas)] border-[var(--workspace-border)]'
              }`}
            >
              <input
                type="checkbox"
                checked={needsAttention}
                onChange={(e) => setNeedsAttention(e.target.checked)}
                className="mt-0.5 rounded border-[var(--workspace-border)] accent-[var(--workspace-terracotta)]"
              />
              <span>
                <strong className="text-[var(--workspace-ink)] inline-flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 text-[var(--workspace-terracotta)]" aria-hidden="true" />
                  Needs Attention (Review / Complete Record)
                </strong>
                <span className="block text-[11px] text-[var(--workspace-muted)] mt-0.5">
                  Shows a reminder on Home &amp; Species Hub until details ({idLabels.shortLabel.toLowerCase()}, pedigree, breed)
                  are finished. Uncheck once resolved.
                </span>
              </span>
            </label>
          </div>
  );
}

export function AnimalEditorShowcasePanel({
  forSale,
  setForSale,
  activeWithdrawal,
  baseId,
  resolvedCurrency,
  askingPriceInput,
  setAskingPriceInput,
  saleNotes,
  setSaleNotes,
}: {
  forSale: boolean;
  setForSale: (value: boolean) => void;
  activeWithdrawal: AnimalWithdrawalEvaluation | null;
  baseId: string;
  resolvedCurrency: string;
  askingPriceInput: string;
  setAskingPriceInput: (value: string) => void;
  saleNotes: string;
  setSaleNotes: (value: string) => void;
}) {
  return (
              <div
                className={`rounded-xl border p-3.5 space-y-3 text-xs transition-colors ${
                  forSale
                    ? 'bg-[var(--workspace-sage-tint)]/45 border-[var(--workspace-sage)]'
                    : 'bg-[var(--workspace-canvas)] border-[var(--workspace-border)]'
                }`}
              >
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={forSale}
                    onChange={(e) => setForSale(e.target.checked)}
                    className="mt-0.5 rounded border-[var(--workspace-border)] accent-[var(--workspace-sage)]"
                  />
                  <span>
                    <strong className="text-[var(--workspace-ink)]">
                      Mark Available For Sale (Include in Breeder Showcase Catalog)
                    </strong>
                    <span className="block text-[11px] text-[var(--workspace-muted)] mt-0.5">
                      Lists this animal with photo, asking price, and summarized pedigree in your
                      zero-server For-Sale Showcase HTML &amp; printable buyer stock sheet.
                    </span>
                  </span>
                </label>

                {forSale && (
                  <div className="space-y-3 pt-1">
                    {activeWithdrawal?.isActive && (
                      <div
                        role="status"
                        className="p-2.5 rounded-lg bg-[var(--workspace-terracotta-tint)]/75 border border-[var(--workspace-terracotta)]/70 flex items-start gap-2 text-[11px]"
                      >
                        <ShieldAlert
                          className="w-3.5 h-3.5 text-[var(--workspace-terracotta)] mt-0.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>
                          <strong>Active Withdrawal Advisory:</strong> Medication withdrawal clears{' '}
                          {formatReadableDate(activeWithdrawal.clearDateIso)}. Showcase exports will
                          display a withdrawal hold notice until cleared.
                        </span>
                      </div>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label
                          htmlFor={`${baseId}-asking-price`}
                          className="block text-xs font-medium text-[var(--workspace-muted)] mb-1"
                        >
                          Asking Price ({resolvedCurrency}, opt.)
                        </label>
                        <input
                          id={`${baseId}-asking-price`}
                          type="number"
                          step="0.01"
                          min="0"
                          placeholder="Leave blank for Inquire"
                          value={askingPriceInput}
                          onChange={(e) => setAskingPriceInput(e.target.value)}
                          className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-sm font-mono tabular-nums"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label
                          htmlFor={`${baseId}-sale-notes`}
                          className="block text-xs font-medium text-[var(--workspace-muted)] mb-1"
                        >
                          Buyer / Showcase Description (opt.)
                        </label>
                        <input
                          id={`${baseId}-sale-notes`}
                          type="text"
                          placeholder="e.g. Show prospect, sweet temperament, ready for pickup after weaning"
                          value={saleNotes}
                          onChange={(e) => setSaleNotes(e.target.value)}
                          className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-sm"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
  );
}

export function AnimalEditorCullPanel({
  baseId,
  culled,
  setCulled,
  cullKind,
  setCullKind,
  setPendingWithdrawalWarning,
  cullDateIso,
  setCullDateIso,
  cullReason,
  setCullReason,
}: {
  baseId: string;
  culled: boolean;
  setCulled: (value: boolean) => void;
  cullKind: CullKind;
  setCullKind: (value: CullKind) => void;
  setPendingWithdrawalWarning: (value: WithdrawalDispositionWarning | null) => void;
  cullDateIso: string;
  setCullDateIso: (value: string) => void;
  cullReason: string;
  setCullReason: (value: string) => void;
}) {
  return (
          <div className="rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] p-3 space-y-3 text-xs">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={culled}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setCulled(checked);
                  setPendingWithdrawalWarning(null);
                  if (checked && !cullDateIso) {
                    setCullDateIso(todayDateIso());
                  }
                }}
                className="mt-0.5 rounded border-[var(--workspace-border)] accent-[var(--workspace-terracotta)]"
              />
              <span>
                <strong className="text-[var(--workspace-ink)]">
                  Cull flag — remove from breeding
                </strong>
                <span className="block text-[11px] text-[var(--workspace-muted)] mt-0.5">
                  A flag on the animal. The animal leaves the working herd and the breeding pickers.
                  Choose soft (sell) or hard (terminal), with an optional date and reason.
                </span>
              </span>
            </label>

            {culled && (
              <fieldset className="space-y-2">
                <legend className="text-[11px] font-medium text-[var(--workspace-muted)] mb-1">
                  Cull kind
                </legend>
                {(
                  [
                    ['Soft', 'Soft cull — sell or retire from breeding'],
                    ['Hard', 'Hard cull — terminal, butcher'],
                  ] as const
                ).map(([kind, label]) => (
                  <label
                    key={kind}
                    className="flex items-start gap-2.5 cursor-pointer min-h-[32px]"
                  >
                    <input
                      type="radio"
                      name={`${baseId}-cull-kind`}
                      value={kind}
                      checked={cullKind === kind}
                      onChange={() => setCullKind(kind)}
                      className="mt-0.5 accent-[var(--workspace-terracotta)]"
                    />
                    <span>
                      <span className="text-[var(--workspace-ink)]">{label}</span>
                      <span className="block text-[11px] text-[var(--workspace-muted)] mt-0.5">
                        {kind === 'Soft'
                          ? 'Waits in the Cull list until it is sold. Nothing is archived yet.'
                          : 'Waits in the Cull list until the cull is finished; finishing archives the animal.'}
                      </span>
                    </span>
                  </label>
                ))}
              </fieldset>
            )}

            {culled && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label
                    htmlFor={`${baseId}-cull-date`}
                    className="block text-xs font-medium text-[var(--workspace-muted)] mb-1"
                  >
                    Cull / Decision Date
                  </label>
                  <input
                    id={`${baseId}-cull-date`}
                    type="date"
                    value={cullDateIso}
                    onChange={(e) => setCullDateIso(e.target.value)}
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-sm font-mono"
                  />
                </div>
                <div>
                  <label
                    htmlFor={`${baseId}-cull-reason`}
                    className="block text-xs font-medium text-[var(--workspace-muted)] mb-1"
                  >
                    Cull Reason
                  </label>
                  <input
                    id={`${baseId}-cull-reason`}
                    type="text"
                    list="cull-reason-suggestions"
                    placeholder="e.g. Conformation, Low Production, Disposition"
                    value={cullReason}
                    onChange={(e) => setCullReason(e.target.value)}
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-sm"
                  />
                  <datalist id="cull-reason-suggestions">
                    <option value="Conformation" />
                    <option value="Low Production" />
                    <option value="Mothering / Fertility" />
                    <option value="Disposition" />
                    <option value="Chronic Health" />
                    <option value="Herd Size Reduction" />
                  </datalist>
                </div>
              </div>
            )}
          </div>
  );
}

export function AnimalEditorLineageParents({
  baseId,
  speciesProfile,
  archivedParentCount,
  includeArchivedParents,
  setIncludeArchivedParents,
  projectedCoi,
  sireId,
  setSireId,
  sireCandidates,
  currentSireObj,
  hasMismatchedCurrentSire,
  damId,
  setDamId,
  damCandidates,
  currentDamObj,
  hasMismatchedCurrentDam,
  editingSampleAnimal,
  sampleManagedIds,
}: {
  baseId: string;
  speciesProfile: SpeciesProfile;
  archivedParentCount: number;
  includeArchivedParents: boolean;
  setIncludeArchivedParents: (value: boolean) => void;
  projectedCoi: CoiProjection | null;
  sireId: string;
  setSireId: (value: string) => void;
  sireCandidates: Animal[];
  currentSireObj: Animal | undefined;
  hasMismatchedCurrentSire: boolean;
  damId: string;
  setDamId: (value: string) => void;
  damCandidates: Animal[];
  currentDamObj: Animal | undefined;
  hasMismatchedCurrentDam: boolean;
  editingSampleAnimal: boolean;
  sampleManagedIds?: ReadonlySet<string>;
}) {
  const isSampleParent = (id: string) =>
    Boolean(id && (sampleManagedIds ? sampleManagedIds.has(id) : isSampleTestingId(id)));
  const sampleSireSelected = isSampleParent(sireId);
  const sampleDamSelected = isSampleParent(damId);
  const showSampleParentWarning = !editingSampleAnimal && (sampleSireSelected || sampleDamSelected);
  return (
          <div className="border-t border-[var(--workspace-border)] pt-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-xs font-medium text-[var(--workspace-muted)]">
                  Parents ({speciesProfile.name} Only)
                </span>
                {archivedParentCount > 0 && (
                  <label className="inline-flex items-center gap-1.5 text-xs text-[var(--workspace-ink)] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={includeArchivedParents}
                      onChange={(e) => setIncludeArchivedParents(e.target.checked)}
                      className="rounded border-[var(--workspace-border)] accent-[var(--workspace-sage)]"
                    />
                    Include Archived ({archivedParentCount})
                  </label>
                )}
              </div>
              {projectedCoi && (() => {
                const comp = getPedigreeCompletenessSummary(projectedCoi);
                return (
                  <span className="text-xs font-mono tabular-nums text-[var(--workspace-sage)]">
                    Projected COI: {projectedCoi.coiPercent.toFixed(2)}% ({projectedCoi.risk.label}) ·{' '}
                    {comp.known3Gen}/{comp.max3Gen} 3-gen
                    {comp.isIncompleteZeroOutcross ? ' (incomplete pedigree)' : ''}
                  </span>
                );
              })()}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor={`${baseId}-sire`}
                  className="block text-xs font-medium text-[var(--workspace-muted)] mb-1"
                >
                  Sire ({speciesProfile.maleLabel})
                </label>
                {includeArchivedParents ? (
                  <SearchableParentPicker
                    id={`${baseId}-sire`}
                    label={`Sire (${speciesProfile.maleLabel})`}
                    value={sireId}
                    candidates={sireCandidates}
                    unknownLabel={`Unknown / Foundation ${speciesProfile.maleLabel}`}
                    placeholder={`Search ${speciesProfile.maleLabel}s (incl. archived)...`}
                    onChange={(id) => setSireId(id)}
                  />
                ) : (
                  <select
                    id={`${baseId}-sire`}
                    value={sireId}
                    onChange={(e) => setSireId(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm"
                  >
                    <option value="">Unknown / Foundation {speciesProfile.maleLabel}</option>
                    {sireId && !sireCandidates.some((c) => c.id === sireId) && (
                      <option value={sireId}>
                        {currentSireObj
                          ? `[Sex Mismatch: ${currentSireObj.name} (${currentSireObj.sex}) — unlink or change parent sex]`
                          : `[Unlisted / Missing Sire ID: ${sireId.slice(0, 8)} — select Unknown to unlink]`}
                      </option>
                    )}
                    {sireCandidates.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} {c.tattoo ? `(${c.tattoo})` : ''}
                        {isAnimalArchived(c) ? ' [Archived]' : ''}
                      </option>
                    ))}
                  </select>
                )}
                {hasMismatchedCurrentSire && currentSireObj && (
                  <p className="text-[11px] text-[var(--workspace-terracotta)] font-medium mt-1">
                    Warning: Linked sire &ldquo;{currentSireObj.name}&rdquo; is recorded as{' '}
                    {currentSireObj.sex}. Select a {speciesProfile.maleLabel} or Unknown to resolve.
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor={`${baseId}-dam`}
                  className="block text-xs font-medium text-[var(--workspace-muted)] mb-1"
                >
                  Dam ({speciesProfile.femaleLabel})
                </label>
                {includeArchivedParents ? (
                  <SearchableParentPicker
                    id={`${baseId}-dam`}
                    label={`Dam (${speciesProfile.femaleLabel})`}
                    value={damId}
                    candidates={damCandidates}
                    unknownLabel={`Unknown / Foundation ${speciesProfile.femaleLabel}`}
                    placeholder={`Search ${speciesProfile.femaleLabel}s (incl. archived)...`}
                    onChange={(id) => setDamId(id)}
                  />
                ) : (
                  <select
                    id={`${baseId}-dam`}
                    value={damId}
                    onChange={(e) => setDamId(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm"
                  >
                    <option value="">Unknown / Foundation {speciesProfile.femaleLabel}</option>
                    {damId && !damCandidates.some((c) => c.id === damId) && (
                      <option value={damId}>
                        {currentDamObj
                          ? `[Sex Mismatch: ${currentDamObj.name} (${currentDamObj.sex}) — unlink or change parent sex]`
                          : `[Unlisted / Missing Dam ID: ${damId.slice(0, 8)} — select Unknown to unlink]`}
                      </option>
                    )}
                    {damCandidates.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} {c.tattoo ? `(${c.tattoo})` : ''}
                        {isAnimalArchived(c) ? ' [Archived]' : ''}
                      </option>
                    ))}
                  </select>
                )}
                {hasMismatchedCurrentDam && currentDamObj && (
                  <p className="text-[11px] text-[var(--workspace-terracotta)] font-medium mt-1">
                    Warning: Linked dam &ldquo;{currentDamObj.name}&rdquo; is recorded as{' '}
                    {currentDamObj.sex}. Select a {speciesProfile.femaleLabel} or Unknown to resolve.
                  </p>
                )}
              </div>
            </div>

            {showSampleParentWarning && (
              <div
                role="alert"
                data-testid="sample-parent-warning"
                className="mt-3 p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border-2 border-[var(--workspace-terracotta)] text-xs text-[var(--workspace-ink)] flex items-start gap-2.5"
              >
                <AlertTriangle
                  className="w-4 h-4 text-[var(--workspace-terracotta)] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="min-w-0 space-y-1">
                  <p className="font-semibold text-[var(--workspace-terracotta)]">
                    Sample parent selected — this animal will be sample data too
                  </p>
                  <p className="leading-relaxed">
                    Saving this animal with a sample parent makes the new animal sample data too: it
                    will be in the sample delete group and removed when you remove sample data, and
                    it will be left out of backups that exclude sample animals (included only when
                    you choose to include sample animals).
                  </p>
                </div>
              </div>
            )}

          </div>
  );
}
