/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Lifecycle list, custom-species card, conflict resolver, photo optimisation notices and progress bar.
 */
import type { ExternalImporterBindings } from './useExternalImporterBindings';
import { ActiveArchivedSection } from './importReview/ActiveArchivedSection';
import { NewSpeciesSection } from './importReview/NewSpeciesSection';
import { LikelyMatchesSection } from './importReview/LikelyMatchesSection';
import { MatchedExistingNotice } from './importReview/MatchedExistingNotice';
import { ConflictsSection } from './importReview/ConflictsSection';
import { StagedPhotosSection } from './importReview/StagedPhotosSection';
import { DeferredMediaSection } from './importReview/DeferredMediaSection';
import { ReviewWarningsSection } from './importReview/ReviewWarningsSection';

type ImportReviewSectionProps = Pick<
  ExternalImporterBindings,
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
  | 'updateCustomSpeciesField'
  | 'setFieldChoice'
  | 'setAllChoicesForAnimal'
  | 'setAllChoicesBulk'
> & { replacingSampleData?: boolean };

export function ImportReviewSectionBody(props: ImportReviewSectionProps) {
  const { baseId, conflictSelections, likelyMatchChoices, setLikelyMatchChoice, expandedConflictIds, setExpandedConflictIds, archiveOverrides, setArchiveOverrides, showImportLifecycleList, setShowImportLifecycleList, importAndOptimizePhotos, setImportAndOptimizePhotos, importPreset, setImportPreset, photoProgress, notePhotoFilenames, setNotePhotoFilenames, preview, rawStagedPhotoBytes, totalContradictingFieldsCount, updateCustomSpeciesField, setFieldChoice, setAllChoicesForAnimal, setAllChoicesBulk, replacingSampleData = false } = props;

  if (!preview) return null;

  return (
    <>
      <ActiveArchivedSection
        preview={preview}
        archiveOverrides={archiveOverrides}
        setArchiveOverrides={setArchiveOverrides}
        showImportLifecycleList={showImportLifecycleList}
        setShowImportLifecycleList={setShowImportLifecycleList}
      />
      <NewSpeciesSection
        preview={preview}
        baseId={baseId}
        updateCustomSpeciesField={updateCustomSpeciesField}
      />
      <LikelyMatchesSection
        preview={preview}
        likelyMatchChoices={likelyMatchChoices}
        setLikelyMatchChoice={setLikelyMatchChoice}
      />
      <MatchedExistingNotice preview={preview} replacingSampleData={replacingSampleData} />
      <ConflictsSection
        preview={preview}
        conflictSelections={conflictSelections}
        expandedConflictIds={expandedConflictIds}
        setExpandedConflictIds={setExpandedConflictIds}
        setFieldChoice={setFieldChoice}
        setAllChoicesForAnimal={setAllChoicesForAnimal}
        setAllChoicesBulk={setAllChoicesBulk}
        totalContradictingFieldsCount={totalContradictingFieldsCount}
      />
      <StagedPhotosSection
        preview={preview}
        importAndOptimizePhotos={importAndOptimizePhotos}
        setImportAndOptimizePhotos={setImportAndOptimizePhotos}
        importPreset={importPreset}
        setImportPreset={setImportPreset}
        photoProgress={photoProgress}
        rawStagedPhotoBytes={rawStagedPhotoBytes}
      />
      <DeferredMediaSection
        preview={preview}
        notePhotoFilenames={notePhotoFilenames}
        setNotePhotoFilenames={setNotePhotoFilenames}
      />
      <ReviewWarningsSection warnings={preview.warnings} replacingSampleData={replacingSampleData} />
    </>
  );
}
