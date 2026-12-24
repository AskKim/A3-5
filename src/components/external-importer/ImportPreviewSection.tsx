/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: what the staged files will bring in, before anything is written.
 * PART 2 — FOR AI / DEVELOPERS: the preview card and its summary grid; it mounts the mapping, review and commit sections.
 */
import { useEffect, useRef } from 'react';
import { ImportMappingSection } from './ImportMappingSection';
import { STARTER_CSV_REAL_ANIMALS_SENTENCE } from '../../domain/importers/csvStarterTemplate';
import { ImportReviewSection } from './ImportReviewSection';
import { ImportCommitSection } from './ImportCommitSection';
import {
  formatByteSizePure,
} from '../../domain/imageOptimizationSpec';
import {
  countSpeciesTestingAnimals,
  countSpeciesTestingRecords,
  isSameSpecies,
} from '../../domain/models';
import type {
  ExternalImporterBindings,
} from './useExternalImporterBindings';

type ImportPreviewSectionProps = Pick<
  ExternalImporterBindings,
  | 'snapshot'
  | 'deviceCapabilityAssessment'
  | 'baseId'
  | 'conflictSelections'
  | 'likelyMatchChoices'
  | 'setLikelyMatchChoice'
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
  | 'commitImportPreview'
  | 'hasImportableRecords'
>;
export function ImportPreviewSection(props: ImportPreviewSectionProps) {
  const { snapshot, deviceCapabilityAssessment, baseId, conflictSelections, likelyMatchChoices, setLikelyMatchChoice, expandedConflictIds, setExpandedConflictIds, archiveOverrides, setArchiveOverrides, showImportLifecycleList, setShowImportLifecycleList, csvColumnMapping, setCsvColumnMapping, createPlaceholdersForUnlinked, setCreatePlaceholdersForUnlinked, showDiagnostics, setShowDiagnostics, copiedReport, manualCopyDiagnostic, isImporting, importAndOptimizePhotos, setImportAndOptimizePhotos, importPreset, setImportPreset, photoProgress, notePhotoFilenames, setNotePhotoFilenames, preview, rawStagedPhotoBytes, totalContradictingFieldsCount, previewDataIntegritySummary, updateCustomSpeciesField, setFieldChoice, setAllChoicesForAnimal, setAllChoicesBulk, handleCopyDiagnostic, handleCsvColumnSelectionChange, commitImportPreview, hasImportableRecords } = props;

  const sampleReplacementRows = preview
    ? preview.speciesDetected
        .map((name) => {
          const count = countSpeciesTestingRecords(snapshot, name);
          if (count === 0) return null;
          const animals = countSpeciesTestingAnimals(snapshot, name);
          return {
            name,
            count,
            animals,
            otherRecords: Math.max(0, count - animals),
            fileAnimals: preview.animals.filter((animal) => isSameSpecies(animal.species, name))
              .length,
          };
        })
        .filter((row): row is NonNullable<typeof row> => row !== null)
    : [];
  const replacingSampleData = sampleReplacementRows.length > 0;
  const isStarterTemplatePreview =
    preview !== null &&
    preview.archiveNames.some((name) => /^free-pedigree-.*template\.csv$/i.test(name));
  const hasOtherSpeciesSampleData =
    preview !== null &&
    snapshot.speciesProfiles.some(
      (profile) =>
        !preview.speciesDetected.some((name) => isSameSpecies(name, profile.name)) &&
        countSpeciesTestingRecords(snapshot, profile.name) > 0
    );

  // A staged 2B file opens its preview above the fold: bring the summary into view and put focus
  // on it, so the keeper reviews what arrived instead of staying at the top of a 3,800 px page.
  const previewRef = useRef<HTMLDivElement | null>(null);
  const previewKey = preview ? preview.archiveNames.join('|') : '';
  const shownPreviewKeyRef = useRef('');
  useEffect(() => {
    if (previewKey && previewKey !== shownPreviewKeyRef.current) {
      previewRef.current?.scrollIntoView?.({ block: 'start' });
      previewRef.current?.focus?.({ preventScroll: true });
    }
    shownPreviewKeyRef.current = previewKey;
  }, [previewKey]);

  return (
    <>
      {preview && (
        <div
          ref={previewRef}
          tabIndex={-1}
          className="border-t border-[var(--workspace-border)] pt-4 space-y-3.5 scroll-mt-20"
        >
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-base">
            <div className="p-3 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]">
              <div className="text-[var(--workspace-muted)]">Animals &amp; Ancestors</div>
              <div className="font-mono text-lg font-semibold tabular-nums mt-0.5">
                {preview.animals.length}
              </div>
              <div className="text-base text-[var(--workspace-muted)]">
                {preview.parentLinksResolved} parent links
                {preview.matchedExistingAnimalsCount > 0
                  ? ` · ${preview.matchedExistingAnimalsCount} matched existing animal${
                      preview.matchedExistingAnimalsCount === 1 ? '' : 's'
                    }`
                  : ''}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]">
              <div className="text-[var(--workspace-muted)]">Breedings / Litters</div>
              <div className="font-mono text-lg font-semibold tabular-nums mt-0.5">
                {preview.breedings.length}
              </div>
              <div className="text-base text-[var(--workspace-muted)]">
                {preview.cages.length} groups/locations
              </div>
            </div>

            <div className="p-3 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]">
              <div className="text-[var(--workspace-muted)]">Weights and care</div>
              {/* A spreadsheet's weights arrive on the animals and add no care row, so the big number
                  counts the weights the preview holds; the care rows have their own number below. */}
              <div className="font-mono text-lg font-semibold tabular-nums mt-0.5">
                {preview.animals.filter((animal) => animal.weightGrams > 0).length}
              </div>
              <div className="text-base text-[var(--workspace-muted)]">
                {preview.careLogs.length} care logs · {preview.tasks.length} scheduled tasks
              </div>
            </div>

            <div className="p-3 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]">
              <div className="text-[var(--workspace-muted)]">Photos matched</div>
              <div className="font-mono text-lg font-semibold tabular-nums mt-0.5">
                {preview.stagedPhotos.length}
              </div>
              <div className="text-base text-[var(--workspace-muted)]">
                {preview.stagedPhotos.length > 0
                  ? `${formatByteSizePure(rawStagedPhotoBytes)} raw`
                  : preview.deferredMediaCount > 0
                    ? `${preview.deferredMediaCount} unmatched`
                    : 'No photos in this file'}
              </div>
            </div>
          </div>

          {preview.speciesDetected.length > 0 && (
            <div className="text-base text-[var(--workspace-muted)]">
              <strong>Species in this file:</strong>{' '}
              <span className="text-[var(--workspace-ink)]">
                {preview.speciesDetected.join(', ')}
              </span>
            </div>
          )}

          {isStarterTemplatePreview && (
            <div
              role="note"
              className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-base font-medium text-[var(--workspace-ink)]"
            >
              {STARTER_CSV_REAL_ANIMALS_SENTENCE}
            </div>
          )}

          {/* Said before the commit, not after: an import replaces that species' sample herd. */}
          {replacingSampleData && (
            <div
              role="note"
              className="p-3 rounded-xl bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)] text-base text-[var(--workspace-ink)]"
            >
              <strong>Sample data will be replaced:</strong> importing{' '}
              {sampleReplacementRows.map((row) => row.name).join(', ')} will replace{' '}
              {sampleReplacementRows
                .map(
                  (row) =>
                    `${row.count.toLocaleString()} sample ${row.name} record${row.count === 1 ? '' : 's'} (${row.animals.toLocaleString()} sample animal${row.animals === 1 ? '' : 's'} plus ${row.otherRecords.toLocaleString()} other sample record${row.otherRecords === 1 ? '' : 's'})`
                )
                .join(', ')}{' '}
              with the{' '}
              {sampleReplacementRows
                .map(
                  (row) =>
                    `${row.fileAnimals.toLocaleString()} ${row.name} animal${row.fileAnimals === 1 ? '' : 's'}`
                )
                .join(', ')}{' '}
              from this file.
              {hasOtherSpeciesSampleData ? ' Other species keep their sample data.' : ''}
            </div>
          )}


          <ImportMappingSection snapshot={snapshot} deviceCapabilityAssessment={deviceCapabilityAssessment} baseId={baseId} csvColumnMapping={csvColumnMapping} setCsvColumnMapping={setCsvColumnMapping} createPlaceholdersForUnlinked={createPlaceholdersForUnlinked} setCreatePlaceholdersForUnlinked={setCreatePlaceholdersForUnlinked} importAndOptimizePhotos={importAndOptimizePhotos} importPreset={importPreset} setImportPreset={setImportPreset} preview={preview} previewDataIntegritySummary={previewDataIntegritySummary} handleCsvColumnSelectionChange={handleCsvColumnSelectionChange} />

          <ImportReviewSection baseId={baseId} conflictSelections={conflictSelections} likelyMatchChoices={likelyMatchChoices} setLikelyMatchChoice={setLikelyMatchChoice} expandedConflictIds={expandedConflictIds} setExpandedConflictIds={setExpandedConflictIds} archiveOverrides={archiveOverrides} setArchiveOverrides={setArchiveOverrides} showImportLifecycleList={showImportLifecycleList} setShowImportLifecycleList={setShowImportLifecycleList} importAndOptimizePhotos={importAndOptimizePhotos} setImportAndOptimizePhotos={setImportAndOptimizePhotos} importPreset={importPreset} setImportPreset={setImportPreset} photoProgress={photoProgress} notePhotoFilenames={notePhotoFilenames} setNotePhotoFilenames={setNotePhotoFilenames} preview={preview} rawStagedPhotoBytes={rawStagedPhotoBytes} totalContradictingFieldsCount={totalContradictingFieldsCount} updateCustomSpeciesField={updateCustomSpeciesField} setFieldChoice={setFieldChoice} setAllChoicesForAnimal={setAllChoicesForAnimal} setAllChoicesBulk={setAllChoicesBulk} replacingSampleData={replacingSampleData} />

          <ImportCommitSection showDiagnostics={showDiagnostics} setShowDiagnostics={setShowDiagnostics} copiedReport={copiedReport} manualCopyDiagnostic={manualCopyDiagnostic} isImporting={isImporting} importAndOptimizePhotos={importAndOptimizePhotos} photoProgress={photoProgress} preview={preview} handleCopyDiagnostic={handleCopyDiagnostic} commitImportPreview={commitImportPreview} hasImportableRecords={hasImportableRecords} />
        </div>
      )}
    </>
  );
}
