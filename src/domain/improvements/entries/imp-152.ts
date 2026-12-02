/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Developer Console and External Importer Render Coverage.
 * PART 2 — FOR AI / DEVELOPERS: IMP-152, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-152.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_152: ImprovementEntry = {
  id: 'IMP-152',
  title: 'Developer Console and External Importer Render Coverage',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'vitest.config.ts',
    'src/components/__tests__/developmentConsole.render.test.tsx',
    'src/components/__tests__/externalImporterPanel.render.test.tsx',
    'src/domain/improvements/registry-part-05.ts',
  ],
  invariants: [
    {
      filePath: 'vitest.config.ts',
      requiredSubstrings: ['thresholds:', "'src/components/**'", "'src/storage/**'"],
      rationale:
        'A later entry pins the current numbers, so this one only guards the shape: per-area thresholds for components and storage must keep existing, because without them the two suites could be deleted while the global gate still passed.',
    },
    {
      filePath: 'src/components/__tests__/developmentConsole.render.test.tsx',
      requiredSubstrings: ['Arm Destructive Controls', 'PURGE TMP', 'onPurgeOpfsTmp'],
      rationale:
        'The phrase gate is the only thing between an operator and a wiped barn; a suite that stops asserting the lock, the wrong-phrase arm and the executed purge would leave that guard unverified.',
    },
    {
      filePath: 'src/components/__tests__/externalImporterPanel.render.test.tsx',
      requiredSubstrings: ['parseExternalImportOffThread', 'onCommitImport'],
      rationale:
        'Imports are the only way external records enter the barn; the stub keeps the test on the panel contract, and the commit assertion is what proves the parsed preview is what gets merged.',
    },
  ],
};
