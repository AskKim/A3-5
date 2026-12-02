/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-428, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_428: ImprovementProse = {
  summary:
    'The v4 agent-optimization audit scored the repository 72 of 100 and opened three HIGH findings, all of them about the same thing: the files platforms actually load disagreed with each other where disagreement is most expensive. Only `GEMINI.md` taught `plans:claim -- claim|touch|release`, the 8-hour heartbeat, the `--force` refusal and the plan-lifecycle pointer; the other seven root carriers mentioned the command at most as a stale-tree refusal, so an agent on Codex, Claude Code, Cursor, Copilot, Windsurf, Cline or Roo could start a plan another chat already held. The claim bullet now appears word-for-word in all eight, and `verify:agent-config` compares the normalised text rather than searching for a keyword, so a copy can re-wrap it but cannot re-word it. The four path-scoped rule files were outside `AGENT_FILES` entirely: editing `AGENTS.md` §3 left the Cursor and Copilot scoped copies teaching the old boundary with every gate green. Each now carries a canonical-source line naming the section that binds it, and the gate reads those four files as rows of their own, including them in the conflict-marker, ending and citation scopes. The third finding was the instrument itself: every check was `text.includes(needle)`, so a file could carry the keyword and state the opposite rule beside it. The gate now rejects that directly — skip-the-claim and ask-the-owner-for-permission-to-land phrasings fail with a file and line — and a `claim` invariant means the audit\'s C column is scored by the instrument instead of inferred. A rerun of the audit on the fixed tree then surfaced two more HIGH findings, so this entry covers that pass too. `prompts/master_system_prompt.md` is the binding document every platform loads and Aider reads on every request, and it was outside `AGENT_FILES` with no claim rule at all: an agent that trusted it learned nothing about reserving work. It now carries the same claim bullet, the boot-entry lock it was missing, and is a gate row of its own. The second finding was that the gate still mostly compared tokens, not sentences. Six hard stops — React lock, boot lock, layer boundaries, no type escapes, live hosting, landing authority — now carry a statement pattern that the bullet containing the keyword must satisfy, so `Use \`as any\`` fails where `Never use \`as any\`` passes; the canonical file itself is exempt because it is the reference the copies are compared against. Both new checks were proved by mutation: rewording the CLAUDE bullet failed with the word-for-word message, replacing its type rule with `Use \`as any\`` failed with the statement message, and deleting the claim bullet from the master prompt failed with the binding-carrier message. The gate now reports 17 invariants, one word-for-word rule, one binding carrier and four scoped files; `AGENTS.md` is 36,679 B against its 40,960 B budget.',
  userIntent:
    'The owner asked for the audit to be more than a report: push the prompt revision, fix the three HIGH findings properly rather than restating them, and land it all on main.',
  restorePlaybook: [
    'To undo the claim rule, remove the claim bullet from the seven copies and `AGENTS.md` §8 and drop `AGREED_BULLETS` and the `claim` invariant from `scripts/verify-agent-config.ts`; the old gate will then accept a carrier that never teaches the protocol.',
    'To undo the scoped coverage, remove `SCOPED_FILES` and the 1d-scoped loop from the gate, and delete the `**Canonical source:**` line from the four `.mdc` / `.instructions.md` files.',
    'To undo the contradiction check only, delete `CONTRADICTIONS` and loop 1g; keep `AGREED_BULLETS`, because it is what stops a paraphrase from weakening the claim rule.',
    'After any edit to the gate, run `npm run rules:load` (the receipt digests `AGENTS.md`, `GEMINI.md` and the master prompt) and then `npm run verify:agent-config`.',
  ],
};
