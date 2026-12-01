/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A green local run on one Node version used to say nothing about the one CI
 * installs; the hygiene gate now says so out loud when the two differ.
 * PART 2 — FOR AI / DEVELOPERS: IMP-377. `verify:sweep-hygiene` already compared `.nvmrc` with
 * `engines.node`, but both are strings, so a run on Node 24 printed PASS for a Node 26 tree. The gate
 * now reads `process.versions.node` and warns — never fails — when its own major disagrees with
 * `.nvmrc`. Registered through `./index.ts`; never move it into a `registry-part-0N.ts`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_377: ImprovementEntry = {
  id: 'IMP-377',
  claimToken: '7c24d80e-eb5e-4e5f-8266-43c925bb8b1f',
  title: 'Sweep Hygiene Says When the Running Node Major Is Not the One .nvmrc Names',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-01',
  files: ['scripts/verify-sweep-hygiene.ts', 'scripts/README.md'],
  invariants: [
    {
      filePath: 'scripts/verify-sweep-hygiene.ts',
      requiredSubstrings: ['process.versions.node', 'WARN', 'mkdtemp'],
      rationale:
        'The warning is only real while the gate reads the running runtime; keeping it out of `problems` is what makes it a warn rather than a fail.',
    },
  ],
  rejected:
    'Failing the gate on a running-major mismatch: it would turn an AI Studio or sandbox boot on another major into a red chain with no way to pass locally, and the mismatch is advisory information rather than repo drift.',
};
