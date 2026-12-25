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

import {
  AlertTriangle,
  Archive,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  ExternalLink,
  GitFork,
  List,
  Loader2,
  MapPin,
  Plus,
  RotateCcw,
  Scale,
  Scissors,
  Search,
  ShieldAlert,
  SkipForward,
  Sparkles,
} from 'lucide-react';
import { useDeferredValue, useEffect, useId, useMemo, useRef, useState } from 'react';
import { BackControl } from './BackControl';
import { isAppRouteEnabled } from '@app/ModuleHider';
import {
  buildWithdrawalByAnimalMap,
  evaluateCageAssignmentCapacityWarning,
  evaluateSpeciesCagesOccupancy,
} from '../domain/alerts';
import type { AnimalSaveDraft } from '../domain/animalConflicts';
import {
  BENCH_BCS_PRESETS,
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
  WorkspaceSettings,
  formatReadableDate,
  formatSexForSpecies,
  formatWeight,
  getSpeciesIdentifierLabels,
  isSameSpecies,
  resolveSpeciesHerdView,
  resolveSpeciesWeightUnit,
  todayDateIso,
  type WeightUnit,
} from '../domain/models';
import {
  formatWeightInputValue,
  getWeightInputError,
  getWeightInputMeta,
  parseWeightInputToGrams,
} from '../domain/models/weightInput';
import { WeightField } from './WeightUnitSelect';
import type { ActiveSpeciesData } from '../hooks/workspaceStore/storeFacades';
import { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import { useActionNotice } from '@utils/useActionNotice';
import { localSaveNotice } from '../app/localSaveNotice';
import { useSpeciesReset } from '../hooks/useSpeciesReset';
import { ActionNotice } from './ActionNotice';
import { BenchQuickAddModal } from './bench/BenchQuickAddModal';
import { OLD_BODY_CONDITION_NOTE } from '../domain/bodyConditionScale';
import { listHerdBreeds } from './herd/herdSelectors';

interface BenchScreenProps {
  activeData: ActiveSpeciesData;
  settings: WorkspaceSettings;
  onCommitEntry: (
    draft: BenchBatchEntryDraft
  ) => Promise<{ ok: boolean; animalId: string; summary: string[]; reason?: string }>;
  onOpenAnimal: (animalId: string) => void;
  onOpenPedigree?: (animalId: string) => void;
  onQuickAddAnimal?: (draft: AnimalSaveDraft) => Promise<string | null>;
  onArchiveAnimal?: (animalId: string) => Promise<void>;
  onBackToHub: () => void;
}

const FOCUS_MODES: ReadonlyArray<{ id: BenchFocusMode; label: string }> = [
  { id: 'all', label: 'All Fields' },
  { id: 'weight', label: 'Weights' },
  { id: 'bcs', label: 'BCS' },
  { id: 'nail_trim', label: 'Nail Trim' },
  { id: 'cage_move', label: 'Cage Move' },
];

/**
 * The six-character stand-in shown where a photo would be: the last word of the cage label, which is
 * the code a breeder works from ("Hutch R-06", "Row A · Pen 3"), cut to fit the 56px cell. A cage
 * with no label shows the animal's first letter, and only a nameless, cageless row shows a dash.
 */
function benchAvatarCode(cageLabel: string | undefined, animalName: string): string {
  const label = (cageLabel ?? '').trim();
  const code = label === '' ? '' : (label.split(/\s+/).pop() ?? '');
  const initial = animalName.trim().charAt(0).toUpperCase();
  const text = code || initial;
  return text === '' ? '—' : text.slice(0, 6);
}

export function BenchScreen({
  activeData,
  settings,
  onCommitEntry,
  onOpenAnimal,
  onOpenPedigree,
  onQuickAddAnimal,
  onArchiveAnimal,
  onBackToHub,
}: BenchScreenProps) {
  const { speciesProfile, animals, breedings, cages, careLogs, primaryPhotoByAnimalId } = activeData;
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
  const deferredSearchQuery = useDeferredValue(searchQuery);
  // The species' own breed cut, the same saved choice the Herd Registry uses. View only: it
  // narrows the walkthrough queue and never touches an animal record or the herd boundary.
  const herdViewMode = resolveSpeciesHerdView(settings, speciesProfile.name);
  const [breedFilter, setBreedFilter] = useState<string>('');
  const [focusMode, setFocusMode] = useState<BenchFocusMode>('all');
  const [autoAdvance, setAutoAdvance] = useState<boolean>(true);
  const [entryDateIso, setEntryDateIso] = useState<string>(() => todayDateIso());

  // Session progress & active bench cursor
  const [activeAnimalId, setActiveAnimalId] = useState<string | null>(null);
  const [loggedSessionMap, setLoggedSessionMap] = useState<Record<string, string[]>>({});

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

  // Reset species-specific session filters when switching active species
  useSpeciesReset(speciesProfile.name, () => {
    setSectionFilter(BENCH_SECTION_ALL);
    setStatusFilter('housing');
    setSearchQuery('');
    setBreedFilter('');
    setActiveAnimalId(null);
    setLoggedSessionMap({});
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

  const withdrawalByAnimalId = useMemo(() => buildWithdrawalByAnimalMap(careLogs), [careLogs]);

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
          searchQuery: deferredSearchQuery,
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
      deferredSearchQuery,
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

  const activeWithdrawal = activeAnimal ? withdrawalByAnimalId.get(activeAnimal.id) : undefined;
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

    setLoggedSessionMap((prev) => {
      const existing = prev[currentAnimalId] || [];
      const merged = Array.from(new Set([...existing, ...result.summary]));
      return { ...prev, [currentAnimalId]: merged };
    });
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
      <section className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <BackControl place={`${speciesProfile.name} Hub`} onBack={onBackToHub} />
              <span className="text-[11px] font-mono uppercase tracking-wide px-2 py-0.5 rounded-md bg-[var(--workspace-sage-tint)] text-[var(--workspace-sage)] font-semibold">
                Quick Updates
              </span>
            </div>
            <h1
              id="page-title"
              className="font-display text-xl sm:text-2xl font-semibold flex items-center gap-2"
            >
              <ClipboardCheck className="w-5 h-5 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
              <span>Bench · {speciesProfile.name}</span>
            </h1>
            <p className="text-xs text-[var(--workspace-muted)]">
              {cagesEnabled
                ? 'Walk down each cage row and log weights, body condition scores, nail trims, or cage moves with auto-advance.'
                : 'Log weights, body condition scores, and nail trims for each animal with auto-advance.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onQuickAddAnimal && (queue.length > 0 || benchFiltersActive) && (
              <button
                type="button"
                onClick={() => setQuickAddOpen(true)}
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Add {speciesProfile.name}</span>
              </button>
            )}
            <label
              htmlFor={`${baseId}-entry-date`}
              className="text-[11px] text-[var(--workspace-muted)] font-medium"
            >
              Entry date
            </label>
            <input
              id={`${baseId}-entry-date`}
              type="date"
              min={activeRow?.animal.birthDateIso}
              value={entryDateIso}
              onChange={(e) => setEntryDateIso(e.target.value || todayDateIso())}
              className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs font-mono"
            />
            {Object.keys(loggedSessionMap).length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setLoggedSessionMap({});
                  actionNotice.dismiss();
                }}
                title="Clear green session checkmarks (saved records remain untouched)"
                className="min-h-[38px] px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] text-xs font-medium inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset Sheet</span>
              </button>
            )}
          </div>
        </div>

        {/* Row / Section Filter Bar + Status + Search */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
          {hasCagesInUse && (
            <div className="md:col-span-4">
              <label
                htmlFor={`${baseId}-section-filter`}
                className="block text-[11px] font-medium text-[var(--workspace-muted)] mb-1"
              >
                Row / Section
              </label>
              <select
                id={`${baseId}-section-filter`}
                value={sectionFilter}
                onChange={(e) => setSectionFilter(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs font-medium"
              >
                <option value={BENCH_SECTION_ALL}>All Rows &amp; Cages</option>
                {sections.map((sec) => (
                  <option key={sec} value={sec}>
                    Row / Section: {sec}
                  </option>
                ))}
                <option value={BENCH_SECTION_UNASSIGNED}>Unassigned Animals Only</option>
              </select>
            </div>
          )}

          <div className={hasCagesInUse ? 'md:col-span-3' : 'md:col-span-5'}>
            <label
              htmlFor={`${baseId}-status-filter`}
              className="block text-[11px] font-medium text-[var(--workspace-muted)] mb-1"
            >
              Herd Group
            </label>
            <select
              id={`${baseId}-status-filter`}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as BenchStatusFilter)}
              className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs font-medium"
            >
              <option value="housing">All Active Stock (fed and cared for)</option>
              <option value="active_only">Breeding Stock Only</option>
              <option value="junior_only">Juniors / Growouts Only</option>
            </select>
          </div>

          <div className={hasCagesInUse ? 'md:col-span-5' : 'md:col-span-7'}>
            <label
              htmlFor={`${baseId}-search`}
              className="block text-[11px] font-medium text-[var(--workspace-muted)] mb-1"
            >
              Quick Jump / Filter
            </label>
            <div className="relative">
              <Search
                className="w-4 h-4 text-[var(--workspace-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id={`${baseId}-search`}
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  hasCagesInUse
                    ? `Filter by cage, name, or ${idLabels.shortLabel.toLowerCase()}...`
                    : `Filter by name or ${idLabels.shortLabel.toLowerCase()}...`
                }
                className="w-full min-h-[42px] pl-9 pr-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
              />
            </div>
          </div>
        </div>

        {herdViewMode === 'by-breed' && benchBreeds.length > 1 && (
          <div className="bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] rounded-2xl px-3 py-2.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold">Breed</span>
              <span className="text-[11px] text-[var(--workspace-muted)]">
                Not a herd boundary: every animal stays in this {speciesProfile.name} herd.
              </span>
            </div>
            <div role="group" aria-label="Bench breed filter" className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                aria-pressed={breedFilter === ''}
                onClick={() => setBreedFilter('')}
                className={`min-h-[44px] px-3.5 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  breedFilter === ''
                    ? 'bg-[var(--workspace-accent-fill)] text-[var(--workspace-accent-on-fill)]'
                    : 'text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
                }`}
              >
                All breeds ({scopeRows.length})
              </button>
              {benchBreeds.map((group) => (
                <button
                  key={group.breed}
                  type="button"
                  aria-pressed={breedFilter === group.breed}
                  onClick={() => {
                    const next = breedFilter === group.breed ? '' : group.breed;
                    setBreedFilter(next);
                    setActiveAnimalId(null);
                  }}
                  className={`min-h-[44px] px-3.5 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                    breedFilter === group.breed
                      ? 'bg-[var(--workspace-accent-fill)] text-[var(--workspace-accent-on-fill)]'
                      : 'text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
                  }`}
                >
                  {group.breed} ({group.count})
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Focus Mode Strip + Auto-Advance Toggle + Progress Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Entry focus mode">
            {FOCUS_MODES.filter((mode) => mode.id !== 'cage_move' || cagesEnabled).map((mode) => {
              const active = focusMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFocusMode(mode.id)}
                  className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-[var(--workspace-accent-fill)] text-[var(--workspace-accent-on-fill)]'
                      : 'bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
                  }`}
                >
                  {mode.label}
                </button>
              );
            })}
            {hasCagesInUse && unassignedCount > 0 && (
              <button
                type="button"
                aria-pressed={sectionFilter === BENCH_SECTION_UNASSIGNED}
                onClick={() =>
                  setSectionFilter((prev) =>
                    prev === BENCH_SECTION_UNASSIGNED ? BENCH_SECTION_ALL : BENCH_SECTION_UNASSIGNED
                  )
                }
                className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                  sectionFilter === BENCH_SECTION_UNASSIGNED
                    ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)]'
                    : 'bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
                }`}
              >
                Unassigned ({unassignedCount})
              </button>
            )}
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer select-none">
            <input
              type="checkbox"
              checked={autoAdvance}
              onChange={(e) => setAutoAdvance(e.target.checked)}
              className="w-4 h-4 accent-[var(--workspace-sage)] rounded"
            />
            <span>
              {hasCagesInUse
                ? 'Auto-advance to next unlogged cage'
                : 'Auto-advance to next unlogged animal'}
            </span>
          </label>
        </div>

        {/* Session Progress Indicator */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-[var(--workspace-muted)]">
            <span>
              Bench Queue: <strong className="text-[var(--workspace-ink)] tabular-nums">{queue.length}</strong>{' '}
              animal{queue.length === 1 ? '' : 's'}
            </span>
            <span className="tabular-nums font-medium">
              <strong className="text-[var(--workspace-sage)]">{loggedInQueueCount}</strong> / {queue.length} logged this session ({progressPercent}%)
            </span>
          </div>
          <div
            role="progressbar"
            aria-valuenow={progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Bench session completion"
            className="h-2 w-full rounded-full bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] overflow-hidden"
          >
            <div
              className="h-full bg-[var(--workspace-sage)] transition-all duration-200"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </section>

      {/* Empty Queue State */}
      {!activeRow || !activeAnimal ? (
        <section className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-8 text-center space-y-3">
          <h2 className="font-display text-lg font-semibold">
            {benchFiltersActive
              ? `No ${speciesProfile.name} Animals Match This Bench Filter`
              : `No ${speciesProfile.name.toLowerCase()} records are ready for Bench yet`}
          </h2>
          <p className="text-xs text-[var(--workspace-muted)] max-w-md mx-auto">
            {benchFiltersActive
              ? cagesEnabled
                ? 'Try switching back to All Rows & Cages, clearing your search filter, or picking All breeds.'
                : 'Try switching back to All animals, clearing your search filter, or picking All breeds.'
              : `Use Add ${speciesProfile.name} to add your first ${speciesProfile.name.toLowerCase()}.`}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            {!benchFiltersActive && onQuickAddAnimal && (
              <button
                type="button"
                onClick={() => setQuickAddOpen(true)}
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Add {speciesProfile.name}</span>
              </button>
            )}
            {benchFiltersActive && (
              <button
                type="button"
                onClick={() => {
                  setSectionFilter(BENCH_SECTION_ALL);
                  setStatusFilter('housing');
                  setSearchQuery('');
                  setBreedFilter('');
                }}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold"
              >
                Reset Bench Filters
              </button>
            )}
          </div>
        </section>
      ) : (
        /* Active Cage-Side Bench Card */
        <section
          ref={activeCardRef}
          aria-label={`Entry for ${activeAnimal.name}`}
          className="bg-[var(--workspace-surface)] border-2 border-[var(--workspace-sage)]/70 rounded-2xl p-4 sm:p-6 space-y-5 shadow-sm"
        >
          {/* Sticky selected-rabbit bar: the name stays on screen while the keeper works down the
              form, and the Queue button jumps back to the list without hunting for it. */}
          <div
            data-testid="bench-working-on"
            className="sticky top-[calc(3.5rem_+_env(safe-area-inset-top,0px))] z-(--z-sticky) -mx-4 sm:-mx-6 -mt-4 sm:-mt-6 px-4 sm:px-6 py-2 rounded-t-2xl bg-[var(--workspace-surface)]/95 backdrop-blur-md border-b border-[var(--workspace-border)] flex flex-wrap items-center justify-between gap-2"
          >
            <span className="text-xs font-semibold min-w-0 truncate">
              Working on <strong>{activeAnimal.name}</strong>
              {hasCagesInUse && activeRow.hasAssignedCage ? ` · ${activeRow.cageLabel.trim()}` : ''}
              <span className="text-[var(--workspace-muted)] font-normal">
                {' '}· #{currentIndex + 1} of {queue.length}
              </span>
            </span>
            <button
              type="button"
              onClick={() =>
                queueSectionRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' })
              }
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <List className="w-4 h-4" aria-hidden="true" />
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
                  aria-hidden="true"
                  className="w-14 h-14 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] flex items-center justify-center text-xs font-mono font-bold text-[var(--workspace-muted)] shrink-0"
                >
                  {benchAvatarCode(activeRow.cageLabel, activeAnimal.name)}
                </div>
              )}

              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  {(activeRow.hasAssignedCage || hasCagesInUse) && (
                    <>
                      <span className="px-2.5 py-0.5 rounded-lg bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)]/40 text-xs font-mono font-bold text-[var(--workspace-sage)]">
                        {activeRow.hasAssignedCage ? activeRow.cageLabel.trim() : 'Unassigned Cage'}
                      </span>
                      <span className="text-[11px] text-[var(--workspace-muted)] font-medium">
                        {activeRow.sectionLabel}
                      </span>
                    </>
                  )}
                  <span className="text-[11px] font-mono text-[var(--workspace-muted)] tabular-nums">
                    #{currentIndex + 1} of {queue.length}
                  </span>
                  {loggedSessionMap[activeAnimal.id]?.length ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-[11px] font-semibold">
                      <Check className="w-3 h-3" aria-hidden="true" />
                      Logged
                    </span>
                  ) : null}
                </div>

                <h2 className="font-display text-xl sm:text-2xl font-bold truncate">
                  {activeAnimal.name}
                </h2>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--workspace-muted)]">
                  <span className="font-mono font-semibold text-[var(--workspace-ink)]">
                    {activeAnimal.tattoo || 'No ID'}
                  </span>
                  <span>{formatSexForSpecies(activeAnimal.sex, speciesProfile)}</span>
                  <span>{activeAnimal.status}</span>
                  {(activeAnimal.breed || activeAnimal.variety) && (
                    <span>
                      {[activeAnimal.breed, activeAnimal.variety].filter(Boolean).join(' · ')}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {activeWithdrawal?.isActive && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-[11px] font-semibold text-[var(--workspace-terracotta)]">
                  <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    Withdrawal Hold: {activeWithdrawal.shortCountdownLabel} (clear{' '}
                    {formatReadableDate(activeWithdrawal.clearDateIso)})
                  </span>
                </span>
              )}
              <button
                type="button"
                onClick={() => onOpenAnimal(activeAnimal.id)}
                className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <span>Open Profile</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              {onOpenPedigree && (
                <button
                  type="button"
                  onClick={() => onOpenPedigree(activeAnimal.id)}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <GitFork className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Pedigree / Print</span>
                </button>
              )}
              {onArchiveAnimal && (
                <button
                  type="button"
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
                  <Archive className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Move to Archived</span>
                </button>
              )}
            </div>
          </div>

          {/* Focused / All Entry Blocks */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void commitBenchEntry(autoAdvance);
            }}
            className="space-y-4"
          >
            <div
              className={`grid grid-cols-1 ${
                focusMode === 'all' ? 'lg:grid-cols-2' : ''
              } gap-4`}
            >
              {/* 1. Weight Check */}
              {showWeightBlock && (
                <div className="bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] rounded-xl p-1 sm:p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor={`${baseId}-weight`}
                      className="text-xs font-semibold flex items-center gap-1.5"
                    >
                      <Scale className="w-4 h-4 text-[var(--workspace-sage)]" aria-hidden="true" />
                      <span>Weight</span>
                    </label>
                    <span className="text-[11px] text-[var(--workspace-muted)] font-mono">
                      Current: {formatWeight(activeAnimal.weightGrams, weightUnit)}
                    </span>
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
                      type="button"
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

              {/* 2. Body Condition Score (BCS) */}
              {showBcsBlock && (
                <div className="bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] rounded-xl p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-[var(--workspace-sage)]" aria-hidden="true" />
                      <span>Body Condition Score (BCS)</span>
                    </span>
                    <span className="text-[11px] text-[var(--workspace-muted)] font-mono">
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

                  <p className="text-[11px] text-[var(--workspace-muted)]">
                    1–9 scale: 1 = thin, 5 = ideal, 9 = obese
                  </p>

                  <div className="grid grid-cols-5 sm:grid-cols-9 gap-1.5" role="group" aria-label="BCS quick presets">
                    {BENCH_BCS_PRESETS.map((score) => {
                      const active = !customBcsInput.trim() && selectedBcs === score;
                      return (
                        <button
                          key={score}
                          type="button"
                          aria-pressed={active}
                          onClick={() => {
                            setCustomBcsInput('');
                            setSelectedBcs((prev) => (prev === score ? null : score));
                          }}
                          className={`min-h-[48px] rounded-xl text-sm font-mono font-bold transition-colors ${
                            active
                              ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)]'
                              : 'bg-[var(--workspace-surface)] border border-[var(--workspace-border)] hover:border-[var(--workspace-sage)]'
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

              {/* 3. Nail Trim / Grooming & Hoof */}
              {showTrimBlock && (
                <div className="bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] rounded-xl p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold flex items-center gap-1.5">
                      <Scissors className="w-4 h-4 text-[var(--workspace-sage)]" aria-hidden="true" />
                      <span>Nail Trim / Hoof Grooming</span>
                    </span>
                    <span className="text-[11px] text-[var(--workspace-muted)] font-mono">
                      Last:{' '}
                      {activeRow.latestNailTrimDateIso
                        ? formatReadableDate(activeRow.latestNailTrimDateIso)
                        : 'Never logged'}
                    </span>
                  </div>

                  <button
                    type="button"
                    aria-pressed={nailTrimDone}
                    onClick={() => setNailTrimDone((prev) => !prev)}
                    className={`w-full min-h-[50px] px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors flex items-center justify-center gap-2 ${
                      nailTrimDone
                        ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)]'
                        : 'bg-[var(--workspace-surface)] border border-[var(--workspace-border)] hover:border-[var(--workspace-sage)]'
                    }`}
                  >
                    {nailTrimDone ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                        <span>Nail Trim / Grooming Done</span>
                      </>
                    ) : (
                      <>
                        <Scissors className="w-4 h-4" aria-hidden="true" />
                        <span>Tap to Mark Nail Trim Done</span>
                      </>
                    )}
                  </button>
                </div>
              )}

              {/* 4. Cage / Pen Move */}
              {showCageBlock && (
                <div className="bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] rounded-xl p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor={`${baseId}-cage-move`}
                      className="text-xs font-semibold flex items-center gap-1.5"
                    >
                      <MapPin className="w-4 h-4 text-[var(--workspace-sage)]" aria-hidden="true" />
                      <span>Cage / Pen Move</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setCustomCageMode((prev) => !prev)}
                      className="text-[11px] underline text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]"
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
                      className="w-full min-h-[46px] px-3 py-2 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs font-medium"
                    />
                  ) : (
                    <select
                      id={`${baseId}-cage-move`}
                      value={targetCageLocation}
                      onChange={(e) => setTargetCageLocation(e.target.value)}
                      className="w-full min-h-[46px] px-3 py-2 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs font-medium"
                    >
                      <option value="">Unassigned (No Cage)</option>
                      {sortedCages.map((c) => {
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
                          aria-hidden="true"
                        />
                        <div className="space-y-0.5">
                          <div className="font-semibold">{cageCapacityWarning.headline}</div>
                          <div className="text-[11px] text-[var(--workspace-muted)]">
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
            </div>

            {focusMode !== 'all' && (
              <div className="text-right">
                <button
                  type="button"
                  onClick={() => setFocusMode('all')}
                  className="text-[11px] underline text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]"
                >
                  Show all {cagesEnabled ? 4 : 3} entry fields for this animal
                </button>
              </div>
            )}

            {/* Quick Note Input */}
            <div>
              <label
                htmlFor={`${baseId}-notes`}
                className="block text-xs font-medium text-[var(--workspace-muted)] mb-1.5"
              >
                Quick Bench Note (optional — saves to this animal&apos;s Care Log)
              </label>
              <input
                id={`${baseId}-notes`}
                type="text"
                value={notesInput}
                onChange={(e) => setNotesInput(e.target.value)}
                placeholder="e.g. Slight molt on rump, trimmed dewclaws, clean hocks..."
                className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm"
              />
            </div>

            {/* Tap-Friendly Sequential Action Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--workspace-border)]">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  disabled={queue.length <= 1 || submitLock.isSubmitting}
                  onClick={handleStepPrev}
                  className="min-h-[48px] px-4 py-2.5 rounded-xl border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-40"
                >
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                  <span>Prev</span>
                </button>
                <button
                  type="button"
                  disabled={queue.length <= 1 || submitLock.isSubmitting}
                  onClick={handleSkipNext}
                  className="min-h-[48px] px-4 py-2.5 rounded-xl border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-40"
                >
                  <span>Skip</span>
                  <SkipForward className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
                {autoAdvance && queue.length > 1 && (
                  <button
                    type="button"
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
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" aria-hidden="true" />
                      <span>
                        {autoAdvance && queue.length > 1
                          ? hasCagesInUse
                            ? 'Save & Next Cage'
                            : 'Save & Next Animal'
                          : 'Save Entry'}
                      </span>
                      {autoAdvance && queue.length > 1 && (
                        <ChevronRight className="w-4 h-4" aria-hidden="true" />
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
          </form>
        </section>
      )}

      {/* Clickable Walkthrough Queue */}
      {queue.length > 0 && (
        <section
          ref={queueSectionRef}
          className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 sm:p-5 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold">
              {hasCagesInUse ? 'Cage Walkthrough Queue' : 'Animal Walkthrough Queue'} ({queue.length})
            </h2>
            <span className="text-[11px] text-[var(--workspace-muted)]">
              Tap a rabbit to jump to its entry above · Tap Open Profile to view saved logs
            </span>
          </div>

          <div className="divide-y divide-[var(--workspace-border)] border border-[var(--workspace-border)] rounded-xl overflow-hidden bg-[var(--workspace-canvas)] space-y-2 p-1.5">
            {queue.map((row, idx) => {
              const isSelected = activeAnimal?.id === row.animal.id;
              const sessionSummaries = loggedSessionMap[row.animal.id];
              const isLogged = Boolean(sessionSummaries && sessionSummaries.length > 0);
              return (
                <button
                  key={row.animal.id}
                  type="button"
                  onClick={() => handleSelectIndex(idx)}
                  aria-current={isSelected ? 'true' : undefined}
                  className={`w-full min-h-[56px] text-left px-3.5 py-3 flex flex-wrap items-center justify-between gap-2 transition-colors ${
                    isSelected
                      ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] ring-2 ring-inset ring-[var(--workspace-on-sage)]/70'
                      : 'hover:bg-[var(--workspace-subtle)]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-6 h-6 rounded-lg text-[11px] font-mono font-bold inline-flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'bg-[var(--workspace-on-sage)] text-[var(--workspace-sage)]'
                          : isLogged
                            ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)]'
                            : 'bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-[var(--workspace-muted)]'
                      }`}
                    >
                      {isLogged ? <Check className="w-3.5 h-3.5" aria-hidden="true" /> : idx + 1}
                    </span>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {(row.hasAssignedCage || hasCagesInUse) && (
                          <span
                            className={`font-mono text-xs font-bold ${
                              isSelected
                                ? 'text-[var(--workspace-on-sage)]'
                                : 'text-[var(--workspace-sage)]'
                            }`}
                          >
                            {row.hasAssignedCage ? row.cageLabel.trim() : 'Unassigned'}
                          </span>
                        )}
                        <span className="text-xs font-semibold truncate">{row.animal.name}</span>
                        {row.animal.tattoo && (
                          <span
                            className={`text-[11px] font-mono ${
                              isSelected
                                ? 'text-[var(--workspace-on-sage)]/80'
                                : 'text-[var(--workspace-muted)]'
                            }`}
                          >
                            ({row.animal.tattoo})
                          </span>
                        )}
                      </div>
                      <div
                        className={`text-[11px] ${
                          isSelected
                            ? 'text-[var(--workspace-on-sage)]/80'
                            : 'text-[var(--workspace-muted)]'
                        }`}
                      >
                        {hasCagesInUse ? `${row.sectionLabel} · ` : ''}
                        {formatSexForSpecies(row.animal.sex, speciesProfile)} ·{' '}
                        {formatWeight(row.animal.weightGrams, weightUnit)}
                        {row.latestBcs > 0 ? ` · BCS ${row.latestBcs}/${row.latestBcsScale}` : ''}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-[11px]">
                    {isSelected && (
                      <span className="px-2 py-0.5 rounded-md bg-[var(--workspace-on-sage)] text-[var(--workspace-sage)] font-semibold">
                        Selected
                      </span>
                    )}
                    {isLogged ? (
                      <span
                        className={`px-2 py-0.5 rounded-md font-semibold ${
                          isSelected
                            ? 'bg-[var(--workspace-on-sage)]/15 text-[var(--workspace-on-sage)] border border-[var(--workspace-on-sage)]/40'
                            : 'bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)]/40 text-[var(--workspace-sage)]'
                        }`}
                      >
                        {sessionSummaries.join(' · ')}
                      </span>
                    ) : (
                      <span
                        className={
                          isSelected
                            ? 'text-[var(--workspace-on-sage)]/80'
                            : 'text-[var(--workspace-muted)]'
                        }
                      >
                        Pending
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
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
        />
      )}
    </div>
  );
}
