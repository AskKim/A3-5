/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Mount the Health Reference and Settings Screens.
 * PART 2 — FOR AI / DEVELOPERS: IMP-160, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-160.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_160: ImprovementEntry = {
  id: 'IMP-160',
  title: 'Mount the Health Reference and Settings Screens',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'vitest.config.ts',
    'src/components/__tests__/healthAndSettingsPanels.render.test.tsx',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'vitest.config.ts',
      requiredSubstrings: ['thresholds:', "'src/components/**'", "'src/engine/**'"],
      rationale:
        'A later entry pins the current numbers, so this one only guards the shape: the per-area thresholds must keep existing, or the two suites could be deleted while the global gate still passed.',
    },
    {
      filePath: 'src/components/__tests__/healthAndSettingsPanels.render.test.tsx',
      requiredSubstrings: ['All Species (16)', 'Workspace / Farm / Rabbitry Name', 'openAddSpeciesOnMount: true'],
      rationale:
        'These assertions are the only proof that the guide filter widens, the identity field writes through and the add-species handoff is consumed; without them the suite would only count mounts.',
    },
  ],
};
