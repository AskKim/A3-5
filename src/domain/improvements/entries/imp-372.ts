/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A gate now reads the instruction file of every AI assistant that works here and
 * fails when one of them has drifted — a missing rule, a retired status line, a command that no longer
 * exists, or a close-out line that contradicts the one in `AGENTS.md`.
 * PART 2 — FOR AI / DEVELOPERS: IMP-372. Registered through `./index.ts`, which is generated; do not
 * move it back into a `registry-part-0N.ts` file.
 */

import type { ImprovementEntry } from '../types';

export const IMP_372: ImprovementEntry = {
  id: 'IMP-372',
  claimToken: 'd7ff4cc1-ccc8-48cd-a7cb-22ac5dc69e95',
  title: 'Agent Rule Files Are Checked, Not Trusted',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  userIntent:
    'An audit found that the six platform copies of the project rules had drifted from `AGENTS.md` — retired `PENDING:`/`HELD:` openers, no turn-end line, no logging destination — and that `prompts/master_system_prompt.md` told every platform to end with `Complete: [Task Name]` while `AGENTS.md` §8 required the landing close-out. The owner asked for the contradiction to be closed and for the rules to stop being trusted on memory alone.',
  summary:
    'Adds `scripts/verify-agent-config.ts` (`npm run verify:agent-config`, inside `npm run verify` and the CI workflow) as the one place the agent-config invariants live. It reads all eight platform rule files and fails on a missing non-negotiable (React lock, boot lock, layer boundaries, no type escapes, verify command, `PLANS:`/`STATUS:` protocol, turn-end line, logging destination, live-hosting lock, canonical pointer), on retired wording, on a cited `npm run <script>` or `scripts/*.ts` path that does not resolve, on `metadata.json` claiming a server-side capability the offline app cannot have, and on `AGENTS.md` leaving its per-request budget. The close-out check is separate from the `.md` copies: every rule file plus the active `prompts/*.md` may teach only one ending, and `Complete: [Task Name]` fails unless the sentence is the prohibition that replaced it, which is how the master prompt’s §1 regression would have been caught. On first full run against `main` it failed with 28 problems — the six copies still had the pre-alignment text and `metadata.json` claimed `MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API` — so the alignment landed with the gate instead of being remembered. `GEMINI.md` gains the three-layer boundary rule it alone was missing. The `AGENTS.md` budget moves from 32 KB to 40 KB because the landing close-out rules took the file to 37,197 B; the ceiling still caps growth, and detail still belongs in `docs/`. Follow-up (2026-12-01): `.clinerules` and `.roorules` — the last two copies in the flat pre-alignment shape, and byte-identical to each other — now carry the same heading and non-negotiable bullets as the other five, each with a platform line (Cline loads only this file; Roo Code also reads `.roo/rules/`, which this repo does not use), so the pair is no longer one file in two places. The prompts-catalog inventory learns about the scheduled `agent-optimization-audit` step (31 -> 32 entries): the commit that added the step shipped the run prompt and its readme without updating the expected list, so `npm run verify` had been failing on this tree.',
  files: [
    'scripts/verify-agent-config.ts',
    'package.json',
    '.github/workflows/ci.yml',
    'GEMINI.md',
    'CLAUDE.md',
    '.github/copilot-instructions.md',
    '.cursor/rules/project.mdc',
    '.windsurfrules',
    '.clinerules',
    '.roorules',
    'src/domain/__tests__/promptsCatalog.test.ts',
    'metadata.json',
  ],
  invariants: [
    {
      filePath: 'scripts/verify-agent-config.ts',
      requiredSubstrings: ["id: 'layers'", 'AGENTS_BUDGET_BYTES = 40 * 1024', 'teaches the retired'],
      rationale:
        'The layer boundary and the one-ending check are the two rules the audit found unenforced; deleting either check leaves the file that says it verifies them, which is worse than no gate.',
    },
    {
      filePath: 'GEMINI.md',
      requiredSubstrings: ['@domain/*', '@app/*'],
      rationale:
        'Gemini and AI Studio read this file instead of `AGENTS.md`; without the boundary line the layout rule is unenforced on the platform that imports the repo most often.',
    },
    {
      filePath: 'package.json',
      requiredSubstrings: ['verify:agent-config'],
      rationale:
        'A gate outside the `verify` chain runs only when someone remembers it, which is the failure mode the gate exists to remove.',
    },
    {
      filePath: '.clinerules',
      requiredSubstrings: ['## Quick Non-Negotiables', '@domain/*', 'Need from you:'],
      rationale:
        'Cline reads only this file, so the boundary rule, the reporting protocol and the turn-end line all have to be here; the flat bullet list was the copy that drifted first.',
    },
    {
      filePath: '.roorules',
      requiredSubstrings: ['## Quick Non-Negotiables', '@domain/*', 'Need from you:'],
      rationale:
        'Roo Code reads this root file and nothing else here, so losing the heading or the boundary rule silently unenforces both on that platform — the pair is no longer a copy of `.clinerules`, so it needs its own assertion.',
    },
  ],
  restorePlaybook: [
    'Re-run `npx tsx scripts/verify-agent-config.ts` after any edit to a rule file: it names the file and the missing rule, so the fix is the printed line, not a rewrite of the file.',
    'Keep the ending check prohibitive-aware: `Never end a run with `Complete:`…` is the fix, an imperative `End tasks with only `Complete:` is the defect.',
    'Raise the `AGENTS.md` budget only with a measured size in the entry, and move detail into `docs/` behind a pointer before raising it again.',
  ],
};
