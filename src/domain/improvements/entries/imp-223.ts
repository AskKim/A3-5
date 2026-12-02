/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Sweep the Framework Layers for Livestock Terms and Close the Plural Bypass.
 * PART 2 — FOR AI / DEVELOPERS: IMP-223, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-223.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_223: ImprovementEntry = {
  id: 'IMP-223',
  title: 'Sweep the Framework Layers for Livestock Terms and Close the Plural Bypass',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-29',
  status: 'active',
  files: [
    'src/engine/index.ts',
    'src/domain/__tests__/modularLayerArchitecture.test.ts',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/engine/index.ts',
      requiredSubstrings: ['nothing specific to one content domain'],
      forbiddenSubstrings: ['specific to animals'],
      rationale:
        'The engine entry header is the first thing a reader or extractor sees; it must state the domain-free promise without using a domain word, and the plural is what slipped through before.',
    },
    {
      filePath: 'src/domain/__tests__/modularLayerArchitecture.test.ts',
      requiredSubstrings: ['rabbitry', 'animals?', "walkNonTestTsFiles('src/features')"],
      rationale:
        'The widened pattern and the feature-folder audit are the durable part of this sweep: without them the next plural or species word leaks in exactly as animals did.',
    },
  ],
};
