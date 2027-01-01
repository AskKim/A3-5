/**
 * PART 1 — FOR HUMANS: BCS block of the bench entry card.
 * PART 2 — FOR AI / DEVELOPERS: BCS block of the bench entry card.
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

export function renderBenchEntryCardBcs(ctx: BenchEntryCardContext) {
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
                        setSelectedBcs((prev: any) => (prev === score ? null : score));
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
    </>
  );
}
