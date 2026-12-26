/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Imports records from other apps - including the two-file HerdBoss export - by staging the files before anything is written.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * External Platform Importer & HerdBoss Two-ZIP Staging Panel (`ExternalImporterPanel`).
 *
 * Supports:
 * 1. Multi-ZIP / CSV / JSON staging (e.g. HerdBoss Part 1 + Part 2 archives).
 * 2. Instant-open Default Species Combobox (1-tap dropdown selection of all configured/predefined
 *    species PLUS free-typing for any custom livestock species not in the list).
 * 3. Inline schedule customization whenever non-predefined / custom livestock species are imported.
 * 4. Preexisting animal matching & per-field contradiction resolution (Keep Current vs Use Incoming
 *    vs Combine Notes, plus 1-click bulk actions).
 * 5. Automatic WebP downscaling, EXIF stripping, and thumbnail generation for incoming archive photos.
 */
import { useEffect, useRef } from 'react';
import { ExternalImporterHeader } from './external-importer/ExternalImporterHeader';
import { PlatformSpeciesSelector } from './external-importer/PlatformSpeciesSelector';
import { ArchiveStagingSection } from './external-importer/ArchiveStagingSection';
import { ImportPreviewSection } from './external-importer/ImportPreviewSection';
import { isOwnHerdRosterExportPreview } from './external-importer/ownHerdRosterExport';
import type { ExternalImporterPanelProps } from './external-importer/externalImporterTypes';
import { describeImportLeftOutRows, useExternalImporterBindings } from './external-importer/useExternalImporterBindings';

export function ExternalImporterPanel(props: ExternalImporterPanelProps) {
  const bindings = useExternalImporterBindings(props);
  const { onOwnExportChange } = props;
  const { importer, baseId, platformImporters, setSelectedPlatformId, fallbackSpecies, setFallbackSpecies, speciesMenuOpen, setSpeciesMenuOpen, setIsFilteringSpecies, speciesActiveIndex, setSpeciesActiveIndex, setCsvColumnMapping, speciesComboRef, speciesInputRef, speciesOptionRefs, activePlatformId, speciesDisplayOptions, externalOcrPreview, stagedArchives, setStagedArchives, restoredFileSizes, draftRestored, leaveWarningOpen, cancelStagedFiles, cancelLeaveWarning, confirmLeaveWarning, emptyFilesNotice, templateNotice, fileInputRef, handleStageFiles, isParsingArchive, preview, effectiveParseError, handleDownloadStarterCsvTemplate, snapshot, deviceCapabilityAssessment, csvColumnMapping, csvDateWindowPreset, setCsvDateWindowPreset, csvDateWindowFromIso, setCsvDateWindowFromIso, csvDateWindowToIso, setCsvDateWindowToIso, csvDateWindow, createPlaceholdersForUnlinked, setCreatePlaceholdersForUnlinked, importAndOptimizePhotos, importPreset, setImportPreset, previewDataIntegritySummary, handleCsvColumnSelectionChange, conflictSelections, likelyMatchChoices, setLikelyMatchChoice, expandedConflictIds, setExpandedConflictIds, archiveOverrides, setArchiveOverrides, showImportLifecycleList, setShowImportLifecycleList, setImportAndOptimizePhotos, photoProgress, notePhotoFilenames, setNotePhotoFilenames, rawStagedPhotoBytes, totalContradictingFieldsCount, updateCustomSpeciesField, setFieldChoice, setAllChoicesForAnimal, setAllChoicesBulk, showDiagnostics, setShowDiagnostics, copiedReport, manualCopyDiagnostic, isImporting, handleCopyDiagnostic, commitImportPreview, hasImportableRecords, sampleParentChoice, setSampleParentChoice, importReceipt, dismissImportReceipt } = bindings;

  const isOwnExport = isOwnHerdRosterExportPreview(preview, csvColumnMapping);
  useEffect(() => {
    onOwnExportChange?.(isOwnExport);
    return () => onOwnExportChange?.(false);
  }, [isOwnExport, onOwnExportChange]);
  const leaveWarningRowRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (leaveWarningOpen) leaveWarningRowRef.current?.focus();
  }, [leaveWarningOpen]);

  return (
    <section
      id="external-platform-importer"
      className="bg-[var(--workspace-surface)] border border-[var(--workspace-sage)]/50 rounded-2xl p-6 space-y-4"
    >
      <ExternalImporterHeader importer={importer} isOwnExport={isOwnExport} />

      {draftRestored && (
        <div
          role="status"
          aria-live="polite"
          className="p-3 rounded-xl border border-[var(--workspace-sage)]/60 bg-[var(--workspace-sage-tint)] text-base text-[var(--workspace-ink)]"
        >
          Draft restored — staged file names and review choices are back. Pick the files again to rebuild the preview.
        </div>
      )}

      {leaveWarningOpen && (
        <div
          ref={leaveWarningRowRef}
          tabIndex={-1}
          className="flex flex-wrap items-center gap-2 rounded-lg border border-[var(--workspace-danger)]/60 bg-[var(--workspace-terracotta-tint)]/40 p-2 outline-none"
        >
          <span
            role="alert"
            className="flex-1 min-w-[180px] text-[11px] font-medium text-[var(--workspace-danger)]"
          >
            Leave without finishing? The staged import files and your review choices will be lost.
          </span>
          <button
            type="button"
            onClick={confirmLeaveWarning}
            className="min-h-11 rounded-lg bg-[var(--workspace-danger)] px-2.5 py-1 text-[11px] font-semibold text-[var(--workspace-on-danger)] sm:min-h-[32px]"
          >
            Discard changes
          </button>
          <button
            type="button"
            onClick={cancelLeaveWarning}
            className="min-h-[32px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] text-[11px]"
          >
            Keep editing
          </button>
        </div>
      )}

      <PlatformSpeciesSelector baseId={baseId} platformImporters={platformImporters} setSelectedPlatformId={setSelectedPlatformId} fallbackSpecies={fallbackSpecies} setFallbackSpecies={setFallbackSpecies} speciesMenuOpen={speciesMenuOpen} setSpeciesMenuOpen={setSpeciesMenuOpen} setIsFilteringSpecies={setIsFilteringSpecies} speciesActiveIndex={speciesActiveIndex} setSpeciesActiveIndex={setSpeciesActiveIndex} setCsvColumnMapping={setCsvColumnMapping} speciesComboRef={speciesComboRef} speciesInputRef={speciesInputRef} speciesOptionRefs={speciesOptionRefs} activePlatformId={activePlatformId} importer={importer} speciesDisplayOptions={speciesDisplayOptions} />

      <ArchiveStagingSection externalOcrPreview={externalOcrPreview} platformImporters={platformImporters} setSelectedPlatformId={setSelectedPlatformId} stagedArchives={stagedArchives} setStagedArchives={setStagedArchives} restoredFileSizes={restoredFileSizes} cancelStagedFiles={cancelStagedFiles} emptyFilesNotice={emptyFilesNotice} templateNotice={templateNotice} setCsvColumnMapping={setCsvColumnMapping} csvDateWindowPreset={csvDateWindowPreset} setCsvDateWindowPreset={setCsvDateWindowPreset} csvDateWindowFromIso={csvDateWindowFromIso} setCsvDateWindowFromIso={setCsvDateWindowFromIso} csvDateWindowToIso={csvDateWindowToIso} setCsvDateWindowToIso={setCsvDateWindowToIso} csvDateWindow={csvDateWindow} fileInputRef={fileInputRef} activePlatformId={activePlatformId} importer={importer} handleStageFiles={handleStageFiles} isParsingArchive={isParsingArchive} preview={preview} effectiveParseError={effectiveParseError} handleDownloadStarterCsvTemplate={handleDownloadStarterCsvTemplate} />

      <ImportPreviewSection snapshot={snapshot} deviceCapabilityAssessment={deviceCapabilityAssessment} baseId={baseId} conflictSelections={conflictSelections} likelyMatchChoices={likelyMatchChoices} setLikelyMatchChoice={setLikelyMatchChoice} expandedConflictIds={expandedConflictIds} setExpandedConflictIds={setExpandedConflictIds} archiveOverrides={archiveOverrides} setArchiveOverrides={setArchiveOverrides} showImportLifecycleList={showImportLifecycleList} setShowImportLifecycleList={setShowImportLifecycleList} csvColumnMapping={csvColumnMapping} setCsvColumnMapping={setCsvColumnMapping} createPlaceholdersForUnlinked={createPlaceholdersForUnlinked} setCreatePlaceholdersForUnlinked={setCreatePlaceholdersForUnlinked} showDiagnostics={showDiagnostics} setShowDiagnostics={setShowDiagnostics} copiedReport={copiedReport} manualCopyDiagnostic={manualCopyDiagnostic} isImporting={isImporting} importAndOptimizePhotos={importAndOptimizePhotos} setImportAndOptimizePhotos={setImportAndOptimizePhotos} importPreset={importPreset} setImportPreset={setImportPreset} photoProgress={photoProgress} notePhotoFilenames={notePhotoFilenames} setNotePhotoFilenames={setNotePhotoFilenames} preview={preview} sampleParentChoice={sampleParentChoice} setSampleParentChoice={setSampleParentChoice} rawStagedPhotoBytes={rawStagedPhotoBytes} totalContradictingFieldsCount={totalContradictingFieldsCount} previewDataIntegritySummary={previewDataIntegritySummary} updateCustomSpeciesField={updateCustomSpeciesField} setFieldChoice={setFieldChoice} setAllChoicesForAnimal={setAllChoicesForAnimal} setAllChoicesBulk={setAllChoicesBulk} handleCopyDiagnostic={handleCopyDiagnostic} handleCsvColumnSelectionChange={handleCsvColumnSelectionChange} commitImportPreview={commitImportPreview} hasImportableRecords={hasImportableRecords} />

      {importReceipt && (
        <div
          role="status"
          aria-live="polite"
          aria-label="Import receipt"
          className="p-4 rounded-xl bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)] text-base space-y-2"
        >
          <div className="font-semibold text-[var(--workspace-ink)]">
            Import receipt — {importReceipt.platformName}
          </div>
          <p className="text-[var(--workspace-ink)]">
            Came in: {importReceipt.rowsRead} animal row{importReceipt.rowsRead === 1 ? '' : 's'}
            {' '}from a {importReceipt.fileRows}-row file.
          </p>
          <p className="text-[var(--workspace-ink)]">
            Already in your herd: {importReceipt.rowsMatched} matched existing animal
            {importReceipt.rowsMatched === 1 ? '' : 's'}.
          </p>
          <p className="text-[var(--workspace-ink)]">
            {importReceipt.rowsAdded === 1 ? 'New animal added' : 'New animals added'}:{' '}
            {importReceipt.rowsAdded}.
          </p>
          {importReceipt.rowsRepeated > 0 && (
            <p className="text-[var(--workspace-muted)]">
              {`Repeat ${importReceipt.rowsRepeated === 1 ? 'row' : 'rows'} joined to an animal: ${importReceipt.rowsRepeated}.`}
            </p>
          )}
          <p className="text-[var(--workspace-muted)]">
            {describeImportLeftOutRows(
              importReceipt.rowsSkipped,
              importReceipt.rowsLeftOutByDateWindow
            )}
          </p>
          {importReceipt.rowsRefused > 0 && (
            <p className="text-[var(--workspace-muted)]">
              {`Not imported: ${importReceipt.rowsRefused} ${importReceipt.rowsRefused === 1 ? 'row' : 'rows'} — not in the ${importReceipt.fileRows}-row file total above (named in the preview warning${importReceipt.rowsRefused === 1 ? '' : 's'}).`}
            </p>
          )}
          {importReceipt.sampleRemovedNote && (
            <p className="text-[var(--workspace-muted)]">{importReceipt.sampleRemovedNote}</p>
          )}
          {importReceipt.ownHerdCsv && (
            <p className="text-[var(--workspace-muted)]">
              A CSV file does not carry photos, breedings, the care journal or tasks — use a .JSON or .ZIP backup to bring those too.
            </p>
          )}
          <button
            type="button"
            onClick={dismissImportReceipt}
            className="min-h-[44px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-base font-medium hover:bg-[var(--workspace-subtle)]"
          >
            Close receipt
          </button>
        </div>
      )}
    </section>
  );
}
