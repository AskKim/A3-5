/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
<<<<<<<< HEAD:src/domain/improvements/prose/imp-408.ts
 * PART 1 — FOR HUMANS: The written explanation for IMP-408, kept out of the boot payload.
========
 * PART 1 — FOR HUMANS: The written explanation for IMP-407, kept out of the boot payload.
>>>>>>>> f2c7ec68a62371f3320c21b05d33c44b557df1db:src/domain/improvements/prose/imp-407.ts
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

<<<<<<<< HEAD:src/domain/improvements/prose/imp-408.ts
export const PROSE_IMP_408: ImprovementProse = {
========
export const PROSE_IMP_407: ImprovementProse = {
>>>>>>>> f2c7ec68a62371f3320c21b05d33c44b557df1db:src/domain/improvements/prose/imp-407.ts
  summary:
    '`npm run rules:load` (`scripts/agent-rules.ts`) reads `AGENTS.md`, `GEMINI.md` and `prompts/master_system_prompt.md`, prints each one\'s size and SHA-256 prefix, prints the output protocol the three documents require, and writes `/tmp/pf-rules-receipt.json` with a digest per file; it refuses an empty or missing document instead of reporting a clean load. `--check` (the default) compares that receipt against the tree and fails when a rule file changed after the session loaded it. `scripts/verify-agent-config.ts` gains `RULES_CHAIN`, which fails when any of the three loses a pointer it must keep: the master prompt still carries `<SYSTEM_RULES_DIRECTIVE>`, `BINDING OPERATIONAL RULES`, `/GEMINI.md` and `/AGENTS.md`; `AGENTS.md` and `GEMINI.md` each cite `prompts/master_system_prompt.md`, the third file, and `npm run rules:load`. It also gains the receipt comparison: an incomplete receipt (a rule file never loaded) and a stale one (digest drifted) are failures, while an absent receipt is skipped — except in a tree with uncommitted work, where it fails and names the command, because a dirty sandbox that never loaded the rules is precisely the bypass the gate exists for (a fresh CI checkout is clean, so it is untouched). `AGENTS.md`\'s `<SYSTEM_RULES_DIRECTIVE>` block now names the command instead of describing the files, staying inside the 40 KB per-request budget at 40,570 B, and `GEMINI.md` gains the matching bullet. Commands cited by the rule files are already resolved by the gate, so deleting `rules:load` from `package.json` fails rather than leaving dead prose.',
  userIntent:
    'A full session followed `AGENTS.md` — its §6 edit discipline, its ledger protocol, its boot-lock checksums, its rendered-file rules, its landing authority — for hundreds of tool calls, renumbered a colliding ledger id three times, landed on `main`, and only discovered afterwards that it had never opened `prompts/master_system_prompt.md` or `GEMINI.md`, both of which open by telling an agent to load the other two at the start of every session. Nothing in the repository could have caught it: `verify:prompts` and `preflight:lint` prove the master prompt exists and parses, `verify:agent-config` proves each platform file carries the non-negotiables, and every other gate checks an artifact. Whether the rules were read was the one thing the repo took on trust, and trust was the whole defect. The owner asked for it gated rather than left to protocol.',
  restorePlaybook: [
    'Keep the receipt in `/tmp` and out of git: it describes one sandbox\'s session, and a committed receipt becomes evidence the next session inherits for a load it never performed.',
    'Do not weaken a stale receipt to a warning. The case it exists for is a landed change that moved the rules under a running chat — the session then quotes a retired protocol for the rest of the run, which is exactly how `Complete: [Task Name]` outlived its replacement.',
    'An absent receipt must stay a skip: CI checks out a fresh tree and never runs a session, so failing there would make the gate unrunnable in the one place it must run on every push.',
    'When adding a fourth binding document, add it to `RULES` in `scripts/agent-rules.ts` *and* to `RULES_CHAIN` in `scripts/verify-agent-config.ts`; the gate only checks the pointers it knows, and a document missing from `RULES_CHAIN` is a pointer that can rot silently.',
    'Never raise `AGENTS_BUDGET_BYTES` to fit a sentence: the budget is what keeps the always-loaded file readable in one request. Move detail into `docs/` and leave the pointer.',
  ],
};
