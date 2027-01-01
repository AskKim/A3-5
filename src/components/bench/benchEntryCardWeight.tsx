/**
 * PART 1 — FOR HUMANS: Weight block of the bench entry card.
 * PART 2 — FOR AI / DEVELOPERS: Weight block of the bench entry card.
 */
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { List, ChevronLeft, ChevronRight, SkipForward, Loader2, Check, Archive, ExternalLink, GitFork, Scale, Sparkles, Scissors, MapPin, AlertTriangle, RotateCcw } from 'lucide-react';
import { formatReadableDate, formatSexForSpecies, formatWeight, type WeightUnit } from '../../domain/models';
import { formatWeightInputValue, getWeightInputError, getWeightInputMeta } from '../../domain/models/weightInput';
import { BENCH_BCS_PRESETS } from '../../domain/bench';
import { OLD_BODY_CONDITION_NOTE } from '../../domain/bodyConditionScale';
import { describeRepeatLastTemplate, type BenchLastEntryTemplate } from '../../domain/benchSession';
import { resolveAnimalAgeBadge } from '../../domain/ageBadge';
import { benchAvatarCode, BUTTON_PROPS, ICON_PROPS } from './benchHelpers';
import { CLASSES } from './benchClasses';
import { WeightField } from '../WeightUnitSelect';
import { ActionNotice } from '../ActionNotice';
import type { BenchEntryCardContext } from './benchEntryCardContext';
import type { WeightDeltaSummary } from '../../domain/benchSession';

export function renderBenchEntryCardWeight(ctx: BenchEntryCardContext) {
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
    </>
  );
}
