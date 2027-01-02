/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The dashboard's form, dialog and print-preview state — the chore and cage forms, the binder and species settings dialogs, and the quick breeding checkoff trays.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved unchanged out of `src/components/SpeciesDashboardScreen.tsx`: every `useState`, effect and
 * binder memo the screen kept inline, with the same initial values, setters and dependencies.
 */

import { useEffect, useMemo, useState } from 'react';
import { isAppRouteEnabled } from '@app/ModuleHider';
import { useSpeciesReset } from '../../hooks/useSpeciesReset';
import type { CageAssignmentCapacityWarning } from '../../domain/alerts';
import type { BatchPrintOptions } from '../../domain/batchPrint';
import type {
  Animal,
  HousingUnitType,
  TaskCategory,
  TaskPriority,
  WorkspaceSettings,
  WorkspaceSnapshot,
} from '../../domain/models';
import type { BinderOptions } from '../../domain/syncAndExports';
import type { SpeciesDashboardStoreProps } from '../speciesDashboardStoreProps';
import { useDefaultDateIso } from '../../hooks/useTodayDateIso';

function createInitialBinderOptions(settings: WorkspaceSettings): BinderOptions {
  const inheritedGen =
    settings.defaultGenerations === 4 ||
    settings.defaultGenerations === 5 ||
    settings.defaultGenerations === 6
      ? settings.defaultGenerations
      : 3;
  return {
    colorMode: 'color',
    includeArchived: false,
    generations: inheritedGen,
    includePhotos: true,
    includeCoverAndSignature: true,
    includeSpeciesOverview: true,
    includeHealthAndLitters: true,
    includeShowsAndKinship: true,
    breederTransferNote: '',
    preferThumbnails: false,
  };
}

function createInitialCageBatchPrintOptions(settings: WorkspaceSettings): BatchPrintOptions {
  const inheritedGen =
    settings.defaultGenerations === 4 ||
    settings.defaultGenerations === 5 ||
    settings.defaultGenerations === 6
      ? settings.defaultGenerations
      : 3;
  return {
    layout: 'qr_cards',
    generations: inheritedGen,
    includePhotos: true,
    showWeights: true,
    showGenotypes: false,
    showBreederFooter: true,
    breederContactLine: '',
    includeCutLines: true,
    includeQrCodes: true,
    photoCardPaperMode: 'letter_2up',
  };
}

export function useSpeciesDashboardFormState(
  store: SpeciesDashboardStoreProps['store'],
  snapshot: SpeciesDashboardStoreProps['snapshot'],
  tasks: SpeciesDashboardStoreProps['activeData']['tasks'],
  speciesName: string,
  today: string,
  highlightedTaskId: SpeciesDashboardStoreProps['store']['highlightedTaskId'],
  highlightedCageId: SpeciesDashboardStoreProps['store']['highlightedCageId']
) {
  const settings = snapshot.settings;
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

  // Species Settings section modals / 2-step confirmations
  const [showSpeciesConfigModal, setShowSpeciesConfigModal] = useState(false);
  const [showBulkMigrateModal, setShowBulkMigrateModal] = useState(false);
  const [showBinderPreview, setShowBinderPreview] = useState(false);
  const [binderOptions, setBinderOptions] = useState<BinderOptions>(() =>
    createInitialBinderOptions(settings)
  );
  const [hydratedBinderSnapshot, setHydratedBinderSnapshot] =
    useState<WorkspaceSnapshot | null>(null);
  const [binderDoc, setBinderDoc] = useState<{ html: string; fileName: string }>({
    html: '',
    fileName: '',
  });
  const [hubDeleteConfirm, setHubDeleteConfirm] = useState<
    'testing' | 'non-testing' | 'all' | 'remove-species' | null
  >(null);

  const openBinderPreview = () => {
    setBinderOptions(createInitialBinderOptions(settings));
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
    void store.hydrateSnapshotForExport(snapshot, speciesName).then((hydrated) => {
      if (!cancelled) {
        setHydratedBinderSnapshot(hydrated);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [showBinderPreview, binderOptions.includePhotos, snapshot, speciesName, store.hydrateSnapshotForExport]);

  useEffect(() => {
    if (!showBinderPreview) {
      setBinderDoc((prev) => (prev.html || prev.fileName ? { html: '', fileName: '' } : prev));
      return;
    }
    let cancelled = false;
    const effectiveSnapshot = binderOptions.includePhotos
      ? hydratedBinderSnapshot ?? snapshot
      : snapshot;
    void import('../../domain/syncAndExports').then((mod) => {
      if (cancelled) return;
      setBinderDoc({
        html: mod.generateSpeciesBinderHtml(effectiveSnapshot, speciesName, binderOptions),
        fileName: mod.buildBinderFileName(settings.workspaceName, speciesName),
      });
    });
    return () => {
      cancelled = true;
    };
  }, [showBinderPreview, snapshot, hydratedBinderSnapshot, speciesName, binderOptions, settings.workspaceName]);

  const binderPreviewHtml = binderDoc.html;
  const binderFileName = binderDoc.fileName;

  // Task form state
  const [taskTitle, setTaskTitle] = useState('');
  const [taskCategory, setTaskCategory] = useState<TaskCategory>('Care');
  const [taskPriority, setTaskPriority] = useState<TaskPriority>('Normal');
  const [taskDueIso, setTaskDueIso] = useDefaultDateIso(today);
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
  const [cageBatchPrintOptions, setCageBatchPrintOptions] = useState<BatchPrintOptions>(() =>
    createInitialCageBatchPrintOptions(settings)
  );

  // Inline quick breeding checkoff state for Birth Check tasks
  const [activeBirthCheckoffTaskId, setActiveBirthCheckoffTaskId] = useState<string | null>(null);
  const [quickBirthDateIso, setQuickBirthDateIso] = useDefaultDateIso(today);
  const [quickLiveCount, setQuickLiveCount] = useState('0');
  const [quickStillbornCount, setQuickStillbornCount] = useState('0');
  const [quickShiftPostBirth, setQuickShiftPostBirth] = useState(true);
  const [activeWeanCheckoffTaskId, setActiveWeanCheckoffTaskId] = useState<string | null>(null);
  const [quickWeanDateIso, setQuickWeanDateIso] = useDefaultDateIso(today);
  const [quickWeanedCount, setQuickWeanedCount] = useState('0');

  useSpeciesReset(speciesName, () => {
    setActiveBirthCheckoffTaskId(null);
    setActiveWeanCheckoffTaskId(null);
    setShowFullFacilityBoard(false);
    setCageCardPrintState(null);
  });

  useEffect(() => {
    if (!highlightedCageId) return;
    setCageViewMode('board');
  }, [highlightedCageId]);

  return {
    taskFilter,
    setTaskFilter,
    taskViewMode,
    setTaskViewMode,
    showNewTaskForm,
    setShowNewTaskForm,
    showNewCageForm,
    setShowNewCageForm,
    showSpeciesConfigModal,
    setShowSpeciesConfigModal,
    showBulkMigrateModal,
    setShowBulkMigrateModal,
    showBinderPreview,
    setShowBinderPreview,
    binderOptions,
    setBinderOptions,
    hubDeleteConfirm,
    setHubDeleteConfirm,
    openBinder,
    binderPreviewHtml,
    binderFileName,
    taskTitle,
    setTaskTitle,
    taskCategory,
    setTaskCategory,
    taskPriority,
    setTaskPriority,
    taskDueIso,
    setTaskDueIso,
    taskAnimalId,
    setTaskAnimalId,
    cageViewMode,
    setCageViewMode,
    showFullFacilityBoard,
    setShowFullFacilityBoard,
    showCageAdvancedFields,
    setShowCageAdvancedFields,
    cageLabel,
    setCageLabel,
    cageSection,
    setCageSection,
    cageCapacity,
    setCageCapacity,
    cageUnitType,
    setCageUnitType,
    cageFeedLotName,
    setCageFeedLotName,
    cageFeedStockRemaining,
    setCageFeedStockRemaining,
    cageFeedStockUnit,
    setCageFeedStockUnit,
    cageFeedLowThreshold,
    setCageFeedLowThreshold,
    cageDailyRationNote,
    setCageDailyRationNote,
    cageMaintLabel,
    setCageMaintLabel,
    cageMaintIntervalDays,
    setCageMaintIntervalDays,
    editingCageId,
    setEditingCageId,
    editingCageLabel,
    setEditingCageLabel,
    editingCageSection,
    setEditingCageSection,
    editingCageCapacity,
    setEditingCageCapacity,
    pendingCageAssignConfirm,
    setPendingCageAssignConfirm,
    cageCardPrintState,
    setCageCardPrintState,
    includeSingleCardQr,
    setIncludeSingleCardQr,
    cageBatchPrintOptions,
    setCageBatchPrintOptions,
    activeBirthCheckoffTaskId,
    setActiveBirthCheckoffTaskId,
    quickBirthDateIso,
    setQuickBirthDateIso,
    quickLiveCount,
    setQuickLiveCount,
    quickStillbornCount,
    setQuickStillbornCount,
    quickShiftPostBirth,
    setQuickShiftPostBirth,
    activeWeanCheckoffTaskId,
    setActiveWeanCheckoffTaskId,
    quickWeanDateIso,
    setQuickWeanDateIso,
    quickWeanedCount,
    setQuickWeanedCount,
  };
}

export type SpeciesDashboardFormState = ReturnType<typeof useSpeciesDashboardFormState>;
