/**
 * PART 1 — FOR HUMANS: Handlers for the bench screen.
 * PART 2 — FOR AI / DEVELOPERS: Handlers for the bench screen.
 */
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import type { BenchScreenProps } from './benchScreenTypes';
import type { BenchScreenState } from './useBenchScreenState';
import { findNextBenchIndex } from '../../domain/bench';
import { localSaveNotice } from '../../app/localSaveNotice';
import { saveBenchSession, loadBenchSession } from '../../domain/benchSession';

export function useBenchScreenHandlers(s: BenchScreenState, props: BenchScreenProps) {
  const { onCommitEntry, onRevertEntry } = props;

  const handleSelectIndex = (nextIdx: number) => {
    if (s.queue.length === 0) return;
    const clamped = Math.max(0, Math.min(s.queue.length - 1, nextIdx));
    s.setActiveAnimalId(s.queue[clamped].animal.id);
    s.setEntryRevealNonce((n: number) => n + 1);
  };

  const handleSkipNext = () => {
    if (s.queue.length <= 1) return;
    const nextIdx = (s.currentIndex + 1) % s.queue.length;
    s.setActiveAnimalId(s.queue[nextIdx].animal.id);
  };

  const handleStepPrev = () => {
    if (s.queue.length <= 1) return;
    const prevIdx = (s.currentIndex - 1 + s.queue.length) % s.queue.length;
    s.setActiveAnimalId(s.queue[prevIdx].animal.id);
  };

  const commitBenchEntry = async (advanceAfter: boolean) => {
    if (!s.activeRow || !s.hasDraftChanges || s.needsCapacityConfirm || s.weightError) return;

    const currentAnimalId = s.activeRow.animal.id;
    const currentAnimalName = s.activeRow.animal.name;

    const projectedLoggedIds = new Set<string>(Object.keys(s.loggedSessionMap));
    projectedLoggedIds.add(currentAnimalId);
    const nextIndex = findNextBenchIndex({
      queue: s.queue,
      currentIndex: s.currentIndex,
      loggedAnimalIds: projectedLoggedIds,
      preferUnlogged: true,
    });
    const queueFinishedAfterSave = s.queue.every((row: any) =>
      projectedLoggedIds.has(row.animal.id)
    );
    const nextTargetAnimal =
      !queueFinishedAfterSave && s.queue.length > 1 && nextIndex !== s.currentIndex
        ? s.queue[nextIndex] ?? null
        : null;
    const nextTargetAnimalId = nextTargetAnimal?.animal.id ?? null;

    const draft = {
      animalId: currentAnimalId,
      dateIso: s.entryDateIso || (s.todayKey ? s.todayKey : ''),
      weightGrams: s.parsedWeightGrams > 0 ? s.parsedWeightGrams : undefined,
      bodyConditionScore: s.effectiveBcs > 0 ? s.effectiveBcs : undefined,
      nailTrimDone: s.nailTrimDone || undefined,
      targetCageLocation: s.cagesEnabled && s.cageChanged ? s.targetCageLocation.trim() : undefined,
      notes: s.notesInput.trim() || undefined,
    };

    const locked = await s.submitLock.runLocked(() => onCommitEntry(draft as any));
    const result = locked.skipped ? null : locked.value;
    if (!result) return;
    if (!result.ok) {
      s.actionNotice.showError(
        result.reason ||
          `Could not save ${currentAnimalName}; your entries are still here, so check your device storage and try again.`
      );
      return;
    }

    const nextTemplate = {
      savedAt: new Date().toISOString(),
      ...(s.notesInput.trim() ? { notes: s.notesInput.trim() } : {}),
      ...(s.weightInput.trim() ? { weightValue: s.weightInput.trim(), weightUnit: s.weightUnit } : {}),
      ...(s.nailTrimDone ? { actionTag: 'Nail trim' } : {}),
    };
    const nextDateKey = s.todayKey || '';
    s.setPendingPriorDaySession(null);
    s.setLastEntryTemplate(nextTemplate as any);
    s.setRepeatAnnouncement('');
    const addedSummaries = result.summary;
    const prevAnimalSummaries = s.loggedSessionMap[currentAnimalId] || [];
    const undoToken = result.undoToken;
    const savedSpeciesName = s.speciesProfile.name;
    s.setLoggedSessionMap((prev: any) => {
      const existing = prev[currentAnimalId] || [];
      const merged = Array.from(new Set([...existing, ...addedSummaries]));
      const nextMap = { ...prev, [currentAnimalId]: merged };
      return nextMap;
    });
    // Note: session persistence handled below via imported saveBenchSession; re-run not possible here after setLoggedSessionMap async.
    // We'll persist synchronously using the merged map computed above is not available outside updater; persist in a follow-up effect is not wired.
    // To keep behaviour, persist using a recomputed map:
    const existing = s.loggedSessionMap[currentAnimalId] || [];
    const merged = Array.from(new Set([...existing, ...addedSummaries]));
    const nextMap = { ...s.loggedSessionMap, [currentAnimalId]: merged };
    // persist
    try {
      saveBenchSession({
        version: 1,
        species: savedSpeciesName,
        dateKey: nextDateKey,
        loggedMap: nextMap,
        lastEntry: nextTemplate,
      });
    } catch {
      // persistence failure is non-fatal
    }

    if (onRevertEntry && undoToken) {
      const addedOnly = addedSummaries.filter((item: string) => !prevAnimalSummaries.includes(item));
      s.undoToast.showUndo(`Saved for ${currentAnimalName}`, async () => {
        const revert = await onRevertEntry(undoToken);
        if (!revert.ok) {
          const message =
            revert.reason ||
            `Could not undo the entry for ${currentAnimalName}. Please check the current record.`;
          s.actionNotice.showError(message);
          throw new Error(message);
        }
        const removeAddedFromMap = (prev: Record<string, string[]>) => {
          const existing2 = prev[currentAnimalId] || [];
          const remaining = existing2.filter((item: string) => !addedOnly.includes(item));
          const nextMap2 = { ...prev };
          if (remaining.length > 0) nextMap2[currentAnimalId] = remaining;
          else delete nextMap2[currentAnimalId];
          return nextMap2;
        };
        if (s.activeSpeciesNameRef.current === savedSpeciesName) {
          s.setLoggedSessionMap((prev: any) => {
            const nextMap2 = removeAddedFromMap(prev);
            try {
              saveBenchSession({
                version: 1,
                species: savedSpeciesName,
                dateKey: nextDateKey,
                loggedMap: nextMap2,
                lastEntry: nextTemplate,
              });
            } catch {
              // ignore
            }
            return nextMap2;
          });
        } else {
          const originalSession = loadBenchSession(savedSpeciesName, nextDateKey);
          if (!originalSession.isPriorDayPrompt) {
            saveBenchSession({
              version: 1,
              species: savedSpeciesName,
              dateKey: originalSession.snapshot.dateKey,
              loggedMap: removeAddedFromMap(originalSession.snapshot.loggedMap),
              lastEntry: originalSession.snapshot.lastEntry,
            });
          }
        }
        s.actionNotice.showSuccess(`Undid Clipboard save for ${currentAnimalName}.`);
      });
    }
    const savedNotice = localSaveNotice(`Saved ${currentAnimalName}.`);
    if (!advanceAfter) {
      s.actionNotice.showSuccess(savedNotice);
    } else if (queueFinishedAfterSave || !nextTargetAnimal) {
      s.actionNotice.showSuccess(`${savedNotice} Queue finished.`);
    } else {
      s.actionNotice.showSuccess(
        `${savedNotice} Next: ${nextTargetAnimal.animal.name}.`
      );
    }

    if (advanceAfter && nextTargetAnimalId) {
      s.setActiveAnimalId(nextTargetAnimalId);
      if (s.focusMode === 'weight' && s.weightInputRef.current) {
        s.weightInputRef.current.focus();
      }
    } else {
      s.setWeightInput('');
      s.setSelectedBcs(null);
      s.setCustomBcsInput('');
      s.setNailTrimDone(false);
      s.setNotesInput('');
      s.setConfirmOverCapacity(false);
    }
  };

  return { handleSelectIndex, handleSkipNext, handleStepPrev, commitBenchEntry };
}
