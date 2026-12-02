/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Assistants had started hesitating at the reading list, because the rules they
 * are required to load had grown into a wall: 69 KB across three files, one of them with 54 bytes of
 * room left before its own budget gate failed. Nothing was missing — it was all in the wrong place.
 * The long reasoning, the topology tables and the claim mechanics now live on named pages under
 * `docs/`, and the always-loaded files keep the rules themselves plus a pointer. Same rules, 8.8 KB
 * less to read before the first edit.
 * PART 2 — FOR AI / DEVELOPERS: IMP-424, allocated from `claims/IMP-424.json` (claimToken below).
 *
 * `AGENTS.md` lost its 5,043 B "live hosting" block and its 1,804 B branch-topology table to
 * `docs/agent/LIVE_HOSTING_AND_TOPOLOGY.md`, keeping one hard-stop paragraph plus the pointer; a sweep
 * still reports blocked checks and the topology table is still binding, just not loaded on every
 * task. `GEMINI.md` lost its plan-claim mechanics (hold lifetimes, adoption, parent/child, labels,
 * reconcile, the improvement-claim pair) to `docs/agent/PLAN_LIFECYCLE.md`, keeping the commands and the
 * `PLANS:` line. `docs/agent/AGENT_READING_MAP.md` is new: the read order, the per-platform file, the
 * generated ledgers to query instead of open, and where each rule's canonical text lives.
 *
 * The gate caught one real defect during construction — `verify:agent-config` failed with
 * "Gates run on the landed tip missing (\"gate row on the landed tip\")" because that needle lived
 * inside the moved block — which is the invariant below being earned rather than assumed.
 *
 * Registered through the generated `./index.ts`; do not move it into a `registry-part-0N.ts` file.
 */
import type { ImprovementEntry } from '../types';

export const IMP_424: ImprovementEntry = {
  id: 'IMP-424',
  claimToken: '62243aff-196e-443a-abb7-988f75cb11f0',
  title: 'The Rules Keep Their Meaning And Lose Their Wall',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'AGENTS.md',
    'GEMINI.md',
    'docs/agent/AGENT_READING_MAP.md',
    'docs/agent/LIVE_HOSTING_AND_TOPOLOGY.md',
    'docs/agent/PLAN_LIFECYCLE.md',
    'docs/README.md',
  ],
  invariants: [
    {
      filePath: 'AGENTS.md',
      requiredSubstrings: [
        'docs/agent/AGENT_READING_MAP.md',
        'docs/agent/LIVE_HOSTING_AND_TOPOLOGY.md',
        'gate row on the landed tip',
      ],
      rationale:
        'Two pointers and one rule. A moved section that leaves no pointer is a deleted rule, so the pointer is pinned beside the surviving hard stop; `gate row on the landed tip` is pinned because it was the needle `verify:agent-config` lost when the block moved out.',
    },
    {
      filePath: 'GEMINI.md',
      requiredSubstrings: ['docs/agent/PLAN_LIFECYCLE.md', 'PLANS: mine=', 'npm run handoff:sync'],
      rationale:
        'The file Gemini auto-loads must still teach the status line, the block-boundary sync and where the claim mechanics went — otherwise the pointer is the only copy a Gemini session gets and a stale one sends it to a page that no longer explains `touch`.',
    },
    {
      filePath: 'docs/agent/AGENT_READING_MAP.md',
      requiredSubstrings: ['Skip these', '40,960 B', 'npm run rules:load'],
      rationale:
        'The map is only worth having if it names what to skip, states the budget the always-loaded file is held to, and points at the one command that proves the rules were loaded. Without those three it is a table of contents, which is what an agent already had.',
    },
  ],
};
