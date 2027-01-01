/**
 * PART 1 — FOR HUMANS: Header of the bench entry card.
 * PART 2 — FOR AI / DEVELOPERS: Header of the bench entry card.
 */
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { List, ChevronLeft, ChevronRight, SkipForward, Loader2, Check, Archive, ExternalLink, GitFork, Scale, Sparkles, Scissors, MapPin, AlertTriangle, RotateCcw, ShieldAlert } from 'lucide-react';
import { formatReadableDate, formatSexForSpecies, formatWeight, type WeightUnit } from '../../domain/models';
import { formatWeightInputValue, getWeightInputError, getWeightInputMeta } from '../../domain/models/weightInput';
import { BENCH_BCS_PRESETS } from '../../domain/bench';
import { OLD_BODY_CONDITION_NOTE } from '../../domain/bodyConditionScale';
import { describeRepeatLastTemplate, type BenchLastEntryTemplate } from '../../domain/benchSession';
import { resolveAnimalAgeBadge } from '../../domain/ageBadge';
import { benchAvatarCode, BUTTON_PROPS, ICON_PROPS } from './benchHelpers';
import { isAppRouteEnabled } from '@app/ModuleHider';
import { CLASSES } from './benchClasses';
import { WeightField } from '../WeightUnitSelect';
import { ActionNotice } from '../ActionNotice';
import type { BenchEntryCardContext } from './benchEntryCardContext';
import type { WeightDeltaSummary } from '../../domain/benchSession';

export function renderBenchEntryCardHeader(ctx: BenchEntryCardContext) {
  const {
    activeCardRef, queueSectionRef, activeAnimal, activeRow, currentIndex, queue, hasCagesInUse,
    loggedSessionMap, activeThumb, activeWithdrawal, speciesProfile, baseId, focusMode, setFocusMode,
    cagesEnabled, autoAdvance, notesInput, setNotesInput, hasDraftChanges, needsCapacityConfirm,
    submitLock, actionNotice, onOpenAnimal, onOpenPedigree, onArchiveAnimal, setActiveAnimalId,
    handleStepPrev, handleSkipNext, commitBenchEntry, weightInputRef, weightUnit, setWeightUnit,
    weightInput, setWeightInput, weightMeta, weightError, parsedWeightGrams, showWeightBlock,
    showBcsBlock, showTrimBlock, showCageBlock, selectedBcs, setSelectedBcs, customBcsInput, setCustomBcsInput,
    nailTrimDone, setNailTrimDone, targetCageLocation, setTargetCageLocation, customCageMode, setCustomCageMode,
    sortedCages, cagesOccupancy, cageCapacityWarning, confirmOverCapacity, setConfirmOverCapacity,
    activeAgeBadge, activeWeightDelta, lastEntryTemplate, currentInputsBlank, repeatAnnouncement, setRepeatAnnouncement,
  } = ctx;
  return (
    <>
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
          {onOpenPedigree && isAppRouteEnabled('pedigree') && (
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
    </>
  );
}
