/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: One Hygiene List, With Preflight Pointing at It.
 * PART 2 — FOR AI / DEVELOPERS: IMP-190, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-190.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_190: ImprovementEntry = {
  id: 'IMP-190',
  title: 'One Hygiene List, With Preflight Pointing at It',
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
      requiredSubstrings: ['This list is the only copy', 'Local Paths & Machine Names', 'real city/state'],
    },
    {
      filePath: 'prompts/preflight/uni/run/audit.md',
      requiredSubstrings: ['prompts/preflight/uni/run/core-hygiene.md'],
      forbiddenSubstrings: ['personal legal names', 'real postal addresses'],
    },
    {
      filePath: 'prompts/preflight/uni/run/release-check.md',
      requiredSubstrings: ['prompts/preflight/uni/run/core-hygiene.md'],
      forbiddenSubstrings: ['personal legal names', 'real postal addresses'],
    },
    {
      filePath: 'prompts/preflight/uni/human-review-needed.md',
      requiredSubstrings: ['prompts/preflight/uni/run/core-hygiene.md'],
      forbiddenSubstrings: ['personal legal names', 'real postal addresses'],
    },
    {
      filePath: 'prompts/preflight/uni/pf-launcher-uni.md',
      requiredSubstrings: ['prompts/preflight/uni/run/core-hygiene.md'],
      forbiddenSubstrings: ['personal legal names', 'real postal addresses'],
    },
    {
      filePath: 'prompts/preflight/uni/templates/pf-launcher-uni-clean.md',
      requiredSubstrings: ['prompts/preflight/uni/run/core-hygiene.md'],
      forbiddenSubstrings: ['personal legal names', 'real postal addresses'],
    },
  ],
};
