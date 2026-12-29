/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The fast entry screen for working down a row of cages: step through animals in order and log chores without leaving the screen.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * "Bench" Fast Sequential Batch Entry Screen (`src/components/BenchScreen.tsx`).
 *
 * Tap-friendly, cage-row-walkable chore sheet strictly isolated to the active species.
 * Lets breeders walk down a physical workspace row logging weights, body condition scores (BCS),
 * nail trims / hoof grooming, cage moves (with live capacity checks), and quick notes
 * with automatic advance and zero modal switching.
 */

import { type ComponentProps, useEffect, useId, useMemo, useRef, useState } from 'react';
import { isAppRouteEnabled } from '@app/ModuleHider';
import { lazyNamedRoute } from '@utils/lazyRoute';
import { resolveAnimalAgeBadge } from '../domain/ageBadge';
import { useUndoToast } from '../hooks/useUndoToast';
import type {
  BenchCommitUndoToken,
  BenchRevertResult,
} from '../hooks/workspaceStore/useCareLogActions';
import { UndoToastBanner } from './common/UndoToastBanner';
import {
  clearBenchSession,
  computeWeightDeltaSummary,
  describeRepeatLastTemplate,
  findPreviousWeightEntry,
  loadBenchSession,
  saveBenchSession,
  type BenchLastEntryTemplate,
} from '../domain/benchSession';
import {
  buildWithdrawalByAnimalMap,
  evaluateCageAssignmentCapacityWarning,
  evaluateSpeciesCagesOccupancy,
} from '../domain/alerts';
import type { AnimalSaveDraft } from '../domain/animalConflicts';
import {
  BENCH_SECTION_ALL,
  BENCH_SECTION_UNASSIGNED,
  BenchBatchEntryDraft,
  BenchFocusMode,
  BenchStatusFilter,
  buildBenchQueue,
  extractSpeciesCageSections,
  findNextBenchIndex,
} from '../domain/bench';
import {
  getSpeciesIdentifierLabels,
  isSameSpecies,
  resolveSpeciesHerdView,
  resolveSpeciesWeightUnit,
  todayDateIso,
  type WeightUnit,
  type WorkspaceSettings,
} from '../domain/models';
import {
  getWeightInputError,
  getWeightInputMeta,
  parseWeightInputToGrams,
} from '../domain/models/weightInput';
import type { ActiveSpeciesData } from '../hooks/workspaceStore/storeFacades';
import { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import { useActionNotice } from '@utils/useActionNotice';
import { localSaveNotice } from '../app/localSaveNotice';
import { useSpeciesReset } from '../hooks/useSpeciesReset';
import { BenchQuickAddModal } from './bench/BenchQuickAddModal';
import { renderBenchHeaderSection } from './bench/BenchHeaderSection';
import { renderBenchEmptyQueue } from './bench/BenchEmptyQueue';
import { renderBenchEntryCard } from './bench/BenchEntryCard';
import { renderBenchQueueList } from './bench/BenchQueueList';
import { listHerdBreeds } from './herd/herdSelectors';
import { loadTreatmentPresets } from '../domain/treatmentPresets';

const QrCardScannerModal = lazyNamedRoute<
  ComponentProps<typeof import('./common/QrCardScannerModal')['QrCardScannerModal']>
>(() => import('./common/QrCardScannerModal'), 'QrCardScannerModal', 'QR Card Scanner');

interface BenchScreenProps {
  activeData: ActiveSpeciesData;
  settings: WorkspaceSettings;
  onCommitEntry: (
    draft: BenchBatchEntryDraft
  ) => Promise<{
    ok: boolean;
    animalId: string;
    summary: string[];
    reason?: string;
    undoToken?: BenchCommitUndoToken;
  }>;
  onRevertEntry?: (token: BenchCommitUndoToken) => Promise<BenchRevertResult>;
  onOpenAnimal: (animalId: string) => void;
  onOpenPedigree?: (animalId: string) => void;
  onQuickAddAnimal?: (draft: AnimalSaveDraft) => Promise<string | null>;
  onArchiveAnimal?: (animalId: string) => Promise<void>;
  onBackToHub: () => void;
}

export function BenchScreen({
  activeData,
  settings,
  onCommitEntry,
  onRevertEntry,
  onOpenAnimal,
  onOpenPedigree,
  onQuickAddAnimal,
  onArchiveAnimal,
  onBackToHub,
}: BenchScreenProps) {
  const { speciesProfile, animals, breedings, cages, careLogs, primaryPhotoByAnimalId } = activeData;
  const qrCodesEnabled = isAppRouteEnabled('qr-codes');
  const [qrScannerOpen, setQrScannerOpen] = useState(false);
  const qrTriggerRef = useRef<HTMLButtonElement | null>(null);
  const undoToast = useUndoToast(8000);
  const activeSpeciesNameRef = useRef<string>(speciesProfile.name);
  activeSpeciesNameRef.current = speciesProfile.name;
  // The Cages module owns the walkthrough's cage lane. Hidden, Bench runs its non-cage lane over
  // the same animals and never reads or writes stored cage locations.
  const cagesEnabled = isAppRouteEnabled('cages');
  const baseId = useId();
  const weightInputRef = useRef<HTMLInputElement | null>(null);
  const submitLock = useAsyncSubmitLock({ postSettleCooldownMs: 200 });
  const actionNotice = useActionNotice({ paused: submitLock.isSubmitting });

  const defaultWeightUnit = useMemo(
    () => resolveSpeciesWeightUnit(speciesProfile, settings),
    [speciesProfile, settings]
  );
  const [weightUnit, setWeightUnit] = useState<WeightUnit>(defaultWeightUnit);
  const weightMeta = getWeightInputMeta(weightUnit);
  const idLabels = useMemo(
    () => getSpeciesIdentifierLabels(speciesProfile.name),
    [speciesProfile.name]
  );

  // Queue filter & session preferences
  const [sectionFilter, setSectionFilter] = useState<string>(BENCH_SECTION_ALL);
  const [statusFilter, setStatusFilter] = useState<BenchStatusFilter>('housing');
  const [searchQuery, setSearchQuery] = useState<string>('');
  // The species' own breed cut, the same saved choice the Herd Registry uses. View only: it
  // narrows the walkthrough queue and never touches an animal record or the herd boundary.
  const herdViewMode = resolveSpeciesHerdView(settings, speciesProfile.name);
  const [breedFilter, setBreedFilter] = useState<string>('');
  const [focusMode, setFocusMode] = useState<BenchFocusMode>('all');
  const [autoAdvance, setAutoAdvance] = useState<boolean>(true);
  const [entryDateIso, setEntryDateIso] = useState<string | null>(null);

  // Session progress & active bench cursor (persisted per species — WO-08)
  const [activeAnimalId, setActiveAnimalId] = useState<string | null>(null);
  const todayKey = useMemo(() => todayDateIso(), []);
  const initialBenchSession = useMemo(
    () => loadBenchSession(speciesProfile.name, todayKey),
    // Only recompute on initial mount; species switches are handled explicitly below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );
  const [loggedSessionMap, setLoggedSessionMap] = useState<Record<string, string[]>>(
    () => (initialBenchSession.isPriorDayPrompt ? {} : initialBenchSession.snapshot.loggedMap)
  );
  const [pendingPriorDaySession, setPendingPriorDaySession] = useState<{
    dateKey: string;
    loggedMap: Record<string, string[]>;
  } | null>(() =>
    initialBenchSession.isPriorDayPrompt
      ? {
          dateKey: initialBenchSession.snapshot.dateKey,
          loggedMap: initialBenchSession.snapshot.loggedMap,
        }
      : null
  );
  const [lastEntryTemplate, setLastEntryTemplate] = useState<BenchLastEntryTemplate | undefined>(
    () => initialBenchSession.snapshot.lastEntry
  );
  const [confirmClearSession, setConfirmClearSession] = useState<boolean>(false);
  const cancelClearSessionRef = useRef<HTMLButtonElement | null>(null);
  const [repeatAnnouncement, setRepeatAnnouncement] = useState<string>('');

  // Per-animal bench input draft
  const [weightInput, setWeightInput] = useState<string>('');
  const [selectedBcs, setSelectedBcs] = useState<number | null>(null);
  const [customBcsInput, setCustomBcsInput] = useState<string>('');
  const [nailTrimDone, setNailTrimDone] = useState<boolean>(false);
  const [targetCageLocation, setTargetCageLocation] = useState<string>('');
  const [customCageMode, setCustomCageMode] = useState<boolean>(false);
  const [notesInput, setNotesInput] = useState<string>('');
  const [confirmOverCapacity, setConfirmOverCapacity] = useState<boolean>(false);
  const [quickAddOpen, setQuickAddOpen] = useState<boolean>(false);
  const activeCardRef = useRef<HTMLElement | null>(null);
  const queueSectionRef = useRef<HTMLElement | null>(null);
  // A queue tap asks for the entry panel to be brought to the keeper. A nonce makes a second tap
  // on the same row scroll again, and the first render never scrolls the page.
  const [entryRevealNonce, setEntryRevealNonce] = useState(0);

  // Focus Cancel and handle Escape when confirming Clear Session
  useEffect(() => {
    if (!confirmClearSession) return;
    cancelClearSessionRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setConfirmClearSession(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmClearSession]);

  // Reset species-specific session filters and load that species' persisted session
  useSpeciesReset(speciesProfile.name, () => {
    setSectionFilter(BENCH_SECTION_ALL);
    setStatusFilter('housing');
    setSearchQuery('');
    setBreedFilter('');
    setActiveAnimalId(null);
    setConfirmClearSession(false);
    setRepeatAnnouncement('');
    const nextLoaded = loadBenchSession(speciesProfile.name, todayDateIso());
    if (nextLoaded.isPriorDayPrompt) {
      setLoggedSessionMap({});
      setPendingPriorDaySession({
        dateKey: nextLoaded.snapshot.dateKey,
        loggedMap: nextLoaded.snapshot.loggedMap,
      });
    } else {
      setLoggedSessionMap(nextLoaded.snapshot.loggedMap);
      setPendingPriorDaySession(null);
    }
    setLastEntryTemplate(nextLoaded.snapshot.lastEntry);
    undoToast.dismiss();
    actionNotice.dismiss();
  });

  const sections = useMemo(
    () => (cagesEnabled ? extractSpeciesCageSections(cages, speciesProfile.name) : []),
    [cagesEnabled, cages, speciesProfile.name]
  );

  const sortedCages = useMemo(
    () =>
      cages
        .filter((c) => isSameSpecies(c.species, speciesProfile.name))
        .sort(
          (a, b) =>
            (a.section || '').localeCompare(b.section || '', undefined, {
              numeric: true,
              sensitivity: 'base',
            }) ||
            a.label.localeCompare(b.label, undefined, {
              numeric: true,
              sensitivity: 'base',
            })
        ),
    [cages, speciesProfile.name]
  );

  const cagesOccupancy = useMemo(
    () => evaluateSpeciesCagesOccupancy(cages, animals, speciesProfile.name),
    [cages, animals, speciesProfile.name]
  );

  const todayIso = todayDateIso();
  const withdrawalByAnimalId = useMemo(
    () => buildWithdrawalByAnimalMap(careLogs, { todayIso }),
    [careLogs, todayIso]
  );

  // The rows the Bench can walk before the breed cut, so each breed chip counts what this
  // screen's own row, herd-group and search filters can actually show.
  const scopeRows = useMemo(
    () =>
      buildBenchQueue({
        animals,
        cages,
        careLogs,
        options: {
          speciesName: speciesProfile.name,
          sectionFilter,
          statusFilter,
          searchQuery,
          ignoreCages: !cagesEnabled,
        },
      }),
    [
      animals,
      cages,
      careLogs,
      speciesProfile.name,
      sectionFilter,
      statusFilter,
      searchQuery,
      cagesEnabled,
    ]
  );

  const queue = useMemo(
    () =>
      breedFilter
        ? scopeRows.filter((row) => row.animal.breed.trim().toLowerCase() === breedFilter.trim().toLowerCase())
        : scopeRows,
    [scopeRows, breedFilter]
  );

  const benchBreeds = useMemo(
    () => listHerdBreeds(scopeRows.map((row) => row.animal)),
    [scopeRows]
  );

  const unassignedCount = useMemo(
    () =>
      cagesEnabled
        ? buildBenchQueue({
            animals,
            cages,
            careLogs,
            options: {
              speciesName: speciesProfile.name,
              sectionFilter: BENCH_SECTION_UNASSIGNED,
              statusFilter,
              searchQuery: '',
            },
          }).length
        : 0,
    [cagesEnabled, animals, cages, careLogs, speciesProfile.name, statusFilter]
  );

  const hasCagesInUse = useMemo(
    () =>
      cagesEnabled &&
      (sortedCages.length > 0 ||
        queue.some((row) => row.hasAssignedCage) ||
        unassignedCount < queue.length),
    [cagesEnabled, sortedCages.length, queue, unassignedCount]
  );

  const currentIndex = useMemo(() => {
    if (queue.length === 0) return 0;
    if (activeAnimalId) {
      const idx = queue.findIndex((row) => row.animal.id === activeAnimalId);
      if (idx >= 0) return idx;
    }
    return 0;
  }, [queue, activeAnimalId]);

  const activeRow = queue[currentIndex] ?? null;
  const activeAnimal = activeRow?.animal ?? null;

  useEffect(() => {
    if (activeAnimalId && !queue.some((row) => row.animal.id === activeAnimalId)) {
      setActiveAnimalId(null);
    }
  }, [activeAnimalId, queue]);

  // Reset per-row draft whenever the active animal switches
  useEffect(() => {
    setWeightUnit(defaultWeightUnit);
    if (!activeRow) {
      setWeightInput('');
      setSelectedBcs(null);
      setCustomBcsInput('');
      setNailTrimDone(false);
      setTargetCageLocation('');
      setCustomCageMode(false);
      setNotesInput('');
      setConfirmOverCapacity(false);
      return;
    }
    const existingCageLabel = activeRow.cageLabel;
    const isKnownCage =
      !existingCageLabel ||
      sortedCages.some((c) => c.label.trim().toLowerCase() === existingCageLabel.toLowerCase());
    setWeightInput('');
    setSelectedBcs(null);
    setCustomBcsInput('');
    setNailTrimDone(false);
    setTargetCageLocation(existingCageLabel);
    setCustomCageMode(!isKnownCage);
    setNotesInput('');
    setConfirmOverCapacity(false);
  }, [activeRow?.animal.id, defaultWeightUnit]);

  // Reset over-capacity confirmation whenever target cage changes
  useEffect(() => {
    setConfirmOverCapacity(false);
  }, [targetCageLocation]);

  const parsedWeightGrams = useMemo(
    () => parseWeightInputToGrams(weightInput, weightUnit),
    [weightInput, weightUnit]
  );
  const weightError = getWeightInputError(weightInput, weightUnit);

  const effectiveBcs = useMemo(() => {
    const customTrimmed = customBcsInput.trim();
    if (customTrimmed) {
      const parsed = Number(customTrimmed);
      return Number.isFinite(parsed) && parsed > 0 ? Math.min(20, Math.round(parsed * 10) / 10) : 0;
    }
    return selectedBcs && selectedBcs > 0 ? selectedBcs : 0;
  }, [customBcsInput, selectedBcs]);

  const cageChanged = useMemo(() => {
    if (!cagesEnabled || !activeRow) return false;
    return targetCageLocation.trim() !== activeRow.cageLabel.trim();
  }, [cagesEnabled, activeRow, targetCageLocation]);

  const cageCapacityWarning = useMemo(() => {
    if (!cagesEnabled || !activeRow || !cageChanged || !targetCageLocation.trim()) return null;
    return evaluateCageAssignmentCapacityWarning({
      targetCageLabel: targetCageLocation,
      cages,
      animals,
      speciesName: speciesProfile.name,
      animalId: activeRow.animal.id,
      animalName: activeRow.animal.name,
      wasAlreadyOccupyingTargetCage: false,
      willOccupyAfterSave: true,
    });
  }, [cagesEnabled, activeRow, cageChanged, targetCageLocation, cages, animals, speciesProfile.name]);

  const hasDraftChanges = Boolean(
    activeRow &&
      (parsedWeightGrams > 0 ||
        effectiveBcs > 0 ||
        nailTrimDone ||
        cageChanged ||
        notesInput.trim().length > 0)
  );

  const needsCapacityConfirm = Boolean(cageCapacityWarning?.wouldExceed && !confirmOverCapacity);

  const loggedInQueueCount = useMemo(() => {
    let count = 0;
    for (const row of queue) {
      if (loggedSessionMap[row.animal.id]?.length) {
        count++;
      }
    }
    return count;
  }, [queue, loggedSessionMap]);

  const progressPercent =
    queue.length > 0 ? Math.min(100, Math.round((loggedInQueueCount / queue.length) * 100)) : 0;

  const activeWeightDelta = useMemo(() => {
    if (!activeAnimal || !activeAnimal.weightGrams || activeAnimal.weightGrams <= 0) return null;
    const prev = findPreviousWeightEntry(
      careLogs,
      activeAnimal.id,
      activeAnimal.weightGrams,
      todayKey
    );
    if (!prev) return null;
    return computeWeightDeltaSummary(
      activeAnimal.weightGrams,
      prev.weightGrams,
      prev.dateIso,
      weightUnit,
      { sameDay: prev.sameDay }
    );
  }, [activeAnimal, careLogs, todayKey, weightUnit]);

  const currentInputsBlank =
    weightInput.trim() === '' &&
    notesInput.trim() === '' &&
    !nailTrimDone &&
    selectedBcs === null &&
    customBcsInput.trim() === '';

  const treatmentPresets = useMemo(() => loadTreatmentPresets(speciesProfile.name), [speciesProfile.name]);
  const applyBenchTreatmentPreset = (preset: { label: string; medication: string; doseGuide: string; route: string; withdrawalDays: number }) => {
    const parts = [preset.medication, preset.doseGuide, preset.route, preset.withdrawalDays ? `Withdrawal ${preset.withdrawalDays}d` : ''].filter(Boolean);
    setNotesInput(parts.join(' · '));
  };
  const activeWithdrawal = activeAnimal ? withdrawalByAnimalId.get(activeAnimal.id) : undefined;
  const activeAgeBadge = useMemo(
    () => (activeAnimal ? resolveAnimalAgeBadge(activeAnimal, todayIso) : null),
    [
      activeAnimal?.birthDateIso,
      activeAnimal?.status,
      activeAnimal?.deceasedDateIso,
      activeAnimal?.deletedAtIso,
      todayIso,
    ]
  );
  const activeThumb = activeAnimal
    ? primaryPhotoByAnimalId.get(activeAnimal.id)?.thumbnailDataUrl
    : undefined;

  const handleSelectIndex = (nextIdx: number) => {
    if (queue.length === 0) return;
    const clamped = Math.max(0, Math.min(queue.length - 1, nextIdx));
    setActiveAnimalId(queue[clamped].animal.id);
    setEntryRevealNonce((n) => n + 1);
  };

  // DEFECT BENCH-QUEUE-WORKFLOW-1: the queue sits at the bottom of Bench, so a tap used to leave
  // the keeper at the bottom with the entry panel far above. Bring that rabbit's entry panel to
  // them instead. `scroll-padding-top` in the shell keeps it clear of the sticky app header.
  useEffect(() => {
    if (entryRevealNonce === 0) return;
    activeCardRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  }, [entryRevealNonce]);

  const handleSkipNext = () => {
    if (queue.length <= 1) return;
    const nextIdx = (currentIndex + 1) % queue.length;
    setActiveAnimalId(queue[nextIdx].animal.id);
  };

  const handleStepPrev = () => {
    if (queue.length <= 1) return;
    const prevIdx = (currentIndex - 1 + queue.length) % queue.length;
    setActiveAnimalId(queue[prevIdx].animal.id);
  };

  const commitBenchEntry = async (advanceAfter: boolean) => {
    if (!activeRow || !hasDraftChanges || needsCapacityConfirm || weightError) return;

    const currentAnimalId = activeRow.animal.id;
    const currentAnimalName = activeRow.animal.name;

    // Precompute next target animal BEFORE commit so a cage move re-sorting the queue
    // still advances smoothly to the next expected animal in the workspace row.
    const projectedLoggedIds = new Set<string>(Object.keys(loggedSessionMap));
    projectedLoggedIds.add(currentAnimalId);
    const nextIndex = findNextBenchIndex({
      queue,
      currentIndex,
      loggedAnimalIds: projectedLoggedIds,
      preferUnlogged: true,
    });
    const queueFinishedAfterSave = queue.every((row) =>
      projectedLoggedIds.has(row.animal.id)
    );
    const nextTargetAnimal =
      !queueFinishedAfterSave && queue.length > 1 && nextIndex !== currentIndex
        ? queue[nextIndex] ?? null
        : null;
    const nextTargetAnimalId = nextTargetAnimal?.animal.id ?? null;

    const draft: BenchBatchEntryDraft = {
      animalId: currentAnimalId,
      dateIso: entryDateIso || todayDateIso(),
      weightGrams: parsedWeightGrams > 0 ? parsedWeightGrams : undefined,
      bodyConditionScore: effectiveBcs > 0 ? effectiveBcs : undefined,
      nailTrimDone: nailTrimDone || undefined,
      targetCageLocation: cagesEnabled && cageChanged ? targetCageLocation.trim() : undefined,
      notes: notesInput.trim() || undefined,
    };

    const locked = await submitLock.runLocked(() => onCommitEntry(draft));
    const result = locked.skipped ? null : locked.value;
    if (!result) return;
    if (!result.ok) {
      actionNotice.showError(
        result.reason ||
          `Could not save ${currentAnimalName}; your entries are still here, so check your device storage and try again.`
      );
      return;
    }

    const nextTemplate: BenchLastEntryTemplate = {
      savedAt: new Date().toISOString(),
      ...(notesInput.trim() ? { notes: notesInput.trim() } : {}),
      ...(weightInput.trim() ? { weightValue: weightInput.trim(), weightUnit } : {}),
      ...(nailTrimDone ? { actionTag: 'Nail trim' } : {}),
    };
    const nextDateKey = todayDateIso();
    setPendingPriorDaySession(null);
    setLastEntryTemplate(nextTemplate);
    setRepeatAnnouncement('');
    const addedSummaries = result.summary;
    const prevAnimalSummaries = loggedSessionMap[currentAnimalId] || [];
    const undoToken = result.undoToken;
    const savedSpeciesName = speciesProfile.name;
    setLoggedSessionMap((prev) => {
      const existing = prev[currentAnimalId] || [];
      const merged = Array.from(new Set([...existing, ...addedSummaries]));
      const nextMap = { ...prev, [currentAnimalId]: merged };
      saveBenchSession({
        version: 1,
        species: savedSpeciesName,
        dateKey: nextDateKey,
        loggedMap: nextMap,
        lastEntry: nextTemplate,
      });
      return nextMap;
    });
    if (onRevertEntry && undoToken) {
      const addedOnly = addedSummaries.filter((item) => !prevAnimalSummaries.includes(item));
      undoToast.showUndo(`Saved for ${currentAnimalName}`, async () => {
        const revert = await onRevertEntry(undoToken);
        if (!revert.ok) {
          const message =
            revert.reason ||
            `Could not undo the entry for ${currentAnimalName}. Please check the current record.`;
          actionNotice.showError(message);
          throw new Error(message);
        }
        const removeAddedFromMap = (prev: Record<string, string[]>) => {
          const existing = prev[currentAnimalId] || [];
          const remaining = existing.filter((item) => !addedOnly.includes(item));
          const nextMap = { ...prev };
          if (remaining.length > 0) nextMap[currentAnimalId] = remaining;
          else delete nextMap[currentAnimalId];
          return nextMap;
        };
        if (activeSpeciesNameRef.current === savedSpeciesName) {
          setLoggedSessionMap((prev) => {
            const nextMap = removeAddedFromMap(prev);
            saveBenchSession({
              version: 1,
              species: savedSpeciesName,
              dateKey: nextDateKey,
              loggedMap: nextMap,
              lastEntry: nextTemplate,
            });
            return nextMap;
          });
        } else {
          // Keeper switched species during the 8s window: update the original species' persisted
          // session directly so the newly active species' in-memory map is never overwritten.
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
        actionNotice.showSuccess(`Undid Bench save for ${currentAnimalName}.`);
      });
    }
    const savedNotice = localSaveNotice(`Saved ${currentAnimalName}.`);
    if (!advanceAfter) {
      actionNotice.showSuccess(savedNotice);
    } else if (queueFinishedAfterSave || !nextTargetAnimal) {
      actionNotice.showSuccess(`${savedNotice} Queue finished.`);
    } else {
      actionNotice.showSuccess(
        `${savedNotice} Next: ${nextTargetAnimal.animal.name}.`
      );
    }

    if (advanceAfter && nextTargetAnimalId) {
      setActiveAnimalId(nextTargetAnimalId);
      if (focusMode === 'weight' && weightInputRef.current) {
        weightInputRef.current.focus();
      }
    } else {
      // Clear active draft fields while remaining on the same animal
      setWeightInput('');
      setSelectedBcs(null);
      setCustomBcsInput('');
      setNailTrimDone(false);
      setNotesInput('');
      setConfirmOverCapacity(false);
    }
  };

  const showWeightBlock = focusMode === 'all' || focusMode === 'weight';
  const showBcsBlock = focusMode === 'all' || focusMode === 'bcs';
  const showTrimBlock = focusMode === 'all' || focusMode === 'nail_trim';
  const showCageBlock = cagesEnabled && (focusMode === 'all' || focusMode === 'cage_move');
  const benchFiltersActive =
    sectionFilter !== BENCH_SECTION_ALL ||
    statusFilter !== 'housing' ||
    searchQuery.trim() !== '' ||
    breedFilter !== '';

  return (
    <div className="space-y-5">
      {/* Header & Session Progress */}
      {renderBenchHeaderSection([
        speciesProfile,
        onBackToHub,
        onQuickAddAnimal,
        setQuickAddOpen,
        queue,
        benchFiltersActive,
        baseId,
        activeRow,
        entryDateIso,
        setEntryDateIso,
        loggedSessionMap,
        setLoggedSessionMap,
        actionNotice,
        hasCagesInUse,
        sectionFilter,
        setSectionFilter,
        sections,
        statusFilter,
        setStatusFilter,
        searchQuery,
        setSearchQuery,
        idLabels,
        herdViewMode,
        benchBreeds,
        scopeRows,
        breedFilter,
        setBreedFilter,
        setActiveAnimalId,
        cagesEnabled,
        focusMode,
        setFocusMode,
        unassignedCount,
        autoAdvance,
        setAutoAdvance,
        loggedInQueueCount,
        progressPercent,
        qrCodesEnabled,
        qrScannerOpen,
        setQrScannerOpen,
        qrTriggerRef,
        confirmClearSession,
        setConfirmClearSession,
        cancelClearSessionRef,
        pendingPriorDaySession,
        setPendingPriorDaySession,
        lastEntryTemplate,
        undoToast,
        saveBenchSession,
        clearBenchSession,
      ])}

      {/* Empty Queue State */}
      {!activeRow || !activeAnimal ? (
        renderBenchEmptyQueue([
          speciesProfile,
          benchFiltersActive,
          cagesEnabled,
          onQuickAddAnimal,
          setQuickAddOpen,
          setSectionFilter,
          setStatusFilter,
          setSearchQuery,
          setBreedFilter,
        ])
      ) : (
        /* Active Cage-Side Bench Card */
        <div className="space-y-2">
          {treatmentPresets.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 px-1 pb-2">
              <span className="text-xs font-medium text-[var(--workspace-muted)]">Preset:</span>
              {treatmentPresets.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyBenchTreatmentPreset(preset)}
                  className="min-h-11 px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-medium hover:bg-[var(--workspace-subtle)]"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          )}
          {renderBenchEntryCard([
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
        ])}
        </div>
      )}

      {/* Clickable Walkthrough Queue */}
      {queue.length > 0 && (
        renderBenchQueueList([
          queue,
          queueSectionRef,
          hasCagesInUse,
          activeAnimal,
          loggedSessionMap,
          handleSelectIndex,
          speciesProfile,
          weightUnit,
        ])
      )}
      {onQuickAddAnimal && (
        <BenchQuickAddModal
          open={quickAddOpen}
          onClose={() => setQuickAddOpen(false)}
          speciesProfile={speciesProfile}
          animals={animals}
          breedings={breedings}
          cages={cagesEnabled ? sortedCages : []}
          weightUnit={weightUnit}
          onSaveAnimal={onQuickAddAnimal}
          onCreated={(newId) => {
            setSectionFilter(BENCH_SECTION_ALL);
            setStatusFilter('housing');
            setSearchQuery('');
            setActiveAnimalId(newId);
          }}
          onOpenExistingAnimal={(animalId) => {
            setQuickAddOpen(false);
            setActiveAnimalId(animalId);
          }}
        />
      )}
      <UndoToastBanner
        action={undoToast.current}
        error={undoToast.error}
        onUndo={undoToast.triggerUndo}
        onDismiss={undoToast.dismiss}
        onDismissError={undoToast.dismissError}
      />
      {qrCodesEnabled && qrScannerOpen && (
        <QrCardScannerModal
          open={qrScannerOpen}
          onClose={() => {
            setQrScannerOpen(false);
            queueMicrotask(() => qrTriggerRef.current?.focus());
          }}
          animals={animals}
          cages={cagesEnabled ? cages : []}
          onSelectAnimal={(animalId) => onOpenAnimal(animalId)}
        />
      )}
    </div>
  );
}
