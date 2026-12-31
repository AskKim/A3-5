/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The active Bench entry card: the working-on bar, animal identity banner, entry form with notes, and the save/next action footer.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Active Bench entry card host (`src/components/bench/BenchEntryCard.tsx`). Markup split across benchEntryCard*.tsx.
 */

import type { Dispatch, RefObject, SetStateAction } from 'react';
import type { BenchEntryCardContext } from './benchEntryCardContext';
import { renderBenchEntryCardHeader } from './benchEntryCardHeader';
import { renderBenchEntryCardBody } from './benchEntryCardBody';
import { buildBenchQueue, type BenchFocusMode } from '../../domain/bench';
import { buildWithdrawalByAnimalMap } from '../../domain/alerts';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import { useActionNotice } from '@utils/useActionNotice';
import type { WeightUnit } from '../../domain/models';
import { getWeightInputMeta, getWeightInputError } from '../../domain/models/weightInput';
import { evaluateSpeciesCagesOccupancy, evaluateCageAssignmentCapacityWarning } from '../../domain/alerts';
import { resolveAnimalAgeBadge } from '../../domain/ageBadge';
import type { BenchLastEntryTemplate } from '../../domain/benchSession';
import type { WeightDeltaSummary } from '../../domain/benchSession';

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
  const ctx: BenchEntryCardContext = {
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
  };

  return (
    <section
      ref={activeCardRef}
      aria-label={`Entry for ${activeAnimal.name}`}
      className="bg-[var(--workspace-surface)] border-2 border-[var(--workspace-sage)]/70 rounded-2xl p-4 sm:p-6 space-y-5 shadow-sm"
    >
      {renderBenchEntryCardHeader(ctx)}
      {renderBenchEntryCardBody(ctx)}
    </section>
  );
}
