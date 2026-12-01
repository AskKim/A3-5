/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: the written explanation for IMP-399, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without these
 * strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_399: ImprovementProse = {
  summary:
    'Owner policy 2026-12-01: a handoff syncs before its first step and lands at each block boundary. `npm run handoff:sync` fetches `origin/main`, fails when main has moved past the branch, fails on unlanded commits at handoff start and at every block boundary (`--allow-unlanded` is the mid-block exception), and reports plan claims whose recorded `baseSha` main has moved past. `npm run plans:claim -- claim` runs the same behind-check and refuses a claim taken on a stale tree, writing `baseSha` into every new claim. The rule is stated once in `AGENTS.md` §8 next to the landing authority, in `GEMINI.md`, `prompts/master_system_prompt.md` and the six platform copies, and `scripts/verify-agent-config.ts` grew a `block-landing` invariant so a copy that drops it fails `npm run verify:agent-config`. `scripts/post-git-merge.sh` now rebuilds `EXTRACTION_INVENTORY.md` beside the ledgers, because entries another chat adds on main made its rendered counts stale on every merge — the same “regenerate, never hand-resolve” rule that already covered the ledgers.',
  userIntent:
    'Agents run concurrently in this repo, and the owner watched the same work being solved twice because an agent held a handoff measured against a main that had already moved, or kept a finished block unlanded until the end of the run. The ask was a check at the start of a handoff that the agent knows what main holds and lands existing work when appropriate, plus a decision on whether to repeat it between the handoff’s big groupings — and that decision is yes: one block, one landing.',
  restorePlaybook: [
    'Keep `handoff:sync` read-only: it fetches and reports, and never merges, commits or pushes on its own behalf.',
    'Keep the refusal in `plans:claim` rather than a warning — a claim is the point where a stale tree becomes a stale plan.',
    'Keep the check strict everywhere: an unlanded commit fails `handoff:sync` at handoff start and at a block boundary alike, and `--allow-unlanded` is only for a mid-block look, never for a boundary.',
  ],
};
