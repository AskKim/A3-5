/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-424, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_424: ImprovementProse = {
  summary:
    'Three files bind every assistant in this repository, and they had grown to 69,511 B together — about seventeen thousand tokens before the first line of code was read. `AGENTS.md` sat at 40,906 B against a 40,960 B budget, so fifty-four bytes of headroom stood between a new rule and a failing gate; `GEMINI.md` was 17,675 B, and its plan-claim mechanics alone ran to more than seven thousand bytes of one subsection. Nothing in them was wrong, which is why the fix was placement rather than deletion. The live-hosting block, the branch-topology table and the blocked-check remedy format moved to `docs/agent/LIVE_HOSTING_AND_TOPOLOGY.md`; the hold lifetimes, adoption, parent/child claims, labels and the improvement-claim pair moved to `docs/agent/PLAN_LIFECYCLE.md`; and `docs/agent/AGENT_READING_MAP.md` now states the read order, the file each platform loads, the generated ledgers to query instead of open, and where each rule\'s canonical text lives. The always-loaded files keep the rules themselves and a pointer. The result is 8.0 KB less to read (11.5% of the corpus), with `AGENTS.md` down 4,795 B and `GEMINI.md` down 3,206 B. The gates proved the risk was real: `verify:agent-config` failed on a needle that moved out with the block, and the registry invariants named four live-hosting phrases and three plan-claim tokens that had to stay verbatim in the always-loaded files — so each was restored as a compact bullet rather than dropped.',
  userIntent:
    'The owner said assistants had started hesitating at the reading list because the master prompt and its associated files had grown long, and asked how to optimise and improve those files — plus the very long page files such as index.html — without losing the goals the files exist to convey.',
  restorePlaybook: [
    'To undo the split, move the body of `docs/agent/LIVE_HOSTING_AND_TOPOLOGY.md` back under the live-hosting section of `AGENTS.md` and the body of `docs/agent/PLAN_LIFECYCLE.md` back under `GEMINI.md` § Startup Check, then delete the pointers. Expect `verify:agent-config` to pass either way: it checks that the pointers and needles exist, not which file holds the prose.',
    'Never shrink these files by deleting a rule. The pinned tokens (`Hosting plumbing is live infrastructure`, `An explicit request is required`, `Releases and tags are the owner\'s own procedures`, `held_by:`, `--parent handoff-<parent>`, `--with-children`) are checked by `verify:improvements` and `verify:prompts` precisely because a rewrite dropped them once.',
    'The next candidates, in this order, are `index.html` (31,326 B with 456 lines of inline preflight script and 165 lines of inline CSS, boot-locked and needing `npm run relock:boot -- --write`) and `src/components/SpeciesDashboardScreen.tsx` (4,835 lines, protected by the Alpha 2 no-unrequested-refactor rule and so needing an explicit request).',
  ],
};
