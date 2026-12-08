/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The at-a-glance home for one species: active pregnancies, today chores, and what needs attention.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Species-Isolated Workspace Management Dashboard (`Dashboard`).
 *
 * Displays active gestations/litters, prioritized Master Task List chores,
 * cage/pen occupancy, show rosters, and a dedicated Species Settings section at
 * the bottom of the hub strictly scoped to `activeData.speciesProfile.name`.
 */

import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ArrowUpToLine,
  Award,
  BookOpen,
  CalendarPlus,
  Camera,
  Check,
  CheckSquare,
  DollarSign,
  Dna,
  Edit3,
  FileText,
  GanttChart,
  Gavel,
  GripVertical,
  HeartPulse,
  LayoutGrid,
  Link2,
  List,
  ListChecks,
  Loader2,
  Maximize2,
  Package,
  Printer,
  QrCode,
  RefreshCw,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Square,
  StickyNote,
  UserPlus,
  X,
} from 'lucide-react';
import React, { ComponentProps, Suspense, useCallback, useEffect, useId, useMemo, useState } from 'react';
import { isAppRouteEnabled } from '@app/ModuleHider';
import { randomHexToken } from '@engine/primitives/randomToken';
import { lazyNamedRoute, RouteErrorBoundary, RouteLoadingFallback } from '../utils/lazyRoute';
import { useSpeciesReset } from '../utils/useSpeciesReset';
import { useAccessibleDialog } from '../utils/useAccessibleDialog';
import { DialogShell } from './DialogShell';
import { useAsyncKeyedLock, useAsyncSubmitLock } from '../utils/useAsyncSubmitLock';
import {
  AnimalWithdrawalEvaluation,
  buildWithdrawalByAnimalMap,
  CageAssignmentCapacityWarning,
  evaluateCageAssignmentCapacityWarning,
  evaluateShowWithdrawalConflicts,
  evaluateSpeciesCagesOccupancy,
  evaluateSpeciesNeedsAttentionAlert,
  isCageOccupyingAnimal,
  normalizeCageLabelKey,
  ShowWithdrawalConflictEvaluation,
} from '../domain/alerts';
import {
  BatchPrintOptions,
  buildBatchPrintFileName,
  buildDefaultBatchPrintOptions,
  generateBatchPrintHtml,
} from '../domain/batchPrint';
import { formatSystemTaskTitle } from '../domain/calendarExport';
import { evaluateCrmFollowUpReminders } from '../domain/clientCrm';
import { buildFacilityBoardModel } from '../domain/facilityBoard';
import {
  evaluateFeedInventorySummary,
  isFeedBatchLowStock,
} from '../domain/feedInventory';
import {
  Animal,
  WorkspaceSnapshot,
  WorkspaceSettings,
  WorkspaceTask,
  BreedingRecord,
  CageLocation,
  formatBreedingStatusForSpecies,
  formatReadableDate,
  HOUSING_UNIT_TYPES,
  HousingUnitType,
  normalizeFeedPurgeWindowDays,
  normalizeSpeciesHubBlockOrder,
  SHOW_AWARD_OPTIONS,
  SHOW_SANCTIONS,
  ShowAnimalResult,
  ShowAwardCode,
  ShowELegAttachment,
  ShowEvent,
  SpeciesHubBlockId,
  SpeciesProfile,
  TASK_CATEGORIES,
  TASK_PRIORITIES,
  TaskCategory,
  TaskPriority,
  todayDateIso,
} from '../domain/models';
import {
  MAX_SHOW_ELEG_ATTACHMENTS_PER_RESULT,
  mergeEnteredAnimalIdsWithResults,
  normalizeShowResults,
} from '../domain/showResults';
import {
  buildShowDocumentFileName,
  buildShowEntryMailtoUrl,
  buildShowEntryPlainTextSummary,
  generateShowEntryFormHtml,
  generateShowRemarkCardsHtml,
  RemarkCardLayoutMode,
  ShowEntryDivision,
} from '../domain/showDocuments';
import { getImageOptimizerPort } from '../app/ports/imageOptimizer';
import { countSpeciesNonTestingRecords } from '../domain/sampleData';
import {
  BinderOptions,
  buildBinderFileName,
  buildDefaultBinderOptions,
  generateSpeciesBinderHtml,
  generateThermalCageCardHtml,
  SpeciesBackupReason,
} from '../domain/syncAndExports';
import {
  evaluateStalePostBirthTasksForBreeding,
  isBirthCheckTask,
  isPalpationTask,
  resolveEffectiveSpeciesProfileForBreeding,
} from '../domain/taskMaster';
import {
  bindSpeciesDashboardActions,
  type SpeciesDashboardStore,
} from './speciesDashboardStoreProps';
import type { ActiveSpeciesData, WorkspaceRoute } from '../hooks/workspaceStore/storeFacades';
import { P2pReconciliationSummary } from '../domain/p2pSyncProtocol';
import { SyncConflictEntry, SyncOperation } from '../domain/syncOutbox';
import { BackupSyncStatus } from '../app/ports/localSyncChannels';
import {
  normalizeCalendarImportSettings,
} from '../domain/calendarImportSettings';
import type { ImportExportHubSection } from './ImportExportHubScreen';
import { SpeciesAttentionAlerts } from './speciesDashboard/SpeciesAttentionAlerts';
import { SpeciesPulseStrip } from './speciesDashboard/SpeciesPulseStrip';
import { NewTaskForm } from './speciesDashboard/NewTaskForm';
import { TaskRowActions, TaskRowHeader } from './speciesDashboard/TaskRowChrome';
import { SpeciesBreedingsBlock } from './speciesDashboard/SpeciesBreedingsBlock';
import { SpeciesCagesHeader } from './speciesDashboard/SpeciesCagesHeader';
import { CageOccupantChips } from './speciesDashboard/CageOccupantChips';
import { CagesNewCageForm } from './speciesDashboard/CagesNewCageForm';
import { SpeciesShowsHeader } from './speciesDashboard/SpeciesShowsHeader';
import { SpeciesCagesList } from './speciesDashboard/SpeciesCagesList';
import { SpeciesFeedBlock } from './speciesDashboard/SpeciesFeedBlock';
import { SpeciesShowsList } from './speciesDashboard/SpeciesShowsList';
import { BirthCheckoffTray, TaskQuickCheckoff } from './speciesDashboard/TaskCheckoffTray';
import { SpeciesHubBlockMap, type SpeciesHubBlockDeps } from './SpeciesHubBlocks';
import {
  SpeciesDashboardOverlays,
  SpeciesDashboardSettingsSection,
  type SpeciesDashboardOverlayDeps,
} from './speciesDashboard/SpeciesDashboardOverlays';

const SchedulerGantt = lazyNamedRoute<
  ComponentProps<typeof import('./SchedulerGantt')['SchedulerGantt']>
>(() => import('./SchedulerGantt'), 'SchedulerGantt', 'Scheduler Gantt');

/** Reorderable hub blocks that belong to a module; `tasks` and `cages` are core shell blocks. */
const HUB_BLOCK_MODULE_IDS: Partial<Record<SpeciesHubBlockId, string>> = {
  breedings: 'breeding',
  feed: 'feed',
  shows: 'judge',
};

const EMPTY_WITHDRAWAL_MAP = new Map<string, AnimalWithdrawalEvaluation>();
export const EMPTY_SYNC_CONFLICTS: SyncConflictEntry[] = [];
export const NO_CONFLICT_REVIEW = async () => {};

export interface SpeciesDashboardScreenProps {
  /** The workspace store, narrowed to the keys this screen may reach. */
  store: SpeciesDashboardStore;
  snapshot: WorkspaceSnapshot;
  activeData: ActiveSpeciesData;
  isPinned: boolean;
  onNavigate: (route: WorkspaceRoute) => void;
  onOpenAnimal: (animalId: string) => void;
  onOpenSettings: () => void;
  onOpenImportExportHub?: (section?: ImportExportHubSection) => void;
  onOpenHealthReference?: (section?: 'all' | 'wikis' | 'pdfs') => void;
}

export function SpeciesDashboardScreen({
  store,
  snapshot,
  activeData,
  isPinned,
  onNavigate,
  onOpenAnimal,
  onOpenSettings,
  onOpenImportExportHub,
  onOpenHealthReference,
}: SpeciesDashboardScreenProps) {
  const {
    onMigrateAnimalsSpecies,
    onMoveHubBlock,
    onReorderHubBlocks,
    onExportTaskToCalendar,
    onHideSummaryGrid,
    onLocateConflicts,
  } = bindSpeciesDashboardActions(store, snapshot);
  const settings = snapshot.settings;
  // The calendar codes the species modal edits live in this block, so the dashboard reads them the
  // same way Settings does.
  const calendarImportSettings = normalizeCalendarImportSettings(settings.calendarImport);
  const existingSpeciesNames = snapshot.speciesProfiles.map((sp) => sp.name);
  const { deviceId, syncOperations, highlightedTaskId, highlightedCageId, backupSyncStatus } = store;
  // No conflict review reaches the hub: the shell supplies no conflicts and no review handlers.
  const syncConflicts = EMPTY_SYNC_CONFLICTS;
  const onResolveSyncConflict = NO_CONFLICT_REVIEW;
  const onDismissSyncConflict = NO_CONFLICT_REVIEW;
  const {
    speciesProfile,
    animals,
    breedings,
    tasks,
    cages,
    careLogs,
    shows,
    feedBatches,
    feedAllocations,
    herdById,
    conflictedAnimalCount,
    activeConflictAnimalCount,
    testingRecordCount,
    totalRecordCount,
  } = activeData;
  const today = todayDateIso();
  const baseId = useId();
  const showSummaryGrid = settings.showHomeSummaryGrid !== false;
  const feedSummary = useMemo(
    () =>
      evaluateFeedInventorySummary({
        batches: feedBatches,
        allocations: feedAllocations,
        speciesName: speciesProfile.name,
        purgeWindowDays: normalizeFeedPurgeWindowDays(settings.feedTagPurgeWindowDays),
        todayIso: today,
      }),
    [feedBatches, feedAllocations, speciesProfile.name, settings.feedTagPurgeWindowDays, today]
  );
  const crmSummary = useMemo(
    () =>
      evaluateCrmFollowUpReminders({
        clients: activeData.clientContacts,
        waitlistEntries: activeData.waitlistEntries,
        reservations: activeData.animalReservations,
        currencyCode: settings.currencyCode,
        todayIso: today,
      }),
    [
      activeData.clientContacts,
      activeData.waitlistEntries,
      activeData.animalReservations,
      settings.currencyCode,
      today,
    ]
  );

  const [taskFilter, setTaskFilter] = useState<'open' | 'completed'>('open');
  const [taskViewMode, setTaskViewMode] = useState<'list' | 'gantt'>('list');
  const [showNewTaskForm, setShowNewTaskForm] = useState(false);

  useEffect(() => {
    if (!highlightedTaskId) return;
    const target = tasks.find((t) => t.id === highlightedTaskId);
    if (!target) return;
    const neededFilter = target.completed ? 'completed' : 'open';
    if (taskFilter !== neededFilter) {
      setTaskFilter(neededFilter);
      return;
    }
    const el = document.getElementById(`pedigree-task-${target.id}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [highlightedTaskId, tasks, taskFilter]);
  const [showNewCageForm, setShowNewCageForm] = useState(false);
  const [showEditorOpen, setShowEditorOpen] = useState(false);
  const [editingShowId, setEditingShowId] = useState<string | null>(null);

  // Species Settings section modals / 2-step confirmations
  const [showSpeciesConfigModal, setShowSpeciesConfigModal] = useState(false);
  const [showBulkMigrateModal, setShowBulkMigrateModal] = useState(false);
  const [showBinderPreview, setShowBinderPreview] = useState(false);
  const [binderOptions, setBinderOptions] = useState<BinderOptions>(() =>
    buildDefaultBinderOptions(settings)
  );
  const [hydratedBinderSnapshot, setHydratedBinderSnapshot] =
    useState<WorkspaceSnapshot | null>(null);
  const [hubDeleteConfirm, setHubDeleteConfirm] = useState<
    'testing' | 'non-testing' | 'all' | 'remove-species' | null
  >(null);

  const openBinderPreview = () => {
    setBinderOptions(buildDefaultBinderOptions(settings));
    setShowBinderPreview(true);
  };
  // The printable binder is a modal, not a route, so the opener is its gate: `undefined` removes the
  // header button, both hub cards and the preview modal together, with no per-launcher check.
  const openBinder = isAppRouteEnabled('binder') ? openBinderPreview : undefined;

  useEffect(() => {
    if (!showBinderPreview || !binderOptions.includePhotos) {
      setHydratedBinderSnapshot(null);
      return;
    }
    let cancelled = false;
    void store.hydrateSnapshotForExport(snapshot, speciesProfile.name).then((hydrated) => {
      if (!cancelled) {
        setHydratedBinderSnapshot(hydrated);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [showBinderPreview, binderOptions.includePhotos, snapshot, speciesProfile.name, store.hydrateSnapshotForExport]);

  const binderPreviewHtml = useMemo(() => {
    if (!showBinderPreview) return '';
    const effectiveSnapshot = binderOptions.includePhotos
      ? hydratedBinderSnapshot ?? snapshot
      : snapshot;
    return generateSpeciesBinderHtml(effectiveSnapshot, speciesProfile.name, binderOptions);
  }, [showBinderPreview, snapshot, hydratedBinderSnapshot, speciesProfile.name, binderOptions]);

  const binderFileName = useMemo(
    () => buildBinderFileName(settings.workspaceName, speciesProfile.name),
    [settings.workspaceName, speciesProfile.name]
  );

  const nonTestingCount = countSpeciesNonTestingRecords(snapshot, speciesProfile.name);
  const canRemoveEmptySpecies = totalRecordCount === 0 && existingSpeciesNames.length > 1;
  const [draggedBlockId, setDraggedBlockId] = useState<SpeciesHubBlockId | null>(null);
  const [dragOverBlockId, setDragOverBlockId] = useState<SpeciesHubBlockId | null>(null);

  const spKey = speciesProfile.name.trim().toLowerCase();
  const orderedBlockIds = normalizeSpeciesHubBlockOrder(
    settings.speciesHubBlockOrder?.[spKey]
  ).filter((blockId) => {
    const moduleId = HUB_BLOCK_MODULE_IDS[blockId];
    return moduleId === undefined || isAppRouteEnabled(moduleId);
  });

  const handleDropOnBlock = (targetId: SpeciesHubBlockId) => {
    if (!draggedBlockId || draggedBlockId === targetId) {
      setDraggedBlockId(null);
      setDragOverBlockId(null);
      return;
    }
    const fromIdx = orderedBlockIds.indexOf(draggedBlockId);
    const toIdx = orderedBlockIds.indexOf(targetId);
    if (fromIdx !== -1 && toIdx !== -1) {
      const nextIds = [...orderedBlockIds];
      const [moved] = nextIds.splice(fromIdx, 1);
      nextIds.splice(toIdx, 0, moved);
      onReorderHubBlocks(nextIds);
    }
    setDraggedBlockId(null);
    setDragOverBlockId(null);
  };

  // Task form state
  const [taskTitle, setTaskTitle] = useState('');
  const [taskCategory, setTaskCategory] = useState<TaskCategory>('Care');
  const [taskPriority, setTaskPriority] = useState<TaskPriority>('Normal');
  const [taskDueIso, setTaskDueIso] = useState(today);
  const [taskAnimalId, setTaskAnimalId] = useState('');

  // Cage form, visual Facility Pen Board & quick-assignment state
  const [cageViewMode, setCageViewMode] = useState<'board' | 'list'>('board');
  const [showFullFacilityBoard, setShowFullFacilityBoard] = useState(false);
  const [showCageAdvancedFields, setShowCageAdvancedFields] = useState(false);
  const [cageLabel, setCageLabel] = useState('');
  const [cageSection, setCageSection] = useState('Main Row');
  const [cageCapacity, setCageCapacity] = useState('1');
  const [cageUnitType, setCageUnitType] = useState<HousingUnitType | ''>('');
  const [cageFeedLotName, setCageFeedLotName] = useState('');
  const [cageFeedStockRemaining, setCageFeedStockRemaining] = useState('');
  const [cageFeedStockUnit, setCageFeedStockUnit] = useState('lbs');
  const [cageFeedLowThreshold, setCageFeedLowThreshold] = useState('');
  const [cageDailyRationNote, setCageDailyRationNote] = useState('');
  const [cageMaintLabel, setCageMaintLabel] = useState('');
  const [cageMaintIntervalDays, setCageMaintIntervalDays] = useState('');
  const [editingCageId, setEditingCageId] = useState<string | null>(null);
  const [editingCageLabel, setEditingCageLabel] = useState('');
  const [editingCageSection, setEditingCageSection] = useState('');
  const [editingCageCapacity, setEditingCageCapacity] = useState('1');
  const [pendingCageAssignConfirm, setPendingCageAssignConfirm] = useState<{
    cageId: string;
    cageLabel: string;
    animalId: string;
    animalName: string;
    warning: CageAssignmentCapacityWarning;
  } | null>(null);

  // Cage Card Print Preview state (single pen or batch row/facility), with or without QR
  const [cageCardPrintState, setCageCardPrintState] = useState<{
    animals: Animal[];
    titleContext: string;
    withQr: boolean;
  } | null>(null);
  const [includeSingleCardQr, setIncludeSingleCardQr] = useState(true);
  const [cageBatchPrintOptions, setCageBatchPrintOptions] = useState<BatchPrintOptions>(() => ({
    ...buildDefaultBatchPrintOptions(settings),
    layout: 'qr_cards',
    includeQrCodes: true,
  }));

  const appBaseUrl = useMemo(() => {
    if (typeof window === 'undefined' || !window.location) return '';
    return `${window.location.origin}${window.location.pathname}`;
  }, []);

  // Show & Results modal state
  const [showName, setShowName] = useState('');
  const [showLocation, setShowLocation] = useState('');
  const [showSanction, setShowSanction] = useState(SHOW_SANCTIONS[0]);
  const [showDateIso, setShowDateIso] = useState('');
  const [showDeadlineIso, setShowDeadlineIso] = useState('');
  const [showNotes, setShowNotes] = useState('');
  const [showAnimalIds, setShowAnimalIds] = useState<string[]>([]);
  const [showResultsByAnimalId, setShowResultsByAnimalId] = useState<
    Record<string, ShowAnimalResult>
  >({});
  const [showIncludeArchivedEntries, setShowIncludeArchivedEntries] = useState(false);
  const [showPhotoBusyAnimalId, setShowPhotoBusyAnimalId] = useState<string | null>(null);
  const [showPhotoError, setShowPhotoError] = useState<string | null>(null);
  const [eLegLightbox, setELegLightbox] = useState<{
    imageUrl: string;
    title: string;
    subtitle?: string;
  } | null>(null);
  const [pendingShowWithdrawalWarning, setPendingShowWithdrawalWarning] =
    useState<ShowWithdrawalConflictEvaluation | null>(null);
  const [showDocPreview, setShowDocPreview] = useState<{
    show: ShowEvent;
    kind: 'entry_form' | 'remark_cards';
    division: ShowEntryDivision;
    exhibitorName: string;
    exhibitorAddress: string;
    exhibitorPhone: string;
    exhibitorEmail: string;
    exhibitorArbaNumber: string;
    secretaryEmail: string;
    entryFeePerAnimal: string;
    remarkLayout: RemarkCardLayoutMode;
    includeFurWool: boolean;
  } | null>(null);

  const closeShowEditor = useCallback(() => {
    setPendingShowWithdrawalWarning(null);
    setShowPhotoError(null);
    setShowEditorOpen(false);
  }, []);

  const showEditorDialogRef = useAccessibleDialog({
    isOpen: showEditorOpen,
    onClose: closeShowEditor,
    closeOnEscape: !eLegLightbox,
  });

  const closeELegLightbox = useCallback(() => setELegLightbox(null), []);
  const eLegLightboxRef = useAccessibleDialog({
    isOpen: Boolean(eLegLightbox),
    onClose: closeELegLightbox,
  });

  const openNewShowEditor = () => {
    setEditingShowId(null);
    setShowName('');
    setShowLocation('');
    setShowSanction(SHOW_SANCTIONS[0]);
    setShowDateIso(today);
    setShowDeadlineIso('');
    setShowNotes('');
    setShowAnimalIds([]);
    setShowResultsByAnimalId({});
    setShowIncludeArchivedEntries(false);
    setShowPhotoError(null);
    setPendingShowWithdrawalWarning(null);
    setShowEditorOpen(true);
  };

  const openEditShowEditor = (show: ShowEvent) => {
    setEditingShowId(show.id);
    setShowName(show.name);
    setShowLocation(show.location || '');
    setShowSanction(show.sanctioningBody || SHOW_SANCTIONS[0]);
    setShowDateIso(show.eventDateIso || today);
    setShowDeadlineIso(show.entryDeadlineIso || '');
    setShowNotes(show.notes || '');
    const normalizedResults = normalizeShowResults(show.results ?? [], { dropEmpty: false });
    const resultMap: Record<string, ShowAnimalResult> = {};
    for (const r of normalizedResults) {
      resultMap[r.animalId] = r;
    }
    const mergedIds = mergeEnteredAnimalIdsWithResults(
      show.enteredAnimalIds ?? [],
      normalizedResults
    );
    const hasArchived = mergedIds.some((id) => {
      const a = herdById.get(id);
      return a ? !activeData.activeAnimals.some((act) => act.id === a.id) : false;
    });
    setShowAnimalIds(mergedIds);
    setShowResultsByAnimalId(resultMap);
    setShowIncludeArchivedEntries(hasArchived);
    setShowPhotoError(null);
    setPendingShowWithdrawalWarning(null);
    setShowEditorOpen(true);
  };

  const showDateWithdrawalByAnimalId = useMemo<Map<string, AnimalWithdrawalEvaluation>>(
    () =>
      showEditorOpen && showDateIso
        ? buildWithdrawalByAnimalMap(careLogs, { todayIso: showDateIso })
        : EMPTY_WITHDRAWAL_MAP,
    [showEditorOpen, showDateIso, careLogs]
  );

  const taskSubmitLock = useAsyncSubmitLock({ postSettleCooldownMs: 250 });
  const cageSubmitLock = useAsyncSubmitLock({ postSettleCooldownMs: 250 });
  const showSubmitLock = useAsyncSubmitLock({ postSettleCooldownMs: 250 });
  const taskToggleLock = useAsyncKeyedLock();
  const breedingRecalcLock = useAsyncKeyedLock();
  const cageAssignLock = useAsyncKeyedLock();

  // Inline quick breeding checkoff state for Birth Check tasks
  const [activeBirthCheckoffTaskId, setActiveBirthCheckoffTaskId] = useState<string | null>(null);
  const [quickBirthDateIso, setQuickBirthDateIso] = useState(today);
  const [quickLiveCount, setQuickLiveCount] = useState('0');
  const [quickStillbornCount, setQuickStillbornCount] = useState('0');
  const [quickShiftPostBirth, setQuickShiftPostBirth] = useState(true);

  useSpeciesReset(speciesProfile.name, () => {
    setActiveBirthCheckoffTaskId(null);
    setShowFullFacilityBoard(false);
    setCageCardPrintState(null);
    setShowDocPreview(null);
  });

  useEffect(() => {
    if (!highlightedCageId) return;
    setCageViewMode('board');
  }, [highlightedCageId]);

  const activeHerdCount = activeData.activeAnimals.length;
  const activeGestations = useMemo(
    () =>
      breedings.filter((b) =>
        ['Planned', 'Bred', 'Palpated Positive', 'Born'].includes(b.status)
      ),
    [breedings]
  );
  const breedingById = useMemo(
    () => new Map<string, BreedingRecord>(breedings.map((b) => [b.id, b])),
    [breedings]
  );
  const stalePostBirthByBreedingId = useMemo(() => {
    const counts = new Map<string, number>();
    for (const b of activeGestations) {
      if (!b.actualBirthDateIso || b.status === 'Missed') continue;
      const dam = herdById.get(b.damId);
      const sire = herdById.get(b.sireId);
      const effectiveSp = resolveEffectiveSpeciesProfileForBreeding(
        speciesProfile,
        dam,
        sire
      ).profile;
      const { staleEntries } = evaluateStalePostBirthTasksForBreeding(tasks, b, effectiveSp);
      if (staleEntries.length > 0) {
        counts.set(b.id, staleEntries.length);
      }
    }
    return counts;
  }, [activeGestations, herdById, speciesProfile, tasks]);

  const openTasksCount = tasks.filter((t) => !t.completed).length;
  const upcomingShows = shows.filter((s) => !s.eventDateIso || s.eventDateIso >= today);
  const attentionAlert = evaluateSpeciesNeedsAttentionAlert(animals, speciesProfile.name);
  const cagesOccupancySummary = useMemo(
    () => evaluateSpeciesCagesOccupancy(cages, animals, speciesProfile.name),
    [cages, animals, speciesProfile.name]
  );
  const facilityBoardModel = useMemo(
    () =>
      buildFacilityBoardModel({
        cages,
        animals,
        tasks,
        speciesName: speciesProfile.name,
        todayIso: today,
      }),
    [cages, animals, tasks, speciesProfile.name, today]
  );
  const assignableAnimals = useMemo(
    () => animals.filter((a) => isCageOccupyingAnimal(a)),
    [animals]
  );

  const handlePrintCageCardsForAnimals = (
    targetAnimals: Animal[],
    titleContext: string,
    options: { qr?: boolean } = {}
  ) => {
    if (targetAnimals.length === 0) return;
    // A plain card is a `cage-cards` print; only the QR variant needs the QR module. The caller's
    // request wins over the default, but a hidden QR module always prints without codes.
    const withQr = (options.qr ?? true) && isAppRouteEnabled('qr-codes');
    setIncludeSingleCardQr(withQr);
    setCageBatchPrintOptions({
      ...buildDefaultBatchPrintOptions(settings),
      // The QR sheet is its own layout, so the picker never has to fall back to a cage-cards layout
      // that `cage-cards` would hide.
      layout: withQr ? 'qr_cards' : 'cage_cards',
      includeQrCodes: withQr,
    });
    setCageCardPrintState({ animals: targetAnimals, titleContext, withQr });
  };

  const photoDataUrlByAnimalId = useMemo(() => {
    const map: Record<string, string> = {};
    for (const photo of snapshot.animalPhotos) {
      const url = photo.thumbnailDataUrl || photo.dataUrl || '';
      if (!url) continue;
      if (photo.isPrimary || !map[photo.animalId]) {
        map[photo.animalId] = url;
      }
    }
    return map;
  }, [snapshot.animalPhotos]);

  const cageCardPreviewDoc = useMemo(() => {
    if (!cageCardPrintState || cageCardPrintState.animals.length === 0) return null;
    if (cageCardPrintState.animals.length === 1) {
      const single = cageCardPrintState.animals[0];
      const safeName = (single.tattoo || single.name || 'animal')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-');
      return {
        mode: 'single' as const,
        withQr: cageCardPrintState.withQr,
        title: `${cageCardPrintState.withQr ? 'QR Cage Card' : 'Cage Card'} — ${single.name}`,
        filename: `${safeName}-${cageCardPrintState.withQr ? 'qr-' : ''}cage-card.html`,
        html: generateThermalCageCardHtml(
          single,
          animals,
          snapshot.speciesProfiles,
          settings,
          {
            includeQrCode: includeSingleCardQr,
            appBaseUrl,
          }
        ),
      };
    }
    return {
      mode: 'batch' as const,
      withQr: cageCardPrintState.withQr,
      title: `${cageCardPrintState.withQr ? 'QR Cage Cards' : 'Cage Cards'} — ${cageCardPrintState.titleContext} (${cageCardPrintState.animals.length})`,
      filename: buildBatchPrintFileName(
        settings.workspaceName,
        speciesProfile.name,
        cageBatchPrintOptions.layout,
        cageCardPrintState.animals.length
      ),
      html: generateBatchPrintHtml({
        subjects: cageCardPrintState.animals,
        allAnimals: animals,
        speciesProfiles: snapshot.speciesProfiles,
        settings,
        speciesName: speciesProfile.name,
        options: cageBatchPrintOptions,
        photoDataUrlByAnimalId,
        appBaseUrl,
      }),
    };
  }, [
    cageCardPrintState,
    calendarImportSettings,
    speciesProfile,
    settings,
    includeSingleCardQr,
    appBaseUrl,
    cageBatchPrintOptions,
    animals,
    snapshot.speciesProfiles,
    photoDataUrlByAnimalId,
  ]);

  const openShowDocumentPreview = (
    show: ShowEvent,
    kind: 'entry_form' | 'remark_cards'
  ) => {
    setShowDocPreview({
      show,
      kind,
      division: 'Open',
      exhibitorName: settings.breederName || '',
      exhibitorAddress: '',
      exhibitorPhone: '',
      exhibitorEmail: '',
      exhibitorArbaNumber: '',
      secretaryEmail: '',
      entryFeePerAnimal: '',
      remarkLayout: '4up',
      includeFurWool: false,
    });
  };

  const renderedShowDocument = useMemo(() => {
    if (!showDocPreview) return null;
    const entryOpts = {
      division: showDocPreview.division,
      exhibitorName: showDocPreview.exhibitorName,
      exhibitorWorkspace: settings.workspaceName,
      exhibitorAddress: showDocPreview.exhibitorAddress,
      exhibitorPhone: showDocPreview.exhibitorPhone,
      exhibitorEmail: showDocPreview.exhibitorEmail,
      exhibitorArbaNumber: showDocPreview.exhibitorArbaNumber,
      secretaryEmail: showDocPreview.secretaryEmail,
      entryFeePerAnimal: showDocPreview.entryFeePerAnimal,
      defaultEnterFurWool: showDocPreview.includeFurWool,
    };
    if (showDocPreview.kind === 'entry_form') {
      return {
        title: `Show Entry Form — ${showDocPreview.show.name}`,
        filename: buildShowDocumentFileName(showDocPreview.show, 'entry-form'),
        html: generateShowEntryFormHtml(
          showDocPreview.show,
          animals,
          speciesProfile,
          settings,
          entryOpts
        ),
        mailtoUrl: buildShowEntryMailtoUrl(
          showDocPreview.show,
          animals,
          speciesProfile,
          settings,
          entryOpts
        ),
        plainTextSummary: buildShowEntryPlainTextSummary(
          showDocPreview.show,
          animals,
          speciesProfile,
          settings,
          entryOpts
        ),
      };
    }
    return {
      title: `Show Remark Cards — ${showDocPreview.show.name}`,
      filename: buildShowDocumentFileName(showDocPreview.show, 'remark-cards'),
      html: generateShowRemarkCardsHtml(
        showDocPreview.show,
        animals,
        speciesProfile,
        settings,
        {
          layoutMode: showDocPreview.remarkLayout,
          division: showDocPreview.division,
          exhibitorName: showDocPreview.exhibitorName || settings.breederName || settings.workspaceName,
          includeExistingJudgeNotes: true,
        }
      ),
      mailtoUrl: undefined,
      plainTextSummary: buildShowEntryPlainTextSummary(
        showDocPreview.show,
        animals,
        speciesProfile,
        settings,
        entryOpts
      ),
    };
  }, [showDocPreview, animals, speciesProfile, settings]);

  const visibleTasks = tasks.filter((t) => (taskFilter === 'open' ? !t.completed : t.completed));

  const submitTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    await taskSubmitLock.runLocked(async () => {
      const linked = taskAnimalId ? herdById.get(taskAnimalId) : undefined;
      const saved = await store.saveTask({
        species: speciesProfile.name,
        title: taskTitle.trim(),
        category: taskCategory,
        priority: taskPriority,
        dueDateIso: taskDueIso,
        linkedAnimalId: linked?.id || '',
        linkedAnimalName: linked?.name || '',
        linkedBreedingId: '',
        completed: false,
      });
      if (saved !== false) {
        setTaskTitle('');
        setShowNewTaskForm(false);
      }
    });
  };

  const submitCage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cageLabel.trim()) return;
    await cageSubmitLock.runLocked(async () => {
      const parsedStock = Number(cageFeedStockRemaining.trim());
      const parsedLow = Number(cageFeedLowThreshold.trim());
      const parsedInterval = Number(cageMaintIntervalDays.trim());
      const saved = await store.saveCage({
        species: speciesProfile.name,
        label: cageLabel.trim(),
        section: cageSection.trim(),
        capacity: Math.max(1, Math.round(Number(cageCapacity) || 1)),
        notes: '',
        unitType: cageUnitType || undefined,
        feedLotName: cageFeedLotName.trim() || undefined,
        feedStockRemaining:
          cageFeedStockRemaining.trim() && Number.isFinite(parsedStock) && parsedStock > 0
            ? Math.round(parsedStock * 100) / 100
            : undefined,
        feedStockUnit: cageFeedLotName.trim() ? cageFeedStockUnit.trim() || 'lbs' : undefined,
        feedLowThreshold:
          cageFeedLowThreshold.trim() && Number.isFinite(parsedLow) && parsedLow > 0
            ? Math.round(parsedLow * 100) / 100
            : undefined,
        dailyRationNote: cageDailyRationNote.trim() || undefined,
        maintenanceTaskLabel: cageMaintLabel.trim() || undefined,
        maintenanceIntervalDays:
          cageMaintIntervalDays.trim() && Number.isFinite(parsedInterval) && parsedInterval > 0
            ? Math.min(365, Math.round(parsedInterval))
            : undefined,
      });
      if (saved !== false) {
        setCageLabel('');
        setCageUnitType('');
        setCageFeedLotName('');
        setCageFeedStockRemaining('');
        setCageFeedLowThreshold('');
        setCageDailyRationNote('');
        setCageMaintLabel('');
        setCageMaintIntervalDays('');
        setShowCageAdvancedFields(false);
        setShowNewCageForm(false);
      }
    });
  };

  const handleSaveEditedCage = async (cage: CageLocation) => {
    const cleanLabel = editingCageLabel.trim();
    if (!cleanLabel) return;
    await cageAssignLock.runKeyLocked(`edit:${cage.id}`, async () => {
      const saved = await store.saveCage({
        id: cage.id,
        species: cage.species,
        label: cleanLabel,
        section: editingCageSection.trim(),
        capacity: Math.max(1, Math.round(Number(editingCageCapacity) || 1)),
        notes: cage.notes || '',
        unitType: cage.unitType,
        feedLotName: cage.feedLotName,
        feedStockRemaining: cage.feedStockRemaining,
        feedStockUnit: cage.feedStockUnit,
        dailyRationNote: cage.dailyRationNote,
        feedLowThreshold: cage.feedLowThreshold,
        maintenanceIntervalDays: cage.maintenanceIntervalDays,
        maintenanceTaskLabel: cage.maintenanceTaskLabel,
        lastMaintenanceDateIso: cage.lastMaintenanceDateIso,
      });
      if (saved !== false) {
        setEditingCageId(null);
        if (pendingCageAssignConfirm?.cageId === cage.id) {
          setPendingCageAssignConfirm(null);
        }
      }
    });
  };

  const handleQuickAssignSelect = async (cage: CageLocation, animalId: string) => {
    if (!animalId) return;
    const animal = assignableAnimals.find((a) => a.id === animalId);
    if (!animal) return;
    const warning = evaluateCageAssignmentCapacityWarning({
      targetCageLabel: cage.label,
      cages,
      animals,
      speciesName: speciesProfile.name,
      animalId: animal.id,
      animalName: animal.name,
      wasAlreadyOccupyingTargetCage: false,
      willOccupyAfterSave: true,
    });
    if (warning?.wouldExceed) {
      setPendingCageAssignConfirm({
        cageId: cage.id,
        cageLabel: cage.label,
        animalId: animal.id,
        animalName: animal.name,
        warning,
      });
      return;
    }
    setPendingCageAssignConfirm(null);
    await cageAssignLock.runKeyLocked(cage.id, async () => {
      await store.assignAnimalToCage(animal.id, cage.label);
    });
  };

  const handleConfirmOverCapacityAssign = async () => {
    if (!pendingCageAssignConfirm) return;
    const { cageId, cageLabel: targetLabel, animalId } = pendingCageAssignConfirm;
    await cageAssignLock.runKeyLocked(cageId, async () => {
      await store.assignAnimalToCage(animalId, targetLabel);
      setPendingCageAssignConfirm(null);
    });
  };

  const handleUnassignFromCage = async (cageId: string, animalId: string) => {
    if (pendingCageAssignConfirm?.cageId === cageId) {
      setPendingCageAssignConfirm(null);
    }
    await cageAssignLock.runKeyLocked(`unassign:${animalId}`, async () => {
      await store.assignAnimalToCage(animalId, '');
    });
  };

  const updateAnimalShowResult = (
    animalId: string,
    updater: (prev: ShowAnimalResult) => ShowAnimalResult
  ) => {
    setShowResultsByAnimalId((prev) => {
      const base: ShowAnimalResult = prev[animalId] ?? {
        animalId,
        classPlacement: '',
        awards: [],
        judgeName: '',
        judgeNotes: '',
        legsEarned: 0,
        pointsEarned: undefined,
        legCertificateNumber: '',
        eLegAttachments: [],
      };
      return {
        ...prev,
        [animalId]: updater(base),
      };
    });
  };

  const toggleAnimalShowAward = (animalId: string, award: ShowAwardCode) => {
    updateAnimalShowResult(animalId, (prev) => {
      const hasAward = prev.awards.includes(award);
      return {
        ...prev,
        awards: hasAward
          ? prev.awards.filter((code) => code !== award)
          : [...prev.awards, award],
      };
    });
  };

  const handleUploadELegFiles = async (animalId: string, files: FileList | null) => {
    if (!files || files.length === 0) return;
    const existingCount = showResultsByAnimalId[animalId]?.eLegAttachments.length ?? 0;
    const remainingSlots = Math.max(0, MAX_SHOW_ELEG_ATTACHMENTS_PER_RESULT - existingCount);
    if (remainingSlots <= 0) {
      setShowPhotoError(
        `Maximum ${MAX_SHOW_ELEG_ATTACHMENTS_PER_RESULT} e-leg certificates per animal per show reached.`
      );
      return;
    }

    setShowPhotoBusyAnimalId(animalId);
    setShowPhotoError(null);
    const addedAttachments: ShowELegAttachment[] = [];
    try {
      const selected = Array.from(files).slice(0, remainingSlots);
      for (const file of selected) {
        const optimized = await getImageOptimizerPort().optimizeImageFile(file, settings.imageOptimizationPreset);
        addedAttachments.push({
          id: `eleg-${Date.now().toString(36)}-${randomHexToken(3)}`,
          fileName: optimized.originalFileName || file.name || 'e-leg-certificate',
          mimeType: optimized.mimeType,
          width: optimized.width,
          height: optimized.height,
          storedBytes: optimized.storedBytes,
          thumbnailDataUrl: optimized.thumbnailDataUrl,
          dataUrl: optimized.dataUrl,
          addedAtIso: new Date().toISOString(),
        });
      }
      if (addedAttachments.length > 0) {
        updateAnimalShowResult(animalId, (prev) => ({
          ...prev,
          eLegAttachments: [
            ...prev.eLegAttachments,
            ...addedAttachments,
          ].slice(0, MAX_SHOW_ELEG_ATTACHMENTS_PER_RESULT),
        }));
      }
    } catch (err) {
      // Surfaced to user via setShowPhotoError.
      setShowPhotoError(err instanceof Error ? err.message : 'Unable to process certificate image.');
    } finally {
      setShowPhotoBusyAnimalId(null);
    }
  };

  const executeSaveShow = async () => {
    if (!showName.trim() || !showDateIso) return;
    setPendingShowWithdrawalWarning(null);
    await showSubmitLock.runLocked(async () => {
      const enteredIds = showAnimalIds.slice(0, 50);
      const rawResults = enteredIds
        .map((id) => showResultsByAnimalId[id])
        .filter((r): r is ShowAnimalResult => Boolean(r));
      const cleanResults = normalizeShowResults(rawResults, { dropEmpty: true });
      const saved = await store.saveShow({
        ...(editingShowId ? { id: editingShowId } : {}),
        species: speciesProfile.name,
        name: showName.trim(),
        location: showLocation.trim(),
        sanctioningBody: showSanction,
        eventDateIso: showDateIso,
        entryDeadlineIso: showDeadlineIso,
        enteredAnimalIds: enteredIds,
        results: cleanResults.length > 0 ? cleanResults : undefined,
        notes: showNotes.trim(),
      });
      if (saved !== false) {
        setEditingShowId(null);
        setShowName('');
        setShowLocation('');
        setShowNotes('');
        setShowAnimalIds([]);
        setShowResultsByAnimalId({});
        setPendingShowWithdrawalWarning(null);
        setShowEditorOpen(false);
      }
    });
  };

  const submitShow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!showName.trim() || !showDateIso) return;
    const enteredAnimals = showAnimalIds
      .map((id) => herdById.get(id))
      .filter((a): a is Animal => Boolean(a));
    const conflictEval = evaluateShowWithdrawalConflicts(
      enteredAnimals,
      showAnimalIds,
      careLogs,
      showDateIso,
      { withdrawalByAnimalIdOnShowDate: showDateWithdrawalByAnimalId }
    );
    if (conflictEval.hasConflict) {
      setPendingShowWithdrawalWarning(conflictEval);
      return;
    }
    await executeSaveShow();
  };

  const overlayDeps: SpeciesDashboardOverlayDeps = {
    activeData,
    animals,
    assignableAnimals,
    baseId,
    binderFileName,
    binderOptions,
    binderPreviewHtml,
    cageBatchPrintOptions,
    cageCardPreviewDoc,
    cageCardPrintState,
    calendarImportSettings,
    cages,
    canRemoveEmptySpecies,
    closeELegLightbox,
    closeShowEditor,
    eLegLightbox,
    eLegLightboxRef,
    editingShowId,
    executeSaveShow,
    existingSpeciesNames,
    facilityBoardModel,
    feedBatches,
    handlePrintCageCardsForAnimals,
    handleUploadELegFiles,
    herdById,
    highlightedCageId,
    hubDeleteConfirm,
    includeSingleCardQr,
    isPinned,
    nonTestingCount,
    onMigrateAnimalsSpecies,
    onNavigate,
    onOpenAnimal,
    onOpenImportExportHub,
    onOpenSettings,
    openBinder,
    openShowDocumentPreview,
    pendingShowWithdrawalWarning,
    renderedShowDocument,
    setBinderOptions,
    setCageBatchPrintOptions,
    setCageCardPrintState,
    setELegLightbox,
    setHubDeleteConfirm,
    setIncludeSingleCardQr,
    setPendingShowWithdrawalWarning,
    setShowAnimalIds,
    setShowBinderPreview,
    setShowBulkMigrateModal,
    setShowDateIso,
    setShowDeadlineIso,
    setShowDocPreview,
    setShowFullFacilityBoard,
    setShowIncludeArchivedEntries,
    setShowLocation,
    setShowName,
    setShowNotes,
    setShowSanction,
    setShowSpeciesConfigModal,
    settings,
    showAnimalIds,
    showBinderPreview,
    showBulkMigrateModal,
    showDateIso,
    showDateWithdrawalByAnimalId,
    showDeadlineIso,
    showDocPreview,
    showEditorDialogRef,
    showEditorOpen,
    showFullFacilityBoard,
    showIncludeArchivedEntries,
    showLocation,
    showName,
    showNotes,
    showPhotoBusyAnimalId,
    showPhotoError,
    showResultsByAnimalId,
    showSanction,
    showSpeciesConfigModal,
    showSubmitLock,
    snapshot,
    speciesProfile,
    store,
    submitShow,
    testingRecordCount,
    today,
    toggleAnimalShowAward,
    totalRecordCount,
    updateAnimalShowResult,
  };

  const speciesSettingsSection = (
    <SpeciesDashboardSettingsSection deps={overlayDeps} />
  );

  if (animals.length === 0 && breedings.length === 0 && tasks.length === 0) {
    return (
      <div className="space-y-6">
        <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-8 text-center space-y-4">
          <h2 className="font-display text-2xl font-semibold">
            {speciesProfile.name} Workspace Hub is Ready
          </h2>
          <p className="text-sm text-[var(--workspace-muted)] max-w-lg mx-auto">
            No {speciesProfile.name.toLowerCase()} records are logged yet. Register your first{' '}
            {speciesProfile.maleLabel.toLowerCase()} or{' '}
            {speciesProfile.femaleLabel.toLowerCase()} to start your own herd — or load a sample herd
            to try pedestals and Master Task List cascading.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {isAppRouteEnabled('herd') && (
            <button
              type="button"
              onClick={() => onNavigate('herd')}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold"
            >
              Register your first {speciesProfile.femaleLabel.toLowerCase()}
            </button>
            )}
            <button
              type="button"
              onClick={() => store.seedSpeciesSampleData(speciesProfile.name)}
              className="min-h-[44px] px-4 py-2.5 rounded-xl border border-[var(--workspace-border)] text-xs font-medium hover:bg-[var(--workspace-subtle)]"
            >
              Add sample data
            </button>
            {isAppRouteEnabled('memo') && (
            <button
              type="button"
              onClick={() => onNavigate('memo')}
              className="min-h-[44px] px-4 py-2.5 rounded-xl border-2 border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)] text-[var(--workspace-ink)] text-xs font-semibold hover:brightness-105 transition-all inline-flex items-center gap-2"
            >
              <span className="p-1 rounded-md bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] inline-flex items-center justify-center">
                <StickyNote className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
              <span>Open {speciesProfile.name} Note / Memo Pad</span>
              <ArrowRight className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
            </button>
            )}
            {isAppRouteEnabled('genetics') && (
            <button
              type="button"
              onClick={() => onNavigate('genetics')}
              className="min-h-[44px] px-4 py-2.5 rounded-xl border border-[var(--workspace-border)] text-xs font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-2"
            >
              <Dna className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
              <span>Genetics Lab</span>
            </button>
            )}
            {isAppRouteEnabled('tasks') && (
            <button
              type="button"
              onClick={() => onNavigate('tasks')}
              className="min-h-[44px] px-4 py-2.5 rounded-xl border border-[var(--workspace-border)] text-xs font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-2"
            >
              <ListChecks className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
              <span>Tasks</span>
            </button>
            )}
            {isAppRouteEnabled('journal') && (
            <button
              type="button"
              onClick={() => onNavigate('journal')}
              className="min-h-[44px] px-4 py-2.5 rounded-xl border border-[var(--workspace-border)] text-xs font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-2"
            >
              <BookOpen className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
              <span>Personal Journal ({activeData.journalEntries.length})</span>
            </button>
            )}
            {isAppRouteEnabled('economics') && (
            <button
              type="button"
              onClick={() => onNavigate('economics')}
              className="min-h-[44px] px-4 py-2.5 rounded-xl border border-[var(--workspace-border)] text-xs font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-2"
            >
              <DollarSign className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
              <span>Economics, Yields &amp; 4-H Books</span>
            </button>
            )}
            {isAppRouteEnabled('judge') && (settings.enableJudgeNotebook ||
              activeData.judgeAssignments.length +
                activeData.judgeClubs.length +
                activeData.judgeExpenses.length >
                0) && (
              <button
                type="button"
                onClick={() => onNavigate('judge')}
                className="min-h-[44px] px-4 py-2.5 rounded-xl border border-[var(--workspace-border)] text-xs font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-2"
              >
                <Gavel className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
                <span>
                  Judge&apos;s Notebook ({activeData.judgeAssignments.length})
                </span>
              </button>
            )}
            {isAppRouteEnabled('healthReference') &&
            onOpenHealthReference && (
              <button
                type="button"
                onClick={() => onOpenHealthReference('all')}
                className="min-h-[44px] px-4 py-2.5 rounded-xl border border-[var(--workspace-border)] text-xs font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-2"
              >
                <HeartPulse className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
                <span>Health Wikis &amp; Vet PDFs</span>
              </button>
            )}
          </div>
        </div>

        {speciesSettingsSection}
      </div>
    );
  }

    const hubBlockDeps: SpeciesHubBlockDeps = {
    activeBirthCheckoffTaskId,
    activeData,
    activeGestations,
    animals,
    assignableAnimals,
    backupSyncStatus,
    baseId,
    breedingById,
    breedingRecalcLock,
    breedings,
    cageAssignLock,
    cageCapacity,
    cageDailyRationNote,
    cageFeedLotName,
    cageFeedLowThreshold,
    cageFeedStockRemaining,
    cageFeedStockUnit,
    cageLabel,
    cageMaintIntervalDays,
    cageMaintLabel,
    cages,
    cageSection,
    cagesOccupancySummary,
    cageSubmitLock,
    cageUnitType,
    cageViewMode,
    deviceId,
    draggedBlockId,
    dragOverBlockId,
    editingCageCapacity,
    editingCageId,
    editingCageLabel,
    editingCageSection,
    facilityBoardModel,
    feedBatches,
    feedSummary,
    handleConfirmOverCapacityAssign,
    handleDropOnBlock,
    handlePrintCageCardsForAnimals,
    handleQuickAssignSelect,
    handleSaveEditedCage,
    handleUnassignFromCage,
    herdById,
    highlightedCageId,
    highlightedTaskId,
    onDismissSyncConflict,
    onExportTaskToCalendar,
    onMoveHubBlock,
    onNavigate,
    onOpenAnimal,
    onResolveSyncConflict,
    openEditShowEditor,
    openNewShowEditor,
    openShowDocumentPreview,
    openTasksCount,
    orderedBlockIds,
    pendingCageAssignConfirm,
    quickBirthDateIso,
    quickLiveCount,
    quickShiftPostBirth,
    quickStillbornCount,
    SchedulerGantt,
    setActiveBirthCheckoffTaskId,
    setCageCapacity,
    setCageDailyRationNote,
    setCageFeedLotName,
    setCageFeedLowThreshold,
    setCageFeedStockRemaining,
    setCageFeedStockUnit,
    setCageLabel,
    setCageMaintIntervalDays,
    setCageMaintLabel,
    setCageSection,
    setCageUnitType,
    setCageViewMode,
    setDraggedBlockId,
    setDragOverBlockId,
    setEditingCageCapacity,
    setEditingCageId,
    setEditingCageLabel,
    setEditingCageSection,
    setELegLightbox,
    setPendingCageAssignConfirm,
    setQuickBirthDateIso,
    setQuickLiveCount,
    setQuickShiftPostBirth,
    setQuickStillbornCount,
    setShowCageAdvancedFields,
    setShowFullFacilityBoard,
    setShowNewCageForm,
    setShowNewTaskForm,
    setTaskAnimalId,
    setTaskCategory,
    setTaskDueIso,
    setTaskFilter,
    setTaskPriority,
    setTaskTitle,
    setTaskViewMode,
    settings,
    showCageAdvancedFields,
    showEditorOpen,
    showNewCageForm,
    showNewTaskForm,
    shows,
    speciesProfile,
    stalePostBirthByBreedingId,
    store,
    submitCage,
    submitTask,
    syncConflicts,
    syncOperations,
    taskAnimalId,
    taskCategory,
    taskDueIso,
    taskFilter,
    taskPriority,
    tasks,
    taskSubmitLock,
    taskTitle,
    taskToggleLock,
    taskViewMode,
    today,
    visibleTasks,
    setShowEditorOpen,
  };
return (
    <div className="space-y-6">
      <SpeciesPulseStrip
        showSummaryGrid={showSummaryGrid}
        onNavigate={onNavigate}
        onHideSummaryGrid={onHideSummaryGrid}
        onOpenHealthReference={onOpenHealthReference}
        openBinder={openBinder}
        speciesProfile={speciesProfile}
        animals={animals}
        activeHerdCount={activeHerdCount}
        activeGestations={activeGestations}
        openTasksCount={openTasksCount}
        cages={cages}
        upcomingShows={upcomingShows}
        feedSummary={feedSummary}
        crmSummary={crmSummary}
        activeData={activeData}
        settings={settings}
      />

      <SpeciesAttentionAlerts
        speciesProfile={speciesProfile}
        attentionAlert={attentionAlert}
        cagesOccupancySummary={cagesOccupancySummary}
        conflictedAnimalCount={conflictedAnimalCount}
        activeConflictAnimalCount={activeConflictAnimalCount}
        onLocateConflicts={onLocateConflicts}
        onOpenAnimal={onOpenAnimal}
        onNavigate={onNavigate}
      />
      {/* Main Reorderable Subunit Blocks */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-base sm:text-lg font-semibold">
            {speciesProfile.name} Workspace Modules
          </h2>
          <span className="text-xs text-[var(--workspace-muted)]">
            Use ↑ ↓ / ⤒ arrows (or drag blocks) to sort
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {<SpeciesHubBlockMap deps={hubBlockDeps} blockIds={orderedBlockIds} />}
        </div>
      </div>

      {/* Dedicated Per-Species Hub Settings at Bottom */}
      {speciesSettingsSection}

      <SpeciesDashboardOverlays deps={overlayDeps} />
    </div>
  );
}
