/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-372, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk. Moved here by S2 of `handoff-registry-prose-split`.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_372: ImprovementProse = {
  summary: 'Adds `scripts/verify-agent-config.ts` (`npm run verify:agent-config`, inside `npm run verify` and the CI workflow) as the one place the agent-config invariants live. It reads all eight platform rule files and fails on a missing non-negotiable (React lock, boot lock, layer boundaries, no type escapes, verify command, `PLANS:`/`STATUS:` protocol, turn-end line, logging destination, live-hosting lock, canonical pointer), on retired wording, on a cited `npm run <script>` or `scripts/*.ts` path that does not resolve, on `metadata.json` claiming a server-side capability the offline app cannot have, and on `AGENTS.md` leaving its per-request budget. The close-out check is separate from the `.md` copies: every rule file plus the active `prompts/*.md` may teach only one ending, and `Complete: [Task Name]` fails unless the sentence is the prohibition that replaced it, which is how the master prompt’s §1 regression would have been caught. On first full run against `main` it failed with 28 problems — the six copies still had the pre-alignment text and `metadata.json` claimed `MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API` — so the alignment landed with the gate instead of being remembered. `GEMINI.md` gains the three-layer boundary rule it alone was missing. The `AGENTS.md` budget moves from 32 KB to 40 KB because the landing close-out rules took the file to 37,197 B; the ceiling still caps growth, and detail still belongs in `docs/`. Follow-up (2026-12-01): `.clinerules` and `.roorules` — the last two copies in the flat pre-alignment shape, and byte-identical to each other — now carry the same heading and non-negotiable bullets as the other five, each with a platform line (Cline loads only this file; Roo Code also reads `.roo/rules/`, which this repo does not use), so the pair is no longer one file in two places. The prompts-catalog pins for the scheduled `agent-optimization-audit` step (31/21/28 -> 32/22/29) and the `scripts/README.md` gate row were repaired on `main` in parallel (`32b68ac`) before this merged; the copies here are byte-identical, so the merge kept one.',
  userIntent: 'An audit found that the six platform copies of the project rules had drifted from `AGENTS.md` — retired `PENDING:`/`HELD:` openers, no turn-end line, no logging destination — and that `prompts/master_system_prompt.md` told every platform to end with `Complete: [Task Name]` while `AGENTS.md` §8 required the landing close-out. The owner asked for the contradiction to be closed and for the rules to stop being trusted on memory alone.',
  restorePlaybook: [
    'Re-run `npx tsx scripts/verify-agent-config.ts` after any edit to a rule file: it names the file and the missing rule, so the fix is the printed line, not a rewrite of the file.',
    'Keep the ending check prohibitive-aware: `Never end a run with `Complete:`…` is the fix, an imperative `End tasks with only `Complete:` is the defect.',
    'Raise the `AGENTS.md` budget only with a measured size in the entry, and move detail into `docs/` behind a pointer before raising it again.',
  ],
};
