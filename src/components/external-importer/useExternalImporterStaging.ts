/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Picking import files, checking their sizes against the mobile limits, and keeping the staged file tray.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Split out of `useExternalImporterParsing.ts` so the staging concern owns its own imports.
 * Input types and messages are unchanged.
 */
import { useState, type MutableRefObject } from 'react';
import { readBlobAsArrayBuffer } from '@utils/es2018Shims';
import {
  formatReadableByteLimit,
  MAX_CSV_TEXT_BYTES,
  MAX_EXTERNAL_IMPORT_FILES,
  MAX_EXTERNAL_IMPORT_TOTAL_BYTES,
  MAX_ZIP_ARCHIVE_BYTES,
  validateUploadFileSize,
} from '../../domain/inputSanitization';
import type {
  CustomSpeciesImportOverride,
  CsvColumnMappingSelection,
  RawArchiveInput,
} from '../../domain/importers/importerTypes';
import type { CsvDateWindow } from '../../domain/importers/csvDateWindow';
import type { ExternalImporterPanelProps } from './externalImporterTypes';
import { describeExternalImportFailure } from './externalImporterMessages';

export interface ExternalImporterChoiceReset {
  clearConflictChoices: () => void;
  clearArchiveOverrides: () => void;
}

export type ExternalImporterParsingInput = [
  props: ExternalImporterPanelProps,
  importerId: string,
  platformImporters: Array<{ id: string }>,
  fallbackSpecies: string,
  customSpeciesOverrides: Record<string, CustomSpeciesImportOverride>,
  notePhotoFilenames: boolean,
  csvColumnMapping: Record<string, CsvColumnMappingSelection>,
  createPlaceholdersForUnlinked: boolean,
  csvDateWindow: CsvDateWindow | null,
  setSelectedPlatformId: (id: string) => void,
  setCsvColumnMapping: (
    value:
      | Record<string, CsvColumnMappingSelection>
      | ((prev: Record<string, CsvColumnMappingSelection>) => Record<string, CsvColumnMappingSelection>)
  ) => void,
  choiceResetRef: MutableRefObject<ExternalImporterChoiceReset>
];

export interface ExternalImporterStagingDeps {
  onImportAttempted?: () => void;
  onClearExternalOcrPreview?: () => void;
  resetLikelyMatchChoices: () => void;
}

export function useExternalImporterStaging(
  onImportAttempted: (() => void) | undefined,
  onClearExternalOcrPreview: (() => void) | undefined,
  resetLikelyMatchChoices: () => void
) {
  const [stagedArchives, setStagedArchives] = useState<RawArchiveInput[]>([]);
  const [parseError, setParseError] = useState<string | null>(null);
  const [emptyFilesNotice, setEmptyFilesNotice] = useState<string | null>(null);

  const handleStageFiles = async (
    fileList: FileList | null,
    options?: { replaceStaged?: boolean }
  ) => {
    if (!fileList || fileList.length === 0) return;
    setParseError(null);
    setEmptyFilesNotice(null);
    resetLikelyMatchChoices();
    // A file picked for this importer is a new attempt: the restore door's refusal, if one is on
    // screen, belongs to the attempt that raised it and goes now.
    onImportAttempted?.();
    let stagedFileName = '';
    try {
      const pickedFiles = Array.from(fileList);
      const emptyFiles = pickedFiles.filter((f) => f.size === 0);
      const readableFiles = pickedFiles.filter((f) => f.size > 0);
      const quotedEmptyNames = emptyFiles.map((f) => `"${f.name}"`);
      const emptyNamesText =
        quotedEmptyNames.length <= 2
          ? quotedEmptyNames.join(' and ')
          : `${quotedEmptyNames.slice(0, -1).join(', ')} and ${quotedEmptyNames[quotedEmptyNames.length - 1]}`;
      if (readableFiles.length === 0) {
        setParseError(
          `The ${emptyFiles.length === 1 ? 'file' : 'files'} you picked (${emptyNamesText}) ${emptyFiles.length === 1 ? 'is' : 'are'} empty, so pick a file with data instead.`
        );
        return;
      }

      const stagedCount = options?.replaceStaged ? 0 : stagedArchives.length;
      if (stagedCount + readableFiles.length > MAX_EXTERNAL_IMPORT_FILES) {
        setParseError(
          `You can stage up to ${MAX_EXTERNAL_IMPORT_FILES} import files at once to protect mobile memory.`
        );
        return;
      }

      let cumulativeBytes = options?.replaceStaged
        ? 0
        : stagedArchives.reduce((sum, item) => sum + item.bytes.byteLength, 0);
      for (const f of readableFiles) {
        const isZip = f.name.toLowerCase().endsWith('.zip');
        const check = validateUploadFileSize(
          f.name,
          f.size,
          isZip ? MAX_ZIP_ARCHIVE_BYTES : MAX_CSV_TEXT_BYTES,
          isZip ? 'an import .ZIP archive' : 'an import table / pedigree file'
        );
        if (!check.ok) {
          setParseError(check.error);
          return;
        }
        cumulativeBytes += f.size;
        if (cumulativeBytes > MAX_EXTERNAL_IMPORT_TOTAL_BYTES) {
          setParseError(
            `Combined staged files exceed the ${formatReadableByteLimit(MAX_EXTERNAL_IMPORT_TOTAL_BYTES)} mobile memory limit. Stage fewer or smaller files.`
          );
          return;
        }
      }

      const additions: RawArchiveInput[] = [];
      for (const f of readableFiles) {
        stagedFileName = f.name;
        const buf = await readBlobAsArrayBuffer(f);
        additions.push({
          fileName: f.name,
          bytes: new Uint8Array(buf),
        });
      }
      onClearExternalOcrPreview?.();
      setStagedArchives((prev) => {
        const next = options?.replaceStaged ? [] : [...prev];
        for (const add of additions) {
          const dupIdx = next.findIndex((x) => x.fileName === add.fileName);
          if (dupIdx >= 0) next[dupIdx] = add;
          else next.push(add);
        }
        return next;
      });
      if (emptyFiles.length > 0) {
        setEmptyFilesNotice(
          `Left out ${emptyNamesText} because ${emptyFiles.length === 1 ? 'it is' : 'they are'} empty. The other file${readableFiles.length === 1 ? ' is' : 's are'} ready to review.`
        );
      }
    } catch (err: unknown) {
      // The staging tray's error line shows this; it is the app's own sentence, never the reader's.
      setParseError(describeExternalImportFailure('stage', stagedFileName, err));
    }
  };

  return {
    stagedArchives,
    setStagedArchives,
    parseError,
    setParseError,
    emptyFilesNotice,
    setEmptyFilesNotice,
    handleStageFiles,
  };
}

