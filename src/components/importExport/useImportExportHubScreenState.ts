/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Import/Export hub screen's own state, plus the handlers that only
 * change that state, kept together in one hook so the screen file is its layout.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * R10(b): the screen's local state, state-owned refs, effects and state-only handlers were lifted
 * out of `ImportExportHubScreen.tsx` without behaviour changes. Every state value keeps its name,
 * type, initial value and setter; every effect keeps its order and dependency list; the two inline
 * section handlers (`openCalendarImport`, `openBackupSection`) keep the same body. Host callbacks
 * arrive as arguments; the screen still makes its one `useImportExportHub` call itself.
 *
 * The return is a flat tuple, not an object: every key in a returned object would add its bytes
 * twice (literal and destructuring) to the precached hub chunk, and the keeper precache has no
 * room for that. Destructure it in the same order, in `ImportExportHubScreen`.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import type { PreRestoreArchiveInspection } from '../../domain/archiveInspector';
import type { ImportSummaryLine } from '../../domain/importedAnimalCompleteness';
import { EncryptedPayloadEnvelope } from '../../domain/encryptedExport';
import {
  normalizePedigreeGenerationDepth,
  PedigreeGenerationDepth,
  WorkspaceSnapshot,
  isAnimalArchived,
  isSameSpecies,
} from '../../domain/models';
import type {
  PlatformImportApplySummary,
  PlatformImportPreview,
} from '../../domain/importers/importerTypes';
import type { WorkspaceStore } from '../../hooks/workspaceStore/storeFacades';
import { buildCalendarImportBreedingWriter, buildCalendarImportTaskWriter } from '../calendarImportWrite';
import { clearRestoreDraft, readRestoreDraft } from '../hub/hubBackupImportActions';
import type { RestoreDraft } from '../hub/hubBackupActionTypes';
import { describeImportApplied } from '../hub/HubImportsPanel';
import { isAppRouteEnabled } from '@app/ModuleHider';
import { isHerdRosterCsvText } from '../../domain/csvExport';
import { MAX_CSV_TEXT_BYTES, sanitizeFileName, validateUploadFileSize } from '../../domain/inputSanitization';
import { readBlobAsText } from '@utils/es2018Shims';

export type ImportExportHubSection = 'all' | 'sync' | 'backup' | 'imports' | 'exporters';

export function useImportExportHubScreenState(
  snapshot: WorkspaceSnapshot,
  activeSpeciesName: string,
  initialSection: ImportExportHubSection,
  onConsumedInitialSection: (() => void) | undefined,
  saveCalendarAnimal: WorkspaceStore['saveAnimal'] | undefined,
  writeCalendarBreeding: WorkspaceStore['logBreedingWithCascade'] | undefined,
  saveCalendarTask: WorkspaceStore['saveTask'] | undefined
) {
  const [sectionView, setSectionView] = useState<ImportExportHubSection>(initialSection);
  /** The region the section tabs control: the chosen section is brought into view inside it. */
  const sectionPanelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (initialSection && initialSection !== 'all') {
      setSectionView(initialSection);
      // The header and the telemetry strip push the chosen section's first door below a phone's
      // first screen (the import doors measured y 1155 against an 844 px screen at 390), so the
      // section the keeper asked for is brought into view. No copy and no layout change; the
      // unified view is left at the top (keeper walk finding 5, 2026-12-14).
      sectionPanelRef.current?.scrollIntoView?.({ block: 'start' });
      onConsumedInitialSection?.();
    }
  }, [initialSection, onConsumedInitialSection]);

  // System Backup state
  const [encryptBackupExport, setEncryptBackupExport] = useState(false);
  const [excludeSampleDataFromBackups, setExcludeSampleDataFromBackups] = useState(false);
  // Binder pages are the slow, heavy part of a complete backup at herd scale,
  // so including them is the keeper's per-backup choice (batch 11), on by default.
  const [includeBindersInBackup, setIncludeBindersInBackup] = useState(true);
  const [backupExportPassphrase, setBackupExportPassphrase] = useState('');
  const [showBackupExportPassphrase, setShowBackupExportPassphrase] = useState(false);
  const [zipExportBusy, setZipExportBusy] = useState<
    'complete' | 'photos' | 'json' | 'json-light' | 'csv' | null
  >(null);
  const [pendingHeavyZipExport, setPendingHeavyZipExport] = useState<'complete' | 'photos' | null>(
    null
  );
  const [preUpgradeFeedback, setPreUpgradeFeedback] = useState<string | null>(null);
  const [backupFeedback, setBackupFeedback] = useState<string | null>(null);
  const [backupError, setBackupError] = useState<string | null>(null);
  const [showColdStoreModal, setShowColdStoreModal] = useState(false);

  // Native Imports & Sync state
  const [importError, setImportError] = useState<string | null>(null);
  const [importFeedback, setImportFeedback] = useState<string | null>(null);
  // The restore's own summary. It lives here, not in the import panel, so the panel can unmount
  // without taking the keeper's words with it.
  const [restoreResultLines, setRestoreResultLines] = useState<ImportSummaryLine[] | null>(null);
  const [restoreDraft, setRestoreDraft] = useState<RestoreDraft | null>(() => readRestoreDraft());
  const discardRestoreDraft = () => {
    clearRestoreDraft();
    setRestoreDraft(null);
  };
  const restoreResultRef = useRef<HTMLDivElement | null>(null);
  // The result card sits above the panels; after a restore confirm, bring it into view so the
  // keeper sees what was restored without scrolling back up.
  useEffect(() => {
    if (restoreResultLines && restoreResultLines.length > 0) {
      restoreResultRef.current?.scrollIntoView?.({ block: 'center', inline: 'nearest' });
    }
  }, [restoreResultLines]);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [syncFeedback, setSyncFeedback] = useState<string | null>(null);
  // Neutral, non-error status: dismissing a directory picker is a normal choice, not a failure.
  const [syncNeutral, setSyncNeutral] = useState<string | null>(null);
  const [folderSyncBusy, setFolderSyncBusy] = useState(false);
  const [encryptOutgoingSync, setEncryptOutgoingSync] = useState(false);
  const [syncPassphrase, setSyncPassphrase] = useState('');
  const [showSyncPassphrase, setShowSyncPassphrase] = useState(false);
  const [pendingLargeRestore, setPendingLargeRestore] = useState<{
    file: File;
    kind: 'archive' | 'sqlite';
    mode?: 'merge' | 'replace';
  } | null>(null);
  const [restoreInspectBusy, setRestoreInspectBusy] = useState(false);
  const [pendingRestorePassphrasePrompt, setPendingRestorePassphrasePrompt] = useState<{
    fileName: string;
    sourceFormat: 'json' | 'zip';
    mode: 'merge' | 'replace';
    envelope: EncryptedPayloadEnvelope;
    passphrase: string;
    error: string | null;
  } | null>(null);
  const [pendingRestoreInspection, setPendingRestoreInspection] = useState<{
    inspection: PreRestoreArchiveInspection;
    mode: 'merge' | 'replace';
    jsonText?: string;
    archiveBytes?: Uint8Array;
    sqliteBytes?: Uint8Array;
  } | null>(null);
  const [stagedOcrPreview, setStagedOcrPreview] = useState<{
    key: string;
    preview: PlatformImportPreview;
  } | null>(null);
  const [nativeCsvSeed, setNativeCsvSeed] = useState<{ key: string; file: File } | null>(null);
  const nativeCsvSeedSeqRef = useRef(0);
  const nativeCsvScrollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (nativeCsvScrollTimerRef.current !== null) clearTimeout(nativeCsvScrollTimerRef.current);
    },
    []
  );

  // Exporters state (Section 3)
  const [exporterSpeciesScope, setExporterSpeciesScope] = useState<string>(
    activeSpeciesName || snapshot.speciesProfiles[0]?.name || ''
  );
  const [exporterAnimalId, setExporterAnimalId] = useState<string>('');
  const [exporterGenerations, setExporterGenerations] = useState<PedigreeGenerationDepth>(
    normalizePedigreeGenerationDepth(snapshot.settings.defaultGenerations, 3)
  );
  const [binderIncludeArchived, setBinderIncludeArchived] = useState(false);
  const [showCalendarImport, setShowCalendarImport] = useState(false);
  // The hub's calendar review writes through the same writer as the Settings calendar section: the
  // animal the title names is saved first, then the breeding goes through the store's cascade.
  const createCalendarBreedings = useMemo(
    () =>
      buildCalendarImportBreedingWriter({
        saveAnimal: saveCalendarAnimal,
        logBreedingWithCascade: writeCalendarBreeding,
      }),
    [saveCalendarAnimal, writeCalendarBreeding]
  );
  // The same review's dated chores land through the store's task door, so a task imported here is
  // the same record the Tasks page shows.
  const createCalendarTasks = useMemo(
    () => buildCalendarImportTaskWriter({ saveTask: saveCalendarTask }),
    [saveCalendarTask]
  );
  const [exporterFeedback, setExporterFeedback] = useState<{
    message: string;
    warnings: string[];
  } | null>(null);
  const [exporterError, setExporterError] = useState<string | null>(null);

  const settings = snapshot.settings;
  // The complete archive writes one Printable Binder per species, so it may only promise one while
  // the binder exporter is switched on. Read here because the backup handlers are built below.
  const binderExportEnabled = isAppRouteEnabled('binder');
  const includeBindersInBackupExport = binderExportEnabled && includeBindersInBackup;

  // Keep animal selector synced with exporter species scope
  const scopedExporterAnimals = useMemo(() => {
    const filtered = exporterSpeciesScope
      ? snapshot.animals.filter((a) => isSameSpecies(a.species, exporterSpeciesScope))
      : snapshot.animals;
    return [...filtered].sort((a, b) => {
      const archDiff = (isAnimalArchived(a) ? 1 : 0) - (isAnimalArchived(b) ? 1 : 0);
      if (archDiff !== 0) return archDiff;
      return (a.name || '').localeCompare(b.name || '');
    });
  }, [snapshot.animals, exporterSpeciesScope]);

  useEffect(() => {
    if (scopedExporterAnimals.length === 0) {
      if (exporterAnimalId !== '') setExporterAnimalId('');
      return;
    }
    const stillExists = scopedExporterAnimals.some((a) => a.id === exporterAnimalId);
    if (!stillExists) {
      setExporterAnimalId(scopedExporterAnimals[0].id);
    }
  }, [scopedExporterAnimals, exporterAnimalId]);

  const resolvedBinderSpecies =
    exporterSpeciesScope ||
    activeSpeciesName ||
    settings.defaultSpecies ||
    snapshot.speciesProfiles[0]?.name ||
    'Rabbit';

  // The restore door's refusal belongs to its own attempt: a file picked for the external importer
  // starts a new one, and a finished external import answers with its own sentence and counts.
  const handleExternalImportAttempted = () => {
    setImportError(null);
    setImportFeedback(null);
  };
  const handleExternalImportCommitted = (summary: PlatformImportApplySummary | null) => {
    setImportError(null);
    setImportFeedback(describeImportApplied(summary));
  };
  // The native roster CSV door in 2A accepts only the app's own Herd Records Spreadsheet. Other
  // programs' CSVs are sent to 2B instead of opening the mapping review here.
  const handleNativeCsvFilePicked = async (file: File | undefined) => {
    if (!file) return;
    handleExternalImportAttempted();
    const safeName = sanitizeFileName(file.name);
    const sizeCheck = validateUploadFileSize(
      safeName,
      file.size,
      MAX_CSV_TEXT_BYTES,
      'an import table / pedigree file'
    );
    if (!sizeCheck.ok) {
      setImportError(sizeCheck.error);
      return;
    }
    let isOwnRoster = false;
    try {
      isOwnRoster = isHerdRosterCsvText(await readBlobAsText(file));
    } catch {
      // A file that cannot be read as text is not the app's own roster CSV.
    }
    if (!isOwnRoster) {
      setImportError(
        `"${safeName}" belongs in section 2B below if it is the 15-column starter template or another program's spreadsheet. Import Herd (.CSV) in 2A takes only the 41-column Herd export this app writes in 01 · System Backup. Nothing in your records was changed.`
      );
      return;
    }
    nativeCsvSeedSeqRef.current += 1;
    setNativeCsvSeed({
      key: `native-roster-csv-${nativeCsvSeedSeqRef.current}-${safeName}`,
      file,
    });
    if (typeof document !== 'undefined') {
      if (nativeCsvScrollTimerRef.current !== null) clearTimeout(nativeCsvScrollTimerRef.current);
      nativeCsvScrollTimerRef.current = setTimeout(() => {
        nativeCsvScrollTimerRef.current = null;
        document
          .getElementById('external-platform-importer')
          ?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
      }, 60);
    }
  };

  const openCalendarImport = () => setShowCalendarImport(true);
  const openBackupSection = () => {
    setSectionView('backup');
    sectionPanelRef.current?.scrollIntoView?.({ block: 'start' });
  };

  // Values that go to two places share one source object, so each prop key is emitted once.
  const backupShared = { backupExportPassphrase, encryptBackupExport, excludeSampleDataFromBackups };
  const pendingRestoreShared = {
    pendingRestoreInspection,
    pendingRestorePassphrasePrompt,
    setPendingRestoreInspection,
    setPendingRestorePassphrasePrompt,
    setPendingLargeRestore,
  };
  const exporterShared = {
    binderIncludeArchived,
    exporterAnimalId,
    exporterGenerations,
    exporterSpeciesScope,
    resolvedBinderSpecies,
  };

  // Flat tuple in the order `ImportExportHubScreen` destructures; the screen needs only the
  // section tab, the sample-data flag, the restore result and the two refs. Everything else goes
  // to the hub children and hooks as partial prop bundles, so the screen does not keep a second
  // copy of every state name (each copied name would grow the precached hub chunk).
  return [
    sectionView,
    setSectionView,
    sectionPanelRef,
    excludeSampleDataFromBackups,
    restoreResultLines,
    restoreResultRef,
    {
      // HubSyncPanel partial props
      s: {
        encryptOutgoingSync,
        folderSyncBusy,
        setEncryptOutgoingSync,
        setShowSyncPassphrase,
        setSyncError,
        setSyncFeedback,
        setSyncPassphrase,
        showSyncPassphrase,
        syncError,
        syncFeedback,
        syncNeutral,
        syncPassphrase,
      },
      // HubBackupPanel partial props
      b: {
        ...backupShared,
        backupError,
        backupFeedback,
        binderExportEnabled: includeBindersInBackupExport,
        includeBindersInBackup,
        pendingHeavyZipExport,
        preUpgradeFeedback,
        setBackupExportPassphrase,
        setEncryptBackupExport,
        setExcludeSampleDataFromBackups,
        setIncludeBindersInBackup,
        setPendingHeavyZipExport,
        setPreUpgradeFeedback,
        setShowBackupExportPassphrase,
        setShowColdStoreModal,
        showBackupExportPassphrase,
        zipExportBusy,
      },
      // HubImportsPanel partial props
      i: {
        ...pendingRestoreShared,
        importError,
        importFeedback,
        nativeCsvSeed,
        onDiscardRestoreDraft: discardRestoreDraft,
        onExternalImportAttempted: handleExternalImportAttempted,
        onExternalImportCommitted: handleExternalImportCommitted,
        onNativeCsvFilePicked: handleNativeCsvFilePicked,
        onOpenBackupSection: openBackupSection,
        onOpenCalendarImport: openCalendarImport,
        pendingLargeRestore,
        restoreDraft,
        restoreInspectBusy,
        setStagedOcrPreview,
        stagedOcrPreview,
      },
      // ExportersSection partial props
      e: {
        ...exporterShared,
        exporterError,
        exporterFeedback,
        scopedExporterAnimals,
        setBinderIncludeArchived,
        setExporterAnimalId,
        setExporterGenerations,
        setExporterSpeciesScope,
      },
      // CalendarImportModal partial props
      c: {
        open: showCalendarImport,
        onClose: () => setShowCalendarImport(false),
        onCreateBreedings: createCalendarBreedings,
        onCreateTasks: createCalendarTasks,
      },
      // ColdStoreModal partial props
      k: {
        isOpen: showColdStoreModal,
        onClose: () => setShowColdStoreModal(false),
      },
      // useImportExportHub backup arguments owned by this hook
      ba: {
        ...backupShared,
        ...pendingRestoreShared,
        includeBinders: includeBindersInBackupExport,
        onRestoreDraftChange: setRestoreDraft,
        onRestoreSummary: setRestoreResultLines,
        setBackupError,
        setBackupFeedback,
        setImportError,
        setImportFeedback,
        setPendingHeavyZipExport,
        setRestoreInspectBusy,
        setZipExportBusy,
      },
      // useImportExportHub import arguments owned by this hook
      ia: {
        ...exporterShared,
        encryptOutgoingSync,
        setExporterError,
        setExporterFeedback,
        setFolderSyncBusy,
        setSyncError,
        setSyncFeedback,
        setSyncNeutral,
        syncPassphrase,
      },
    },
  ] as const;
}
