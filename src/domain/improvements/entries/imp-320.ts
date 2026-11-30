/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A fix entry, in its own file: the registry now reserves its next id against
 * main before the entry is written, so a merge cannot force a renumber.
 * PART 2 — FOR AI / DEVELOPERS: IMP-320. Registered through `./index.ts`; do not move it into a
 * `registry-part-0N.ts` file.
 */
import type { ImprovementEntry } from '../types';

export const IMP_320: ImprovementEntry = {
  id: 'IMP-320',
  title: 'Reserve the Next Improvement Id Against Main Before Writing the Entry',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  userIntent:
    'Five pushes in one evening were rejected, and every fetch-merge-rebuild round ended with the registry entry force-renumbered because two chats had picked the same next free id. The fix the owner asked for was to reserve the id against main before writing anything, and to know whether a merge queue or tighter branch discipline would stop the rebuild rounds themselves.',
  summary:
    'Allocation is now a step of its own. `nextFreeImprovementId` (pure, in `src/domain/improvementRegistry.ts`) picks the id above every number it can see; `npm run improvements:id -- claim` gathers those numbers from the local registry, `origin/main` (or the last fetch) and the claim files, writes `src/domain/improvements/claims/IMP-NNN.json`, and prints the id to use. The claim is pushed to main first \u2014 in this run `IMP-320` landed as a commit before its entry existed \u2014 so a merge that arrives later can conflict on the ledger or the budget but never forces a renumber, and `scripts/registry-entries.ts` counts claims as used so `--fix-ids` cannot hand a reserved number to a second module. `prune` deletes claims an entry already covers. `next`, `claim`, `list` and `prune` are the whole surface; the claims folder has its own README, and the registry README and AGENTS.md now say reserve-first instead of take-the-next-id. On the second half of the question: GitHub offers merge queues only to organisation-owned public repositories or organisation-owned private repositories on Enterprise Cloud, so a personal-account repository driven by direct pushes cannot use one, and a queue would not remove the rebuild anyway \u2014 it re-tests queued PRs, it does not shorten a chat\u2019s own fetch-merge-rebuild loop. The applicable discipline is the one now encoded: claim first, push the claim immediately, then run the gates once on the merged tree and push in the same window.',
  files: [
    'src/domain/improvementRegistry.ts',
    'src/domain/__tests__/improvementRegistry.test.ts',
    'scripts/improvement-id.ts',
    'scripts/registry-entries.ts',
    'src/domain/improvements/claims/README.md',
    'src/domain/improvements/claims/IMP-320.json',
    'src/domain/improvements/entries/imp-320.ts',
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
      requiredSubstrings: ['case \'claim\':', 'origin/main', 'FETCH_HEAD'],
      rationale:
        'The claim command is the reservation itself, and it has to read main (or a fetch of it), not just the local tree, or it reserves a number someone already took.',
    },
    {
      filePath: 'scripts/registry-entries.ts',
      requiredSubstrings: ['...claimedNumbers(),'],
      rationale:
        'Without claims in the used set, --fix-ids would happily renumber a colliding module onto a number another chat is about to write.',
    },
    {
      filePath: 'src/domain/improvements/README.md',
      requiredSubstrings: ['Reserve the id first', 'claims/IMP-NNN.json'],
      rationale:
        'The README is what an author reads before touching the registry; the reservation has to be step one there, not a footnote.',
    },
  ],
  restorePlaybook: [
    'Reserve before writing: `npm run improvements:id -- claim`, push the claim file to main, then write `entries/imp-<NNN>.ts` and run `npm run regen:entries` plus `npm run regen:ledgers`.',
    'If a claim push is rejected, fetch main and rerun the claim; the rejection means another claim or entry landed first, and the tool picks the next free number from the refreshed base.',
    'Claims are not entries: never render them into `IMPROVEMENTS.md`, and prune one with `npm run improvements:id -- prune` once its entry exists.',
    'A merge queue is not the fix here: it needs an organisation-owned repository, and this repo is pushed directly; reserve-first plus an immediate push is what removes the renumber.',
  ],
};
