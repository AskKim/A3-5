/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-402, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_402: ImprovementProse = {
  summary:
    '`AGENTS.md` §8 gains one bullet: while this chat\'s own claim has a row left open, the closing line names the request to type (`continue` starts that row) instead of `nothing`, and `nothing` is reserved for a run that finished, released or deleted its plan. `prompts/master_system_prompt.md` §1 carries the matching exception so "never an offer of the next handoff" stays true, and `GEMINI.md` gains the second worked example beside the finished-run one.',
  userIntent:
    'A run ended with `Need from you: nothing.` after landing a slice of this chat\'s own open plan — accurate about decisions, wrong about the next turn: the owner had to ask why nothing was needed when the plan clearly continued. The rules offered `nothing` and "the next request to type" as equals, with only the first demonstrated in `GEMINI.md`, so the close-out picked the one that hid the open row.',
  restorePlaybook: [
    'Keep the three copies aligned: the rule in `AGENTS.md` §8, the exception in the master prompt, and both worked examples in `GEMINI.md`.',
    'Do not turn this into "always ask whether to continue": an offer of a *new* handoff is still forbidden, and a released plan still closes with `nothing`.',
    'Run `npm run verify:agent-config` and `npm run verify:prompts` after editing any of the three files; the second also re-renders `PROMPT_CHANGES.md`.',
  ],
};
