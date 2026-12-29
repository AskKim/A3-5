/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The active Bench entry card: the working-on bar, animal identity banner, entry form with notes, and the save/next action footer.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Active Bench entry card (`src/components/bench/BenchEntryCard.tsx`).
 *
 * Markup moved verbatim from `src/components/BenchScreen.tsx`; state stays in the host.
 */

import type { Dispatch, RefObject, SetStateAction } from 'react';
import {
  AlertTriangle,
  Archive,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  GitFork,
  List,
  Loader2,
  MapPin,
  Scale,
  Scissors,
  ShieldAlert,
  RotateCcw,
  SkipForward,
  Sparkles,
} from 'lucide-react';
import { resolveAnimalAgeBadge } from '../../domain/ageBadge';
import {
  describeRepeatLastTemplate,
  type BenchLastEntryTemplate,
} from '../../domain/benchSession';
import { BENCH_BCS_PRESETS, buildBenchQueue, type BenchFocusMode } from '../../domain/bench';
import {
  buildWithdrawalByAnimalMap,
  evaluateCageAssignmentCapacityWarning,
  evaluateSpeciesCagesOccupancy,
} from '../../domain/alerts';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import { OLD_BODY_CONDITION_NOTE } from '../../domain/bodyConditionScale';
import { formatReadableDate, formatSexForSpecies, formatWeight, type WeightUnit } from '../../domain/models';
import {
  formatWeightInputValue,
  getWeightInputError,
  getWeightInputMeta,
} from '../../domain/models/weightInput';
import { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import type { WeightDeltaSummary } from '../../domain/benchSession';
import { useActionNotice } from '@utils/useActionNotice';
import { ActionNotice } from '../ActionNotice';
import { WeightField } from '../WeightUnitSelect';
import { benchAvatarCode, BUTTON_PROPS, ICON_PROPS } from './benchHelpers';
import { CLASSES } from './benchClasses';




type BenchEntryCardArgs = readonly [
  RefObject<HTMLElement | null>,
  RefObject<HTMLElement | null>,
  ReturnType<typeof buildBenchQueue>[number]['animal'],
  ReturnType<typeof buildBenchQueue>[number],
  number,
  ReturnType<typeof buildBenchQueue>,
  boolean,
  Record<string, string[]>,
  string | undefined,
  ReturnType<ReturnType<typeof buildWithdrawalByAnimalMap>['get']>,
  ActiveSpeciesData['speciesProfile'],
  string,
  BenchFocusMode,
  Dispatch<SetStateAction<BenchFocusMode>>,
  boolean,
  boolean,
  string,
  Dispatch<SetStateAction<string>>,
  boolean,
  boolean,
  ReturnType<typeof useAsyncSubmitLock>,
  ReturnType<typeof useActionNotice>,
  (animalId: string) => void,
  ((animalId: string) => void) | undefined,
  ((animalId: string) => Promise<void>) | undefined,
  Dispatch<SetStateAction<string | null>>,
  () => void,
  () => void,
  (advanceAfter: boolean) => Promise<void>,
  RefObject<HTMLInputElement | null>,
  WeightUnit,
  Dispatch<SetStateAction<WeightUnit>>,
  string,
  Dispatch<SetStateAction<string>>,
  ReturnType<typeof getWeightInputMeta>,
  ReturnType<typeof getWeightInputError>,
  number,
  boolean,
  boolean,
  boolean,
  boolean,
  number | null,
  Dispatch<SetStateAction<number | null>>,
  string,
  Dispatch<SetStateAction<string>>,
  boolean,
  Dispatch<SetStateAction<boolean>>,
  string,
  Dispatch<SetStateAction<string>>,
  boolean,
  Dispatch<SetStateAction<boolean>>,
  ActiveSpeciesData['cages'],
  ReturnType<typeof evaluateSpeciesCagesOccupancy>,
  ReturnType<typeof evaluateCageAssignmentCapacityWarning>,
  boolean,
  Dispatch<SetStateAction<boolean>>,
  ReturnType<typeof resolveAnimalAgeBadge>,
  WeightDeltaSummary | null,
  BenchLastEntryTemplate | undefined,
  boolean,
  string,
  Dispatch<SetStateAction<string>>,
];


export function renderBenchEntryCard([
  activeCardRef,
  queueSectionRef,
  activeAnimal,
  activeRow,
  currentIndex,
  queue,
  hasCagesInUse,
  loggedSessionMap,
  activeThumb,
  activeWithdrawal,
  speciesProfile,
  baseId,
  focusMode,
  setFocusMode,
  cagesEnabled,
  autoAdvance,
  notesInput,
  setNotesInput,
  hasDraftChanges,
  needsCapacityConfirm,
  submitLock,
  actionNotice,
  onOpenAnimal,
  onOpenPedigree,
  onArchiveAnimal,
  setActiveAnimalId,
  handleStepPrev,
  handleSkipNext,
  commitBenchEntry,
  weightInputRef,
  weightUnit,
  setWeightUnit,
  weightInput,
  setWeightInput,
  weightMeta,
  weightError,
  parsedWeightGrams,
  showWeightBlock,
  showBcsBlock,
  showTrimBlock,
  showCageBlock,
  selectedBcs,
  setSelectedBcs,
  customBcsInput,
  setCustomBcsInput,
  nailTrimDone,
  setNailTrimDone,
  targetCageLocation,
  setTargetCageLocation,
  customCageMode,
  setCustomCageMode,
  sortedCages,
  cagesOccupancy,
  cageCapacityWarning,
  confirmOverCapacity,
  setConfirmOverCapacity,
  activeAgeBadge,
  activeWeightDelta,
  lastEntryTemplate,
  currentInputsBlank,
  repeatAnnouncement,
  setRepeatAnnouncement,
]: BenchEntryCardArgs) {
  return (
    <section
      ref={activeCardRef}
      aria-label={`Entry for ${activeAnimal.name}`}
      className="bg-[var(--workspace-surface)] border-2 border-[var(--workspace-sage)]/70 rounded-2xl p-4 sm:p-6 space-y-5 shadow-sm"
    >
      {/* Sticky selected-rabbit bar: the name stays on screen while the keeper works down the
          form, and the Queue button jumps back to the list without hunting for it. */}
      <div
        data-testid="bench-working-on"
        className="sticky top-[calc(3.5rem_+_env(safe-area-inset-top,0px))] z-(--z-sticky) -mx-4 sm:-mx-6 -mt-4 sm:-mt-6 px-4 sm:px-6 py-2 rounded-t-2xl bg-[var(--workspace-surface)]/95 backdrop-blur-md border-b border-[var(--workspace-border)] flex flex-wrap items-center justify-between gap-2"
      >
        <span className="text-xs font-semibold min-w-0 truncate" title={activeAnimal.name}>
          Working on <strong>{activeAnimal.name}</strong>
          {hasCagesInUse && activeRow.hasAssignedCage ? ` · ${activeRow.cageLabel.trim()}` : ''}
          <span className="text-[var(--workspace-muted)] font-normal">
            {' '}· #{currentIndex + 1} of {queue.length}
          </span>
        </span>
        <button
          {...BUTTON_PROPS}
          onClick={() =>
            queueSectionRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' })
          }
          className={CLASSES.a}
        >
          <List className="w-4 h-4" {...ICON_PROPS} />
          <span>Queue</span>
        </button>
      </div>

      {/* Active Animal Identity Banner */}
      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[var(--workspace-border)]">
        <div className="flex items-start gap-3 min-w-0">
          {activeThumb ? (
            <img
              src={activeThumb}
              alt={activeAnimal.name}
              className="w-14 h-14 rounded-xl object-cover border border-[var(--workspace-border)] shrink-0"
            />
          ) : (
            <div
              {...ICON_PROPS}
              className="w-14 h-14 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] flex items-center justify-center text-xs font-mono font-bold text-[var(--workspace-muted)] shrink-0"
            >
              {benchAvatarCode(activeRow.cageLabel, activeAnimal.name)}
            </div>
          )}

          <div className="min-w-0 space-y-1">
            <div className={CLASSES.r}>
              {(activeRow.hasAssignedCage || hasCagesInUse) && (
                <>
                  <span className="px-2.5 py-0.5 rounded-lg bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)]/40 text-xs font-mono font-bold text-[var(--workspace-sage)]">
                    {activeRow.hasAssignedCage ? activeRow.cageLabel.trim() : 'Unassigned Cage'}
                  </span>
                  <span className={CLASSES.t}>
                    {activeRow.sectionLabel}
                  </span>
                </>
              )}
              <span className="text-[11px] font-mono text-[var(--workspace-muted)] tabular-nums">
                #{currentIndex + 1} of {queue.length}
              </span>
              {loggedSessionMap[activeAnimal.id]?.length ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-[11px] font-semibold">
                  <Check className="w-3 h-3" {...ICON_PROPS} />
                  Logged
                </span>
              ) : null}
            </div>

            <h2
              className="font-display text-xl sm:text-2xl font-bold break-words"
              title={activeAnimal.name}
            >
              {activeAnimal.name}
            </h2>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--workspace-muted)]">
              <span
                className="font-mono font-semibold text-[var(--workspace-ink)] min-w-0 max-w-full break-words"
                title={activeAnimal.tattoo || 'No ID'}
              >
                {activeAnimal.tattoo || 'No ID'}
              </span>
              <span>{formatSexForSpecies(activeAnimal.sex, speciesProfile)}</span>
              <span>{activeAnimal.status}</span>
              {activeAgeBadge && (
                <span
                  aria-label={activeAgeBadge.spokenLabel}
                  title={activeAgeBadge.spokenLabel}
                  className="inline-flex items-center px-1.5 py-0.5 rounded-md border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-xs font-mono font-medium text-[var(--workspace-ink)] tabular-nums shrink-0 leading-tight"
                >
                  <span aria-hidden="true">{activeAgeBadge.shortLabel}</span>
                </span>
              )}
              {(activeAnimal.breed || activeAnimal.variety) && (
                <span>
                  {[activeAnimal.breed, activeAnimal.variety].filter(Boolean).join(' · ')}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className={CLASSES.r}>
          {activeWithdrawal?.isActive && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-[11px] font-semibold text-[var(--workspace-terracotta)]">
              <ShieldAlert className="w-3.5 h-3.5 shrink-0" {...ICON_PROPS} />
              <span>
                Withdrawal Hold: {activeWithdrawal.shortCountdownLabel} (clear{' '}
                {formatReadableDate(activeWithdrawal.clearDateIso)})
              </span>
            </span>
          )}
          <button
            {...BUTTON_PROPS}
            onClick={() => onOpenAnimal(activeAnimal.id)}
            className={CLASSES.a}
          >
            <span>Open Profile</span>
            <ExternalLink className="w-3.5 h-3.5" {...ICON_PROPS} />
          </button>
          {onOpenPedigree && (
            <button
              {...BUTTON_PROPS}
              onClick={() => onOpenPedigree(activeAnimal.id)}
              className={CLASSES.a}
            >
              <GitFork className="w-3.5 h-3.5" {...ICON_PROPS} />
              <span>Pedigree / Print</span>
            </button>
          )}
          {onArchiveAnimal && (
            <button
              {...BUTTON_PROPS}
              disabled={submitLock.isSubmitting}
              onClick={() => {
                void submitLock.runLocked(async () => {
                  await onArchiveAnimal(activeAnimal.id);
                  if (queue.length > 1) {
                    const nextIdx = (currentIndex + 1) % queue.length;
                    const nextRow = queue[nextIdx];
                    if (nextRow && nextRow.animal.id !== activeAnimal.id) {
                      setActiveAnimalId(nextRow.animal.id);
                    }
                  }
                });
              }}
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-40"
            >
              <Archive className="w-3.5 h-3.5" {...ICON_PROPS} />
              <span>Move to Archived</span>
            </button>
          )}
        </div>
      </div>

      {/* Focused / All Entry Blocks */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void commitBenchEntry(autoAdvance);
        }}
        className="space-y-4"
      >
                <div
          className={`grid grid-cols-1 ${
            focusMode === 'all' ? 'lg:grid-cols-2' : ''
          } gap-4`}
        >
          {/* 1. Weight Check */}
          {showWeightBlock && (
            <div className="bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] rounded-xl p-1 sm:p-4 space-y-2.5">
              <div className={CLASSES.o}>
                <label
                  htmlFor={`${baseId}-weight`}
                  className={CLASSES.l}
                >
                  <Scale className={CLASSES.q} {...ICON_PROPS} />
                  <span>Weight</span>
                </label>
                <div className="flex flex-wrap items-center justify-end gap-2">
                  <span className={CLASSES.p}>
                    Current: {formatWeight(activeAnimal.weightGrams, weightUnit)}
                  </span>
                  {activeWeightDelta && (
                    <span
                      className={`text-xs font-semibold tabular-nums px-2 py-0.5 rounded-md border ${
                        activeWeightDelta.isDrop
                          ? 'bg-[var(--workspace-terracotta-tint)] border-[var(--workspace-terracotta)] text-[var(--workspace-ink)]'
                          : 'bg-[var(--workspace-sage-tint)] border-[var(--workspace-sage)] text-[var(--workspace-ink)]'
                      }`}
                    >
                      {activeWeightDelta.text}
                    </span>
                  )}
                </div>
              </div>

              <WeightField
                id={`${baseId}-weight`}
                inputRef={weightInputRef}
                value={weightInput}
                unit={weightUnit}
                onValueChange={setWeightInput}
                onUnitChange={setWeightUnit}
                placeholder={weightMeta.placeholder}
              />
              {activeAnimal.weightGrams > 0 && (
                <button
                  {...BUTTON_PROPS}
                  onClick={() =>
                    setWeightInput(formatWeightInputValue(activeAnimal.weightGrams, weightUnit))
                  }
                  className="min-h-[48px] px-3 py-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-xs font-medium whitespace-nowrap"
                >
                  Same Wt
                </button>
              )}
              {weightError && (
                <div role="alert" className="text-xs text-[var(--workspace-danger)]">
                  {weightError}
                </div>
              )}
              {parsedWeightGrams > 0 && (
                <div className="text-[11px] text-[var(--workspace-sage)] font-medium">
                  Will save: {formatWeight(parsedWeightGrams, weightUnit)} ({parsedWeightGrams.toLocaleString('en-US')} g)
                </div>
              )}
            </div>
          )}

          {/* 2. Body Condition Score (BCS) */}
          {showBcsBlock && (
            <div className={CLASSES.d}>
              <div className={CLASSES.o}>
                <span className={CLASSES.l}>
                  <Sparkles className={CLASSES.q} {...ICON_PROPS} />
                  <span>Body Condition Score (BCS)</span>
                </span>
                <span className={CLASSES.p}>
                  Latest:{' '}
                  {activeRow.latestBcs > 0
                    ? `${activeRow.latestBcs}/${activeRow.latestBcsScale} (${formatReadableDate(activeRow.latestBcsDateIso)})`
                    : 'None'}
                </span>
              </div>

              {activeRow.latestBcs > 0 && activeRow.latestBcsScale === 5 && (
                <p className="text-[11px] text-[var(--workspace-muted)] leading-snug">
                  {OLD_BODY_CONDITION_NOTE}
                </p>
              )}

              <p className={CLASSES.n}>
                1–9 scale: 1 = thin, 5 = ideal, 9 = obese
              </p>

              <div className="grid grid-cols-5 sm:grid-cols-9 gap-1.5" role="group" aria-label="BCS quick presets">
                {BENCH_BCS_PRESETS.map((score) => {
                  const active = !customBcsInput.trim() && selectedBcs === score;
                  return (
                    <button
                      key={score}
                      {...BUTTON_PROPS}
                      aria-pressed={active}
                      onClick={() => {
                        setCustomBcsInput('');
                        setSelectedBcs((prev) => (prev === score ? null : score));
                      }}
                      className={`min-h-[48px] rounded-xl text-sm font-mono font-bold transition-colors ${
                        active
                          ? CLASSES.h
                          : CLASSES.j
                      }`}
                    >
                      {score}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 pt-0.5">
                <label
                  htmlFor={`${baseId}-custom-bcs`}
                  className="text-[11px] text-[var(--workspace-muted)] whitespace-nowrap"
                >
                  Custom (1–9):
                </label>
                <input
                  id={`${baseId}-custom-bcs`}
                  type="text"
                  inputMode="decimal"
                  value={customBcsInput}
                  onChange={(e) => {
                    setCustomBcsInput(e.target.value);
                    if (e.target.value.trim()) setSelectedBcs(null);
                  }}
                  placeholder="Optional"
                  className="w-28 min-h-[36px] px-2.5 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs font-mono"
                />
              </div>
            </div>
          )}

          {/* 3. Nail Trim / Grooming & Hoof */}
          {showTrimBlock && (
            <div className={CLASSES.d}>
              <div className={CLASSES.o}>
                <span className={CLASSES.l}>
                  <Scissors className={CLASSES.q} {...ICON_PROPS} />
                  <span>Nail Trim / Hoof Grooming</span>
                </span>
                <span className={CLASSES.p}>
                  Last:{' '}
                  {activeRow.latestNailTrimDateIso
                    ? formatReadableDate(activeRow.latestNailTrimDateIso)
                    : 'Never logged'}
                </span>
              </div>

              <button
                {...BUTTON_PROPS}
                aria-pressed={nailTrimDone}
                onClick={() => setNailTrimDone((prev) => !prev)}
                className={`w-full min-h-[50px] px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors flex items-center justify-center gap-2 ${
                  nailTrimDone
                    ? CLASSES.h
                    : CLASSES.j
                }`}
              >
                {nailTrimDone ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" {...ICON_PROPS} />
                    <span>Nail Trim / Grooming Done</span>
                  </>
                ) : (
                  <>
                    <Scissors className="w-4 h-4" {...ICON_PROPS} />
                    <span>Tap to Mark Nail Trim Done</span>
                  </>
                )}
              </button>
            </div>
          )}

          {/* 4. Cage / Pen Move */}
          {showCageBlock && (
            <div className={CLASSES.d}>
              <div className={CLASSES.o}>
                <label
                  htmlFor={`${baseId}-cage-move`}
                  className={CLASSES.l}
                >
                  <MapPin className={CLASSES.q} {...ICON_PROPS} />
                  <span>Cage / Pen Move</span>
                </label>
                <button
                  {...BUTTON_PROPS}
                  onClick={() => setCustomCageMode((prev) => !prev)}
                  className={CLASSES.m}
                >
                  {customCageMode ? 'Pick Registered Cage' : 'Type Custom Label'}
                </button>
              </div>

              {customCageMode ? (
                <input
                  id={`${baseId}-cage-move`}
                  type="text"
                  value={targetCageLocation}
                  onChange={(e) => setTargetCageLocation(e.target.value)}
                  placeholder="Enter cage/pen label or leave blank to unassign"
                  className={CLASSES.f}
                />
              ) : (
                <select
                  id={`${baseId}-cage-move`}
                  value={targetCageLocation}
                  onChange={(e) => setTargetCageLocation(e.target.value)}
                  className={CLASSES.f}
                >
                  <option value="">Unassigned (No Cage)</option>
                  {sortedCages.map((c) => {
                    const occ = cagesOccupancy.byCageId.get(c.id);
                    const ratio = occ ? ` (${occ.ratioLabel})` : '';
                    const sec = c.section ? `${c.section} · ` : '';
                    return (
                      <option key={c.id} value={c.label}>
                        {sec}
                        {c.label}
                        {ratio}
                      </option>
                    );
                  })}
                </select>
              )}

              {cageCapacityWarning && (
                <div
                  role="alert"
                  className="bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] rounded-xl p-3 space-y-2 text-xs"
                >
                  <div className="flex items-start gap-2">
                    <AlertTriangle
                      className="w-4 h-4 text-[var(--workspace-terracotta)] shrink-0 mt-0.5"
                      {...ICON_PROPS}
                    />
                    <div className="space-y-0.5">
                      <div className="font-semibold">{cageCapacityWarning.headline}</div>
                      <div className={CLASSES.n}>
                        {cageCapacityWarning.detail}
                      </div>
                    </div>
                  </div>
                  {cageCapacityWarning.wouldExceed && (
                    <label className="inline-flex items-center gap-2 text-[11px] font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={confirmOverCapacity}
                        onChange={(e) => setConfirmOverCapacity(e.target.checked)}
                        className="w-4 h-4 accent-[var(--workspace-terracotta)] rounded"
                      />
                      <span>Confirm moving over configured cage capacity</span>
                    </label>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {focusMode !== 'all' && (
          <div className="text-right">
            <button
              {...BUTTON_PROPS}
              onClick={() => setFocusMode('all')}
              className={CLASSES.m}
            >
              Show all {cagesEnabled ? 4 : 3} entry fields for this animal
            </button>
          </div>
        )}

        {/* Quick Note Input + Repeat Last shortcut (prefill only, never auto-saves) */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor={`${baseId}-notes`}
              className="block text-xs font-medium text-[var(--workspace-muted)]"
            >
              Quick Bench Note (optional — saves to this animal&apos;s Care Log)
            </label>
            {lastEntryTemplate && currentInputsBlank && (
              <button
                type="button"
                onClick={() => {
                  if (lastEntryTemplate.weightUnit) {
                    setWeightUnit(lastEntryTemplate.weightUnit);
                  }
                  if (lastEntryTemplate.weightValue) {
                    setWeightInput(lastEntryTemplate.weightValue);
                  }
                  if (lastEntryTemplate.notes) {
                    setNotesInput(lastEntryTemplate.notes);
                  }
                  if (lastEntryTemplate.actionTag === 'Nail trim') {
                    setNailTrimDone(true);
                  }
                  setRepeatAnnouncement('Filled from last entry — tap Save to record.');
                }}
                className="min-h-11 min-w-11 px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
                <span>Repeat last ({describeRepeatLastTemplate(lastEntryTemplate)})</span>
              </button>
            )}
          </div>
          {repeatAnnouncement && (
            <p
              role="status"
              aria-live="polite"
              className="text-xs font-medium text-[var(--workspace-ink)]"
            >
              {repeatAnnouncement}
            </p>
          )}
          <input
            id={`${baseId}-notes`}
            type="text"
            value={notesInput}
            onChange={(e) => setNotesInput(e.target.value)}
            placeholder="e.g. Slight molt on rump, trimmed dewclaws, clean hocks..."
            className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm"
          />
        </div>

        {/* Tap-Friendly Sequential Action Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--workspace-border)]">
          <div className="flex items-center gap-2.5">
            <button
              {...BUTTON_PROPS}
              disabled={queue.length <= 1 || submitLock.isSubmitting}
              onClick={handleStepPrev}
              className={CLASSES.b}
            >
              <ChevronLeft className="w-4 h-4" {...ICON_PROPS} />
              <span>Prev</span>
            </button>
            <button
              {...BUTTON_PROPS}
              disabled={queue.length <= 1 || submitLock.isSubmitting}
              onClick={handleSkipNext}
              className={CLASSES.b}
            >
              <span>Skip</span>
              <SkipForward className="w-4 h-4" {...ICON_PROPS} />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
            {autoAdvance && queue.length > 1 && (
              <button
                {...BUTTON_PROPS}
                disabled={!hasDraftChanges || needsCapacityConfirm || submitLock.isSubmitting}
                onClick={() => void commitBenchEntry(false)}
                className="min-h-[48px] px-4 py-2.5 rounded-xl border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold disabled:opacity-40"
              >
                Save &amp; Stay
              </button>
            )}

            <button
              type="submit"
              disabled={!hasDraftChanges || needsCapacityConfirm || submitLock.isSubmitting}
              aria-busy={submitLock.isSubmitting}
              className="w-full sm:w-auto min-h-[52px] px-6 py-3 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-base font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-45"
            >
              {submitLock.isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" {...ICON_PROPS} />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" {...ICON_PROPS} />
                  <span>
                    {autoAdvance && queue.length > 1
                      ? hasCagesInUse
                        ? 'Save & Next Cage'
                        : 'Save & Next Animal'
                      : 'Save Entry'}
                  </span>
                  {autoAdvance && queue.length > 1 && (
                    <ChevronRight className="w-4 h-4" {...ICON_PROPS} />
                  )}
                </>
              )}
            </button>
            <ActionNotice
              notice={actionNotice.notice}
              onDismiss={actionNotice.dismiss}
              className="w-full"
            />
          </div>
        </div>
      </form>
    </section>
  );
}
