/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The imports section — the section banner, native system imports with their encrypted-archive prompt and dry-run inspector, and the external format importers with the paper OCR scanner.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Section extracted verbatim from `ImportExportHubScreen.tsx` on 2026-12-02 (IMP-572). The screen
 * owns every handler, lock and piece of state; this module renders the same element tree in the
 * same order and keeps the same guards and formatting.
 */
import type { PlatformImportApplySummary } from '../../domain/importers/importerTypes';
import { isAppRouteEnabled } from '../../app/ModuleHider';
import { useEffect, useRef, useState } from 'react';
import { countLabel } from './HubHeader';
import { HubCalendarImportSection } from './HubCalendarImportSection';
import { HubExternalImportsSection } from './HubExternalImportsSection';
import { HubImportsHeader } from './HubImportsHeader';
import { HubLitterCsvImportSection } from './HubLitterCsvImportSection';
import type { HubImportsPanelProps } from './hubImportsTypes';
import { HubNativeRestoreSection } from './HubNativeRestoreSection';

export type {
  HubImportsPanelProps,
  PendingLargeRestore,
  PendingRestoreInspection,
  PendingRestorePassphrasePrompt,
} from './hubImportsTypes';

/**
 * The one sentence that says an external import worked, with the counts the herd actually gained.
 *
 * Only what the merge added is named, so a weight that arrived on an animal is a number a keeper can
 * read instead of a zero. A file whose rows are already here gains nothing, and that case says the
 * file is already in the herd rather than printing a row of zeros.
 */
export function describeImportApplied(summary: PlatformImportApplySummary | null): string {
  const platform = summary?.platformName?.trim() || 'The spreadsheet';
  if (!summary) {
    return `Import worked. ${platform} is in your herd now.`;
  }
  const gained: string[] = [];
  const addGainedCount = (count: number, one: string, many: string) => {
    if (count > 0) gained.push(`${count.toLocaleString()} ${count === 1 ? one : many}`);
  };
  addGainedCount(summary.animalCount, 'animal', 'animals');
  addGainedCount(summary.weightCount, 'weight', 'weights');
  addGainedCount(summary.recordCount, 'record', 'records');
  if (gained.length === 0) {
    return 'Import worked. Every row in this file already exists in your herd.';
  }
  const listed =
    gained.length === 1 ? gained[0] : `${gained.slice(0, -1).join(', ')} and ${gained[gained.length - 1]}`;
  return `Import worked: ${listed} added from ${platform}.`;
}

export function HubImportsPanel({
  activeSpeciesName,
  deviceCapability,
  onApplyPlatformImport,
  onExternalImportAttempted,
  onExternalImportCommitted,
  onOpenCalendarImport,
  onOpenBackupSection,
  onRollbackImportBatch,
  onSaveImportedBreedings,
  snapshot,
  activeDeviceTier,
  activeTierPolicy,
  baseId,
  csvImportEnabled,
  nativeCsvSeed,
  onNativeCsvFilePicked,
  handleBackupArchiveUpload,
  handleConfirmPendingRestore,
  handleDecryptAndInspectBackup,
  handleSqliteUpload,
  importError,
  importFeedback,
  importerPanelEnabled,
  isSqliteUnavailable,
  mergeFileRef,
  ocrScannerEnabled,
  pendingLargeRestore,
  pendingRestoreInspection,
  pendingRestorePassphrasePrompt,
  restoreDraft,
  onDiscardRestoreDraft,
  platformImporterIds,
  replaceFileRef,
  restoreCommitLock,
  restoreInspectBusy,
  setPendingLargeRestore,
  setPendingRestoreInspection,
  setPendingRestorePassphrasePrompt,
  setStagedOcrPreview,
  showImportsSection,
  sqliteFileRef,
  stagedOcrPreview,
}: HubImportsPanelProps) {
  const youth4hBooksEnabled = isAppRouteEnabled('youth-4h-books');
  const youthFfaBooksEnabled = isAppRouteEnabled('youth-ffa-books');
  const youthBooksEnabled = youth4hBooksEnabled || youthFfaBooksEnabled;
  const youthBooksLabel = youth4hBooksEnabled
    ? youthFfaBooksEnabled
      ? '4-H / FFA'
      : '4-H'
    : 'FFA';
  // A refused file leaves the reason under the keeper's keyboard: the alert takes focus, so the next
  // Tab reaches the Merge and Restore doors instead of jumping back to the top of the page. Focusing
  // only on a change keeps a section switch from stealing focus.
  const [showAllDroppedAnimals, setShowAllDroppedAnimals] = useState(false);
  const [showAllMatchedPhotos, setShowAllMatchedPhotos] = useState(false);
  const importAlertRef = useRef<HTMLDivElement | null>(null);
  const lastImportErrorRef = useRef<string | null>(importError);
  useEffect(() => {
    if (importError && importError !== lastImportErrorRef.current) {
      importAlertRef.current?.focus();
    }
    lastImportErrorRef.current = importError;
  }, [importError]);

  // The preview's confirm row sits below the fold at 390: bring it into view when the preview opens,
  // so the keeper can act without hunting for it. The words and the order do not change.
  const confirmRowRef = useRef<HTMLDivElement | null>(null);
  const hadInspectionRef = useRef(Boolean(pendingRestoreInspection));
  useEffect(() => {
    if (pendingRestoreInspection && !hadInspectionRef.current) {
      confirmRowRef.current?.scrollIntoView?.({ block: 'center' });
    }
    hadInspectionRef.current = Boolean(pendingRestoreInspection);
  }, [pendingRestoreInspection]);

  // Cancel sends focus back to the door that opened the preview.
  const mergeButtonRef = useRef<HTMLButtonElement | null>(null);
  const replaceButtonRef = useRef<HTMLButtonElement | null>(null);
  const nativeCsvFileRef = useRef<HTMLInputElement | null>(null);
  const cancelInspection = () => {
    const mode = pendingRestoreInspection?.mode;
    setPendingRestoreInspection(null);
    onDiscardRestoreDraft?.();
    (mode === 'merge' ? mergeButtonRef : replaceButtonRef).current?.focus();
  };
  const resumeRestoreDraft = () => {
    if (!restoreDraft) return;
    if (restoreDraft.mode === 'merge') mergeFileRef.current?.click();
    else if (/\.(sqlite|sqlite3|db)$/i.test(restoreDraft.fileName)) sqliteFileRef.current?.click();
    else replaceFileRef.current?.click();
  };

  const droppedAnimals =
    pendingRestoreInspection?.inspection.replaceImpact?.droppedAnimals ?? [];
  const droppedAnimalNames = droppedAnimals.map((animal) =>
    animal.registrationNumber ? `${animal.name} (${animal.registrationNumber})` : animal.name
  );
  const droppedPreview = droppedAnimalNames.slice(0, 3);
  const droppedRestCount = droppedAnimalNames.length - droppedPreview.length;

  const matchedPhotoNames =
    pendingRestoreInspection?.inspection.mergeImpact?.matchedPhotoNames ?? [];
  const matchedPhotoPreview = matchedPhotoNames.slice(0, 3);
  const matchedPhotoRestCount = matchedPhotoNames.length - matchedPhotoPreview.length;

  useEffect(() => {
    setShowAllDroppedAnimals(false);
    setShowAllMatchedPhotos(false);
  }, [pendingRestoreInspection]);

  // One local name per preview object: the same values, read through fewer bytes in the bundle.
  const restoreInspection = pendingRestoreInspection?.inspection;
  const replaceImpact = restoreInspection?.replaceImpact;
  const mergeImpact = restoreInspection?.mergeImpact;
  const missingRecordCounts = replaceImpact?.lost ?? [0, 0, 0, 0];
  const missingRecordLabels = ['breeding', 'task', 'photo', 'show'] as const;
  const missingRecordParts = missingRecordLabels
    .map((label, index) => ({ count: missingRecordCounts[index], label }))
    .filter((item) => item.count > 0)
    .map((item) => countLabel(item.count, item.label));
  const missingRecordTotal = missingRecordCounts.reduce((sum, count) => sum + count, 0);
  const missingRecordList =
    missingRecordParts.length === 1
      ? missingRecordParts[0]
      : `${missingRecordParts.slice(0, -1).join(', ')} and ${missingRecordParts[missingRecordParts.length - 1]}`;
  const missingRecordSentence =
    missingRecordParts.length > 0
      ? `${missingRecordList} ${missingRecordTotal === 1 ? 'is' : 'are'} not in this backup.`
      : '';

  return (
    <>
{/* SECTION 02 — IMPORTS (NATIVE SYSTEM FIRST, THEN EXTERNAL PLATFORMS) */}
{/* =================================================================== */}
{showImportsSection && (
  <section
    id="hub-section-imports"
    aria-labelledby={`${baseId}-imports-heading`}
    className="space-y-6"
  >
    <HubImportsHeader
      baseId={baseId}
      importError={importError}
      importAlertRef={importAlertRef}
      importFeedback={importFeedback}
      onOpenBackupSection={onOpenBackupSection}
    >
      <HubNativeRestoreSection
        activeDeviceTier={activeDeviceTier}
        activeTierPolicy={activeTierPolicy}
        baseId={baseId}
        csvImportEnabled={csvImportEnabled}
        restoreDraft={restoreDraft}
        onDiscardRestoreDraft={onDiscardRestoreDraft}
        pendingLargeRestore={pendingLargeRestore}
        setPendingLargeRestore={setPendingLargeRestore}
        handleSqliteUpload={handleSqliteUpload}
        handleBackupArchiveUpload={handleBackupArchiveUpload}
        isSqliteUnavailable={isSqliteUnavailable}
        restoreInspectBusy={restoreInspectBusy}
        restoreCommitLock={restoreCommitLock}
        mergeFileRef={mergeFileRef}
        replaceFileRef={replaceFileRef}
        sqliteFileRef={sqliteFileRef}
        onNativeCsvFilePicked={onNativeCsvFilePicked}
        pendingRestorePassphrasePrompt={pendingRestorePassphrasePrompt}
        setPendingRestorePassphrasePrompt={setPendingRestorePassphrasePrompt}
        handleDecryptAndInspectBackup={handleDecryptAndInspectBackup}
        pendingRestoreInspection={pendingRestoreInspection}
        handleConfirmPendingRestore={handleConfirmPendingRestore}
        snapshot={snapshot}
        mergeButtonRef={mergeButtonRef}
        replaceButtonRef={replaceButtonRef}
        nativeCsvFileRef={nativeCsvFileRef}
        resumeRestoreDraft={resumeRestoreDraft}
        restoreInspection={restoreInspection}
        replaceImpact={replaceImpact}
        mergeImpact={mergeImpact}
        droppedAnimalNames={droppedAnimalNames}
        droppedPreview={droppedPreview}
        droppedRestCount={droppedRestCount}
        matchedPhotoNames={matchedPhotoNames}
        matchedPhotoPreview={matchedPhotoPreview}
        matchedPhotoRestCount={matchedPhotoRestCount}
        showAllDroppedAnimals={showAllDroppedAnimals}
        setShowAllDroppedAnimals={setShowAllDroppedAnimals}
        showAllMatchedPhotos={showAllMatchedPhotos}
        setShowAllMatchedPhotos={setShowAllMatchedPhotos}
        missingRecordSentence={missingRecordSentence}
        confirmRowRef={confirmRowRef}
        cancelInspection={cancelInspection}
        youthBooksEnabled={youthBooksEnabled}
        youthBooksLabel={youthBooksLabel}
      />
    </HubImportsHeader>

    {/* Part 2B: External Format Importers & Paper OCR Scanner */}
    <HubExternalImportsSection
      ocrScannerEnabled={ocrScannerEnabled}
      importerPanelEnabled={importerPanelEnabled}
      snapshot={snapshot}
      activeSpeciesName={activeSpeciesName}
      activeDeviceTier={activeDeviceTier}
      deviceCapability={deviceCapability}
      nativeCsvSeed={nativeCsvSeed}
      platformImporterIds={platformImporterIds}
      onApplyPlatformImport={onApplyPlatformImport}
      onRollbackImportBatch={onRollbackImportBatch}
      onExternalImportAttempted={onExternalImportAttempted}
      onExternalImportCommitted={onExternalImportCommitted}
      setStagedOcrPreview={setStagedOcrPreview}
      stagedOcrPreview={stagedOcrPreview}
    />

    {/* Part 2C: Calendar File Import */}
    <HubCalendarImportSection onOpenCalendarImport={onOpenCalendarImport} />

    {/* Part 2D: Litter Records Spreadsheet (CSV) Import */}
    {onSaveImportedBreedings && (
      <HubLitterCsvImportSection
        animals={snapshot.animals}
        breedings={snapshot.breedings}
        onSaveImportedBreedings={onSaveImportedBreedings}
        onOpenBackupSection={onOpenBackupSection}
      />
    )}
  </section>
)}

    </>
  );
}
