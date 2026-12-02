/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Cover the Health Wiki Sources, Vet PDF Folder and Backup Reminder.
 * PART 2 — FOR AI / DEVELOPERS: IMP-236, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-236.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_236: ImprovementEntry = {
  id: 'IMP-236',
  title: 'Cover the Health Wiki Sources, Vet PDF Folder and Backup Reminder',
  category: 'diagnostics-sync',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-29',
  status: 'active',
  files: [
    'vitest.config.ts',
    'scripts/chunk-budget.json',
    'src/components/__tests__/healthReferencePanel.deep.render.test.tsx',
    'src/domain/improvements/registry-part-05.ts',
    'docs/plans/handoff-coverage-ratchet.yaml',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'vitest.config.ts',
      requiredSubstrings: ['thresholds:', "'src/components/**'"],
      rationale:
        'This entry carries the current component floors; without them the health reference suite could be deleted while the gate still passed at the old, lower numbers.',
    },
    {
      filePath: 'src/components/__tests__/healthReferencePanel.deep.render.test.tsx',
      requiredSubstrings: ['readVetPdfFromHandle', 'capped at 250 files', 'Open PDF File(s)'],
      rationale:
        'The PDF read path, the scan cap and the direct-file picker are the three surfaces that touch a user device outside the app database; losing their tests would leave copy and delete paths unguarded.',
    },
  ],
};
