/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Coverage Ratchet Raised Again With Feed, Judge, Editor and Importer Tests.
 * PART 2 — FOR AI / DEVELOPERS: IMP-148, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-148.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_148: ImprovementEntry = {
  id: 'IMP-148',
  title: 'Coverage Ratchet Raised Again With Feed, Judge, Editor and Importer Tests',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'vitest.config.ts',
    'src/components/__tests__/screensSmoke.render.test.tsx',
    'src/components/__tests__/animalEditor.render.test.tsx',
    'src/domain/__tests__/herdBossImporter.test.ts',
    'src/domain/improvements/registry-part-05.ts',
  ],
  invariants: [
    {
      filePath: 'vitest.config.ts',
      requiredSubstrings: ['thresholds:', 'src/components/**', 'src/domain/**'],
      rationale:
        'The ratchet is the only automated guard that the feed/judge/editor/importer gains cannot be spent by an untested module; the numeric floors live in the newest ratchet entry.',
    },
    {
      filePath: 'src/components/__tests__/animalEditor.render.test.tsx',
      requiredSubstrings: ['Save ${speciesProfile.name}', 'Cancel', 'onSave'],
      rationale:
        'The editor is the only write path for animal records; a suite that stops asserting the save draft or the cancel path would leave that path unverified.',
    },
  ],
};
