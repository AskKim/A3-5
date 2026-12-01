/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A green local run on one Node version used to say nothing about the one CI
 * installs; the hygiene gate now says so out loud when the two differ.
 * PART 2 — FOR AI / DEVELOPERS: IMP-373. `verify:sweep-hygiene` already compared `.nvmrc` with
 * `engines.node`, but both are strings, so a run on Node 24 printed PASS for a Node 26 tree. The gate
 * now reads `process.versions.node` and warns — never fails — when its own major disagrees with
 * `.nvmrc`. Registered through `./index.ts`; never move it into a `registry-part-0N.ts`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_373: ImprovementEntry = {
  id: 'IMP-373',
  claimToken: '35e56e38-7644-48cb-ba89-6e8771995251',
  title: 'Sweep Hygiene Says When the Running Node Major Is Not the One .nvmrc Names',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-01',
  summary:
    '`scripts/verify-sweep-hygiene.ts` compares `process.versions.node` with the major in `.nvmrc` and prints `[verify:sweep-hygiene] WARN — this run is on Node <running> but .nvmrc names <pinned> — CI installs <pinned>.x, so a green local run is not the runtime that ships`. The warning is collected beside the existing fixed-`/tmp` and `.nvmrc`-vs-`engines.node` problems but never added to them, so the gate exits 0 and the line stays green while the mismatch is visible. Measured before the change: the full `verify` chain and `verify:coverage` were run on Node 26.14.0 and Node 24.22.1 against the same tree, and the coverage totals matched to within 0.01 (76.62/65.69/68.95/78.53 on 26 against 76.63/65.70/68.95/78.53 on 24).',
  userIntent:
    'A local sweep reported PASS on Node 24 for a tree whose `.nvmrc` and `engines.node` both say 26, because the two files CI and the package compare are text and neither was compared with the interpreter doing the work. Warn instead of fail: an AI Studio boot, an agent sandbox or a bare host can be a major behind, and failing there would block every local sweep on a runtime the tree does not control.',
  files: ['scripts/verify-sweep-hygiene.ts', 'scripts/README.md'],
  invariants: [
    {
      filePath: 'scripts/verify-sweep-hygiene.ts',
      requiredSubstrings: ['process.versions.node', 'WARN', 'mkdtemp'],
      rationale:
        'The warning is only real while the gate reads the running runtime; keeping it out of `problems` is what makes it a warn rather than a fail.',
    },
  ],
  restorePlaybook: [
    'On a mismatch, install the `.nvmrc` major (this tree used Node 26.14.0 LTS into a scratch prefix, never the repo) and re-run the chain before trusting a green result.',
    'Keep the running-major line a warning: promoting it to a failure blocks every sweep on a host the tree does not control, which is the reason AI Studio boots still work.',
    '`.nvmrc` stays a bare major; `verify:sweep-hygiene` compares majors only, so a patch bump needs no edit.',
  ],
  rejected:
    'Failing the gate on a running-major mismatch: it would turn an AI Studio or sandbox boot on another major into a red chain with no way to pass locally, and the mismatch is advisory information rather than repo drift.',
};
