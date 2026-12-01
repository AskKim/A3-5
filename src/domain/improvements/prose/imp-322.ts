/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-322, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk. Moved here by S2 of `handoff-registry-prose-split`.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_322: ImprovementProse = {
  summary: 'Allocation is now a step of its own. `nextFreeImprovementId` (pure, in `src/domain/improvementRegistry.ts`) picks the id above every number it can see; `npm run improvements:id -- claim` gathers those numbers from the local registry, `origin/main` (or the last fetch) and the claim files, writes `src/domain/improvements/claims/IMP-NNN.json` with a token, and prints the id and token to use. A claim was pushed to main as its own commit before its entry existed, which is the order the owner asked for. Because a claim alone only advises, the gate now enforces it: from id 322 on, `npm run verify:entries` refuses a per-file entry with no claim, or with a `claimToken` that is not the claim\\u2019s, so a chat cannot write an entry against a number another chat reserved. `--fix-ids` counts claims as used and never allocates a reserved number. Claims are data, not entries: them rendering nowhere keeps `IMPROVEMENTS.md` a render of entries only. The reservation costs one push and one cheap retry when main has moved, instead of a full gates-and-rebuild renumber. The evening\\u2019s failures also showed why enforcement was needed: a claim for 320 landed on main first and another branch, which had merged that claim, still wrote its own entry on 320, then main took 321, so this entry landed on the next number with a token the gate can check. On the merge-queue question: GitHub offers merge queues only to organisation-owned public repositories, or organisation-owned private repositories on Enterprise Cloud, so this personal-account repository pushed directly from chats cannot use one \\u2014 and a queue re-tests queued pull requests, it does not shorten a chat\\u2019s own fetch-merge-rebuild loop. The applicable discipline is the one now encoded: claim first, push the claim immediately, then run the gates once on the merged tree and push inside the same window.',
  userIntent: 'Five pushes in one evening were rejected, and every fetch-merge-rebuild round ended with the registry entry force-renumbered because two chats had picked the same next free id. The owner asked for the id to be reserved against main before anything is written, and for a judgement on whether a merge queue or tighter branch discipline would stop the rebuild rounds themselves.',
  restorePlaybook: [
    'Reserve before writing: `npm run improvements:id -- claim`, push the claim file to main, then write `entries/imp-<NNN>.ts` with that `claimToken` and run `npm run regen:entries` plus `npm run regen:ledgers`.',
    'If a claim push is rejected, fetch main and rerun the claim; the rejection means another claim or entry landed first, and the tool picks the next free number from the refreshed base.',
    'When `verify:entries` reports a token mismatch, the id is someone else\\u2019s reservation: claim a fresh id, rename the module, and keep the prose rather than overwriting the other entry.',
    'A merge queue is not the fix here: it needs an organisation-owned repository, and this repo is pushed directly; reserve-first, an immediate claim push and a token-checked entry are what remove the renumber.',
  ],
};
