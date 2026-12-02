/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Move the Hygiene Rules Into the Sweep as a Step, and Take the Audit Off the Release Track.
 * PART 2 — FOR AI / DEVELOPERS: IMP-192, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-192.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_192: ImprovementEntry = {
  id: 'IMP-192',
  title: 'Move the Hygiene Rules Into the Sweep as a Step, and Take the Audit Off the Release Track',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'prompts/preflight/uni/run/core-hygiene.md',
    'prompts/preflight/uni/run/read/core-hygiene-readme.md',
    'prompts/preflight/uni/manifest/preflight.manifest.json',
    'prompts/preflight/uni/pf-launcher-uni.md',
    'prompts/preflight/uni/pf-release-uni.md',
    'prompts/preflight/uni/pf-launcher-uni-wiring.md',
    'prompts/preflight/uni/templates/pf-launcher-uni-clean.md',
    'prompts/preflight/uni/run/audit.md',
    'prompts/preflight/uni/run/release-check.md',
    'prompts/preflight/uni/human-review-needed.md',
    'src/domain/promptRegistry.ts',
    'src/domain/promptsCatalog.ts',
    'src/domain/__tests__/promptsCatalog.test.ts',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
    'PROMPT_CHANGES.md',
  ],
  invariants: [
    {
      filePath: 'prompts/preflight/uni/manifest/preflight.manifest.json',
      requiredSubstrings: ['"id": "core-hygiene"', '"type": "REUSABLE"'],
      rationale:
        'The step entry is what makes the audit run: remove it from the manifest and the launcher simply stops scheduling the single list of safety rules.',
    },
    {
      filePath: 'prompts/preflight/uni/run/core-hygiene.md',
      requiredSubstrings: [
        'This list is the only copy',
        'prompts/preflight/uni/run/read/core-hygiene-readme.md',
        'OK [core-hygiene] clean',
      ],
      rationale:
        'The step has to stay the single copy, keep the mate link `preflight:lint` requires, and keep a pass signal a later run can record.',
    },
    {
      filePath: 'prompts/preflight/uni/run/read/core-hygiene-readme.md',
      requiredSubstrings: ['prompts/preflight/uni/run/core-hygiene.md'],
      rationale:
        'The readmate and its prompt must link to each other or the lint gate fails the whole preflight folder.',
    },
    {
      filePath: 'prompts/preflight/uni/pf-launcher-uni.md',
      requiredSubstrings: ['sweep track, not the release track'],
      rationale:
        'The launcher is what a runner reads first; without the note, the next tidy-up can move the step back behind a release gate and silently switch the audit off again.',
    },
  ],
};
