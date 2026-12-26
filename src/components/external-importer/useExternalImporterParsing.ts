/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Staging the picked files, parsing them off the main thread, and the live preview the importer reviews.
 * PART 2 — FOR AI / DEVELOPERS: Staging and parsing concern split out of `useExternalImporterBindings`.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { loadPendingKeeperAction } from '../../hooks/workspaceStore/pendingKeeperActionLazy';
import { isAppRouteEnabled } from '../../app/ModuleHider';
import { parseExternalImportOffThread } from '../../app/ports/offThreadWorkerClient';
import type {
  PlatformImportPreview,
  SampleParentImportChoice,
} from '../../domain/importers/importerTypes';
import type { LikelyMatchChoice } from '../../domain/importers/conflictResolver';
import {
  describeExternalImportFailure,
  likelyMatchSkippedIds,
} from './externalImporterMessages';
import {
  useExternalImporterStaging,
  type ExternalImporterChoiceReset,
  type ExternalImporterParsingInput,
} from './useExternalImporterStaging';

export type { ExternalImporterChoiceReset } from './useExternalImporterStaging';

export function useExternalImporterParsing(
  props: ExternalImporterParsingInput[0],
  importerId: ExternalImporterParsingInput[1],
  platformImporters: ExternalImporterParsingInput[2],
  fallbackSpecies: ExternalImporterParsingInput[3],
  customSpeciesOverrides: ExternalImporterParsingInput[4],
  notePhotoFilenames: ExternalImporterParsingInput[5],
  csvColumnMapping: ExternalImporterParsingInput[6],
  createPlaceholdersForUnlinked: ExternalImporterParsingInput[7],
  csvDateWindow: ExternalImporterParsingInput[8],
  setSelectedPlatformId: ExternalImporterParsingInput[9],
  setCsvColumnMapping: ExternalImporterParsingInput[10],
  choiceResetRef: ExternalImporterParsingInput[11]
) {
  const { snapshot, externalOcrPreview, onClearExternalOcrPreview, nativeCsvSeed } = props;

  const [archivePreview, setArchivePreview] = useState<PlatformImportPreview | null>(null);
  const [sampleParentChoice, setSampleParentChoice] =
    useState<SampleParentImportChoice>('keep-mine');
  const [previewParseError, setPreviewParseError] = useState<string | null>(null);
  const [isParsingArchive, setIsParsingArchive] = useState(false);
  const parseRequestSeqRef = useRef(0);
  const [likelyMatchChoices, setLikelyMatchChoices] = useState<Record<string, LikelyMatchChoice>>({});

  const setLikelyMatchChoice = (animalId: string, choice: LikelyMatchChoice) => {
    setLikelyMatchChoices((prev) => ({ ...prev, [animalId]: choice }));
  };

  const clearChoiceResets = () => {
    setLikelyMatchChoices({});
    choiceResetRef.current.clearConflictChoices();
    choiceResetRef.current.clearArchiveOverrides();
  };

  const {
    stagedArchives,
    setStagedArchives,
    parseError,
    setParseError,
    emptyFilesNotice,
    setEmptyFilesNotice,
    handleStageFiles,
  } = useExternalImporterStaging(
    props.onImportAttempted,
    onClearExternalOcrPreview,
    () => setLikelyMatchChoices({})
  );

  // The native door in 2A hands the app's own roster CSV here: it opens the spreadsheet reader and
  // replaces any earlier staged files, so the keeper reviews and merges it in this one panel.
  const lastNativeCsvSeedRef = useRef<string | null>(null);
  useEffect(() => {
    if (!nativeCsvSeed || lastNativeCsvSeedRef.current === nativeCsvSeed.key) return;
    if (!platformImporters.some((entry) => entry.id === 'universal-pedigree')) return;
    lastNativeCsvSeedRef.current = nativeCsvSeed.key;
    setSelectedPlatformId('universal-pedigree');
    setCsvColumnMapping({});
    clearChoiceResets();
    const file = nativeCsvSeed.file;
    const list = { 0: file, length: 1, item: () => file } as unknown as FileList;
    void handleStageFiles(list, { replaceStaged: true });
  }, [nativeCsvSeed, platformImporters]);

  useEffect(() => {
    if (externalOcrPreview?.key) {
      setStagedArchives([]);
      setCsvColumnMapping({});
      clearChoiceResets();
      setSampleParentChoice('keep-mine');
      setParseError(null);
    }
  }, [externalOcrPreview?.key]);

  useEffect(() => {
    const reqId = ++parseRequestSeqRef.current;
    if (stagedArchives.length === 0) {
      setArchivePreview(null);
      setPreviewParseError(null);
      setIsParsingArchive(false);
      setEmptyFilesNotice(null);
      return;
    }

    let cancelled = false;
    setIsParsingArchive(true);
    setPreviewParseError(null);

    const runOptions = {
      fallbackSpeciesName: fallbackSpecies.trim() || 'Rabbit',
      customSpeciesOverrides,
      appendDeferredImageFilenamesToNotes: notePhotoFilenames,
      csvColumnMapping:
        Object.keys(csvColumnMapping).length > 0 ? csvColumnMapping : undefined,
      createPlaceholderAncestorsForUnlinked: createPlaceholdersForUnlinked,
      ...(csvDateWindow ? { csvDateWindow } : {}),
      ocrScannerEnabled: isAppRouteEnabled('ocr-parser'),
    };
    void parseExternalImportOffThread(importerId, stagedArchives, snapshot, runOptions)
      .then((parsed) => {
        if (cancelled || parseRequestSeqRef.current !== reqId) return;
        setArchivePreview(parsed);
        setPreviewParseError(null);
      })
      .catch((err: unknown) => {
        if (cancelled || parseRequestSeqRef.current !== reqId) return;
        setArchivePreview(null);
        // The sentence names the file the keeper just added, the one whose parse this is; naming
        // the first staged file told them a file that had already parsed was the broken one.
        setPreviewParseError(
          describeExternalImportFailure(
            'parse',
            stagedArchives[stagedArchives.length - 1]?.fileName ?? '',
            err
          )
        );
      })
      .finally(() => {
        if (!cancelled && parseRequestSeqRef.current === reqId) {
          setIsParsingArchive(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    stagedArchives,
    importerId,
    snapshot,
    fallbackSpecies,
    customSpeciesOverrides,
    notePhotoFilenames,
    csvColumnMapping,
    createPlaceholdersForUnlinked,
    csvDateWindow,
  ]);

  const rawPreview = stagedArchives.length > 0 ? archivePreview : externalOcrPreview?.preview ?? null;
  // A likely-match row starts on Skip, so it leaves the commit list until the keeper chooses Import.
  const preview = useMemo(() => {
    const skipped = likelyMatchSkippedIds(rawPreview?.likelyMatches, likelyMatchChoices);
    if (!rawPreview || skipped.size === 0) return rawPreview;
    return {
      ...rawPreview,
      animals: rawPreview.animals.filter((a) => !skipped.has(a.id)),
      stagedPhotos: rawPreview.stagedPhotos.filter((p) => !skipped.has(p.animalId)),
    };
  }, [rawPreview, likelyMatchChoices]);
  const effectiveParseError = parseError || previewParseError;

  // An open review, photo optimisation or merge can be cut off by a tab close. The mark is cleared
  // on cancel, preview replace, unmount, or a successful commit that clears the preview.
  const hasPreview = preview !== null;
  useEffect(() => {
    if (!hasPreview) return;
    void loadPendingKeeperAction().then((m) => m.b('import', snapshot));
    return () => {
      void loadPendingKeeperAction().then((m) => m.c());
    };
  }, [hasPreview, snapshot]);

  return {
    archivePreview,
    effectiveParseError,
    emptyFilesNotice,
    handleStageFiles,
    isParsingArchive,
    likelyMatchChoices,
    parseError,
    parseRequestSeqRef,
    preview,
    previewParseError,
    sampleParentChoice,
    setArchivePreview,
    setIsParsingArchive,
    setLikelyMatchChoice,
    setLikelyMatchChoices,
    setParseError,
    setPreviewParseError,
    setSampleParentChoice,
    setStagedArchives,
    stagedArchives,
  };
}
