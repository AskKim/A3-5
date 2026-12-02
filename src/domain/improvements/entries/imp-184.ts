/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Leave the Standalone Engine Package Unbuilt Until a Project Needs It.
 * PART 2 — FOR AI / DEVELOPERS: IMP-184, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-184.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_184: ImprovementEntry = {
  id: 'IMP-184',
  title: 'Leave the Standalone Engine Package Unbuilt Until a Project Needs It',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'ROADMAP.md',
    'scripts/rehearse-engine-extraction.ts',
    'scripts/verify-layers.ts',
    'IMPROVEMENTS.md',
    'MODULES.md',
  ],
  invariants: [
    {
      filePath: 'ROADMAP.md',
      requiredSubstrings: ['Deferred by owner'],
      rationale:
        'The decision has to be readable where the next planner looks, otherwise the deferral gets re-litigated as an unfinished TODO.',
    },
    {
      filePath: 'scripts/rehearse-engine-extraction.ts',
      requiredSubstrings: ['verify'],
      rationale:
        'The deferral keeps its value only while the isolation gate keeps running; removing that gate would make the extraction estimate a guess again.',
    },
  ],
};
