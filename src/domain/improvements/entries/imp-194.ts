/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Nest the Whole Preflight Under prompts/preflight/uni and Rename run-uni to run.
 * PART 2 — FOR AI / DEVELOPERS: IMP-194, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-194.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_194: ImprovementEntry = {
  id: 'IMP-194',
  title: 'Nest the Whole Preflight Under prompts/preflight/uni and Rename run-uni to run',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'prompts/preflight/uni/pf-launcher-uni.md',
    'prompts/preflight/uni/pf-release-uni.md',
    'prompts/preflight/uni/pf-launcher-uni-wiring.md',
    'prompts/preflight/uni/pf-launcher-uni-readme.md',
    'prompts/preflight/uni/human-review-needed.md',
    'prompts/preflight/uni/preflight.config.json',
    'prompts/preflight/uni/manifest/preflight.manifest.json',
    'prompts/preflight/uni/scripts/gen-preflight.mjs',
    'prompts/preflight/uni/scripts/preflight-lint.mjs',
    'prompts/preflight/uni/templates/pf-launcher-uni-clean.md',
    'package.json',
    '.github/workflows/preflight.yml',
    'AGENTS.md',
    '.github/WORKFLOWS_GUIDE.md',
    'src/domain/promptsCatalog.ts',
    'src/domain/__tests__/promptsCatalog.test.ts',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
    'PROMPT_CHANGES.md',
  ],
  invariants: [
    {
      filePath: 'prompts/preflight/uni/manifest/preflight.manifest.json',
      requiredSubstrings: ['"file": "run/core-hygiene.md"'],
      rationale:
        'The manifest is the source of truth the generator and the linter both read; a step still pointing at `run-uni/` would render a launcher that names a file that does not exist.',
    },
    {
      filePath: 'prompts/preflight/uni/scripts/gen-preflight.mjs',
      requiredSubstrings: ["const ROOT = 'prompts/preflight/uni'"],
      rationale:
        'The generator writes the launcher, release runner, wiring table and clean template; a stale root silently regenerates them over the old layout.',
    },
    {
      filePath: 'prompts/preflight/uni/scripts/preflight-lint.mjs',
      requiredSubstrings: ["const runDir = join(root, 'run')"],
      rationale:
        'The linter is what fails when a step loses its mate readme; pointed at the wrong folder it would pass an empty set and stop protecting anything.',
    },
    {
      filePath: 'src/domain/promptsCatalog.ts',
      requiredSubstrings: ['prompts/preflight/uni/pf-launcher-uni.md'],
      rationale:
        'The curated description is keyed by full path; a stale key means the launcher drops back to a scraped summary on the Prompts Directory.',
    },
    {
      filePath: 'src/domain/__tests__/promptsCatalog.test.ts',
      requiredSubstrings: ['prompts/preflight/uni/run/core-hygiene.md'],
      rationale:
        'The inventory test is what notices that the recursive walk stopped reaching the step prompts after a move.',
    },
  ],
};
