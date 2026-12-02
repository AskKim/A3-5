/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Cover the HerdBoss Photo Staging and Stop Two Animals Sharing One Photo.
 * PART 2 — FOR AI / DEVELOPERS: IMP-238, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-238.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_238: ImprovementEntry = {
  id: 'IMP-238',
  title: 'Cover the HerdBoss Photo Staging and Stop Two Animals Sharing One Photo',
  category: 'backup-safety',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-29',
  status: 'active',
  files: [
    'src/domain/importers/herdBossImporter.ts',
    'src/domain/__tests__/herdBossPhotoStaging.test.ts',
    'src/domain/improvements/registry-part-05.ts',
    'docs/plans/handoff-coverage-ratchet.yaml',
    'vitest.config.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/__tests__/herdBossPhotoStaging.test.ts',
      requiredSubstrings: [
        'exports/PD1/front.jpg',
        'exports/TP2/front.jpg',
        'deferredMediaSampleNames',
        'companion HerdBoss Photos .ZIP',
      ],
      rationale:
        'The two folder paths are the regression for the shared-photo defect; the deferred-sample list and the missing-archive warning are the counters that stop a lost photo from being silent.',
    },
    {
      filePath: 'src/domain/importers/herdBossImporter.ts',
      requiredSubstrings: ['claimedByOtherAnimal'],
      rationale:
        'Removing this guard silently restores one image being staged onto two animals as their primary photo, which no other test notices.',
    },
    {
      filePath: 'vitest.config.ts',
      requiredSubstrings: [
        "'src/domain/**': { statements:",
        'thresholds: {',
      ],
      rationale:
        'The domain floors this slice raised, and the global floors it measured against, pinned once in the newest entry so a later ratchet edits one place; older entries carry shape tokens.',
    },
  ],
};
