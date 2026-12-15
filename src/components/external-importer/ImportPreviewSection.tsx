/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: what the staged files will bring in, before anything is written.
 * PART 2 — FOR AI / DEVELOPERS: the preview card and its summary grid; it mounts the mapping, review and commit sections.
 */
import { ImportMappingSection } from './ImportMappingSection';
import { ImportReviewSection } from './ImportReviewSection';
import { ImportCommitSection } from './ImportCommitSection';
import {
  formatByteSizePure,
} from '../../domain/imageOptimizationSpec';
import {
  countSpeciesTestingRecords,
} from '../../domain/models';
import type {
  ExternalImporterBindings,
} from './useExternalImporterBindings';

export type ImportPreviewSectionProps = Pick<
  ExternalImporterBindings,
  | 'snapshot'
  | 'deviceCapabilityAssessment'
  | 'baseId'
  | 'conflictSelections'
  | 'expandedConflictIds'
  | 'setExpandedConflictIds'
  | 'archiveOverrides'
  | 'setArchiveOverrides'
  | 'showImportLifecycleList'
  | 'setShowImportLifecycleList'
  | 'csvColumnMapping'
  | 'setCsvColumnMapping'
  | 'createPlaceholdersForUnlinked'
  | 'setCreatePlaceholdersForUnlinked'
  | 'showDiagnostics'
  | 'setShowDiagnostics'
  | 'copiedReport'
  | 'manualCopyDiagnostic'
  | 'isImporting'
  | 'importAndOptimizePhotos'
  | 'setImportAndOptimizePhotos'
  | 'importPreset'
  | 'setImportPreset'
  | 'photoProgress'
  | 'notePhotoFilenames'
  | 'setNotePhotoFilenames'
  | 'preview'
  | 'rawStagedPhotoBytes'
  | 'totalContradictingFieldsCount'
  | 'previewDataIntegritySummary'
  | 'updateCustomSpeciesField'
  | 'setFieldChoice'
  | 'setAllChoicesForAnimal'
  | 'setAllChoicesBulk'
  | 'handleCopyDiagnostic'
  | 'handleCsvColumnSelectionChange'
  | 'handleCommit'
  | 'hasImportableRecords'
>;
export function ImportPreviewSection(props: ImportPreviewSectionProps) {
  const { snapshot, deviceCapabilityAssessment, baseId, conflictSelections, expandedConflictIds, setExpandedConflictIds, archiveOverrides, setArchiveOverrides, showImportLifecycleList, setShowImportLifecycleList, csvColumnMapping, setCsvColumnMapping, createPlaceholdersForUnlinked, setCreatePlaceholdersForUnlinked, showDiagnostics, setShowDiagnostics, copiedReport, manualCopyDiagnostic, isImporting, importAndOptimizePhotos, setImportAndOptimizePhotos, importPreset, setImportPreset, photoProgress, notePhotoFilenames, setNotePhotoFilenames, preview, rawStagedPhotoBytes, totalContradictingFieldsCount, previewDataIntegritySummary, updateCustomSpeciesField, setFieldChoice, setAllChoicesForAnimal, setAllChoicesBulk, handleCopyDiagnostic, handleCsvColumnSelectionChange, handleCommit, hasImportableRecords } = props;

  return (
    <>
      {preview && (
        <div className="border-t border-[var(--workspace-border)] pt-4 space-y-3.5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            <div className="p-3 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]">
              <div className="text-[var(--workspace-muted)]">Animals &amp; Ancestors</div>
              <div className="font-mono text-lg font-semibold tabular-nums mt-0.5">
                {preview.animals.length}
              </div>
              <div className="text-[11px] text-[var(--workspace-muted)]">
                {preview.parentLinksResolved} parent links
                {preview.matchedExistingAnimalsCount > 0
                  ? ` · ${preview.matchedExistingAnimalsCount} existing`
                  : ''}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]">
              <div className="text-[var(--workspace-muted)]">Breedings / Litters</div>
              <div className="font-mono text-lg font-semibold tabular-nums mt-0.5">
                {preview.breedings.length}
              </div>
              <div className="text-[11px] text-[var(--workspace-muted)]">
                {preview.cages.length} groups/locations
              </div>
            </div>

            <div className="p-3 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]">
              <div className="text-[var(--workspace-muted)]">Weights &amp; Care Logs</div>
              {/* A spreadsheet's weights arrive on the animals and add no care row, so the big number
                  counts the weights the preview holds; the care rows have their own number below. */}
              <div className="font-mono text-lg font-semibold tabular-nums mt-0.5">
                {preview.animals.filter((animal) => animal.weightGrams > 0).length}
              </div>
              <div className="text-[11px] text-[var(--workspace-muted)]">
                {preview.careLogs.length} care logs · {preview.tasks.length} scheduled chores
              </div>
            </div>

            <div className="p-3 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]">
              <div className="text-[var(--workspace-muted)]">Matched Photos</div>
              <div className="font-mono text-lg font-semibold tabular-nums mt-0.5">
                {preview.stagedPhotos.length}
              </div>
              <div className="text-[11px] text-[var(--workspace-muted)]">
                {preview.stagedPhotos.length > 0
                  ? `${formatByteSizePure(rawStagedPhotoBytes)} raw`
                  : preview.deferredMediaCount > 0
                    ? `${preview.deferredMediaCount} unmatched`
                    : 'None in ZIP'}
              </div>
            </div>
          </div>

          {preview.speciesDetected.length > 0 && (
            <div className="text-xs text-[var(--workspace-muted)]">
              <strong>Isolated Species Detected:</strong>{' '}
              <span className="text-[var(--workspace-ink)]">
                {preview.speciesDetected.join(', ')}
              </span>
            </div>
          )}

          {/* Said before the commit, not after: an import replaces that species' sample herd. */}
          {(() => {
            const rows = preview.speciesDetected
              .map((name) => ({ name, count: countSpeciesTestingRecords(snapshot, name) }))
              .filter((row) => row.count > 0);
            if (rows.length === 0) return null;
            const total = rows.reduce((sum, row) => sum + row.count, 0);
            return (
              <div
                role="note"
                className="p-3 rounded-xl bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)] text-[11px] text-[var(--workspace-ink)]"
              >
                <strong>Sample data will be replaced:</strong> importing{' '}
                {rows.map((row) => row.name).join(', ')} will replace{' '}
                {rows
                  .map(
                    (row) =>
                      `${row.count.toLocaleString()} sample ${row.name} record${row.count === 1 ? '' : 's'}`
                  )
                  .join(', ')}{' '}
                ({total.toLocaleString()} total). Other species keep their sample data.
              </div>
            );
          })()}


          <ImportMappingSection snapshot={snapshot} deviceCapabilityAssessment={deviceCapabilityAssessment} baseId={baseId} csvColumnMapping={csvColumnMapping} setCsvColumnMapping={setCsvColumnMapping} createPlaceholdersForUnlinked={createPlaceholdersForUnlinked} setCreatePlaceholdersForUnlinked={setCreatePlaceholdersForUnlinked} importAndOptimizePhotos={importAndOptimizePhotos} importPreset={importPreset} setImportPreset={setImportPreset} preview={preview} previewDataIntegritySummary={previewDataIntegritySummary} handleCsvColumnSelectionChange={handleCsvColumnSelectionChange} />

          <ImportReviewSection baseId={baseId} conflictSelections={conflictSelections} expandedConflictIds={expandedConflictIds} setExpandedConflictIds={setExpandedConflictIds} archiveOverrides={archiveOverrides} setArchiveOverrides={setArchiveOverrides} showImportLifecycleList={showImportLifecycleList} setShowImportLifecycleList={setShowImportLifecycleList} importAndOptimizePhotos={importAndOptimizePhotos} setImportAndOptimizePhotos={setImportAndOptimizePhotos} importPreset={importPreset} setImportPreset={setImportPreset} photoProgress={photoProgress} notePhotoFilenames={notePhotoFilenames} setNotePhotoFilenames={setNotePhotoFilenames} preview={preview} rawStagedPhotoBytes={rawStagedPhotoBytes} totalContradictingFieldsCount={totalContradictingFieldsCount} updateCustomSpeciesField={updateCustomSpeciesField} setFieldChoice={setFieldChoice} setAllChoicesForAnimal={setAllChoicesForAnimal} setAllChoicesBulk={setAllChoicesBulk} />

          <ImportCommitSection showDiagnostics={showDiagnostics} setShowDiagnostics={setShowDiagnostics} copiedReport={copiedReport} manualCopyDiagnostic={manualCopyDiagnostic} isImporting={isImporting} importAndOptimizePhotos={importAndOptimizePhotos} photoProgress={photoProgress} preview={preview} handleCopyDiagnostic={handleCopyDiagnostic} handleCommit={handleCommit} hasImportableRecords={hasImportableRecords} />
        </div>
      )}
    </>
  );
}
