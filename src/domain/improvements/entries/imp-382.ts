/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: `npm run verify` is two halves so each fits a short shell, and either half
 * used to print nothing about the other — so a green run of one could be quoted as the full pass.
 * Each half now ends by naming the half it did not run.
 * PART 2 — FOR AI / DEVELOPERS: IMP-382, allocated from `claims/IMP-382.json` (claimToken below).
 * Registered through the generated `./index.ts`; never move this entry into a `registry-part-0N.ts`.
 * The written explanation is in `../prose/imp-382.ts`, resolved lazily by `loadImprovementsProse()`,
 * because a session entry's prose is not boot payload. Each notice is one trailing `node -e` print in
 * its own script: no gate is added, removed or reordered, so neither half gets slower.
 * `verify:sweep-parity` reads a chain body as `npm run` calls only, so the print is not counted as a
 * gate — and the printed text avoids the `npm run <script>` form for that same reason.
 */
import type { ImprovementEntry } from '../types';

export const IMP_382: ImprovementEntry = {
  id: 'IMP-382',
  claimToken: 'b78d8a64-47b8-44df-953e-89058d1a2588',
  title: 'Each Half of verify Names the Half It Did Not Run',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-01',
  status: 'active',
  files: [
    'AGENTS.md',
    'package.json',
    'scripts/README.md',
    '.github/workflows/ci.yml',
    'src/domain/improvements/prose/imp-382.ts',
    'EXTRACTION_INVENTORY.md',
  ],
  invariants: [
    {
      filePath: 'package.json',
      requiredSubstrings: ['Coverage floor NOT run by this command', 'Gate half NOT run by this command'],
      rationale:
        'The whole honesty fix is the two printed lines; a future tidy-up of either script that drops its trailing print silently restores a green half that reads like a full pass.',
    },
    {
      filePath: 'AGENTS.md',
      requiredSubstrings: [
        'report coverage as *not run*',
        'git worktree add /tmp/baseline-<sha> <sha>',
        'A budget a merge raised is re-recorded, not blamed on the local fix',
      ],
      rationale:
        'These three are the runner reality the split half runs into, and each was written because an agent guessed wrong in a live session: a five-minute cloud shell that cannot finish `verify:coverage` (a timeout is not a pass), a base commit that needs building without `git stash -u` moving the owner\'s untracked work, and a bundle budget raised by another chat\'s merge. Losing a line here sends the next agent back to the same dead ends.',
    },
    {
      filePath: 'scripts/README.md',
      requiredSubstrings: ['quoted as a full pass'],
      rationale:
        'The scripts index is where a reader learns what each half proves; it must keep saying that neither green half is the full verification.',
    },
  ],
};
