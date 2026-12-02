/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Coverage Ratchet Raised and the CSV Exporter Executed End to End.
 * PART 2 — FOR AI / DEVELOPERS: IMP-138, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-138.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_138: ImprovementEntry = {
  id: 'IMP-138',
  title: 'Coverage Ratchet Raised and the CSV Exporter Executed End to End',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'vitest.config.ts',
    'src/components/__tests__/backupExportSurfaces.render.test.tsx',
    'src/domain/improvements/registry-part-05.ts',
  ],
  invariants: [
    {
      filePath: 'vitest.config.ts',
      requiredSubstrings: ['thresholds:', 'src/domain/**', 'src/components/**', 'src/hooks/**'],
      rationale:
        'The ratchet is the only thing that stops an untested module from diluting the render and storage gains; a floor left below the measurement is a silent allowance. These tokens track the latest ratchet, raised with IMP-146.',
    },
    {
      filePath: 'src/components/__tests__/backupExportSurfaces.render.test.tsx',
      requiredSubstrings: ['downloadTextFileMock', 'Herd Roster Spreadsheet', "getByRole('status')"],
      rationale:
        'Only a click that reaches the download layer proves the exporter runs; asserting the registry list alone would pass with every exporter broken.',
    },
  ],
};
