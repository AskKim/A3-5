/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-387, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_387: ImprovementProse = {
  summary:
    'The owner-only work was spread across `docs/HUMAN_ACK.md`, six handoff files, the crawl audit and the release workflow, so the Admin page gained one readable register instead. `@domain/humanAttentionRegister` holds 24 rows in six sections — before the release, owner-only decisions, accounts and secrets, repository settings, device proofs, and a read-only note of the agent queue — and `HumanAttentionRegisterPage` renders them from one Admin tool card, in place, with a "Back to Admin". Ticks are a convenience for one person on one device: a versioned `pedigree.humanAttentionRegister.ticks.v1` key read through the guarded browser-storage probe, pruned against the current row ids, and never written to the workspace store. Currency is a gate, not a promise: every row carries the file and the exact substring that makes it true, and `verify:human-register` fails when that file or anchor moves, when a `plan` the row tracks has no `[TODO]`/`[WIP]` step left (finishing a plan turns the page red until the row is rewritten), when a row id repeats or is malformed, or when the six owner-check ids and labels stop matching the `HUMAN_ITEMS` blocks in `prompts/preflight/uni/run/*.md`. It runs in `verify:gates` and in `ci.yml`, beside the human-ack gate it complements. No route id, no lazy chunk, no boot-lock file and no workspace record was touched; the page rides the existing admin chunk, which is hidden with the `admin` module. Measured on the change: 116 chunks / 646 static edges / 18 cycles and boot 31 chunks at 1,234 KiB are unchanged, so the only budget that moved is `precacheKiB` 5,366 -> 5,389 KiB — the new page copy, re-pinned from that build in `scripts/chunk-budget.json` — and `dataChunkKiB` followed its derived ceiling (974 -> 977 KiB).',
  userIntent:
    'After the site, preflight, test and handoff review, the owner asked for all of the person-only items to be gathered in one place that is easy to work from, reachable from the Admin page, with checkboxes to mark what is already done, and with a way to be sure the list has not gone stale. The checkboxes were explicitly not to be required, because the page runs in a copy that does not write to the real repository.',
  restorePlaybook: [
    'Keep the anchors narrow: an evidence substring that survives a reworded file proves nothing, so rewrite the row when the file changes rather than widening the anchor.',
    'Keep four sections apart: the owner rows, the read-only agent queue, the owner-check mirror and the gate are each edited for a different reason.',
    'When a tracked plan closes, update the row in the same run — the gate is designed to fail there, not to be silenced.',
  ],
};
