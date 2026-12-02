/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-544, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for this entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders the same words without them riding in the
 * data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_544: ImprovementProse = {
  summary:
    'A long run can be compacted without anyone asking, and the loss is invisible: an agent that no longer holds a detail reconstructs a plausible one instead of saying it does not have it. The word `receipts` in a prompt now makes that visible. The agent collects the exact strings, numbers, paths and decisions its answer depends on before writing, then opens the reply with a five-line block — `RECEIPTS: direct | partial | reconstructed`, `Compaction:`, `Read:`, `Gaps:`, `Impact:` — placed after the `ALIGNED` / `PLANS:` / `STATUS:` opener and above every other word, so the reader knows what the answer is built on while reading it rather than after. It is deliberately not a gate: missing details become recorded gaps and the work continues, and where compaction cannot be detected the block says `not observable here` instead of guessing. The portable copy lives in `docs/RECEIPTS_SKILL.md` for prompts outside this repo, which is why `audit-docs.ts` exempts it from the internal documentation audience check.',
  userIntent:
    'Answer from evidence, and say what that evidence is before the conclusion — without ever turning a reporting habit into a check that can fail or block a mission.',
  restorePlaybook: [
    'The block opens a reply, never closes one: `AGENTS.md` says it sits immediately after the `STATUS:` line, above everything else, with `Need from you:` still last. The IMP-544 invariant forbids the old "Report at the end, once" wording from coming back.',
    'Both halves must move together — `AGENTS.md` § "Receipts" and `docs/RECEIPTS_SKILL.md`, whose text between `BEGIN SKILL` and `END SKILL` is pasted into other projects. Repo-specific refinements belong in `AGENTS.md`; anything that must hold everywhere belongs in the mirror.',
    'The mirror is published verbatim outside this repo, so it stays in `DOC_AUDIENCE_EXCLUDE` in `scripts/audit-docs.ts` beside `FULL_SWEEP_SKILL.md`; dropping that entry makes the audience check treat portable text as internal documentation.',
    'Growing `AGENTS.md` moves the byte pins in `docs/agent/AGENT_READING_MAP.md` (the row, the three-file route sum and the percentage of the 40,960 B ceiling); `npm run verify:agent-config` names each stale figure.',
  ],
};
