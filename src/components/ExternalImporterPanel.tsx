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
import { ExternalImporterHeader } from './external-importer/ExternalImporterHeader';
import { PlatformSpeciesSelector } from './external-importer/PlatformSpeciesSelector';
import { ArchiveStagingSection } from './external-importer/ArchiveStagingSection';
import { ImportPreviewSection } from './external-importer/ImportPreviewSection';
import type { ExternalImporterPanelProps } from './external-importer/externalImporterTypes';
import { useExternalImporterBindings } from './external-importer/useExternalImporterBindings';

export function ExternalImporterPanel(props: ExternalImporterPanelProps) {
  const bindings = useExternalImporterBindings(props);
  const { importer, baseId, platformImporters, setSelectedPlatformId, fallbackSpecies, setFallbackSpecies, speciesMenuOpen, setSpeciesMenuOpen, setIsFilteringSpecies, speciesActiveIndex, setSpeciesActiveIndex, setCsvColumnMapping, speciesComboRef, speciesInputRef, speciesOptionRefs, activePlatformId, speciesDisplayOptions, externalOcrPreview, onClearExternalOcrPreview, setConflictSelections, stagedArchives, setStagedArchives, setParseError, templateNotice, fileInputRef, handleStageFiles, isParsingArchive, preview, effectiveParseError, handleDownloadStarterCsvTemplate, snapshot, deviceCapabilityAssessment, csvColumnMapping, createPlaceholdersForUnlinked, setCreatePlaceholdersForUnlinked, importAndOptimizePhotos, importPreset, setImportPreset, previewDataIntegritySummary, handleCsvColumnSelectionChange, conflictSelections, expandedConflictIds, setExpandedConflictIds, archiveOverrides, setArchiveOverrides, showImportLifecycleList, setShowImportLifecycleList, setImportAndOptimizePhotos, photoProgress, notePhotoFilenames, setNotePhotoFilenames, rawStagedPhotoBytes, totalContradictingFieldsCount, updateCustomSpeciesField, setFieldChoice, setAllChoicesForAnimal, setAllChoicesBulk, showDiagnostics, setShowDiagnostics, copiedReport, manualCopyDiagnostic, isImporting, handleCopyDiagnostic, handleCommit, hasImportableRecords, importReceipt, dismissImportReceipt } = bindings;

  return (
    <section
      id="external-platform-importer"
      className="bg-[var(--workspace-surface)] border border-[var(--workspace-sage)]/50 rounded-2xl p-6 space-y-4"
    >
      <ExternalImporterHeader importer={importer} />

      <PlatformSpeciesSelector baseId={baseId} platformImporters={platformImporters} setSelectedPlatformId={setSelectedPlatformId} fallbackSpecies={fallbackSpecies} setFallbackSpecies={setFallbackSpecies} speciesMenuOpen={speciesMenuOpen} setSpeciesMenuOpen={setSpeciesMenuOpen} setIsFilteringSpecies={setIsFilteringSpecies} speciesActiveIndex={speciesActiveIndex} setSpeciesActiveIndex={setSpeciesActiveIndex} setCsvColumnMapping={setCsvColumnMapping} speciesComboRef={speciesComboRef} speciesInputRef={speciesInputRef} speciesOptionRefs={speciesOptionRefs} activePlatformId={activePlatformId} importer={importer} speciesDisplayOptions={speciesDisplayOptions} />

      <ArchiveStagingSection externalOcrPreview={externalOcrPreview} onClearExternalOcrPreview={onClearExternalOcrPreview} platformImporters={platformImporters} setSelectedPlatformId={setSelectedPlatformId} setConflictSelections={setConflictSelections} stagedArchives={stagedArchives} setStagedArchives={setStagedArchives} setParseError={setParseError} templateNotice={templateNotice} setCsvColumnMapping={setCsvColumnMapping} fileInputRef={fileInputRef} activePlatformId={activePlatformId} importer={importer} handleStageFiles={handleStageFiles} isParsingArchive={isParsingArchive} preview={preview} effectiveParseError={effectiveParseError} handleDownloadStarterCsvTemplate={handleDownloadStarterCsvTemplate} />

      <ImportPreviewSection snapshot={snapshot} deviceCapabilityAssessment={deviceCapabilityAssessment} baseId={baseId} conflictSelections={conflictSelections} expandedConflictIds={expandedConflictIds} setExpandedConflictIds={setExpandedConflictIds} archiveOverrides={archiveOverrides} setArchiveOverrides={setArchiveOverrides} showImportLifecycleList={showImportLifecycleList} setShowImportLifecycleList={setShowImportLifecycleList} csvColumnMapping={csvColumnMapping} setCsvColumnMapping={setCsvColumnMapping} createPlaceholdersForUnlinked={createPlaceholdersForUnlinked} setCreatePlaceholdersForUnlinked={setCreatePlaceholdersForUnlinked} showDiagnostics={showDiagnostics} setShowDiagnostics={setShowDiagnostics} copiedReport={copiedReport} manualCopyDiagnostic={manualCopyDiagnostic} isImporting={isImporting} importAndOptimizePhotos={importAndOptimizePhotos} setImportAndOptimizePhotos={setImportAndOptimizePhotos} importPreset={importPreset} setImportPreset={setImportPreset} photoProgress={photoProgress} notePhotoFilenames={notePhotoFilenames} setNotePhotoFilenames={setNotePhotoFilenames} preview={preview} rawStagedPhotoBytes={rawStagedPhotoBytes} totalContradictingFieldsCount={totalContradictingFieldsCount} previewDataIntegritySummary={previewDataIntegritySummary} updateCustomSpeciesField={updateCustomSpeciesField} setFieldChoice={setFieldChoice} setAllChoicesForAnimal={setAllChoicesForAnimal} setAllChoicesBulk={setAllChoicesBulk} handleCopyDiagnostic={handleCopyDiagnostic} handleCsvColumnSelectionChange={handleCsvColumnSelectionChange} handleCommit={handleCommit} hasImportableRecords={hasImportableRecords} />

      {importReceipt && (
        <div
          role="status"
          aria-live="polite"
          aria-label="Import receipt"
          className="p-4 rounded-xl bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)] text-xs space-y-2"
        >
          <div className="font-semibold text-[var(--workspace-ink)]">
            Import receipt — {importReceipt.platformName}
          </div>
          <p className="font-mono tabular-nums text-[var(--workspace-ink)]">
            Rows added: {importReceipt.rowsAdded} · Rows matched: {importReceipt.rowsMatched} ·
            Rows skipped: {importReceipt.rowsSkipped}
          </p>
          {importReceipt.rowsAdded === 0 && importReceipt.rowsMatched > 0 && (
            <p className="text-[var(--workspace-muted)]">
              Every row in this file already exists in your herd.
            </p>
          )}
          <button
            type="button"
            onClick={dismissImportReceipt}
            className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[11px] font-medium hover:bg-[var(--workspace-subtle)]"
          >
            Close Receipt
          </button>
        </div>
      )}
    </section>
  );
}
