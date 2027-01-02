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

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { CheckCircle2, ChevronDown, Clock, Loader2, UserPlus } from 'lucide-react';
import { ActionNotice } from '../ActionNotice';
import { useActionNotice } from '@utils/useActionNotice';
import { localSaveNotice } from '../../app/localSaveNotice';
import { foldSearchText } from '../../domain/inputSanitization';
import {
  addDaysIso,
  Animal,
  BreedingRecord,
  BreedingStatus,
  doesAnimalNeedAttention,
  formatBreedingStatusForSpecies,
  formatReadableDate,
  collectSampleManagedAnimalIds,
  getSpeciesParentLabels,
  isAnimalArchived,
  moneyInputError,
  ServiceFeeDirection,
  todayDateIso,
} from '../../domain/models';
import {
  evaluateDamRestStatus,
  loadRestWindowDays,
  REST_WINDOW_PRESETS,
  saveRestWindowDays,
} from '../../domain/breedingRestWindow';
import { SampleParentWarning } from '../SampleParentWarning';
import { formatPairingLabel } from '../../domain/pairingLabel';
import { getActiveShowHolds, loadShowHolds } from '../../domain/showHoldStatus';

import { ParentPicker } from '../SearchableParentPicker';
import {
  getSandboxModuleOverrides,
  isModulePanelOn,
  subscribeSandboxModuleOverrides,
} from '../../app/moduleHiderIds';

import { focusHeading, type BreedingBindings } from './useBreedingBindings';
import { RecordField } from '../RecordField';

const SPREAD_ROW = 'flex items-center justify-between gap-2';

const FIELD_LABEL = 'block text-xs font-medium text-[var(--workspace-muted)] mb-1';
const SAGE_LINK = 'text-[11px] font-medium text-[var(--workspace-sage)] hover:underline inline-flex items-center gap-1 min-h-[44px] px-1 -mx-1';
const NO_MATCH_HINT = 'Check the spelling or clear the search, or type a new name.';
const FIELD_LABEL_PLAIN = 'block text-xs font-medium text-[var(--workspace-muted)]';

const INPUT_CLASS = 'w-full min-h-[44px] px-3 py-2 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm';

type PairingLoggerSectionProps = Pick<
  BreedingBindings,
  | 'animals'
  | 'archivedCount'
  | 'archivedDamSelection'
  | 'archivedSireSelection'
  | 'autoCascade'
  | 'baseId'
  | 'bredDateIso'
  | 'breedingDraftRestored'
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
  readonly rebreedNotice?: string;
  readonly breedings?: ReadonlyArray<Pick<BreedingRecord, 'damId' | 'actualBirthDateIso' | 'status'>>;
};

/**
 * Input class for a quick-typed parent: neutral until the user types, terracotta (the validation
 * color) only once a name is present and the animal really will be added as Needs Attention.
 */
function quickParentInputClass(isBlank: boolean): string {
  const border = isBlank
    ? 'border-[var(--workspace-border)]'
    : 'border-[var(--workspace-terracotta)]/70';
  return `w-full min-h-[44px] px-3 py-2 rounded-lg bg-[var(--workspace-canvas)] border ${border} text-sm`;
}

/** Helper line under a quick-typed parent, in the same two states as its input. */
function quickParentHelperClass(isBlank: boolean): string {
  return `text-[11px] ${isBlank ? 'text-[var(--workspace-muted)]' : 'text-[var(--workspace-terracotta)]'}`;
}

function matchesQuickParentQuery(candidate: Animal, foldedQuery: string): boolean {
  return foldSearchText(
    [
      candidate.name,
      candidate.tattoo,
      candidate.breed,
      candidate.variety,
      candidate.registrationNumber,
    ].join(' ')
  ).includes(foldedQuery);
}

const MAX_QUICK_SUGGESTIONS = 15;

interface QuickParentInputWithSuggestionsProps {
  id: string;
  value: string;
  isBlank: boolean;
  candidates: Animal[];
  speciesName: string;
  sexLabel: string;
  parentLabel: string;
  sampleManagedIds: ReadonlySet<string>;
  onChange: (value: string) => void;
  onPickExisting: (animalId: string) => void;
  onSwitchToPicker: () => void;
}

/**
 * Quick-add parent input that still shows how many existing active parents are available
 * and lets the keeper tap a matching active animal directly instead of creating a duplicate.
 */
function QuickParentInputWithSuggestions({
  id,
  value,
  isBlank,
  candidates,
  speciesName,
  sexLabel,
  parentLabel,
  sampleManagedIds,
  onChange,
  onPickExisting,
  onSwitchToPicker,
}: QuickParentInputWithSuggestionsProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [showList, setShowList] = useState(false);
  const foldedQuery = foldSearchText(value);
  const matching = useMemo(
    () => (foldedQuery ? candidates.filter((c) => matchesQuickParentQuery(c, foldedQuery)) : candidates),
    [candidates, foldedQuery]
  );
  const visibleMatches = matching.slice(0, MAX_QUICK_SUGGESTIONS);
  const hasMoreMatches = matching.length > MAX_QUICK_SUGGESTIONS;
  const hasCandidates = candidates.length > 0;
  const countLabel = isBlank
    ? `${candidates.length} available`
    : `${matching.length} of ${candidates.length} available`;
  const listOpen = hasCandidates && showList;

  return (
    <div
      ref={wrapperRef}
      onBlur={(e) => {
        if (!wrapperRef.current?.contains(e.relatedTarget as Node | null)) {
          setShowList(false);
        }
      }}
      className="space-y-1.5"
    >
      <input
        ref={inputRef}
        id={id}
        type="text"
        required
        placeholder={`Type unlisted ${sexLabel} name...`}
        value={value}
        onFocus={() => {
          if (hasCandidates) setShowList(true);
        }}
        onChange={(e) => {
          onChange(e.target.value);
          if (hasCandidates && !showList) setShowList(true);
        }}
        className={quickParentInputClass(isBlank)}
      />
      {hasCandidates && (
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            if (showList) {
              setShowList(false);
            } else {
              setShowList(true);
              inputRef.current?.focus();
            }
          }}
          aria-expanded={listOpen}
          className="w-full min-h-[44px] flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-[var(--workspace-canvas)]/70 border border-[var(--workspace-border)] hover:border-[var(--workspace-sage)] text-xs text-left min-w-0 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-sage)]"
        >
          <span className="text-[var(--workspace-muted)] truncate tabular-nums">
            {isBlank
              ? `Pick existing ${sexLabel} (${countLabel})`
              : `${matching.length > 0 ? 'Matching active' : 'No matching'} ${sexLabel}s (${countLabel})`}
          </span>
          <ChevronDown
            className={`w-4 h-4 text-[var(--workspace-muted)] shrink-0 transition-transform ${
              listOpen ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>
      )}
      {listOpen && (
        <div
          role="listbox"
          aria-label={`Existing ${parentLabel} options`}
          className="max-h-52 overflow-y-auto rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] shadow-lg scrollbar-themed"
        >
          <div
            role="presentation"
            className="sticky top-0 z-10 px-3 py-1.5 text-[11px] font-medium text-[var(--workspace-muted)] bg-[var(--workspace-subtle)] border-b border-[var(--workspace-border)] tabular-nums"
          >
            Showing {visibleMatches.length} of {matching.length} matching ({candidates.length} total available)
          </div>
          {visibleMatches.length > 0 ? (
            <>
              {visibleMatches.map((cand) => {
                const archived = isAnimalArchived(cand);
                const needsAttn = doesAnimalNeedAttention(cand);
                return (
                  <button
                    key={cand.id}
                    type="button"
                    role="option"
                    aria-selected={false}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      setShowList(false);
                      onPickExisting(cand.id);
                    }}
                    className="w-full text-left min-h-[44px] px-3 py-2 text-xs border-b border-[var(--workspace-border)] last:border-b-0 hover:bg-[var(--workspace-subtle)] flex items-center justify-between gap-2"
                  >
                    <span className="min-w-0 truncate">
                      <span className="text-[var(--workspace-ink)]">{cand.name}</span>
                      {' '}
                      <span className="font-mono text-[var(--workspace-muted)]">
                        ({cand.tattoo})
                      </span>
                      {cand.breed && (
                        <>
                          {' '}
                          <span className="text-[11px] text-[var(--workspace-muted)]">
                            · {cand.breed}
                          </span>
                        </>
                      )}
                    </span>
                    <span className="inline-flex items-center gap-1 shrink-0">
                      {sampleManagedIds.has(cand.id) && (
                        <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded bg-[var(--workspace-sage-tint)] text-[var(--workspace-sage)]">
                          Sample
                        </span>
                      )}
                      {archived && (
                        <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-[var(--workspace-subtle)] text-[var(--workspace-muted)]">
                          Archived
                        </span>
                      )}
                      {needsAttn && (
                        <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-[var(--workspace-terracotta-tint)] text-[var(--workspace-terracotta)]">
                          Needs Attention
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
              {hasMoreMatches && (
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    setShowList(false);
                    onSwitchToPicker();
                  }}
                  className="w-full min-h-[44px] px-3 py-2 text-xs font-medium text-[var(--workspace-sage)] hover:bg-[var(--workspace-subtle)] border-t border-[var(--workspace-border)] text-left"
                >
                  View all {matching.length} {sexLabel}s in herd picker
                </button>
              )}
            </>
          ) : (
            <div className="px-3 py-2.5 text-xs text-[var(--workspace-muted)]">
              No matching {sexLabel.toLowerCase()} for &ldquo;{value.trim()}&rdquo; — saving will add it as a new {sexLabel}.
            </div>
          )}
        </div>
      )}
      <p className={quickParentHelperClass(isBlank)}>
        Auto-adds to {speciesName} Herd as {sexLabel} (Needs Attention)
      </p>
    </div>
  );
}

/**
 * The one line under the auto-cascade checkbox when there is no chore preview to count.
 *
 * Names the configuration the preview needs — the same three causes the bindings guard on — and
 * never prints a count of zero.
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
  const parts = [parents, args.hasBredDate ? '' : 'set the breeding date'].filter(Boolean);
  return parts.length > 0 ? `To preview the tasks, ${parts.join(', then ')}.` : '';
}

export function PairingLoggerSection(props: PairingLoggerSectionProps) {
  const { animals, archivedCount, archivedDamSelection, archivedSireSelection, autoCascade, baseId, bredDateIso, breedingDraftRestored, breedingSubmitLock, breedings, canSubmitBreeding, cancelEditPairing, damId, editingPairing, females, geneticsPanelOn, handleLogSubmit, includeArchivedParents, loggerSectionRef, males, notes, previewTasks, quickDamName, quickSireName, rebreedNotice, resolvedCurrency, resolvedSchedule, serviceFeeDirection, serviceFeeInput, setAutoCascade, setBredDateIso, setDamId, setIncludeArchivedParents, setNotes, setQuickAddDam, setQuickAddSire, setQuickDamName, setQuickSireName, setServiceFeeDirection, setServiceFeeInput, setSireId, setStatus, sireId, speciesProfile, status, usingQuickDam, usingQuickSire } = props;
  // A browser sandbox override must re-gate the genetics panel live; one subscription here covers
  // the check below, the same way `ModuleOwned` does it.
  useSyncExternalStore(
    subscribeSandboxModuleOverrides,
    getSandboxModuleOverrides,
    getSandboxModuleOverrides
  );
  const parentLabels = getSpeciesParentLabels(speciesProfile);
  const currentSireParent =
    males.find((male) => male.id === sireId) ??
    females.find((female) => female.id === sireId) ??
    archivedSireSelection ??
    undefined;
  const currentDamParent =
    females.find((female) => female.id === damId) ??
    males.find((male) => male.id === damId) ??
    archivedDamSelection ??
    undefined;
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
  const [minRestDays, setMinRestDays] = useState<number>(() =>
    loadRestWindowDays(speciesProfile.name)
  );
  useEffect(() => {
    setMinRestDays(loadRestWindowDays(speciesProfile.name));
  }, [speciesProfile.name]);
  const handleSelectRestDays = (days: number) => {
    setMinRestDays(days);
    saveRestWindowDays(speciesProfile.name, days);
  };
  const todayIso = todayDateIso();
  const activeShowHoldIds: string[] = [];
  if (!usingQuickDam && damId) activeShowHoldIds.push(damId);
  if (!usingQuickSire && sireId) activeShowHoldIds.push(sireId);
  const activeShowHolds =
    activeShowHoldIds.length > 0
      ? getActiveShowHolds(loadShowHolds(), activeShowHoldIds, todayIso)
      : [];
  const damRestStatus = useMemo(() => {
    if (usingQuickDam || !damId) return null;
    return evaluateDamRestStatus(
      damId,
      breedings ?? [],
      todayIso,
      minRestDays,
      editingPairing?.id
    );
  }, [usingQuickDam, damId, breedings, todayIso, minRestDays, editingPairing?.id]);
  const actionNotice = useActionNotice({ paused: breedingSubmitLock.isSubmitting });
  const submitPairing = async (event: React.FormEvent) => {
    if (serviceFeeDirection !== 'none') {
      const feeError = moneyInputError(serviceFeeInput);
      if (feeError) {
        event.preventDefault();
        actionNotice.showError(feeError);
        return;
      }
    }
    const wasEditing = Boolean(editingPairing);
    const result = await handleLogSubmit(event);
    if (result === true) {
      // The cleared form disables Save, which would drop focus to <body>; land on the heading.
      focusHeading('pl');
      const sireName = usingQuickSire ? quickSireName.trim() : selectedSireName;
      const damName = usingQuickDam ? quickDamName.trim() : selectedDamName;
      if (wasEditing) {
        actionNotice.showSuccess(localSaveNotice(`Updated ${damName} × ${sireName}.`));
      } else {
        const cascade =
          autoCascade && previewTasks.length > 0
            ? ` and scheduled ${previewTasks.length} tasks`
            : '';
        const addedNames = [
          ...(usingQuickSire && quickSireName.trim() ? [quickSireName.trim()] : []),
          ...(usingQuickDam && quickDamName.trim() ? [quickDamName.trim()] : []),
        ];
        const addedNote =
          addedNames.length > 0
            ? ` Added ${addedNames.join(' & ')} to the Herd. Check its details.`
            : '';
        actionNotice.showSuccess(
          localSaveNotice(`Logged ${damName} × ${sireName}${cascade}.${addedNote}`)
        );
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
  const sampleManagedIds = collectSampleManagedAnimalIds(animals);
  const sampleParentSelected =
    (!usingQuickSire && sampleManagedIds.has(sireId)) ||
    (!usingQuickDam && sampleManagedIds.has(damId));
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
            <h2 id="pl" tabIndex={-1} className="font-display text-xl font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--workspace-sage)] rounded">
              {speciesProfile.name} Breeding Record
            </h2>
            {rebreedNotice && (
              <p
                role="status"
                aria-live="polite"
                className="mt-2 rounded-lg border border-[var(--workspace-sage)]/50 bg-[var(--workspace-sage-tint)] px-3 py-2 text-xs font-medium text-[var(--workspace-ink)]"
              >
                {rebreedNotice}
              </p>
            )}
            <p className="text-xs text-[var(--workspace-muted)] mt-0.5">
              Pick a {speciesProfile.maleLabel} and a {speciesProfile.femaleLabel}, or type a new
              name, to{' '}
              {geneticsOn
                ? 'check inbreeding, coat color chances, and schedule tasks.'
                : 'log the pairing and schedule tasks.'}
            </p>
          </div>
          {archivedCount > 0 && (
            <label
              className="inline-flex min-h-[44px] items-center gap-1.5 text-xs text-[var(--workspace-ink)] cursor-pointer select-none pt-1"
              style={{ minHeight: 44 }}
            >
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

        <form
          onSubmit={submitPairing}
          onKeyDown={(event) => {
            if (event.key === 'Escape' && editingPairing) {
              event.preventDefault();
              cancelEditPairing();
            }
          }}
          className="k space-y-4"
        >
          {breedingDraftRestored && (
            <p role="status" className="p-3 rounded-xl bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)]/50 text-xs font-medium text-[var(--workspace-ink)]">
              Draft restored — your half-typed pairing is back.
            </p>
          )}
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
                className="min-h-[44px] px-3 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-semibold hover:bg-[var(--workspace-subtle)] whitespace-nowrap"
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
              <div className={SPREAD_ROW}>
                <label
                  htmlFor={`${baseId}-sire`}
                  className={FIELD_LABEL_PLAIN}
                >
                  {parentLabels.sire}
                </label>
                {males.length > 0 && (
                  <button
                    type="button"
                    aria-label={usingQuickSire ? undefined : `Or type a new name for ${parentLabels.sire}`}
                    onClick={() => setQuickAddSire((v) => !v)}
                    className={SAGE_LINK}
                  >
                    <UserPlus className="w-3 h-3" aria-hidden="true" />
                    {usingQuickSire ? 'Pick from herd' : 'Or type a new name'}
                  </button>
                )}
              </div>

              {usingQuickSire ? (
                <QuickParentInputWithSuggestions
                  id={`${baseId}-sire`}
                  value={quickSireName}
                  isBlank={quickSireBlank}
                  candidates={males}
                  speciesName={speciesProfile.name}
                  sexLabel={speciesProfile.maleLabel}
                  parentLabel={parentLabels.sire}
                  sampleManagedIds={sampleManagedIds}
                  onChange={setQuickSireName}
                  onPickExisting={(id) => {
                    setQuickAddSire(false);
                    setQuickSireName('');
                    setSireId(id);
                  }}
                  onSwitchToPicker={() => setQuickAddSire(false)}
                />
              ) : (
                <ParentPicker
                  id={`${baseId}-sire`}
                  label={parentLabels.sire}
                  value={sireId}
                  candidates={males}
                  includeArchivedParents={includeArchivedParents}
                  placeholder={`Search ${speciesProfile.maleLabel}s...`}
                  emptyOptionLabel={`Select a ${speciesProfile.maleLabel}…`}
                  archivedSelection={archivedSireSelection}
                  currentParent={currentSireParent}
                  missingIdLabel="Sire"
                  showBlankTattooParens
                  emptySearchHint={NO_MATCH_HINT}
                  onUseUnlistedName={(name) => {
                    setSireId('');
                    setQuickSireName(name);
                    setQuickAddSire(true);
                  }}
                  onChange={(id) => setSireId(id)}
                />
              )}
            </div>

            <div className="space-y-1.5">
              <div className={SPREAD_ROW}>
                <label
                  htmlFor={`${baseId}-dam`}
                  className={FIELD_LABEL_PLAIN}
                >
                  {parentLabels.dam}
                </label>
                {females.length > 0 && (
                  <button
                    type="button"
                    aria-label={usingQuickDam ? undefined : `Or type a new name for ${parentLabels.dam}`}
                    onClick={() => setQuickAddDam((v) => !v)}
                    className={SAGE_LINK}
                  >
                    <UserPlus className="w-3 h-3" aria-hidden="true" />
                    {usingQuickDam ? 'Pick from herd' : 'Or type a new name'}
                  </button>
                )}
              </div>

              {usingQuickDam ? (
                <QuickParentInputWithSuggestions
                  id={`${baseId}-dam`}
                  value={quickDamName}
                  isBlank={quickDamBlank}
                  candidates={females}
                  speciesName={speciesProfile.name}
                  sexLabel={speciesProfile.femaleLabel}
                  parentLabel={parentLabels.dam}
                  sampleManagedIds={sampleManagedIds}
                  onChange={setQuickDamName}
                  onPickExisting={(id) => {
                    setQuickAddDam(false);
                    setQuickDamName('');
                    setDamId(id);
                  }}
                  onSwitchToPicker={() => setQuickAddDam(false)}
                />
              ) : (
                <ParentPicker
                  id={`${baseId}-dam`}
                  label={parentLabels.dam}
                  value={damId}
                  candidates={females}
                  includeArchivedParents={includeArchivedParents}
                  placeholder={`Search ${speciesProfile.femaleLabel}s...`}
                  emptyOptionLabel={`Select a ${speciesProfile.femaleLabel}…`}
                  archivedSelection={archivedDamSelection}
                  currentParent={currentDamParent}
                  missingIdLabel="Dam"
                  showBlankTattooParens
                  emptySearchHint={NO_MATCH_HINT}
                  onUseUnlistedName={(name) => {
                    setDamId('');
                    setQuickDamName(name);
                    setQuickAddDam(true);
                  }}
                  onChange={(id) => setDamId(id)}
                />
              )}
              {!usingQuickDam && (
                <div className="mt-2 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={`Minimum rest window for ${speciesProfile.name}`}>
                    <span className="text-xs text-[var(--workspace-muted)] mr-1">Rest window:</span>
                    {REST_WINDOW_PRESETS.map((days) => (
                      <button
                        key={days}
                        type="button"
                        aria-label={`${days} days`}
                        aria-pressed={minRestDays === days}
                        onClick={() => handleSelectRestDays(days)}
                        className={`min-h-11 min-w-11 px-2.5 py-1 rounded-lg border text-xs font-medium tabular-nums transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-sage)] ${
                          minRestDays === days
                            ? 'border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)] text-[var(--workspace-ink)] font-semibold'
                            : 'border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
                        }`}
                      >
                        {days}d
                      </button>
                    ))}
                  </div>
                  <p className="text-xs text-[var(--workspace-muted)]">
                    Rest window is the wait after a litter before the{' '}
                    {speciesProfile.femaleLabel.toLowerCase()} is bred again.
                  </p>
                  {damRestStatus && damRestStatus.status === 'rested' && (
                    <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--workspace-sage)]">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span aria-hidden="true">{`Rested — ${damRestStatus.daysSince}d since last litter`}</span>
                      <span className="sr-only">
                        {`Rested — ${damRestStatus.daysSince} ${damRestStatus.daysSince === 1 ? 'day' : 'days'} since last litter`}
                      </span>
                    </p>
                  )}
                  {damRestStatus && damRestStatus.status === 'resting' && (
                    <p
                      role="status"
                      aria-live="polite"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--workspace-terracotta)]"
                    >
                      <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span aria-hidden="true">{`Resting — ${damRestStatus.daysRemaining}d left of ${minRestDays}d window`}</span>
                      <span className="sr-only">
                        {`Resting — ${damRestStatus.daysRemaining} ${damRestStatus.daysRemaining === 1 ? 'day' : 'days'} left of ${minRestDays} ${minRestDays === 1 ? 'day' : 'days'} window`}
                      </span>
                    </p>
                  )}
                  {damRestStatus && damRestStatus.status === 'no-history' && (
                    <p className="text-xs text-[var(--workspace-muted)]">
                      No prior recorded litter date.
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          {activeShowHolds.map((showHold) => {
            const isDamHold = !usingQuickDam && showHold.animalId === damId;
            const holdParentLabel = isDamHold ? parentLabels.dam : parentLabels.sire;
            return (
              <p
                key={`show-hold-${showHold.animalId}`}
                role="status"
                aria-live="polite"
                className="rounded-xl border border-[var(--workspace-terracotta)]/50 bg-[var(--workspace-terracotta-tint)] px-3 py-2 text-xs font-medium text-[var(--workspace-ink)] break-words"
              >
                <span className="font-semibold">Show hold for the {holdParentLabel}:</span>{' '}
                {showHold.message}. This is a warning only — you can still log the pairing.
              </p>
            );
          })}

          <div className="grid grid-cols-1 gap-4">
            <RecordField
              htmlFor={`${baseId}-bred-date`}
              labelClassName={FIELD_LABEL}
              label={<>Breeding Date</>}
            >
              <input
                id={`${baseId}-bred-date`}
                type="date"
                required
                value={bredDateIso}
                onChange={(e) => setBredDateIso(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm font-mono"
              />
            </RecordField>

            <RecordField
              htmlFor={`${baseId}-status`}
              labelClassName={FIELD_LABEL}
              label={<>Initial Status</>}
            >
              <select
                id={`${baseId}-status`}
                value={status}
                onChange={(e) => setStatus(e.target.value as BreedingStatus)}
                className={INPUT_CLASS}
              >
                {statusChoices.map((st) => (
                  <option key={st} value={st}>
                    {st === 'Bred'
                      ? 'Bred'
                      : st === 'Planned'
                        ? 'Planned pairing'
                        : st === 'Palpated Positive'
                          ? 'Pregnancy check confirmed'
                          : formatBreedingStatusForSpecies(st, speciesProfile)}
                  </option>
                ))}
              </select>
            </RecordField>
          </div>

          {economicsOn && (
            <div className="grid grid-cols-1 gap-4">
              <RecordField
                htmlFor={`${baseId}-fee-direction`}
                labelClassName={FIELD_LABEL}
                label={<>Stud / Service Fee (Optional)</>}
              >
                <select
                  id={`${baseId}-fee-direction`}
                  aria-label="Stud or service fee direction"
                  value={serviceFeeDirection}
                  onChange={(e) => setServiceFeeDirection(e.target.value as ServiceFeeDirection)}
                  className={INPUT_CLASS}
                >
                  <option value="none">No Stud / Service Fee</option>
                  <option value="earned">Stud Fee Earned (My {speciesProfile.maleLabel})</option>
                  <option value="paid">
                    Service Fee Paid (Outside {speciesProfile.maleLabel})
                  </option>
                </select>
              </RecordField>

              {serviceFeeDirection !== 'none' && (
                <RecordField
                  htmlFor={`${baseId}-fee-amount`}
                  labelClassName={FIELD_LABEL}
                  label={<>Fee Amount ({resolvedCurrency})</>}
                >
                  <input
                    id={`${baseId}-fee-amount`}
                    type="text"
                    inputMode="decimal"
                    placeholder="0.00"
                    value={serviceFeeInput}
                    onChange={(e) => setServiceFeeInput(e.target.value)}
                    onFocus={(e) => e.currentTarget.select()}
                    className="w-full min-h-[44px] px-3 py-2 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm font-mono tabular-nums"
                  />
                </RecordField>
              )}
            </div>
          )}

          <input
            type="text"
            aria-label="Breeding notes"
            placeholder="Breeding notes (e.g. 7 AM)"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className={INPUT_CLASS}
          />

          <label
            className="flex min-h-[44px] items-start gap-2.5 text-xs cursor-pointer pt-1"
            style={{ minHeight: 44 }}
          >
            <input
              type="checkbox"
              checked={autoCascade}
              onChange={(e) => setAutoCascade(e.target.checked)}
              className="mt-0.5"
            />
            <span>
              {previewTasks.length > 0 ? (
                <>
                  <strong>Schedule {previewTasks.length} tasks</strong>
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
                  <strong>Schedule tasks</strong>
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
            <ul
              aria-label="Scheduled tasks preview"
              className="p-3 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-1 text-xs"
            >
              {previewTasks.map((pt) => (
                <li
                  key={pt.id}
                  className="text-[var(--workspace-muted)] font-mono tabular-nums"
                >
                  <dl className="m-0 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <dt className="sr-only">Task</dt>
                      <dd className="m-0 min-w-0 break-words font-sans text-[var(--workspace-ink)]">
                        {pt.displayTitle}
                      </dd>
                    </div>
                    <div className="shrink-0 whitespace-nowrap">
                      <dt className="sr-only">Due date</dt>
                      <dd className="m-0">
                        <time dateTime={pt.dueDateIso}>
                          {formatReadableDate(pt.dueDateIso)}
                        </time>
                      </dd>
                    </div>
                  </dl>
                </li>
              ))}
            </ul>
          )}

          {sampleParentSelected && <SampleParentWarning subject="offspring" />}

          {/* In-flow, not sticky: `sticky bottom-*` floated this button above the
              mobile nav, then let it travel up and off the page while scrolling —
              it looked escaped from the form. It belongs at the end of the form. */}
          <div className="rounded-xl p-1">
          <button
            type="submit"
            disabled={!canSubmitBreeding || breedingSubmitLock.isSubmitting}
            aria-busy={breedingSubmitLock.isSubmitting}
            aria-describedby={!canSubmitBreeding ? 'log-breeding-disabled-reason' : undefined}
            className="w-full min-h-[48px] px-5 py-2.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-sm font-semibold hover:opacity-95 disabled:opacity-45 disabled:pointer-events-none transition-opacity inline-flex items-center justify-center gap-2"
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
          </div>
          {!canSubmitBreeding && (
            <p id="log-breeding-disabled-reason" className="text-[11px] text-[var(--workspace-muted)]">
              Pick both parents and the bred date to log this breeding.
            </p>
          )}
          <ActionNotice notice={actionNotice.notice} onDismiss={actionNotice.dismiss} />
        </form>
      </section>

    </>
  );
}
