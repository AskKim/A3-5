/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The two release steps that needed a person stopped the whole run. They now
 * record what they could not do, queue it as a tickable checklist, and let the run finish — while
 * the release button itself refuses to cut until that checklist is signed.
 * PART 2 — FOR AI / DEVELOPERS: IMP-360, allocated from `claims/IMP-360.json` (claimToken below).
 */
import type { ImprovementEntry } from '../types';

export const IMP_360: ImprovementEntry = {
  id: 'IMP-360',
  claimToken: '6e61637d-9267-46cf-bf7e-899082ce8dde',
  title: 'Owner Checks Instead Of A Blocking Human Gate',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  summary:
    'A `human_signoff` step used to park `resume_cursor` on itself, so the release tail could never reach `COMPLETE` and a sweep could never be read as finished. It now records `awaiting_human` and moves on, and the items only a person can do are queued in a generated `docs/HUMAN_ACK.md`: each item is declared once, between `HUMAN_ITEMS_START`/`HUMAN_ITEMS_END` in the prompt module the person reads, and rendered into one row per id (`HUM-x`) with a tick from `docs/human-ack-signoffs.json`. `human-ack.mjs` extracts the items, renders the doc, signs one with `npm run human-ack -- sign HUM-3 --note "…"`, and answers `--check` — the release workflow runs that gate in its first job, prints the open rows into the step summary, and fails the dispatch unless the new `allow_unacked` input is ticked. The gate therefore moved from the agent run, which cannot publish, to the manual `workflow_dispatch` that does. `preflight-state.mjs` reports `human_open`/`next_human` read-only, so no phase, sweep or release step is blocked by an unsigned row.',
  userIntent:
    'The livetest of the phase pass-through showed the release tail still stopping at `release-check-p2` because the human gate is not something a runner can satisfy. The owner asked to get past that gate so a run can complete end to end, while still being shown what the rows contain so they actually do them later — the items are mostly a memory jogger, and releases and Pages updates are triggered from GitHub workflows by hand anyway.',
  files: [
    'prompts/preflight/uni/scripts/human-ack.mjs',
    'prompts/preflight/uni/scripts/preflight-log.mjs',
    'prompts/preflight/uni/scripts/preflight-state.mjs',
    'prompts/preflight/uni/scripts/gen-preflight.mjs',
    'prompts/preflight/uni/run/release-check.md',
    'prompts/preflight/uni/run/release-plan.md',
    'prompts/preflight/uni/pf-release-uni.md',
    'prompts/preflight/uni/pf-launcher-uni-wiring.md',
    'docs/HUMAN_ACK.md',
    'docs/human-ack-signoffs.json',
    '.github/workflows/release.yml',
    '.github/workflows/ci.yml',
    'package.json',
    'src/domain/__tests__/humanAck.test.ts',
    'src/domain/improvements/entries/imp-360.ts',
    'src/domain/improvements/entries/index.ts',
    'src/domain/improvements/entries/README.md',
    'EXTRACTION_INVENTORY.md',
    'MODULES.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'prompts/preflight/uni/scripts/human-ack.mjs',
      requiredSubstrings: ['HUMAN_ACK_OPEN', 'HUMAN_ACK_STALE', 'openItems', 'signItemsOfStep'],
      rationale:
        'The queue, its gate and its freshness check live in one script; splitting them is how the checklist and the state start disagreeing.',
    },
    {
      filePath: 'prompts/preflight/uni/scripts/preflight-log.mjs',
      requiredSubstrings: ['OWNER_CHECK', 'signItemsOfStep'],
      rationale:
        'The writer is where the run stopped; it must record the gate and tick the rows when a person really signed, not park the cursor.',
    },
    {
      filePath: 'prompts/preflight/uni/scripts/preflight-state.mjs',
      requiredSubstrings: ['human_open', 'next_human'],
      rationale:
        'The reader reports the open rows so the status line can nag; it must never turn them into a blocked reason, or the run stops again.',
    },
    {
      filePath: 'docs/HUMAN_ACK.md',
      requiredSubstrings: ['HUM-1', 'HUM-6'],
      rationale:
        'Every owner check is rendered into the committed checklist; an item that exists only in a prompt module is one nobody ticks.',
    },
    {
      filePath: '.github/workflows/release.yml',
      requiredSubstrings: ['allow_unacked', 'human-ack.mjs --check'],
      rationale:
        'The release button is the only thing that can publish, so the signature belongs there — with an explicit override rather than a silent pass.',
    },
    {
      filePath: 'src/domain/__tests__/humanAck.test.ts',
      requiredSubstrings: ['HUMAN_ACK_OPEN', 'HUMAN_ACK_STALE', 'OWNER_CHECK'],
      rationale:
        'The claim is only real if a test drives the gate and reads the state the writer left behind.',
    },
  ],
  restorePlaybook: [
    'A human-gated step records `awaiting_human` and advances; it never holds `resume_cursor`, and nothing in the sweep treats an unsigned row as unfinished work.',
    'Owner checks are declared once, in the prompt module between `HUMAN_ITEMS_START` and `HUMAN_ITEMS_END`, and rendered into `docs/HUMAN_ACK.md`; never duplicate the text in the manifest or hand-edit the doc (`npm run verify:human-ack`).',
    'The gate belongs to the manual release workflow (`allow_unacked` is the explicit override), not to the agent run, because publishing is what a person actually decides.',
    'Sign with `npm run human-ack -- sign <id> --note "<what you checked>"`; `--human-signoff` on the state writer ticks every row of that step at the same time, so `completed` and the checklist cannot drift.',
  ],
};
