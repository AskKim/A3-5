/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Cover the Diagnostics Panel Log Tools, Exports and Recovery Actions.
 * PART 2 — FOR AI / DEVELOPERS: IMP-215, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-215.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_215: ImprovementEntry = {
  id: 'IMP-215',
  title: 'Cover the Diagnostics Panel Log Tools, Exports and Recovery Actions',
  category: 'diagnostics-sync',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-29',
  status: 'active',
  files: [
    'vitest.config.ts',
    'scripts/chunk-budget.json',
    'src/components/__tests__/diagnosticsAndSupportPanel.deep.render.test.tsx',
    'src/domain/improvements/registry-part-05.ts',
    'docs/plans/handoff-coverage-ratchet.yaml',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'vitest.config.ts',
      requiredSubstrings: ['thresholds:', "'src/components/**'"],
      rationale:
        'This entry carries the current component floors; without them the diagnostics suite could be deleted while the gate still passed at the old, lower numbers.',
    },
    {
      filePath: 'src/components/__tests__/diagnosticsAndSupportPanel.deep.render.test.tsx',
      requiredSubstrings: [
        'DESTRUCTIVE_CONFIRM_PHRASES.rebuild_local_db',
        'Continue Despite Low Quota',
        'Include photos',
      ],
      rationale:
        'The rebuild phrase gate, the quota caution and the photo-inclusion checkbox are the three consent points that decide whether private data leaves the device or a destructive rebuild runs.',
    },
  ],
};
