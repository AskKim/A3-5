/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-310, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk. Moved here by S2 of `handoff-registry-prose-split`.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_310: ImprovementProse = {
  summary: 'Stops new improvement entries from appending to the 11,000-line `registry-part-05.ts`: each entry now lives in `src/domain/improvements/entries/imp-<id>.ts` and `entries/index.ts` lists them, appended by `improvementRegistry.ts` after the five frozen legacy parts. Records ten repo-ergonomics follow-ups as `docs/plans/handoff-repo-ergonomics.yaml` in four run-sized slices (registry write path, gate-chain parity, measured payload and suite speed, small tools), names the five that need a secondary handoff, and states the slice rule the whole plan rests on — the fewest checkpoints that still fit a single run on the smallest common agent platform.',
  userIntent: 'Put every follow-up into one handoff, size its checkpoints for whichever agent platform runs it, and stop the concurrent-chat merge treadmill at its cause before starting the work.',
  restorePlaybook: [
    'A new entry is a new file: create `src/domain/improvements/entries/imp-<id>.ts` exporting one `ImprovementEntry` named `IMP_<id>`, add it to `entries/index.ts`, then run `npm run regen:ledgers`. Never append to `registry-part-01..05` again.',
    'Size a handoff by runs, not by tasks: one checkpoint per slice, each slice finishable inside one agent run with its gates. If a slice cannot finish, write the remainder into its own row instead of adding a checkpoint.',
    'Re-measure `scripts/chunk-budget.json` after any entry lands; the data chunk moves with registry prose and the ceiling is never guessed.',
  ],
};
