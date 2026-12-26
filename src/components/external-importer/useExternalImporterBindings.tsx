/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: every behavior behind the importer, kept in one place so the sections stay presentational.
 * PART 2 — FOR AI / DEVELOPERS: props, state, parsers, probes, locks and handlers returned as typed bindings.
 *
 * Composes the concern units (platform, species menu, review options, staging/parsing, review
 * choices and commit) and returns the same bindings object the sections already read.
 */

import { useRef, type MutableRefObject } from 'react';
import type { ExternalImporterPanelProps } from './externalImporterTypes';
import {
  type ExternalImporterChoiceReset,
  useExternalImporterParsing,
} from './useExternalImporterParsing';
import { useExternalImporterPlatform } from './useExternalImporterPlatform';
import { useExternalImporterSpeciesMenu } from './useExternalImporterSpeciesMenu';
import { useExternalImporterConflictChoices } from './useExternalImporterConflictChoices';
import { useExternalImporterOptions } from './useExternalImporterOptions';
import { useExternalImporterCommit } from './useExternalImporterCommit';

export {
  describeExternalImportFailure,
  describeImportLeftOutRows,
} from './externalImporterMessages';

export type ExternalImporterBindings = ReturnType<typeof useExternalImporterBindings>;

export function useExternalImporterBindings(props: ExternalImporterPanelProps) {
  const {
    snapshot,
    activeSpeciesName,
    deviceCapabilityAssessment,
    externalOcrPreview = null,
    onClearExternalOcrPreview,
    availablePlatformIds,
    onCommitImport,
  } = props;

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const choiceResetRef = useRef<ExternalImporterChoiceReset>({
    clearConflictChoices: () => {},
    clearArchiveOverrides: () => {},
  });
  const optionsHookRef = useRef<{
    preview: ReturnType<typeof useExternalImporterParsing>['preview'];
    setParseError: (message: string | null) => void;
  }>({
    preview: null,
    setParseError: () => {},
  });

  const platform = useExternalImporterPlatform(availablePlatformIds);
  const species = useExternalImporterSpeciesMenu(snapshot, activeSpeciesName);
  const options = useExternalImporterOptions(
    snapshot,
    activeSpeciesName,
    species.fallbackSpecies,
    optionsHookRef as MutableRefObject<{
      preview: ReturnType<typeof useExternalImporterParsing>['preview'];
      setParseError: (message: string | null) => void;
    }>
  );
  const parsing = useExternalImporterParsing(
    props,
    platform.importer.id,
    platform.platformImporters,
    species.fallbackSpecies,
    options.customSpeciesOverrides,
    options.notePhotoFilenames,
    options.csvColumnMapping,
    options.createPlaceholdersForUnlinked,
    options.csvDateWindow,
    platform.setSelectedPlatformId,
    options.setCsvColumnMapping,
    choiceResetRef
  );
  const conflicts = useExternalImporterConflictChoices(
    parsing.preview,
    snapshot.animals
  );
  const { setLikelyMatchChoices: _setLikelyMatchChoices, ...parsingRest } = parsing;
  void _setLikelyMatchChoices;

  choiceResetRef.current = {
    clearConflictChoices: () => conflicts.setConflictSelections({}),
    clearArchiveOverrides: () => conflicts.setArchiveOverrides({}),
  };
  optionsHookRef.current = {
    preview: parsing.preview,
    setParseError: parsing.setParseError,
  };

  const commit = useExternalImporterCommit(
    props,
    parsing.preview,
    parsing.stagedArchives,
    options.csvColumnMapping,
    conflicts.conflictSelections,
    conflicts.archiveOverrides,
    parsing.sampleParentChoice,
    options.importAndOptimizePhotos,
    options.importPreset,
    parsing.setParseError,
    parsing.setStagedArchives,
    options.setCsvColumnMapping,
    conflicts.setConflictSelections,
    parsing.setLikelyMatchChoices,
    conflicts.setArchiveOverrides,
    parsing.setSampleParentChoice,
    options.setShowImportLifecycleList,
    options.setShowDiagnostics
  );

  const { setImportReceipt: _setImportReceipt, ...commitRest } = commit;
  void _setImportReceipt;

  return {
    snapshot,
    activeSpeciesName,
    deviceCapabilityAssessment,
    externalOcrPreview,
    onClearExternalOcrPreview,
    availablePlatformIds,
    onCommitImport,
    ...platform,
    ...species,
    ...options,
    ...conflicts,
    ...parsingRest,
    ...commitRest,
    fileInputRef,
  };
}
