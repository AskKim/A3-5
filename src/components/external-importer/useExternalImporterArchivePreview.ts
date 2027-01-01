/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Off-thread archive parsing state for the external importer.
 * PART 2 — FOR AI / DEVELOPERS: Extracted module; see parent panel/hook for wiring.
 */

import { useEffect, useRef, useState } from 'react';
import {
  parseExternalImportOffThread,
} from '../../app/ports/offThreadWorkerClient';
import { isAppRouteEnabled } from '../../app/ModuleHider';
import type {
  CsvColumnMappingSelection,
  CustomSpeciesImportOverride,
  PlatformImportPreview,
  RawArchiveInput,
  SampleParentImportChoice,
} from '../../domain/importers/importerTypes';
import type { CsvDateWindow } from '../../domain/importers/csvDateWindow';
import type { WorkspaceSnapshot } from '../../domain/models';
import { describeExternalImportFailure } from './externalImporterMessages';
import { hasZipMagic } from '../../domain/inputSanitization';

export function useExternalImporterArchivePreview(
  stagedArchives: RawArchiveInput[],
  importerId: string,
  snapshot: WorkspaceSnapshot,
  fallbackSpecies: string,
  customSpeciesOverrides: Record<string, CustomSpeciesImportOverride>,
  notePhotoFilenames: boolean,
  csvColumnMapping: Record<string, CsvColumnMappingSelection>,
  createPlaceholdersForUnlinked: boolean,
  csvDateWindow: CsvDateWindow | null,
  setEmptyFilesNotice: (message: string | null) => void,
  externalOcrPreviewKey: string | null | undefined,
  clearForExternalOcrPreview: () => void
) {
  const [archivePreview, setArchivePreview] = useState<PlatformImportPreview | null>(null);
  // The keeper's choice for imported animals a sample parent would make sample data. The safe
  // default keeps them as the keeper's; the preview section offers the other two choices.
  const [sampleParentChoice, setSampleParentChoice] =
    useState<SampleParentImportChoice>('keep-mine');
  const [previewParseError, setPreviewParseError] = useState<string | null>(null);
  const [isParsingArchive, setIsParsingArchive] = useState(false);
  const parseRequestSeqRef = useRef(0);

  useEffect(() => {
    if (externalOcrPreviewKey) {
      clearForExternalOcrPreview();
      setSampleParentChoice('keep-mine');
    }
  }, [externalOcrPreviewKey]);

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
        const failingBytes = stagedArchives[stagedArchives.length - 1]?.bytes;
        setPreviewParseError(
          describeExternalImportFailure(
            'parse',
            stagedArchives[stagedArchives.length - 1]?.fileName ?? '',
            err,
            failingBytes ? hasZipMagic(failingBytes) : undefined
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

  return [
    archivePreview,
    setArchivePreview,
    sampleParentChoice,
    setSampleParentChoice,
    previewParseError,
    setPreviewParseError,
    isParsingArchive,
    setIsParsingArchive,
    parseRequestSeqRef,
  ] as const;
}
