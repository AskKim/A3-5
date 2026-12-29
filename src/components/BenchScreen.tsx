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
  formatWeight,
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
import { evaluateBatchWeightDrafts, type BatchWeightEvaluation } from '../domain/batchWeightDrafts';

type BenchViewMode = 'cards' | 'table';
interface BenchTableDraftValues {
  weightInput: string;
  bcsInput: string;
  notes: string;
}
interface BenchTableRow {
  animalId: string;
  cageLabel: string;
  name: string;
  lastWeightGrams: number;
}

const TABLE_INPUT_CLASS =
  'w-full min-h-[44px] px-2 py-1.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs font-medium';
const TABLE_INPUT_BAD_CLASS = 'border-[var(--workspace-danger)]';

function BenchTableMode({
  rows,
  drafts,
  weightUnit,
  evaluation,
  saving,
  statusMessage,
  onDraftChange,
  onSave,
}: {
  rows: readonly BenchTableRow[];
  drafts: Readonly<Record<string, BenchTableDraftValues>>;
  weightUnit: WeightUnit;
  evaluation: BatchWeightEvaluation;
  saving: boolean;
  statusMessage: string;
  onDraftChange: (animalId: string, field: keyof BenchTableDraftValues, value: string) => void;
  onSave: () => void;
}) {
  const weightInputRefs = useRef(new Map<string, HTMLInputElement>());
  const meta = getWeightInputMeta(weightUnit);
  const errorByAnimal = new Map(evaluation.rows.map((row) => [row.animalId, row]));

  const focusNextWeight = (index: number) => {
    const next = rows[index + 1];
    if (!next) return;
    weightInputRefs.current.get(next.animalId)?.focus();
  };

  return (
    <section
      aria-label="Bench batch weight table"
      className="bg-[var(--workspace-surface)] border-2 border-[var(--workspace-sage)]/70 rounded-2xl p-3 sm:p-5 space-y-3 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-base font-semibold">Batch Weight Table</h2>
          <p className="text-[11px] text-[var(--workspace-muted)]">
            Type New Wt and press Enter to move to the next animal. Blank New Wt rows are skipped.
          </p>
        </div>
        <span className="text-[11px] text-[var(--workspace-muted)] font-mono">
          Unit: {weightUnit === 'lbs_oz' || weightUnit === 'lbs_oz_hash' ? 'lb/oz' : weightUnit}
        </span>
      </div>

      <div className="overflow-x-auto max-w-full">
        <table className="w-full min-w-[620px] border-collapse text-left text-xs">
          <caption className="sr-only">
            One editable row per animal: cage, name, last weight, new weight, BCS and notes
          </caption>
          <thead>
            <tr className="border-b border-[var(--workspace-border)]">
              <th scope="col" className="px-2 py-2 font-semibold">Cage</th>
              <th scope="col" className="px-2 py-2 font-semibold">Name</th>
              <th scope="col" className="px-2 py-2 font-semibold">Last Wt</th>
              <th scope="col" className="px-2 py-2 font-semibold">New Wt</th>
              <th scope="col" className="px-2 py-2 font-semibold">BCS</th>
              <th scope="col" className="px-2 py-2 font-semibold">Notes</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => {
              const draft = drafts[row.animalId] ?? { weightInput: '', bcsInput: '', notes: '' };
              const rowResult = errorByAnimal.get(row.animalId);
              const weightError = rowResult?.weightError ?? null;
              const bcsError = rowResult?.bcsError ?? null;
              const rowInvalid = Boolean(weightError || bcsError);
              return (
                <tr
                  key={row.animalId}
                  className={`border-b border-[var(--workspace-border)] ${
                    rowInvalid ? 'bg-[var(--workspace-terracotta-tint)]' : ''
                  }`}
                >
                  <td className="px-2 py-1.5 font-mono text-[var(--workspace-muted)] whitespace-nowrap">
                    {row.cageLabel || '—'}
                  </td>
                  <td className="px-2 py-1.5 font-semibold max-w-[140px] break-words">
                    {row.name}
                  </td>
                  <td className="px-2 py-1.5 font-mono text-[var(--workspace-muted)] whitespace-nowrap">
                    {row.lastWeightGrams > 0 ? formatWeight(row.lastWeightGrams, weightUnit) : '—'}
                  </td>
                  <td className="px-2 py-1.5">
                    <input
                      ref={(el) => {
                        if (el) weightInputRefs.current.set(row.animalId, el);
                        else weightInputRefs.current.delete(row.animalId);
                      }}
                      type="text"
                      inputMode="text"
                      value={draft.weightInput}
                      aria-label={`New weight for ${row.name}`}
                      aria-invalid={weightError ? true : undefined}
                      placeholder={meta.placeholder}
                      onChange={(e) => onDraftChange(row.animalId, 'weightInput', e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          focusNextWeight(index);
                        }
                      }}
                      className={`${TABLE_INPUT_CLASS} min-w-[110px] font-mono ${
                        weightError ? TABLE_INPUT_BAD_CLASS : ''
                      }`}
                    />
                    {weightError && (
                      <div className="mt-1 text-[11px] text-[var(--workspace-danger)]">
                        {weightError}
                      </div>
                    )}
                  </td>
                  <td className="px-2 py-1.5">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={draft.bcsInput}
                      aria-label={`BCS for ${row.name}`}
                      aria-invalid={bcsError ? true : undefined}
                      placeholder="1–9"
                      onChange={(e) => onDraftChange(row.animalId, 'bcsInput', e.target.value)}
                      className={`${TABLE_INPUT_CLASS} w-20 min-w-[72px] font-mono ${
                        bcsError ? TABLE_INPUT_BAD_CLASS : ''
                      }`}
                    />
                    {bcsError && (
                      <div className="mt-1 text-[11px] text-[var(--workspace-danger)]">
                        {bcsError}
                      </div>
                    )}
                  </td>
                  <td className="px-2 py-1.5">
                    <input
                      type="text"
                      value={draft.notes}
                      aria-label={`Notes for ${row.name}`}
                      placeholder="Optional"
                      onChange={(e) => onDraftChange(row.animalId, 'notes', e.target.value)}
                      className={`${TABLE_INPUT_CLASS} min-w-[120px]`}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          disabled={saving || evaluation.changedCount === 0}
          onClick={onSave}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold disabled:opacity-40"
        >
          {saving
            ? 'Saving…'
            : `Save ${evaluation.changedCount} Weight${evaluation.changedCount === 1 ? '' : 's'}`}
        </button>
        {evaluation.invalidCount > 0 && (
          <span className="text-[11px] font-semibold text-[var(--workspace-danger)]">
            {evaluation.invalidCount} row{evaluation.invalidCount === 1 ? '' : 's'} need a fix
            before saving.
          </span>
        )}
      </div>

      <div
        role="status"
        aria-live="polite"
        className={`text-xs font-medium ${
          statusMessage ? 'text-[var(--workspace-sage)]' : 'sr-only'
        }`}
      >
        {statusMessage || 'No batch saved yet.'}
      </div>
    </section>
  );
}

const BENCH_VIEW_MODE_KEY = 'pedigree.benchViewMode.v1';

function loadBenchViewMode(): BenchViewMode {
  try {
    return localStorage.getItem(BENCH_VIEW_MODE_KEY) === 'table' ? 'table' : 'cards';
  } catch {
    // Storage blocked: keep the in-memory default.
    return 'cards';
  }
}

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
  const [viewMode, setViewMode] = useState<BenchViewMode>(loadBenchViewMode);
  const [tableDrafts, setTableDrafts] = useState<Record<string, BenchTableDraftValues>>({});
  const [tableStatus, setTableStatus] = useState<string>('');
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

  const tableRows = useMemo(
    () =>
      queue.map((row) => ({
        animalId: row.animal.id,
        cageLabel: row.hasAssignedCage ? row.cageLabel.trim() : hasCagesInUse ? 'Unassigned' : '',
        name: row.animal.name,
        lastWeightGrams: row.animal.weightGrams,
      })),
    [queue, hasCagesInUse]
  );

  const tableEvaluation = useMemo(
    () =>
      evaluateBatchWeightDrafts(
        queue.map((row) => {
          const draft = tableDrafts[row.animal.id];
          return {
            animalId: row.animal.id,
            weightInput: draft?.weightInput ?? '',
            bcsInput: draft?.bcsInput ?? '',
            notes: draft?.notes ?? '',
          };
        }),
        weightUnit
      ),
    [queue, tableDrafts, weightUnit]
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

  const changeViewMode = (mode: BenchViewMode) => {
    setViewMode(mode);
    try {
      localStorage.setItem(BENCH_VIEW_MODE_KEY, mode);
    } catch {
      // Storage blocked: the mode still changes for this visit.
    }
  };

  const handleTableDraftChange = (
    animalId: string,
    field: keyof BenchTableDraftValues,
    value: string
  ) => {
    setTableDrafts((prev) => {
      const current = prev[animalId] ?? { weightInput: '', bcsInput: '', notes: '' };
      return { ...prev, [animalId]: { ...current, [field]: value } };
    });
  };

  const handleSaveTable = async () => {
    if (tableEvaluation.savePayload.length === 0) return;
    const payload = tableEvaluation.savePayload;
    const dateIso = entryDateIso || todayDateIso();
    const locked = await submitLock.runLocked(async () => {
      const saved: Array<{ animalId: string; summary: string[] }> = [];
      let failedAnimalId = '';
      let failureReason = '';
      for (const draft of payload) {
        const result = await onCommitEntry({ ...draft, dateIso });
        if (!result.ok) {
          failedAnimalId = draft.animalId;
          failureReason = result.reason || '';
          break;
        }
        saved.push({ animalId: draft.animalId, summary: result.summary });
      }
      return { saved, failedAnimalId, failureReason };
    });
    if (locked.skipped || !locked.value) return;
    const { saved, failedAnimalId, failureReason } = locked.value;
    if (saved.length > 0) {
      const savedIds = new Set(saved.map((item) => item.animalId));
      setLoggedSessionMap((prev) => {
        const nextMap = { ...prev };
        for (const item of saved) {
          const existing = prev[item.animalId] || [];
          nextMap[item.animalId] = Array.from(new Set([...existing, ...item.summary]));
        }
        saveBenchSession({
          version: 1,
          species: speciesProfile.name,
          dateKey: todayDateIso(),
          loggedMap: nextMap,
          lastEntry: lastEntryTemplate,
        });
        return nextMap;
      });
      setTableDrafts((prev) =>
        Object.fromEntries(Object.entries(prev).filter(([id]) => !savedIds.has(id)))
      );
      setTableStatus(
        `Saved ${saved.length} weight${saved.length === 1 ? '' : 's'}.`
      );
    }
    if (failedAnimalId) {
      const failedRow = queue.find((row) => row.animal.id === failedAnimalId);
      const failedName = failedRow?.animal.name ?? 'one animal';
      actionNotice.showError(
        failureReason ||
          `Could not save ${failedName}; your table drafts are still here. Check your device storage and try again.`
      );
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

      {/* Cards / Table view toggle (WO-82) */}
      {queue.length > 0 && (
        <div className="flex items-center gap-2" role="group" aria-label="Bench view">
          <button
            type="button"
            aria-pressed={viewMode === 'cards'}
            onClick={() => changeViewMode('cards')}
            className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold border ${
              viewMode === 'cards'
                ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] border-[var(--workspace-sage)]'
                : 'border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)]'
            }`}
          >
            Cards
          </button>
          <button
            type="button"
            aria-pressed={viewMode === 'table'}
            onClick={() => changeViewMode('table')}
            className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold border ${
              viewMode === 'table'
                ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] border-[var(--workspace-sage)]'
                : 'border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)]'
            }`}
          >
            Table
          </button>
        </div>
      )}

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
        viewMode === 'table' ? (
          <BenchTableMode
            rows={tableRows}
            drafts={tableDrafts}
            weightUnit={weightUnit}
            evaluation={tableEvaluation}
            saving={submitLock.isSubmitting}
            statusMessage={tableStatus}
            onDraftChange={handleTableDraftChange}
            onSave={() => void handleSaveTable()}
          />
        ) : (
        renderBenchEntryCard([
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
        ])
        )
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
