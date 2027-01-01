/**
 * PART 1 — FOR HUMANS: Footer of the bench entry card.
 * PART 2 — FOR AI / DEVELOPERS: Footer of the bench entry card.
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

export function renderBenchEntryCardFooter(ctx: BenchEntryCardContext) {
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
    </>
  );
}
