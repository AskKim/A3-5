/**
 * PART 1 — FOR HUMANS: Cage block of the bench entry card.
 * PART 2 — FOR AI / DEVELOPERS: Cage block of the bench entry card.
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

export function renderBenchEntryCardCage(ctx: BenchEntryCardContext) {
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
                  onClick={() => setCustomCageMode((prev: any) => !prev)}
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
                  {sortedCages.map((c: any) => {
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
    </>
  );
}
