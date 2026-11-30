/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A fix entry, in its own file: the new append path for the list of fixes.
 * PART 2 — FOR AI / DEVELOPERS: IMP-307. Registered through `./index.ts`; do not move it back into
 * a `registry-part-0N.ts` file.
 */
import type { ImprovementEntry } from '../types';

export const IMP_307: ImprovementEntry = {
  id: 'IMP-307',
  title: 'Post-Alpha-3 Agent-Platform Ergonomics Handoff: Per-Entry Registry Files, Gate-Chain Parity, and Run-Sized Slices',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  summary:
    'Stops new improvement entries from appending to the 11,000-line `registry-part-05.ts`: each entry now lives in `src/domain/improvements/entries/imp-<id>.ts` and `entries/index.ts` lists them, appended by `improvementRegistry.ts` after the five frozen legacy parts. Records ten repo-ergonomics follow-ups as `docs/plans/handoff-repo-ergonomics.yaml` in four run-sized slices (registry write path, gate-chain parity, measured payload and suite speed, small tools), names the five that need a secondary handoff, and states the slice rule the whole plan rests on — the fewest checkpoints that still fit a single run on the smallest common agent platform.',
  userIntent:
    'Put every follow-up into one handoff, size its checkpoints for whichever agent platform runs it, and stop the concurrent-chat merge treadmill at its cause before starting the work.',
  files: [
    'docs/plans/handoff-repo-ergonomics.yaml',
    'src/domain/improvements/entries/index.ts',
    'src/domain/improvements/entries/imp-307.ts',
    'src/domain/improvementRegistry.ts',
    'src/domain/improvements/README.md',
    'AGENTS.md',
    'IMPROVEMENTS.md',
    'MODULES.md',
    'scripts/chunk-budget.json',
  ],
  invariants: [
    {
      filePath: 'src/domain/improvements/entries/index.ts',
      requiredSubstrings: ['NEW_ENTRIES', 'IMP_307'],
      rationale:
        'The per-entry write path is the fix. Losing the export or the entry list puts new work back on the shared file.',
    },
    {
      filePath: 'src/domain/improvementRegistry.ts',
      requiredSubstrings: ['NEW_ENTRIES'],
      rationale:
        'The facade must spread the per-entry modules after the legacy parts, or a new entry never reaches the ledger.',
    },
    {
      filePath: 'src/domain/improvements/README.md',
      requiredSubstrings: ['entries/imp-307.ts'],
      rationale:
        'The documented append target has to name the per-entry file, or the next reader recreates the conflict on registry-part-05.ts.',
    },
    {
      filePath: 'AGENTS.md',
      requiredSubstrings: ['fewest steps that still fit a single run'],
      rationale:
        'The slice rule is the portable part of the handoff: every agent platform reads AGENTS.md, and none of them reads a plan file it was not told to open.',
    },
  ],
  restorePlaybook: [
    'A new entry is a new file: create `src/domain/improvements/entries/imp-<id>.ts` exporting one `ImprovementEntry` named `IMP_<id>`, add it to `entries/index.ts`, then run `npm run regen:ledgers`. Never append to `registry-part-01..05` again.',
    'Size a handoff by runs, not by tasks: one checkpoint per slice, each slice finishable inside one agent run with its gates. If a slice cannot finish, write the remainder into its own row instead of adding a checkpoint.',
    'Re-measure `scripts/chunk-budget.json` after any entry lands; the data chunk moves with registry prose and the ceiling is never guessed.',
  ],
  decidedOn: '2026-11-30',
};
