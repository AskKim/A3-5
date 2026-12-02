/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Editing a feed bag's notes or a receipt's vendor no longer deletes the
 * picture preview stored with it.
 * PART 2 — FOR AI / DEVELOPERS: IMP-575, row 2 of `handoff-worker-and-photo-integrity`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_575: ImprovementEntry = {
  id: 'IMP-575',
  claimToken: '9635e3d9-01de-4e55-98d8-7af47330c792',
  title: 'A Metadata-Only Save Keeps The Tag And Receipt Photo Previews',
  category: 'backup-safety',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/storage/sqliteRowWriters.ts',
    'src/storage/__tests__/tagAndReceiptThumbnailPreserved.test.ts',
    'src/domain/improvements/claims/IMP-575.json',
    'src/domain/improvements/prose/imp-575.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/storage/sqliteRowWriters.ts',
      requiredSubstrings: [
        "const thumbBlanked = f.tagPhotoThumbnailDataUrl === '';",
        'if (!f.tagPhotoPurgedAtIso && (thumbBlanked || (!safePhoto && safeThumb))) {',
        "'tag_photo_thumbnail_data_url',",
        "if (thumbBlanked || (!safePhoto && safeThumb)) {",
      ],
    },
    {
      filePath: 'src/storage/__tests__/tagAndReceiptThumbnailPreserved.test.ts',
      requiredSubstrings: [
        'keeps both feed tag columns when a hydrated row comes back without images',
        'keeps both receipt columns when a hydrated row comes back without images',
        'still clears the image when both fields are absent, and when a tag photo is purged',
      ],
    },
  ],
};
