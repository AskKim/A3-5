/**
 * PART 1 — FOR HUMANS: Trim block of the bench entry card.
 * PART 2 — FOR AI / DEVELOPERS: Trim block of the bench entry card.
 */
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { List, ChevronLeft, ChevronRight, SkipForward, Loader2, Check, Archive, ExternalLink, GitFork, Scale, Sparkles, Scissors, MapPin, AlertTriangle, RotateCcw, CheckCircle2 } from 'lucide-react';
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

export function renderBenchEntryCardTrim(ctx: BenchEntryCardContext) {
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
                onClick={() => setNailTrimDone((prev: any) => !prev)}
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
    </>
  );
}
