/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The two backup builders no longer each hand-write the photo folder layout and manifest row; that code now lives once in backupArchive.ts.
 * PART 2 — FOR AI / DEVELOPERS: IMP-546, allocated from `claims/IMP-546.json` (claimToken below).
 *
 * `buildArchivePhotoEntries` (object zip) and `streamArchivePhotoEntries` (streaming zip) held the
 * same photo selection/sort, the same species/animal folder and collision-safe `archivePath`
 * construction, and the same 18-field `BackupPhotoManifestEntry` row. Both now call
 * `selectArchivePhotos` and `archivePhotoPlacement`, moved verbatim from the first copy; the
 * builders keep only their byte-writing step, which is the one thing that genuinely differs.
 */
import type { ImprovementEntry } from '../types';

export const IMP_546: ImprovementEntry = {
  id: 'IMP-546',
  claimToken: '32c54b0e-b41e-4ace-9218-4cd2be3b7951',
  title: 'Both Backup Builders Share One Photo Layout',
  category: 'backup-safety',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/domain/backupArchive.ts',
    'src/domain/improvements/entries/imp-546.ts',
    'src/domain/improvements/prose/imp-546.ts',
    'src/domain/improvements/claims/IMP-546.json',
  ],
  invariants: [
    {
      filePath: 'src/domain/backupArchive.ts',
      requiredSubstrings: [
        'function selectArchivePhotos(',
        'function archivePhotoPlacement(',
        'const { photos, animalById } = selectArchivePhotos(snapshot, filterSpecies);',
      ],
    },
  ],
};
