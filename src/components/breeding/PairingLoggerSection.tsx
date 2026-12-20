/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The cage-side pairing logger: sire and dam pickers, quick-add, date, status, service fee, notes and the auto-scheduled task preview.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `BreedingScreen`; it owns no state. Every hook, handler, lock and gate
 * stays in the screen's bindings hook, and this panel takes a `Pick<BreedingBindings, …>` slice.
 */

import { useSyncExternalStore } from 'react';
import { Loader2, Search, UserPlus } from 'lucide-react';
import { ActionNotice } from '../ActionNotice';
import { useActionNotice } from '../../utils/useActionNotice';
import {
  addDaysIso,
  BreedingStatus,
  formatBreedingStatusForSpecies,
  formatReadableDate,
  getSpeciesParentLabels,
  isAnimalArchived,
  ServiceFeeDirection,
} from '../../domain/models';
import { formatPairingLabel } from '../../domain/pairingLabel';

import { SearchableParentPicker } from '../SearchableParentPicker';
import {
  getSandboxModuleOverrides,
  isModulePanelOn,
  subscribeSandboxModuleOverrides,
} from '../../app/moduleHiderIds';

import type { BreedingBindings } from './useBreedingBindings';

export type PairingLoggerSectionProps = Pick<
  BreedingBindings,
  | 'archivedCount'
  | 'archivedDamSelection'
  | 'archivedSireSelection'
  | 'autoCascade'
  | 'baseId'
  | 'bredDateIso'
  | 'breedingSubmitLock'
  | 'canSubmitBreeding'
  | 'cancelEditPairing'
  | 'damId'
  | 'editingPairing'
  | 'females'
  | 'handleLogSubmit'
  | 'includeArchivedParents'
  | 'loggerSectionRef'
  | 'males'
  | 'notes'
  | 'previewTasks'
  | 'quickDamName'
  | 'quickSireName'
  | 'resolvedCurrency'
  | 'resolvedSchedule'
  | 'serviceFeeDirection'
  | 'serviceFeeInput'
  | 'setAutoCascade'
  | 'setBredDateIso'
  | 'setDamId'
  | 'setIncludeArchivedParents'
  | 'setNotes'
  | 'setQuickAddDam'
  | 'setQuickAddSire'
  | 'setQuickDamName'
  | 'setQuickSireName'
  | 'setServiceFeeDirection'
  | 'setServiceFeeInput'
  | 'setSireId'
  | 'setStatus'
  | 'sireId'
  | 'speciesProfile'
  | 'status'
  | 'tasks'
  | 'usingQuickDam'
  | 'usingQuickSire'
> & {
  /**
   * Whether the genetics card renders beside the logger. `false` lets the logger take the whole
   * twelve-column row instead of leaving the right half of a desktop window empty.
   */
  readonly geneticsPanelOn: boolean;
};

/**
 * Input class for a quick-typed parent: neutral until the user types, terracotta (the validation
 * colour) only once a name is present and the animal really will be added as Needs Attention.
 */
function quickParentInputClass(isBlank: boolean): string {
  const border = isBlank
    ? 'border-[var(--workspace-border)]'
    : 'border-[var(--workspace-terracotta)]/70';
  return `w-full min-h-[42px] px-3 py-2 rounded-lg bg-[var(--workspace-canvas)] border ${border} text-sm`;
}

/** Helper line under a quick-typed parent, in the same two states as its input. */
function quickParentHelperClass(isBlank: boolean): string {
  return `text-[11px] ${isBlank ? 'text-[var(--workspace-muted)]' : 'text-[var(--workspace-terracotta)]'}`;
}

/**
 * The one line under the auto-cascade checkbox when there is no chore preview to count.
 *
 * Names the configuration the preview needs — the same three causes the bindings guard on — and
 * never prints a count of zero. A species with parents and a date but no milestones gets its own
 * sentence instead of being told to pick a parent that is already picked.
 */
function buildChorePreviewHint(args: {
  hasSire: boolean;
  hasDam: boolean;
  hasBredDate: boolean;
  maleLabel: string;
  femaleLabel: string;
}): string {
  let parents = '';
  if (!args.hasSire && !args.hasDam) {
    parents = `pick a ${args.maleLabel} and a ${args.femaleLabel}`;
  } else if (!args.hasSire) {
    parents = `pick a ${args.maleLabel}`;
  } else if (!args.hasDam) {
    parents = `pick a ${args.femaleLabel}`;
  }
  if (parents === '' && args.hasBredDate) {
    return 'No Master Task List tasks are set up for this species yet.';
  }
  const parts = [parents, args.hasBredDate ? '' : 'set the breeding date'].filter(Boolean);
  return `To preview the tasks, ${parts.join(', then ')}.`;
}

export function PairingLoggerSection(props: PairingLoggerSectionProps) {
  const { archivedCount, archivedDamSelection, archivedSireSelection, autoCascade, baseId, bredDateIso, breedingSubmitLock, canSubmitBreeding, cancelEditPairing, damId, editingPairing, females, geneticsPanelOn, handleLogSubmit, includeArchivedParents, loggerSectionRef, males, notes, previewTasks, quickDamName, quickSireName, resolvedCurrency, resolvedSchedule, serviceFeeDirection, serviceFeeInput, setAutoCascade, setBredDateIso, setDamId, setIncludeArchivedParents, setNotes, setQuickAddDam, setQuickAddSire, setQuickDamName, setQuickSireName, setServiceFeeDirection, setServiceFeeInput, setSireId, setStatus, sireId, speciesProfile, status, tasks, usingQuickDam, usingQuickSire } = props;
  // A browser sandbox override must re-gate the genetics panel live; one subscription here covers
  // the check below, the same way `ModuleOwned` does it.
  useSyncExternalStore(
    subscribeSandboxModuleOverrides,
    getSandboxModuleOverrides,
    getSandboxModuleOverrides
  );
  const parentLabels = getSpeciesParentLabels(speciesProfile);
  const geneticsOn = isModulePanelOn('genetics');
  const economicsOn = isModulePanelOn('economics');
  const quickSireBlank = quickSireName.trim() === '';
  const quickDamBlank = quickDamName.trim() === '';
  const hasSire = usingQuickSire ? !quickSireBlank : sireId !== '';
  const hasDam = usingQuickDam ? !quickDamBlank : damId !== '';
  const selectedSireName =
    males.find((male) => male.id === sireId)?.name ??
    (archivedSireSelection?.id === sireId ? archivedSireSelection.name : '');
  const selectedDamName =
    females.find((female) => female.id === damId)?.name ??
    (archivedDamSelection?.id === damId ? archivedDamSelection.name : '');
  const actionNotice = useActionNotice({ paused: breedingSubmitLock.isSubmitting });
  const submitPairing = async (event: React.FormEvent) => {
    const wasEditing = Boolean(editingPairing);
    const result = await handleLogSubmit(event);
    if (result === true) {
      const sireName = usingQuickSire ? quickSireName.trim() : selectedSireName;
      const damName = usingQuickDam ? quickDamName.trim() : selectedDamName;
      if (wasEditing) {
        actionNotice.showSuccess(`Updated ${damName} × ${sireName}.`);
      } else {
        const cascade =
          autoCascade && previewTasks.length > 0
            ? ` and cascaded ${previewTasks.length} tasks`
            : '';
        actionNotice.showSuccess(`Logged ${damName} × ${sireName}${cascade}.`);
      }
    } else if (result === false) {
      actionNotice.showError(
        wasEditing
          ? `Could not update the ${speciesProfile.name} pairing; your entries were kept, so check your device storage and try again.`
          : `Could not log the ${speciesProfile.name} pairing; your entries were kept, so check your device storage and try again.`
      );
    }
  };
  const loggerStatuses: BreedingStatus[] = ['Bred', 'Planned', 'Palpated Positive'];
  const statusChoices: BreedingStatus[] =
    editingPairing && !loggerStatuses.includes(editingPairing.status)
      ? [...loggerStatuses, editingPairing.status]
      : loggerStatuses;
  const choreHint = buildChorePreviewHint({
    hasSire,
    hasDam,
    hasBredDate: bredDateIso !== '',
    maleLabel: speciesProfile.maleLabel,
    femaleLabel: speciesProfile.femaleLabel,
  });
  return (
    <>
      {/* Left 6 Columns: Cage-Side Pairing Logger & Master Task List Preview */}
      <section
        ref={loggerSectionRef}
        className={`${geneticsPanelOn ? 'lg:col-span-6' : 'lg:col-span-12'} bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-6 space-y-5`}
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-semibold">
              {speciesProfile.name} Breeding Record
            </h2>
            <p className="text-xs text-[var(--workspace-muted)] mt-0.5">
              Select or quick-type a {speciesProfile.maleLabel} and {speciesProfile.femaleLabel} to{' '}
              {geneticsOn
                ? 'test Wright COI, coat color Punnett ratios, and auto-schedule workspace tasks.'
                : 'log the pairing and auto-schedule workspace tasks.'}
            </p>
          </div>
          {archivedCount > 0 && (
            <label className="inline-flex items-center gap-1.5 text-xs text-[var(--workspace-ink)] cursor-pointer select-none pt-1">
              <input
                type="checkbox"
                checked={includeArchivedParents}
                onChange={(e) => setIncludeArchivedParents(e.target.checked)}
                className="rounded border-[var(--workspace-border)] accent-[var(--workspace-sage)]"
              />
              Include Archived ({archivedCount})
            </label>
          )}
        </div>

        <form onSubmit={submitPairing} className="space-y-4">
          {editingPairing && (
            <div className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-[var(--workspace-sage)]/50 bg-[var(--workspace-sage-tint)] px-3 py-2 text-xs text-[var(--workspace-ink)]">
              <span>
                <strong className="font-semibold">Editing this pairing.</strong>{' '}
                {formatPairingLabel(editingPairing.damName, editingPairing.sireName)} · bred{' '}
                {formatReadableDate(editingPairing.bredDateIso)}. Tasks linked to it shift with
                the date.
              </span>
              <button
                type="button"
                onClick={cancelEditPairing}
                className="min-h-[38px] px-3 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-semibold hover:bg-[var(--workspace-subtle)] whitespace-nowrap"
              >
                Cancel edit
              </button>
            </div>
          )}
          {/* An empty herd is the first thing a new owner meets, so it says so instead of showing
              two pickers with nothing in them. Both parents stay typeable: the quick-add path is
              what creates the first two animals. */}
          {males.length === 0 && females.length === 0 && (
            <p
              role="note"
              className="rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] px-3 py-2 text-[11px] leading-relaxed text-[var(--workspace-muted)]"
            >
              <span className="font-semibold text-[var(--workspace-ink)]">
                Nothing is registered in the {speciesProfile.name} herd yet.
              </span>{' '}
              Type a {speciesProfile.maleLabel} and a {speciesProfile.femaleLabel} below — each name
              is added to the herd marked Needs Attention, so you can fill in its details later. You
              can also add animals first in Herd.
            </p>
          )}

          {/* One column: the logger lives in a six-of-twelve card, and two pickers side by side
              there cut long registered names off at the card edge. */}
          <div className="grid grid-cols-1 gap-4 items-start">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor={`${baseId}-sire`}
                  className="block text-xs font-medium text-[var(--workspace-muted)]"
                >
                  {parentLabels.sire}
                </label>
                {males.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setQuickAddSire((v) => !v)}
                    className="text-[11px] font-medium text-[var(--workspace-sage)] hover:underline inline-flex items-center gap-1 min-h-[24px] px-1 -mx-1"
                  >
                    <UserPlus className="w-3 h-3" aria-hidden="true" />
                    {usingQuickSire ? 'Pick from herd' : 'Or type new'}
                  </button>
                )}
              </div>

              {usingQuickSire ? (
                <div className="space-y-1">
                  <input
                    id={`${baseId}-sire`}
                    type="text"
                    required
                    placeholder={`Type unlisted ${speciesProfile.maleLabel} name...`}
                    value={quickSireName}
                    onChange={(e) => setQuickSireName(e.target.value)}
                    className={quickParentInputClass(quickSireBlank)}
                  />
                  <p className={quickParentHelperClass(quickSireBlank)}>
                    Auto-adds to {speciesProfile.name} Herd as {speciesProfile.maleLabel} (Needs
                    Attention)
                  </p>
                </div>
              ) : includeArchivedParents ? (
                <SearchableParentPicker
                  id={`${baseId}-sire`}
                  label={parentLabels.sire}
                  value={sireId}
                  candidates={males}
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
                  {/* A blank first option, so an empty selection never displays the first animal. */}
                  <option value="">Select a {speciesProfile.maleLabel}…</option>
                  {archivedSireSelection && (
                    <option value={archivedSireSelection.id}>
                      {archivedSireSelection.name} ({archivedSireSelection.tattoo}) [Archived]
                    </option>
                  )}
                  {males.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.tattoo})
                      {isAnimalArchived(m) ? ' [Archived]' : ''}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor={`${baseId}-dam`}
                  className="block text-xs font-medium text-[var(--workspace-muted)]"
                >
                  {parentLabels.dam}
                </label>
                {females.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setQuickAddDam((v) => !v)}
                    className="text-[11px] font-medium text-[var(--workspace-sage)] hover:underline inline-flex items-center gap-1 min-h-[24px] px-1 -mx-1"
                  >
                    <UserPlus className="w-3 h-3" aria-hidden="true" />
                    {usingQuickDam ? 'Pick from herd' : 'Or type new'}
                  </button>
                )}
              </div>

              {usingQuickDam ? (
                <div className="space-y-1">
                  <input
                    id={`${baseId}-dam`}
                    type="text"
                    required
                    placeholder={`Type unlisted ${speciesProfile.femaleLabel} name...`}
                    value={quickDamName}
                    onChange={(e) => setQuickDamName(e.target.value)}
                    className={quickParentInputClass(quickDamBlank)}
                  />
                  <p className={quickParentHelperClass(quickDamBlank)}>
                    Auto-adds to {speciesProfile.name} Herd as {speciesProfile.femaleLabel}{' '}
                    (Needs Attention)
                  </p>
                </div>
              ) : includeArchivedParents ? (
                <SearchableParentPicker
                  id={`${baseId}-dam`}
                  label={parentLabels.dam}
                  value={damId}
                  candidates={females}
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
                  {/* A blank first option, so an empty selection never displays the first animal. */}
                  <option value="">Select a {speciesProfile.femaleLabel}…</option>
                  {archivedDamSelection && (
                    <option value={archivedDamSelection.id}>
                      {archivedDamSelection.name} ({archivedDamSelection.tattoo}) [Archived]
                    </option>
                  )}
                  {females.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name} ({f.tattoo})
                      {isAnimalArchived(f) ? ' [Archived]' : ''}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4">
            <div>
              <label
                htmlFor={`${baseId}-bred-date`}
                className="block text-xs font-medium text-[var(--workspace-muted)] mb-1"
              >
                Breeding Date
              </label>
              <input
                id={`${baseId}-bred-date`}
                type="date"
                required
                value={bredDateIso}
                onChange={(e) => setBredDateIso(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm font-mono"
              />
            </div>

            <div>
              <label
                htmlFor={`${baseId}-status`}
                className="block text-xs font-medium text-[var(--workspace-muted)] mb-1"
              >
                Initial Status
              </label>
              <select
                id={`${baseId}-status`}
                value={status}
                onChange={(e) => setStatus(e.target.value as BreedingStatus)}
                className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm"
              >
                {statusChoices.map((st) => (
                  <option key={st} value={st}>
                    {st === 'Bred'
                      ? 'Bred Today / Confirmed Fall-Offs'
                      : st === 'Planned'
                        ? 'Planned Pairing'
                        : st === 'Palpated Positive'
                          ? 'Palpated / Confirmed Pregnant'
                          : formatBreedingStatusForSpecies(st, speciesProfile)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {economicsOn && (
            <div className="grid grid-cols-1 gap-4">
              <div>
                <label
                  htmlFor={`${baseId}-fee-direction`}
                  className="block text-xs font-medium text-[var(--workspace-muted)] mb-1"
                >
                  Stud / Service Fee (Optional)
                </label>
                <select
                  id={`${baseId}-fee-direction`}
                  aria-label="Stud or service fee direction"
                  value={serviceFeeDirection}
                  onChange={(e) => setServiceFeeDirection(e.target.value as ServiceFeeDirection)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm"
                >
                  <option value="none">No Stud / Service Fee</option>
                  <option value="earned">Stud Fee Earned (My {speciesProfile.maleLabel})</option>
                  <option value="paid">
                    Service Fee Paid (Outside {speciesProfile.maleLabel})
                  </option>
                </select>
              </div>

              {serviceFeeDirection !== 'none' && (
                <div>
                  <label
                    htmlFor={`${baseId}-fee-amount`}
                    className="block text-xs font-medium text-[var(--workspace-muted)] mb-1"
                  >
                    Fee Amount ({resolvedCurrency})
                  </label>
                  <input
                    id={`${baseId}-fee-amount`}
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    value={serviceFeeInput}
                    onChange={(e) => setServiceFeeInput(e.target.value)}
                    onFocus={(e) => e.currentTarget.select()}
                    className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm font-mono tabular-nums"
                  />
                </div>
              )}
            </div>
          )}

          <input
            type="text"
            aria-label="Breeding notes"
            placeholder="Breeding notes (e.g. 2 fall-offs at 7:15 AM)"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm"
          />

          <label className="flex items-start gap-2.5 text-xs cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={autoCascade}
              onChange={(e) => setAutoCascade(e.target.checked)}
              className="mt-0.5"
            />
            <span>
              {previewTasks.length > 0 ? (
                <>
                  <strong>Auto-cascade {previewTasks.length} Master Task List tasks</strong>
                  {bredDateIso !== '' && (
                    <>
                      {' '}
                      (Expected {speciesProfile.birthEventLabel}:{' '}
                      {formatReadableDate(
                        addDaysIso(bredDateIso, resolvedSchedule.profile.gestationDays)
                      )})
                    </>
                  )}
                </>
              ) : (
                <>
                  <strong>Auto-cascade Master Task List tasks</strong>
                  <span className="block text-[11px] text-[var(--workspace-muted)] mt-0.5">
                    {choreHint}
                  </span>
                </>
              )}
              {resolvedSchedule.matchedBreed && (
                <span className="block text-[11px] text-[var(--workspace-sage)] font-medium mt-0.5">
                  Using {resolvedSchedule.matchedBreed} schedule override (
                  {resolvedSchedule.profile.gestationDays}d gestation, +
                  {resolvedSchedule.profile.weanDaysAfterBirth}d wean)
                </span>
              )}
            </span>
          </label>

          {autoCascade && previewTasks.length > 0 && (
            <div className="p-3 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-1 text-xs">
              {previewTasks.map((pt, i) => (
                <div
                  key={i}
                  className="flex items-start justify-between gap-3 text-[var(--workspace-muted)] font-mono tabular-nums"
                >
                  <span className="min-w-0 break-words font-sans text-[var(--workspace-ink)]">
                    {pt.displayTitle}
                  </span>
                  <span className="shrink-0 whitespace-nowrap">
                    {formatReadableDate(pt.dueDateIso)}
                  </span>
                </div>
              ))}
            </div>
          )}

          <button
            type="submit"
            disabled={!canSubmitBreeding || breedingSubmitLock.isSubmitting}
            aria-busy={breedingSubmitLock.isSubmitting}
            className="w-full min-h-[46px] px-5 py-2.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-sm font-semibold hover:opacity-95 disabled:opacity-45 disabled:pointer-events-none transition-opacity inline-flex items-center justify-center gap-2"
          >
            {breedingSubmitLock.isSubmitting && (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            )}
            {breedingSubmitLock.isSubmitting
              ? `Saving ${speciesProfile.name} Breeding...`
              : editingPairing
                ? 'Save Pairing Changes'
                : `Log ${speciesProfile.name} Breeding`}
          </button>
          <ActionNotice notice={actionNotice.notice} onDismiss={actionNotice.dismiss} />
        </form>
      </section>

    </>
  );
}
