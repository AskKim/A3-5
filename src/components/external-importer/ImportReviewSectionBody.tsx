/**
 * PART 1 — FOR HUMANS: Lifecycle list, custom-species card, conflict resolver, photo optimisation notices and progress bar.
 * PART 2 — FOR AI / DEVELOPERS: Lifecycle list, custom-species card, conflict resolver, photo optimisation notices and progress bar.
 */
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
  if (!props.preview) return null;
  const reviewProps = props as ImportReviewSectionProps & { preview: NonNullable<ImportReviewSectionProps['preview']> };

  return (
    <>
      {ActiveArchivedSection(reviewProps)}
      {NewSpeciesSection(reviewProps)}
      {LikelyMatchesSection(reviewProps)}
      {MatchedExistingNotice(reviewProps)}
      {ConflictsSection(reviewProps)}
      {StagedPhotosSection(reviewProps)}
      {DeferredMediaSection(reviewProps)}
      {ReviewWarningsSection(reviewProps)}
    </>
  );
}
