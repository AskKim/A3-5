/**
 * PART 1 — FOR HUMANS: Notes block of the bench entry card.
 * PART 2 — FOR AI / DEVELOPERS: Notes block of the bench entry card.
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

export function renderBenchEntryCardNotes(ctx: BenchEntryCardContext) {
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
        {/* Quick Note Input + Repeat Last shortcut (prefill only, never auto-saves) */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor={`${baseId}-notes`}
              className="block text-xs font-medium text-[var(--workspace-muted)]"
            >
              Quick Clipboard Note (optional — saves to this animal&apos;s Care Log)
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
    </>
  );
}
