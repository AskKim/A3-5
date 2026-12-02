/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-546, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_546: ImprovementProse = {
  summary:
    '`src/domain/backupArchive.ts` carried the photo-folder layout twice: once in `buildArchivePhotoEntries` for the in-memory ZIP and once in `streamArchivePhotoEntries` for the streaming ZIP. Both copies selected and sorted the same photos, built the same `photos/<Species>/<Tattoo_Name>/01-cover-<name>.<ext>` path with the same collision counter, and pushed the same 18-field manifest row. `selectArchivePhotos` and `archivePhotoPlacement` now hold that code once, lifted verbatim from the first copy; each builder keeps only the byte-writing step that really differs (`zipFiles[path] = [bytes, { level: 0 }]` versus a `ZipPassThrough`).',
  userIntent:
    "Collapse the audit's photo-manifest duplication pair without changing what a photos-only or full backup archive contains, so path and manifest changes are made in one place.",
  restorePlaybook: [
    'The selection filter and sort are unchanged: species/animal id ascending, primary first, then `sortOrder`.',
    '`archivePhotoPlacement` still consumes `countPerAnimal` and `usedPaths` by reference, so the numbered prefix and collision suffix come out in the same order as before.',
    '`storedBytes` in the manifest is `decoded.bytes.byteLength` in both builders, exactly as each copy computed it.',
  ],
};
