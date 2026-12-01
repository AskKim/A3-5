/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-360, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk. Moved here by S2 of `handoff-registry-prose-split`.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_360: ImprovementProse = {
  summary: 'A `human_signoff` step used to park `resume_cursor` on itself, so the release tail could never reach `COMPLETE` and a sweep could never be read as finished. It now records `awaiting_human` and moves on, and the items only a person can do are queued in a generated `docs/HUMAN_ACK.md`: each item is declared once, between `HUMAN_ITEMS_START`/`HUMAN_ITEMS_END` in the prompt module the person reads, and rendered into one row per id (`HUM-x`) with a tick from `docs/human-ack-signoffs.json`. `human-ack.mjs` extracts the items, renders the doc, signs one with `npm run human-ack -- sign HUM-3 --note "…"`, and answers `--check` — the release workflow runs that gate in its first job, prints the open rows into the step summary, and fails the dispatch unless the new `allow_unacked` input is ticked. The gate therefore moved from the agent run, which cannot publish, to the manual `workflow_dispatch` that does. `preflight-state.mjs` reports `human_open`/`next_human` read-only, so no phase, sweep or release step is blocked by an unsigned row.',
  userIntent: 'The livetest of the phase pass-through showed the release tail still stopping at `release-check-p2` because the human gate is not something a runner can satisfy. The owner asked to get past that gate so a run can complete end to end, while still being shown what the rows contain so they actually do them later — the items are mostly a memory jogger, and releases and Pages updates are triggered from GitHub workflows by hand anyway.',
  restorePlaybook: [
    'A human-gated step records `awaiting_human` and advances; it never holds `resume_cursor`, and nothing in the sweep treats an unsigned row as unfinished work.',
    'Owner checks are declared once, in the prompt module between `HUMAN_ITEMS_START` and `HUMAN_ITEMS_END`, and rendered into `docs/HUMAN_ACK.md`; never duplicate the text in the manifest or hand-edit the doc (`npm run verify:human-ack`).',
    'The gate belongs to the manual release workflow (`allow_unacked` is the explicit override), not to the agent run, because publishing is what a person actually decides.',
    'Sign with `npm run human-ack -- sign <id> --note "<what you checked>"`; `--human-signoff` on the state writer ticks every row of that step at the same time, so `completed` and the checklist cannot drift.',
  ],
};
