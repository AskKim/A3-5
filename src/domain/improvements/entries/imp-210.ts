/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Cover the Print Preview Option Rails, Logo Upload and File-Action States.
 * PART 2 — FOR AI / DEVELOPERS: IMP-210, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-210.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_210: ImprovementEntry = {
  id: 'IMP-210',
  title: 'Cover the Print Preview Option Rails, Logo Upload and File-Action States',
  category: 'diagnostics-sync',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'vitest.config.ts',
    'scripts/chunk-budget.json',
    'src/components/__tests__/printPreview.controls.render.test.tsx',
    'src/domain/improvements/registry-part-05.ts',
    'docs/plans/handoff-coverage-ratchet.yaml',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'vitest.config.ts',
      requiredSubstrings: ['thresholds:', "'src/components/**'"],
      rationale:
        'The component floors are pinned once, by the newest registry entry; this entry only asserts the gate still declares a components area, so the preview suite cannot outlive the ratchet it earned.',
    },
    {
      filePath: 'src/components/__tests__/printPreview.controls.render.test.tsx',
      requiredSubstrings: [
        'Could Not Download .HTM File',
        'Native print could not be started',
        'Upload Workspace Logo',
      ],
      rationale:
        'The failure banner, the native-print fallback and the logo entry point are the three paths this suite exists to keep from regressing into a silent no-op.',
    },
  ],
};
