/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-377, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk. Moved here by S2 of `handoff-registry-prose-split`.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_377: ImprovementProse = {
  summary: '`scripts/verify-sweep-hygiene.ts` compares `process.versions.node` with the major in `.nvmrc` and prints `[verify:sweep-hygiene] WARN — this run is on Node <running> but .nvmrc names <pinned> — CI installs <pinned>.x, so a green local run is not the runtime that ships`. The warning is printed where it is detected and never added to the failure list, so the gate exits 0 and the line stays green while the mismatch is visible. Measured before the change: the full `verify` chain and `verify:coverage` were run on Node 26.14.0 and Node 24.22.1 against the same tree, and the coverage totals matched to within 0.01 (76.62/65.69/68.95/78.53 on 26 against 76.63/65.70/68.95/78.53 on 24).',
  userIntent: 'A local sweep reported PASS on Node 24 for a tree whose `.nvmrc` and `engines.node` both say 26, because the two files CI and the package compare are text and neither was compared with the interpreter doing the work. Warn instead of fail: an AI Studio boot, an agent sandbox or a bare host can be a major behind, and failing there would block every local sweep on a runtime the tree does not control.',
  restorePlaybook: [
    'On a mismatch, install the `.nvmrc` major (this tree used Node 26.14.0 LTS into a scratch prefix, never the repo) and re-run the chain before trusting a green result.',
    'Keep the running-major line a warning: promoting it to a failure blocks every sweep on a host the tree does not control, which is the reason AI Studio boots still work.',
    '`.nvmrc` stays a bare major; `verify:sweep-hygiene` compares majors only, so a patch bump needs no edit.',
  ],
};
