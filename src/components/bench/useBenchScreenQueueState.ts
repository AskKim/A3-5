/**
 * PART 1 — FOR HUMANS: Queue state for the bench screen.
 * PART 2 — FOR AI / DEVELOPERS: Queue state for the bench screen.
 */
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { isAppRouteEnabled } from '@app/ModuleHider';
import { useUndoToast } from '../../hooks/useUndoToast';
import {
  loadBenchSession,
  type BenchLastEntryTemplate,
} from '../../domain/benchSession';
import {
  buildWithdrawalByAnimalMap,
  evaluateSpeciesCagesOccupancy,
} from '../../domain/alerts';
import {
  BENCH_SECTION_ALL,
  BENCH_SECTION_UNASSIGNED,
  BenchFocusMode,
  BenchStatusFilter,
  buildBenchQueue,
  extractSpeciesCageSections,
} from '../../domain/bench';
import {
  getSpeciesIdentifierLabels,
  isSameSpecies,
  resolveSpeciesHerdView,
  resolveSpeciesWeightUnit,
  todayDateIso,
  type WeightUnit,
} from '../../domain/models';
import { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import { useActionNotice } from '@utils/useActionNotice';
import { useSpeciesReset } from '../../hooks/useSpeciesReset';
import { listHerdBreeds } from '../herd/herdSelectors';
import {
  useBenchTable,
  useBenchViewMode,
} from '../bench/BenchTableMode';
import type { BenchScreenProps } from '../bench/benchScreenTypes';

export function useBenchScreenQueueState(props: BenchScreenProps) {
  const { activeData, settings, onCommitEntry } = props;
  const { speciesProfile, animals, breedings, cages, careLogs, primaryPhotoByAnimalId } = activeData;
  const qrCodesEnabled = isAppRouteEnabled('qr-codes');
  const undoToast = useUndoToast(8000);
  const activeSpeciesNameRef = useRef<string>(speciesProfile.name);
  activeSpeciesNameRef.current = speciesProfile.name;
  const cagesEnabled = isAppRouteEnabled('cages');
  const baseId = useId();
  const weightInputRef = useRef<HTMLInputElement | null>(null);
  const submitLock = useAsyncSubmitLock({ postSettleCooldownMs: 200 });
  const actionNotice = useActionNotice({ paused: submitLock.isSubmitting });

  const defaultWeightUnit = useMemo(
    () => resolveSpeciesWeightUnit(speciesProfile, settings),
    [speciesProfile, settings]
  );
  const idLabels = useMemo(
    () => getSpeciesIdentifierLabels(speciesProfile.name),
    [speciesProfile.name]
  );

  const [sectionFilter, setSectionFilter] = useState<string>(BENCH_SECTION_ALL);
  const [statusFilter, setStatusFilter] = useState<BenchStatusFilter>('housing');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const herdViewMode = resolveSpeciesHerdView(settings, speciesProfile.name);
  const [breedFilter, setBreedFilter] = useState<string>('');
  const [focusMode, setFocusMode] = useState<BenchFocusMode>('all');
  const [autoAdvance, setAutoAdvance] = useState<boolean>(true);
  const [entryDateIso, setEntryDateIso] = useState<string | null>(null);

  const [activeAnimalId, setActiveAnimalId] = useState<string | null>(null);
  const todayKey = useMemo(() => todayDateIso(), []);
  const initialBenchSession = useMemo(
    () => loadBenchSession(speciesProfile.name, todayKey),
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

  const [weightUnit, setWeightUnit] = useState<WeightUnit>(defaultWeightUnit);

  const [quickAddOpen, setQuickAddOpen] = useState<boolean>(false);
  const [viewMode, changeViewMode] = useBenchViewMode();
  const activeCardRef = useRef<HTMLElement | null>(null);
  const queueSectionRef = useRef<HTMLElement | null>(null);
  const [entryRevealNonce, setEntryRevealNonce] = useState(0);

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

  const table = useBenchTable({
    queue,
    hasCagesInUse,
    weightUnit,
    entryDateIso,
    speciesName: speciesProfile.name,
    lastEntryTemplate,
    submitLock,
    actionNotice,
    onCommitEntry,
    setLoggedSessionMap,
  });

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

  useEffect(() => {
    setWeightUnit(defaultWeightUnit);
  }, [defaultWeightUnit]);

  const core = {
    speciesProfile, animals, breedings, cages, careLogs, primaryPhotoByAnimalId,
    qrCodesEnabled, undoToast, activeSpeciesNameRef, cagesEnabled, baseId,
    weightInputRef, submitLock, actionNotice, defaultWeightUnit, weightUnit, setWeightUnit,
    idLabels, sectionFilter, setSectionFilter, statusFilter, setStatusFilter, searchQuery, setSearchQuery,
    herdViewMode, breedFilter, setBreedFilter, focusMode, setFocusMode, autoAdvance, setAutoAdvance,
    entryDateIso, setEntryDateIso, activeAnimalId, setActiveAnimalId, todayKey, initialBenchSession,
    loggedSessionMap, setLoggedSessionMap, pendingPriorDaySession, setPendingPriorDaySession,
    lastEntryTemplate, setLastEntryTemplate, confirmClearSession, setConfirmClearSession,
    cancelClearSessionRef, repeatAnnouncement, setRepeatAnnouncement,
    quickAddOpen, setQuickAddOpen, viewMode, changeViewMode, activeCardRef, queueSectionRef,
    entryRevealNonce, setEntryRevealNonce,
    sections, sortedCages, cagesOccupancy, todayIso, withdrawalByAnimalId, scopeRows, queue, benchBreeds,
    unassignedCount, hasCagesInUse, table, currentIndex, activeRow, activeAnimal,
  };
  return core;
}
export type BenchScreenQueueState = ReturnType<typeof useBenchScreenQueueState>;
