/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: what the staged files will bring in, before anything is written.
 * PART 2 — FOR AI / DEVELOPERS: the preview card and its summary grid; it mounts the mapping, review and commit sections.
 */
import { CLASSES } from '../hub/hubClasses';
import { Suspense, useEffect, useRef, type ComponentProps } from 'react';
import { InlineChunkBoundary, retryableLazyNamedRoute } from '@utils/lazyRoute';
import { STARTER_CSV_REAL_ANIMALS_SENTENCE, matchesStarterCsvHeaders } from '../../domain/importers/csvStarterTemplate';
import { ImportCommitSection } from './ImportCommitSection';

// Both sections render only after a file is staged into a preview, so they load together on that
// first preview instead of with the Import/Export Hub's first paint.
const ImportPreviewSections = retryableLazyNamedRoute<
  ComponentProps<typeof import('./ImportReviewSection')['ImportPreviewSections']>
>(() => import('./ImportReviewSection'), 'ImportPreviewSections', 'import preview sections');
import {
  formatByteSizePure,
} from '../../domain/imageOptimizationSpec';
import {
  countSpeciesTestingAnimals,
  countSpeciesTestingRecords,
  formatCountNoun,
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
  | 'sampleParentChoice'
  | 'setSampleParentChoice'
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
  | 'markNewPedigreePending'
  | 'setMarkNewPedigreePending'
>;
export function ImportPreviewSection(props: ImportPreviewSectionProps) {
  const { snapshot, deviceCapabilityAssessment, baseId, conflictSelections, likelyMatchChoices, setLikelyMatchChoice, expandedConflictIds, setExpandedConflictIds, archiveOverrides, setArchiveOverrides, showImportLifecycleList, setShowImportLifecycleList, csvColumnMapping, setCsvColumnMapping, createPlaceholdersForUnlinked, setCreatePlaceholdersForUnlinked, showDiagnostics, setShowDiagnostics, copiedReport, manualCopyDiagnostic, isImporting, importAndOptimizePhotos, setImportAndOptimizePhotos, importPreset, setImportPreset, photoProgress, notePhotoFilenames, setNotePhotoFilenames, preview, sampleParentChoice, setSampleParentChoice, rawStagedPhotoBytes, totalContradictingFieldsCount, previewDataIntegritySummary, updateCustomSpeciesField, setFieldChoice, setAllChoicesForAnimal, setAllChoicesBulk, handleCopyDiagnostic, handleCsvColumnSelectionChange, commitImportPreview, hasImportableRecords } = props;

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
  // The 15 starter headers decide. A file name is only a fallback for a preview built before the
  // column headers were kept, so a renamed starter file is still recognised.
  const starterHeadersFound =
    preview?.csvTables?.some((table) =>
      matchesStarterCsvHeaders(table.columns.map((column) => column.header))
    ) ?? false;
  const isStarterTemplatePreview =
    preview !== null &&
    (starterHeadersFound ||
      ((preview.csvTables?.length ?? 0) === 0 &&
        preview.archiveNames.some((name) => /^free-pedigree-.*template\\.csv$/i.test(name))));
  const hasOtherSpeciesSampleData =
    preview !== null &&
    snapshot.speciesProfiles.some(
      (profile) =>
        !preview.speciesDetected.some((name) => isSameSpecies(name, profile.name)) &&
        countSpeciesTestingRecords(snapshot, profile.name) > 0
    );

  // \"Litters\" is rabbit wording. A file with one species takes that species' own birth word
  // (Kidding, Calving, Lambing); a file with several species, or a species with no profile yet,
  // says \"Births\".
  const previewBirthLabel = (() => {
    const names = preview?.speciesDetected ?? [];
    if (names.length !== 1) return 'Births';
    const profile = snapshot.speciesProfiles.find((entry) => isSameSpecies(entry.name, names[0]));
    const word = profile?.birthEventLabel?.trim();
    return word ? `${word}s` : 'Births';
  })();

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
          className=\"border-t border-[var(--workspace-border)] pt-4 space-y-3.5 scroll-mt-20\"
        >
          <div className=\"grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-base\">
            {(
              [
                [
                  'Animals & Ancestors',
                  preview.animals.length,
                  `${formatCountNoun(preview.parentLinksResolved, 'parent link')}${
                    preview.matchedExistingAnimalsCount > 0
                      ? ` · ${formatCountNoun(preview.matchedExistingAnimalsCount, 'matched existing animal')}`
                      : ''
                  }`,
                ],
                [
                  `Breedings / ${previewBirthLabel}`,
                  preview.breedings.length,
                  formatCountNoun(preview.cages.length, 'group/location'),
                ],
                // A spreadsheet's weights arrive on the animals and add no care row, so the big
                // number counts the weights the preview holds; care rows have their own number.
                [
                  'Weights and care',
                  preview.animals.filter((animal) => animal.weightGrams > 0).length,
                  `${formatCountNoun(preview.careLogs.length, 'care log')} · ${formatCountNoun(preview.tasks.length, 'scheduled task')}`,
                ],
                [
                  'Photos matched',
                  preview.stagedPhotos.length,
                  preview.stagedPhotos.length > 0
                    ? `${formatByteSizePure(rawStagedPhotoBytes)} raw`
                    : preview.deferredMediaCount > 0
                      ? `${preview.deferredMediaCount} unmatched`
                      : 'No photos in this file',
                ],
              ] as const
            ).map(([label, value, detail]) => (
              <div
                key={label}
                className={`p-3 ${CLASSES.m} ${CLASSES.a}`}
              >
                <div className=\"text-[var(--workspace-muted)]\">{label}</div>
                <div className=\"font-mono text-lg font-semibold tabular-nums mt-0.5\">{value}</div>
                <div className={CLASSES.b}>{detail}</div>
              </div>
            ))}
          </div>

          {preview.speciesDetected.length > 0 && (
            <div className={CLASSES.b}>
              <strong>Species in this file:</strong>{' '}
              <span className=\"text-[var(--workspace-ink)]\">
                {preview.speciesDetected.join(', ')}
              </span>
            </div>
          )}

          {isStarterTemplatePreview && (
            <div
              role=\"note\"
              className={`p-3 rounded-xl ${CLASSES.c} text-base ${CLASSES.R}`}
            >
              {STARTER_CSV_REAL_ANIMALS_SENTENCE}
            </div>
          )}

          {/* Said before the commit, not after: an import replaces that species' sample herd. */}
          {replacingSampleData && (
            <div
              role=\"note\"
              className={`p-3 rounded-xl ${CLASSES.k} ${CLASSES.x}`}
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


          {/* Flagged before the commit, with the keeper's choice: an imported animal a sample
              parent would make sample data is never deleted or taken over silently. */}
          {preview.sampleParentImpact &&
            (preview.sampleParentImpact.animals.length > 0 ||
              preview.sampleParentImpact.breedingCount > 0) && (
              <div
                role=\"group\"
                aria-label=\"Sample parent choice\"
                className={`p-3 rounded-xl ${CLASSES.c} space-y-2`}
              >
                <p>{preview.sampleParentImpact.warning}</p>
                {(
                  [
                    [
                      'keep-mine',
                      'Keep them as my animals (recommended)',
                      'Sample links cleared; matched sample rows become their own records; sample-parent breedings left out.',
                    ],
                    [
                      'keep-as-sample',
                      'Keep the sample link — they become sample data too',
                      'Sample parents stay.',
                    ],
                    [
                      'skip',
                      'Skip the flagged animals',
                      'Flagged animals and sample-parent breedings stay out.',
                    ],
                  ] as const
                ).map(([value, label, detail]) => (
                  <label key={value} className=\"flex gap-2 items-start cursor-pointer\">
                    <input
                      type=\"radio\"
                      name=\"sample-parent-choice\"
                      value={value}
                      checked={sampleParentChoice === value}
                      onChange={() => setSampleParentChoice(value)}
                      className=\"mt-1\"
                    />
                    <span>
                      <strong>{label}.</strong> {detail}
                    </span>
                  </label>
                ))}
              </div>
            )}

          <InlineChunkBoundary label=\"the import preview sections\">
            <Suspense fallback={null}>
              <ImportPreviewSections
                mapping={{ snapshot, deviceCapabilityAssessment, baseId, csvColumnMapping, setCsvColumnMapping, createPlaceholdersForUnlinked, setCreatePlaceholdersForUnlinked, importAndOptimizePhotos, importPreset, setImportPreset, preview, previewDataIntegritySummary, handleCsvColumnSelectionChange }}
                review={{ baseId, conflictSelections, likelyMatchChoices, setLikelyMatchChoice, expandedConflictIds, setExpandedConflictIds, archiveOverrides, setArchiveOverrides, showImportLifecycleList, setShowImportLifecycleList, importAndOptimizePhotos, setImportAndOptimizePhotos, importPreset, setImportPreset, photoProgress, notePhotoFilenames, setNotePhotoFilenames, preview, rawStagedPhotoBytes, totalContradictingFieldsCount, updateCustomSpeciesField, setFieldChoice, setAllChoicesForAnimal, setAllChoicesBulk, replacingSampleData }}
              />
            </Suspense>
          </InlineChunkBoundary>

          <ImportCommitSection showDiagnostics={showDiagnostics} setShowDiagnostics={setShowDiagnostics} copiedReport={copiedReport} manualCopyDiagnostic={manualCopyDiagnostic} isImporting={isImporting} importAndOptimizePhotos={importAndOptimizePhotos} photoProgress={photoProgress} preview={preview} handleCopyDiagnostic={handleCopyDiagnostic} commitImportPreview={commitImportPreview} hasImportableRecords={hasImportableRecords} markNewPedigreePending={props.markNewPedigreePending} setMarkNewPedigreePending={props.setMarkNewPedigreePending} />
        </div>
      )}
    </>
  );
}
