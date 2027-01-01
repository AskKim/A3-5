/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Staging picked import files: read, size-check and add them to the tray.
 * PART 2 — FOR AI / DEVELOPERS: Extracted module; see parent panel/hook for wiring.
 */

import { readBlobAsArrayBuffer } from '@utils/es2018Shims';
import type { RawArchiveInput } from '../../domain/importers/importerTypes';
import type { LikelyMatchChoice } from '../../domain/importers/conflictResolver';
import {
  formatReadableByteLimit,
  MAX_CSV_TEXT_BYTES,
  MAX_EXTERNAL_IMPORT_FILES,
  MAX_EXTERNAL_IMPORT_TOTAL_BYTES,
  MAX_ZIP_ARCHIVE_BYTES,
  hasZipMagic,
  validateUploadFileSize,
} from '../../domain/inputSanitization';
import {
  describeExternalImportFailure,
  type ExternalImportFailureStage,
} from './externalImporterMessages';
import { sniffBackupBytes } from '../hub/hubBackupMessages';

export async function stageExternalImporterFiles(
  fileList: FileList | null,
  options: { replaceStaged?: boolean } | undefined,
  stagedArchives: RawArchiveInput[],
  onImportAttempted: (() => void) | undefined,
  onClearExternalOcrPreview: (() => void) | undefined,
  setParseError: (message: string | null) => void,
  setEmptyFilesNotice: (message: string | null) => void,
  setStagedArchives: (updater: (prev: RawArchiveInput[]) => RawArchiveInput[]) => void,
  setLikelyMatchChoices: (choices: Record<string, LikelyMatchChoice>) => void
): Promise<void> {
  if (!fileList || fileList.length === 0) return;
  setParseError(null);
  setEmptyFilesNotice(null);
  setLikelyMatchChoices({});
  // A file picked for this importer is a new attempt: the restore door's refusal, if one is on
  // screen, belongs to the attempt that raised it and goes now.
  onImportAttempted?.();
  let stagedFileName = '';
  let lastStagedBytes: Uint8Array | undefined;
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
      const head = new Uint8Array(
        await readBlobAsArrayBuffer(f.slice(0, 64)).catch(() => new ArrayBuffer(0))
      );
      // The bytes decide the size budget a file is held to, so a .ZIP renamed without its
      // extension is still read as an archive and a table renamed .zip is not.
      const sniffed = sniffBackupBytes(head);
      const isZip = sniffed === 'zip' || f.name.toLowerCase().endsWith('.zip');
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
      const bytes = new Uint8Array(buf);
      lastStagedBytes = bytes;
      additions.push({
        fileName: f.name,
        bytes,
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
    const stage: ExternalImportFailureStage = 'stage';
    setParseError(describeExternalImportFailure(stage, stagedFileName, err, lastStagedBytes ? hasZipMagic(lastStagedBytes) : undefined));
  }
}
