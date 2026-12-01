/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-181, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_181: ImprovementProse = {
  summary: 'A plan file can carry a top-level `held_by: <kebab-label>` naming the chat that claimed it. The startup status block gains a third line, `HELD: handoff-x (label)`, and a held plan is removed from `PENDING:` because pending means nobody is on it. The line is omitted entirely when nothing is held, so a quiet turn costs no extra tokens. `verify:plans` now owns the marker: it fails on a malformed or empty label and on a hold left on a file with no open steps, and it prints held plans in its own summary.',
  userIntent: 'Several chats share one repo and one docs/plans directory. A PENDING list that cannot tell "nobody is on this" from "someone is mid-flight" makes it impossible to know which handoff is safe to pick up.',
  restorePlaybook: [
    'Keep the HELD line conditional — printing an empty HELD: on every turn defeats its purpose.',
    'A finished plan is deleted, not marked: a hold on a file with no open steps is a gate failure.',
  ],
};
