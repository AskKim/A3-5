/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Multi-Platform & Multi-Model Agent Rules, NO PENDING WORK Notice & Preflight Tooling Repair.
 * PART 2 — FOR AI / DEVELOPERS: IMP-078, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02. The object and its `prose/imp-078.ts` are unchanged; `IMPROVEMENTS.md`
 * must render identically, and `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_078: ImprovementEntry = {
  id: 'IMP-078',
  title: 'Multi-Platform & Multi-Model Agent Rules, NO PENDING WORK Notice & Preflight Tooling Repair',
  category: 'ci-tooling',
  source: 'session',
  release: 'alpha-3',
  files: [
    'docs/agent/HANDOFF_PROTOCOL.md',
    'GEMINI.md',
    'AGENTS.md',
    'ROADMAP.md',
    'prompts/master_system_prompt.md',
    'CLAUDE.md',
    '.cursor/rules/project.mdc',
    '.windsurfrules',
    '.github/copilot-instructions.md',
    '.clinerules',
    '.roorules',
    '.aider.conf.yml',
    '.github/structure.txt',
    'prompts/start_new_backlog_prompt.md',
    'prompts/resume_backlog_plan_prompt.md',
    'prompts/fix_error_log_prompt.md',
    'prompts/preflight/uni/preflight.config.json',
    'prompts/preflight/uni/handoff-state.schema.json',
    'prompts/preflight/uni/manifest/preflight.manifest.json',
    'prompts/preflight/uni/scripts/preflight-lint.mjs',
    'prompts/preflight/uni/scripts/preflight-log.mjs',
    'prompts/preflight/uni/scripts/gen-preflight.mjs',
    'prompts/preflight/uni/scripts/preflight-run-context.mjs',
    'prompts/preflight/uni/pf-launcher-uni.md',
    '.github/workflows/preflight.yml',
    'package.json',
    'tsconfig.json',
  ],
  invariants: [
    {
      filePath: 'docs/agent/HANDOFF_PROTOCOL.md',
      requiredSubstrings: ['NO PENDING WORK', 'Startup Check: Incomplete Plan / Work Notice'],
      forbiddenSubstrings: ['NO PENDING PLANS OR HANDOFFS'],
    },
    {
      filePath: 'prompts/master_system_prompt.md',
      requiredSubstrings: ['NO PENDING WORK', 'engine/', 'npm run verify'],
    },
    {
      filePath: 'package.json',
      requiredSubstrings: ['"verify":', '"preflight:lint": "node prompts/preflight/uni/scripts/preflight-lint.mjs"'],
    },
    {
      filePath: 'prompts/start_new_backlog_prompt.md',
      requiredSubstrings: ['src/domain/improvements/'],
      forbiddenSubstrings: [
        'src/core/improvementRegistry.ts',
        'src/domain/improvementRegistry.ts',
      ],
    },
  ],
};
