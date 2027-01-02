/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: every behavior behind the importer, kept in one place so the sections stay presentational.
 * PART 2 — FOR AI / DEVELOPERS: props, state, parsers, probes, locks and handlers returned as typed bindings.
 */

import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { usePlatformBridge } from '@app/PlatformBridgeContext';
import { onBeforeUnload } from '@utils/browserUiHelpers';
import {
  clearFormDraft,
  readFormDraft,
  writeFormDraft,
} from '../../domain/models/helpers';
import {
  analyzeWorkspaceAnimalConflicts,
} from '../../domain/animalConflicts';
import {
  AnimalConflictFieldKey,
  buildInitialConflictSelections,
  ConflictSelectionMap,
  FieldResolutionChoice,
  LikelyMatchChoice,
  makeConflictSelectionKey,
} from '../../domain/importers/conflictResolver';
import {
  makeCsvColumnOverrideKey,
} from '../../domain/importers/csvColumnMapper';
import type {
  CsvColumnMappingSelection,
  CustomSpeciesImportOverride,
  PlatformImportPreview,
  SampleParentImportChoice,
  RawArchiveInput,
} from '../../domain/importers/importerTypes';
import type {
  ExternalImporterPanelProps,
} from './externalImporterTypes';
import { useExternalImporterSetup } from './useExternalImporterSetup';
import { useExternalImporterArchivePreview } from './useExternalImporterArchivePreview';
import { useExternalImporterDiagnostics } from './useExternalImporterDiagnostics';
import { useExternalImporterCommit } from './useExternalImporterCommit';
import { stageExternalImporterFiles } from './externalImporterStaging';
import { likelyMatchSkippedIds } from './externalImporterMessages';

export {
  describeExternalImportFailure,
  describeImportLeftOutRows,
} from './externalImporterMessages';

export type ExternalImporterBindings = ReturnType<typeof useExternalImporterBindings>;

interface ExternalImporterStagedFileMeta {
  fileName: string;
  byteLength: number;
}

interface ExternalImporterReviewDraft {
  version: 1;
  stagedFiles: ExternalImporterStagedFileMeta[];
  csvColumnMapping: Record<string, CsvColumnMappingSelection>;
  conflictSelections: ConflictSelectionMap;
  likelyMatchChoices: Record<string, LikelyMatchChoice>;
  archiveOverrides: Record<string, boolean>;
  sampleParentChoice: SampleParentImportChoice;
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function readExternalImporterReviewDraft(draftKey: string): ExternalImporterReviewDraft | null {
  const raw = readFormDraft<unknown>(draftKey);
  if (!isPlainRecord(raw) || raw.version !== 1) return null;
  const stagedFiles = Array.isArray(raw.stagedFiles)
    ? raw.stagedFiles.flatMap((file) => {
        if (!isPlainRecord(file)) return [];
        const fileName = typeof file.fileName === 'string' ? file.fileName : '';
        const byteLength =
          typeof file.byteLength === 'number' &&
          Number.isFinite(file.byteLength) &&
          file.byteLength >= 0
            ? file.byteLength
            : 0;
        return fileName ? [{ fileName, byteLength }] : [];
      })
    : [];
  const csvColumnMapping = isPlainRecord(raw.csvColumnMapping)
    ? (raw.csvColumnMapping as Record<string, CsvColumnMappingSelection>)
    : {};
  const conflictSelections = isPlainRecord(raw.conflictSelections)
    ? (raw.conflictSelections as ConflictSelectionMap)
    : {};
  const likelyMatchChoices = isPlainRecord(raw.likelyMatchChoices)
    ? (raw.likelyMatchChoices as Record<string, LikelyMatchChoice>)
    : {};
  const archiveOverrides = isPlainRecord(raw.archiveOverrides)
    ? (raw.archiveOverrides as Record<string, boolean>)
    : {};
  const sampleParentChoice =
    raw.sampleParentChoice === 'keep-mine' ||
    raw.sampleParentChoice === 'keep-as-sample' ||
    raw.sampleParentChoice === 'skip'
      ? raw.sampleParentChoice
      : 'keep-mine';
  const hasChoices =
    Object.keys(csvColumnMapping).length > 0 ||
    Object.keys(conflictSelections).length > 0 ||
    Object.keys(likelyMatchChoices).length > 0 ||
    Object.keys(archiveOverrides).length > 0;
  if (stagedFiles.length === 0 && !hasChoices) return null;
  return {
    version: 1,
    stagedFiles,
    csvColumnMapping,
    conflictSelections,
    likelyMatchChoices,
    archiveOverrides,
    sampleParentChoice,
  };
}

export function useExternalImporterBindings(props: ExternalImporterPanelProps) {
  const {
    snapshot,
    activeSpeciesName,
    deviceCapabilityAssessment,
    externalOcrPreview = null,
    onClearExternalOcrPreview,
    nativeCsvSeed = null,
    availablePlatformIds,
    onCommitImport,
    onRollbackImportBatch,
  } = props;
  const [
    baseId,
    platformImporters,
    fallbackPlatformId,
    selectedPlatformId,
    setSelectedPlatformId,
    fallbackSpecies,
    setFallbackSpecies,
    speciesMenuOpen,
    setSpeciesMenuOpen,
    isFilteringSpecies,
    setIsFilteringSpecies,
    speciesActiveIndex,
    setSpeciesActiveIndex,
    customSpeciesOverrides,
    setCustomSpeciesOverrides,
    csvDateWindowPreset,
    setCsvDateWindowPreset,
    csvDateWindowFromIso,
    setCsvDateWindowFromIso,
    csvDateWindowToIso,
    setCsvDateWindowToIso,
    csvDateWindow,
    activePlatformId,
    importer,
    dropdownSpeciesOptions,
    typedSpeciesIsBrandNew,
    speciesDisplayOptions,
    fileInputRef,
    speciesComboRef,
    speciesInputRef,
    speciesOptionRefs,
  ] = useExternalImporterSetup(snapshot, activeSpeciesName, availablePlatformIds);

  const platformBridge = usePlatformBridge();
  // Scoped to the species being imported into and to the restore, so a draft from another
  // workspace or an older restore is never offered as this panel's review.
  const reviewDraftKey = `external-importer:${activeSpeciesName || 'unknown'}:${snapshot.settings.lastRestoreMeta?.restoredAtIso?.trim() || 'initial'}|review`;
  const [restoredDraft] = useState(() => readExternalImporterReviewDraft(reviewDraftKey));
  const [restoredFileSizes] = useState<Record<string, number>>(() =>
    Object.fromEntries(
      (restoredDraft?.stagedFiles ?? []).map((file) => [file.fileName, file.byteLength])
    )
  );
  const [draftRestored, setDraftRestored] = useState(() =>
    Boolean(restoredDraft && restoredDraft.stagedFiles.length > 0)
  );
  const [conflictSelections, setConflictSelections] = useState<ConflictSelectionMap>(
    () => ({ ...(restoredDraft?.conflictSelections ?? {}) })
  );
  const [likelyMatchChoices, setLikelyMatchChoices] = useState<Record<string, LikelyMatchChoice>>(
    () => ({ ...(restoredDraft?.likelyMatchChoices ?? {}) })
  );
  const [expandedConflictIds, setExpandedConflictIds] = useState<Record<string, boolean>>({});
  const [archiveOverrides, setArchiveOverrides] = useState<Record<string, boolean>>(
    () => ({ ...(restoredDraft?.archiveOverrides ?? {}) })
  );
  const [showImportLifecycleList, setShowImportLifecycleList] = useState<boolean>(false);
  const [stagedArchives, setStagedArchives] = useState<RawArchiveInput[]>(() =>
    (restoredDraft?.stagedFiles ?? []).map((file) => ({
      fileName: file.fileName,
      bytes: new Uint8Array(0),
    }))
  );
  const [parseError, setParseError] = useState<string | null>(null);
  const [emptyFilesNotice, setEmptyFilesNotice] = useState<string | null>(null);
  const [csvColumnMapping, setCsvColumnMapping] = useState<
    Record<string, CsvColumnMappingSelection>
  >(() => ({ ...(restoredDraft?.csvColumnMapping ?? {}) }));
  const [createPlaceholdersForUnlinked, setCreatePlaceholdersForUnlinked] =
    useState<boolean>(true);
  const [showDiagnostics, setShowDiagnostics] = useState<boolean>(false);
  const [notePhotoFilenames, setNotePhotoFilenames] = useState<boolean>(false);

  const hasStagedWork = stagedArchives.length > 0 || Boolean(externalOcrPreview);
  const hasStagedWorkRef = useRef(hasStagedWork);
  hasStagedWorkRef.current = hasStagedWork;
  const leaveApprovedRef = useRef(false);
  const pendingLeaveKindRef = useRef<'native' | 'history' | null>(null);
  const pendingBackStateRef = useRef<unknown>(null);
  const guardHrefRef = useRef('');
  const [leaveWarningOpen, setLeaveWarningOpen] = useState(false);

  const handleStageFiles = async (
    fileList: FileList | null,
    options?: { replaceStaged?: boolean }
  ) => {
    leaveApprovedRef.current = false;
    await stageExternalImporterFiles(
      fileList,
      options,
      stagedArchives,
      props.onImportAttempted,
      onClearExternalOcrPreview,
      setParseError,
      setEmptyFilesNotice,
      setStagedArchives,
      setLikelyMatchChoices
    );
  };

  // The native door in 2A hands the app's own roster CSV here: it opens the spreadsheet reader and
  // replaces any earlier staged files, so the keeper reviews and merges it in this one panel.
  const clearTableState = () => {
    setCsvColumnMapping({});
    setConflictSelections({});
    setLikelyMatchChoices({});
    setArchiveOverrides({});
  };

  const cancelStagedFiles = () => {
    setLeaveWarningOpen(false);
    pendingLeaveKindRef.current = null;
    pendingBackStateRef.current = null;
    leaveApprovedRef.current = false;
    clearFormDraft(reviewDraftKey);
    setDraftRestored(false);
    setStagedArchives([]);
    clearTableState();
    setParseError(null);
    onClearExternalOcrPreview?.();
  };

  const lastNativeCsvSeedRef = useRef<string | null>(null);
  useEffect(() => {
    if (!nativeCsvSeed || lastNativeCsvSeedRef.current === nativeCsvSeed.key) return;
    if (!platformImporters.some((entry) => entry.id === 'universal-pedigree')) return;
    lastNativeCsvSeedRef.current = nativeCsvSeed.key;
    setSelectedPlatformId('universal-pedigree');
    clearTableState();
    const file = nativeCsvSeed.file;
    const list = { 0: file, length: 1, item: () => file } as unknown as FileList;
    void handleStageFiles(list, { replaceStaged: true });
  }, [nativeCsvSeed, platformImporters]);

  const realStagedArchives = useMemo(
    () => stagedArchives.filter((archive) => archive.bytes.byteLength > 0),
    [stagedArchives]
  );

  const [
    archivePreview,
    setArchivePreview,
    sampleParentChoice,
    setSampleParentChoice,
    previewParseError,
    setPreviewParseError,
    isParsingArchive,
    setIsParsingArchive,
    parseRequestSeqRef,
  ] = useExternalImporterArchivePreview(
    realStagedArchives,
    importer.id,
    snapshot,
    fallbackSpecies,
    customSpeciesOverrides,
    notePhotoFilenames,
    csvColumnMapping,
    createPlaceholdersForUnlinked,
    csvDateWindow,
    setEmptyFilesNotice,
    externalOcrPreview?.key,
    () => {
      setStagedArchives([]);
      clearTableState();
      setParseError(null);
    }
  );

  useEffect(() => {
    if (restoredDraft?.sampleParentChoice && !externalOcrPreview) {
      setSampleParentChoice(restoredDraft.sampleParentChoice);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const rawPreview =
    realStagedArchives.length > 0 ? archivePreview : externalOcrPreview?.preview ?? null;
  // A likely-match row starts on Skip, so it leaves the commit list until the keeper chooses Import.
  const preview = useMemo(() => {
    const skipped = likelyMatchSkippedIds(rawPreview?.likelyMatches, likelyMatchChoices);
    if (!rawPreview || skipped.size === 0) return rawPreview;
    return {
      ...rawPreview,
      animals: rawPreview.animals.filter((a) => !skipped.has(a.id)),
      stagedPhotos: rawPreview.stagedPhotos.filter((p) => !skipped.has(p.animalId)),
      // A skipped row takes its own records with it: nothing may be saved for an animal that
      // the keeper chose not to import.
      conflicts: rawPreview.conflicts.filter((c) => !skipped.has(c.animalId)),
      breedings: rawPreview.breedings.filter(
        (b) => !skipped.has(b.sireId) && !skipped.has(b.damId)
      ),
      tasks: rawPreview.tasks.filter((t) => !skipped.has(t.linkedAnimalId)),
      careLogs: rawPreview.careLogs.filter((log) => !skipped.has(log.animalId)),
    };
  }, [rawPreview, likelyMatchChoices]);
  const effectiveParseError = parseError || previewParseError;

  // Seed default choices for any newly detected preexisting animal contradictions without clobbering user picks
  useEffect(() => {
    if (!preview || preview.conflicts.length === 0) {
      return;
    }
    const defaults = buildInitialConflictSelections(preview.conflicts);
    setConflictSelections((prev) => {
      const next: ConflictSelectionMap = { ...defaults };
      for (const [key, val] of Object.entries(prev)) {
        if (key in next) {
          next[key] = val;
        }
      }
      return next;
    });
    setExpandedConflictIds((prev) => {
      const next = { ...prev };
      preview.conflicts.forEach((c, idx) => {
        if (next[c.animalId] === undefined) {
          // Auto-expand all when <= 5 conflicts, or the first 2 when larger
          next[c.animalId] = preview.conflicts.length <= 5 || idx < 2;
        }
      });
      return next;
    });
  }, [preview]);

  const rawStagedPhotoBytes = useMemo(() => {
    if (!preview) return 0;
    return preview.stagedPhotos.reduce((acc, p) => acc + p.bytes.byteLength, 0);
  }, [preview]);

  const totalContradictingFieldsCount = useMemo(() => {
    if (!preview) return 0;
    return preview.conflicts.reduce((acc, c) => acc + c.contradictions.length, 0);
  }, [preview]);

  const previewDataIntegritySummary = useMemo(() => {
    if (!preview || preview.animals.length === 0) return null;
    const incomingIds = new Set(preview.animals.map((a) => a.id));
    const combined = new Map(snapshot.animals.map((a) => [a.id, a]));
    for (const a of preview.animals) {
      combined.set(a.id, a);
    }
    const summaries = analyzeWorkspaceAnimalConflicts(Array.from(combined.values()));
    let dupCount = 0;
    let sexMismatchCount = 0;
    for (const summary of summaries.values()) {
      if (!summary.hasActiveConflict) continue;
      const involvesImport =
        incomingIds.has(summary.animalId) ||
        summary.duplicateTattooPeers.some((p) => incomingIds.has(p.peer.id)) ||
        (summary.sireSexMismatch ? incomingIds.has(summary.sireSexMismatch.parent.id) : false) ||
        (summary.damSexMismatch ? incomingIds.has(summary.damSexMismatch.parent.id) : false);
      if (!involvesImport) continue;
      if (summary.activeKinds.includes('duplicate_tattoo')) dupCount++;
      if (summary.activeKinds.includes('parent_sex_mismatch')) sexMismatchCount++;
    }
    if (dupCount === 0 && sexMismatchCount === 0) return null;
    return { dupCount, sexMismatchCount };
  }, [preview, snapshot.animals]);

  const updateCustomSpeciesField = (
    speciesName: string,
    patch: Partial<CustomSpeciesImportOverride>
  ) => {
    const key = speciesName.trim().toLowerCase();
    setCustomSpeciesOverrides((prev) => ({
      ...prev,
      [key]: {
        ...(prev[key] || {}),
        ...patch,
      },
    }));
  };

  const setFieldChoice = (
    animalId: string,
    field: AnimalConflictFieldKey,
    choice: FieldResolutionChoice
  ) => {
    setConflictSelections((prev) => ({
      ...prev,
      [makeConflictSelectionKey(animalId, field)]: choice,
    }));
  };

  const setAllChoicesForAnimal = (animalId: string, target: 'existing' | 'incoming') => {
    if (!preview) return;
    const found = preview.conflicts.find((c) => c.animalId === animalId);
    if (!found) return;
    setConflictSelections((prev) => {
      const next = { ...prev };
      for (const item of found.contradictions) {
        next[makeConflictSelectionKey(animalId, item.field)] = target;
      }
      return next;
    });
  };

  const setLikelyMatchChoice = (animalId: string, choice: LikelyMatchChoice) => {
    setLikelyMatchChoices((prev) => ({ ...prev, [animalId]: choice }));
  };

  const setAllChoicesBulk = (target: 'existing' | 'incoming') => {
    if (!preview) return;
    setConflictSelections((prev) => {
      const next = { ...prev };
      for (const c of preview.conflicts) {
        for (const item of c.contradictions) {
          next[makeConflictSelectionKey(c.animalId, item.field)] = target;
        }
      }
      return next;
    });
  };

  const [
    templateNotice,
    setTemplateNotice,
    copiedReport,
    setCopiedReport,
    manualCopyDiagnostic,
    setManualCopyDiagnostic,
    copiedReportTimerRef,
    handleCopyDiagnostic,
    handleDownloadStarterCsvTemplate,
  ] = useExternalImporterDiagnostics(
    preview,
    fallbackSpecies,
    activeSpeciesName,
    snapshot,
    setParseError
  );

  const handleCsvColumnSelectionChange = (
    entryPath: string,
    header: string,
    autoMatchedField: string,
    nextValue: string
  ) => {
    const key = makeCsvColumnOverrideKey(entryPath, header);
    setCsvColumnMapping((prev) => {
      const next = { ...prev };
      if (header !== key) {
        delete next[header];
      }
      if (nextValue === '') {
        if (autoMatchedField) {
          next[key] = '__ignore__';
        } else {
          delete next[key];
        }
      } else if (nextValue === autoMatchedField) {
        delete next[key];
      } else {
        next[key] = nextValue as CsvColumnMappingSelection;
      }
      return next;
    });
  };

  const [
    isImporting,
    setIsImporting,
    importAndOptimizePhotos,
    setImportAndOptimizePhotos,
    importPreset,
    setImportPreset,
    photoProgress,
    setPhotoProgress,
    importReceipt,
    setImportReceipt,
    dismissImportReceipt,
    commitImportPreview,
    hasImportableRecords,
    markNewPedigreePending,
    setMarkNewPedigreePending,
  ] = useExternalImporterCommit(
    snapshot,
    preview,
    realStagedArchives,
    conflictSelections,
    csvColumnMapping,
    archiveOverrides,
    sampleParentChoice,
    onCommitImport,
    props.onImportCommitted,
    onClearExternalOcrPreview,
    setParseError,
    setStagedArchives,
    setCsvColumnMapping,
    setConflictSelections,
    setLikelyMatchChoices,
    setArchiveOverrides,
    setSampleParentChoice,
    setShowImportLifecycleList,
    setShowDiagnostics,
    () => {
      clearFormDraft(reviewDraftKey);
      setDraftRestored(false);
      setLeaveWarningOpen(false);
    }
  );

  const hasRestoredPlaceholders = stagedArchives.some(
    (archive) => archive.bytes.byteLength === 0
  );
  useEffect(() => {
    if (draftRestored && !hasRestoredPlaceholders) setDraftRestored(false);
  }, [draftRestored, hasRestoredPlaceholders]);

  useEffect(() => {
    if (stagedArchives.length === 0) {
      clearFormDraft(reviewDraftKey);
      return;
    }
    const stagedFiles = stagedArchives
      .map((archive) => ({
        fileName: archive.fileName,
        byteLength:
          archive.bytes.byteLength > 0
            ? archive.bytes.byteLength
            : restoredFileSizes[archive.fileName] ?? 0,
      }))
      .filter((file) => file.fileName.length > 0);
    writeFormDraft(reviewDraftKey, {
      version: 1,
      stagedFiles,
      csvColumnMapping,
      conflictSelections,
      likelyMatchChoices,
      archiveOverrides,
      sampleParentChoice,
    });
  }, [
    stagedArchives,
    csvColumnMapping,
    conflictSelections,
    likelyMatchChoices,
    archiveOverrides,
    sampleParentChoice,
    restoredFileSizes,
  ]);

  useEffect(() => {
    if (hasStagedWork) leaveApprovedRef.current = false;
  }, [hasStagedWork]);

  useEffect(() => {
    if (!hasStagedWork || typeof window === 'undefined') return;
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [hasStagedWork]);

  useEffect(() => {
    if (!hasStagedWork || typeof window === 'undefined') return;
    guardHrefRef.current = window.location.href;
  }, [hasStagedWork]);

  useEffect(() => {
    if (!hasStagedWork) return;
    return platformBridge.registerBackHandler(() => {
      if (!hasStagedWorkRef.current || leaveApprovedRef.current) return false;
      pendingLeaveKindRef.current = 'native';
      pendingBackStateRef.current = null;
      setLeaveWarningOpen(true);
      return true;
    }, 8);
  }, [platformBridge, hasStagedWork]);

  useEffect(() => {
    if (!hasStagedWork || typeof window === 'undefined') return;
    if (platformBridge.getCapabilities().hasNativeBridge) return;
    const onPopStateCapture = (event: PopStateEvent) => {
      if (!hasStagedWorkRef.current || leaveApprovedRef.current) return;
      const state = event.state as {
        pedigreeRoute?: string;
        pedigreeModal?: boolean;
      } | null;
      if (state?.pedigreeModal || state?.pedigreeRoute === 'importExport') return;
      event.stopImmediatePropagation();
      pendingLeaveKindRef.current = 'history';
      pendingBackStateRef.current = state;
      setLeaveWarningOpen(true);
    };
    window.addEventListener('popstate', onPopStateCapture, true);
    return () => window.removeEventListener('popstate', onPopStateCapture, true);
  }, [platformBridge, hasStagedWork]);

  const cancelLeaveWarning = () => {
    const kind = pendingLeaveKindRef.current;
    pendingLeaveKindRef.current = null;
    pendingBackStateRef.current = null;
    setLeaveWarningOpen(false);
    if (kind === 'history' && typeof window !== 'undefined') {
      try {
        window.history.pushState(
          { pedigreeRoute: 'importExport' },
          '',
          guardHrefRef.current || window.location.href
        );
      } catch {
        // Ignore history restriction
      }
    }
  };

  const confirmLeaveWarning = () => {
    const kind = pendingLeaveKindRef.current;
    const backState = pendingBackStateRef.current;
    pendingLeaveKindRef.current = null;
    pendingBackStateRef.current = null;
    setLeaveWarningOpen(false);
    leaveApprovedRef.current = true;
    hasStagedWorkRef.current = false;
    clearFormDraft(reviewDraftKey);
    setDraftRestored(false);
    setStagedArchives([]);
    clearTableState();
    setParseError(null);
    onClearExternalOcrPreview?.();
    if (kind === 'native') {
      queueMicrotask(() => {
        const bridge = platformBridge as typeof platformBridge & {
          dispatchBackPress?: () => Promise<boolean>;
        };
        if (typeof bridge.dispatchBackPress === 'function') {
          void bridge.dispatchBackPress().finally(() => {
            leaveApprovedRef.current = false;
          });
        } else {
          leaveApprovedRef.current = false;
        }
      });
    } else if (kind === 'history' && typeof window !== 'undefined') {
      window.dispatchEvent(new PopStateEvent('popstate', { state: backState ?? null }));
    }
  };

  return {
    snapshot,
    activeSpeciesName,
    deviceCapabilityAssessment,
    externalOcrPreview,
    onClearExternalOcrPreview,
    availablePlatformIds,
    onCommitImport,
    onRollbackImportBatch,
    baseId,
    platformImporters,
    fallbackPlatformId,
    selectedPlatformId,
    setSelectedPlatformId,
    fallbackSpecies,
    setFallbackSpecies,
    speciesMenuOpen,
    setSpeciesMenuOpen,
    isFilteringSpecies,
    setIsFilteringSpecies,
    speciesActiveIndex,
    setSpeciesActiveIndex,
    customSpeciesOverrides,
    setCustomSpeciesOverrides,
    conflictSelections,
    setConflictSelections,
    likelyMatchChoices,
    setLikelyMatchChoice,
    expandedConflictIds,
    setExpandedConflictIds,
    archiveOverrides,
    setArchiveOverrides,
    showImportLifecycleList,
    setShowImportLifecycleList,
    stagedArchives,
    setStagedArchives,
    restoredFileSizes,
    draftRestored,
    leaveWarningOpen,
    cancelStagedFiles,
    cancelLeaveWarning,
    confirmLeaveWarning,
    parseError,
    setParseError,
    emptyFilesNotice,
    templateNotice,
    setTemplateNotice,
    csvColumnMapping,
    setCsvColumnMapping,
    csvDateWindowPreset,
    setCsvDateWindowPreset,
    csvDateWindowFromIso,
    setCsvDateWindowFromIso,
    csvDateWindowToIso,
    setCsvDateWindowToIso,
    csvDateWindow,
    createPlaceholdersForUnlinked,
    setCreatePlaceholdersForUnlinked,
    showDiagnostics,
    setShowDiagnostics,
    copiedReport,
    setCopiedReport,
    manualCopyDiagnostic,
    setManualCopyDiagnostic,
    isImporting,
    setIsImporting,
    importAndOptimizePhotos,
    setImportAndOptimizePhotos,
    importPreset,
    setImportPreset,
    photoProgress,
    setPhotoProgress,
    notePhotoFilenames,
    setNotePhotoFilenames,
    fileInputRef,
    speciesComboRef,
    speciesInputRef,
    speciesOptionRefs,
    activePlatformId,
    importer,
    dropdownSpeciesOptions,
    typedSpeciesIsBrandNew,
    speciesDisplayOptions,
    handleStageFiles,
    archivePreview,
    setArchivePreview,
    previewParseError,
    setPreviewParseError,
    isParsingArchive,
    setIsParsingArchive,
    parseRequestSeqRef,
    preview,
    sampleParentChoice,
    setSampleParentChoice,
    effectiveParseError,
    rawStagedPhotoBytes,
    totalContradictingFieldsCount,
    previewDataIntegritySummary,
    updateCustomSpeciesField,
    setFieldChoice,
    setAllChoicesForAnimal,
    setAllChoicesBulk,
    copiedReportTimerRef,
    handleCopyDiagnostic,
    handleDownloadStarterCsvTemplate,
    handleCsvColumnSelectionChange,
    commitImportPreview,
    hasImportableRecords,
    markNewPedigreePending,
    setMarkNewPedigreePending,
    importReceipt,
    dismissImportReceipt,
  };
}
