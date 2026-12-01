/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-405, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_405: ImprovementProse = {
  summary:
    'An improvement id is two files: `improvements/claims/IMP-NNN.json`, which reserves the number, and `entries/imp-nnn.ts`, which describes the work, and both carry the same `token` so the pair can be proven to be one id. Git sees two independent files, so a merge can take one side of each with no conflict, and the token then stops matching — it happened three times in one run (IMP-390, IMP-393, IMP-399) and each time the repair was a hand edit. `@domain/improvementClaims` now holds the rule: `claimTokenRepair` decides one pair and `claimReconcilePlan` decides the whole tree, both pure and unit-tested. The landed entry wins, because it is what the gate, the ledger and the prose describe and a claim is only a reservation of the number; a claim with no entry is a live reservation and is left alone, and an entry with no claim is a gate failure that reconcile reports rather than inventing a token. `npm run improvements:id -- reconcile` is the writer: it reads the claim files and the entry modules and rewrites only the tokens that drifted, preserving the rest of each claim. `scripts/post-git-merge.sh` runs it beside `plans:claim reconcile` after every merge, so the drift is repaired by the same hook that renders the ledgers, and `verify:entries` still fails a pair that disagrees, now naming that command instead of only describing the mismatch. Measured on the change: 118 chunks, 649 static edges (+1 for the new entry and prose modules), 18 cycles, boot closure 1,237 KiB (+1), largest chunk 496 KiB (+1) and precache 5,641 KiB (+4) — the new entry and its prose — re-pinned from this build in `scripts/chunk-budget.json`; `dataChunkKiB` followed its derived ceiling (1,203 -> 1,206 KiB).',
  userIntent:
    'After landing a green tree over several merges, the same token mismatch kept coming back on different ids, each time needing a manual edit of a claim file; the owner asked for the same self-repairing treatment the plan holds already had.',
  restorePlaybook: [
    'Keep the direction: the entry wins. Reversing it would let a stale claim rewrite the artifact the ledger renders from.',
    'Keep the writer in the command, not in the gate: `verify:entries` reports and names the reconcile, and only `improvements:id -- reconcile` writes.',
    'When a new claim/carrying file appears (a second prose token, a per-id hash), add it to `claimReconcilePlan` and its test rather than teaching the script another special case.',
  ],
};
