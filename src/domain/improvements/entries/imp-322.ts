/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A fix entry, in its own file: the registry reserves its next id against
 * main before the entry is written, and the gate refuses an entry that ignores a live claim.
 * PART 2 — FOR AI / DEVELOPERS: IMP-322, allocated from `claims/IMP-322.json` (claimToken below).
 * Registered through the generated `./index.ts`; do not move it into a `registry-part-0N.ts` file.
 */
import type { ImprovementEntry } from '../types';

export const IMP_322: ImprovementEntry = {
  id: 'IMP-322',
  claimToken: '27f88381-a95c-4daa-938d-ba64381e9168',
  title: 'Reserve the Next Improvement Id Against Main Before Writing the Entry',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  userIntent:
    'Five pushes in one evening were rejected, and every fetch-merge-rebuild round ended with the registry entry force-renumbered because two chats had picked the same next free id. The owner asked for the id to be reserved against main before anything is written, and for a judgement on whether a merge queue or tighter branch discipline would stop the rebuild rounds themselves.',
  summary:
    'Allocation is now a step of its own. `nextFreeImprovementId` (pure, in `src/domain/improvementRegistry.ts`) picks the id above every number it can see; `npm run improvements:id -- claim` gathers those numbers from the local registry, `origin/main` (or the last fetch) and the claim files, writes `src/domain/improvements/claims/IMP-NNN.json` with a token, and prints the id and token to use. A claim was pushed to main as its own commit before its entry existed, which is the order the owner asked for. Because a claim alone only advises, the gate now enforces it: from id 322 on, `npm run verify:entries` refuses a per-file entry with no claim, or with a `claimToken` that is not the claim\\u2019s, so a chat cannot write an entry against a number another chat reserved. `--fix-ids` counts claims as used and never allocates a reserved number. Claims are data, not entries: them rendering nowhere keeps `IMPROVEMENTS.md` a render of entries only. The reservation costs one push and one cheap retry when main has moved, instead of a full gates-and-rebuild renumber. The evening\\u2019s failures also showed why enforcement was needed: a claim for 320 landed on main first and another branch, which had merged that claim, still wrote its own entry on 320, then main took 321, so this entry landed on the next number with a token the gate can check. On the merge-queue question: GitHub offers merge queues only to organisation-owned public repositories, or organisation-owned private repositories on Enterprise Cloud, so this personal-account repository pushed directly from chats cannot use one \\u2014 and a queue re-tests queued pull requests, it does not shorten a chat\\u2019s own fetch-merge-rebuild loop. The applicable discipline is the one now encoded: claim first, push the claim immediately, then run the gates once on the merged tree and push inside the same window.',
  files: [
    'src/domain/improvementRegistry.ts',
    'src/domain/__tests__/improvementRegistry.test.ts',
    'src/domain/improvements/types.ts',
    'scripts/improvement-id.ts',
    'scripts/registry-entries.ts',
    'src/domain/improvements/claims/README.md',
    'src/domain/improvements/claims/IMP-322.json',
    'src/domain/improvements/entries/imp-322.ts',
    'src/domain/improvements/README.md',
    'AGENTS.md',
    'package.json',
    'EXTRACTION_INVENTORY.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/improvementRegistry.ts',
      requiredSubstrings: ['export function nextFreeImprovementId(', 'Math.max(highest, Number(match[1]))'],
      rationale:
        'One arithmetic function keeps allocation and its test honest; a second copy in a script would drift the moment a claim or a ref source is added.',
    },
    {
      filePath: 'scripts/improvement-id.ts',
      requiredSubstrings: ["case 'claim':", 'origin/main', 'randomUUID()'],
      rationale:
        'The claim command is the reservation itself, and it has to read main (or a fetch of it) and mint a token, or it reserves a number someone already took with no way to prove which claim an entry belongs to.',
    },
    {
      filePath: 'scripts/registry-entries.ts',
      requiredSubstrings: ['const CLAIMED_ID_FLOOR = 322;', '...claimedNumbers(),', 'entry.claimToken !== token'],
      rationale:
        'Claims in the used set stop allocation from reusing a reservation, and the token comparison is the only thing that stops an author from writing an entry on a number another chat reserved.',
    },
    {
      filePath: 'src/domain/improvements/README.md',
      requiredSubstrings: ['Reserve the id first', 'claims/IMP-NNN.json', 'claimToken'],
      rationale:
        'The README is what an author reads before touching the registry; the reservation and the token have to be step one there, not a footnote.',
    },
  ],
  restorePlaybook: [
    'Reserve before writing: `npm run improvements:id -- claim`, push the claim file to main, then write `entries/imp-<NNN>.ts` with that `claimToken` and run `npm run regen:entries` plus `npm run regen:ledgers`.',
    'If a claim push is rejected, fetch main and rerun the claim; the rejection means another claim or entry landed first, and the tool picks the next free number from the refreshed base.',
    'When `verify:entries` reports a token mismatch, the id is someone else\\u2019s reservation: claim a fresh id, rename the module, and keep the prose rather than overwriting the other entry.',
    'A merge queue is not the fix here: it needs an organisation-owned repository, and this repo is pushed directly; reserve-first, an immediate claim push and a token-checked entry are what remove the renumber.',
  ],
};
