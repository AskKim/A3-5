/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Scan for Real Addresses and Contributor Identity, Not Just Names.
 * PART 2 — FOR AI / DEVELOPERS: IMP-189, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-189.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_189: ImprovementEntry = {
  id: 'IMP-189',
  title: 'Scan for Real Addresses and Contributor Identity, Not Just Names',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'prompts/preflight/uni/run/core-hygiene.md',
    'prompts/preflight/uni/run/audit.md',
    'prompts/preflight/uni/run/release-check.md',
    'prompts/preflight/uni/human-review-needed.md',
    'prompts/preflight/uni/pf-launcher-uni.md',
    'prompts/preflight/uni/templates/pf-launcher-uni-clean.md',
    'src/domain/promptRegistry.ts',
    'PROMPT_CHANGES.md',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'prompts/preflight/uni/run/core-hygiene.md',
      requiredSubstrings: ['real city/state', 'every contributor', 'never exempt'],
      rationale:
        'The address rule is the whole change: a real city/state pair has to be a finding on its own, it has to name contributors as well as the owner, and it has to stay outside the declared-identity exemption.',
    },
  ],
};
