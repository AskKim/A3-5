/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Pages Publishes Only On A Manual Press, So No Push Can Publish.
 * PART 2 — FOR AI / DEVELOPERS: IMP-232, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-232.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_232: ImprovementEntry = {
  id: 'IMP-232',
  title: 'Pages Publishes Only On A Manual Press, So No Push Can Publish',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-29',
  status: 'active',
  files: ['.github/workflows/deploy-pages.yml', 'docs/WORKFLOW_DEPLOYMENT.md'],
  invariants: [
    {
      filePath: '.github/workflows/deploy-pages.yml',
      requiredSubstrings: ['workflow_dispatch', 'build_type', 'needs.guard.outputs.deploy'],
      forbiddenSubstrings: ['  push:'],
      rationale:
        'Any push trigger - `main` or `release` - turns a commit into a live publish; publishing is a manual press because this copy becomes the release branch.',
    },
  ],
};
