/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-421, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_421: ImprovementProse = {
  summary:
    'The Admin page lists everything that waits on a person — release checks, owner-only decisions, accounts and secrets, repository settings, device proofs — and it had only two states: unticked, or ticked. That made the owner choose between a lie (ticking a check nobody ran) and a loss (deleting the row, which removes it from every later version too). `HUMAN_REGISTER_BYPASS` adds the third state the queue actually needed: one pin and the version after it, plus the rows it never covers. `HUMAN_REGISTER_BYPASSED_ROW_IDS` derives the waived rows as the tickable rows minus `except`, so a row is either in the queue or waived and never both, and the one press only the owner can make — `release-dispatch` — stays in the queue. The page keeps every card and gains a badge naming both versions; the intro of the release section says three of its four rows are waived, so the press is what is left. `verify:human-register` validates the waiver itself: it refuses an empty `carriedTo`, a `carriedTo` equal to `release`, a malformed or future `decidedOn`, an empty reason, an `except` id that is not a tickable row, and a waiver that covers every tickable row. The Alpha 3 milestone still says no module passed human-level testing; it now adds the owner decision that the check is waived for this pin, carried to `0.1.0-alpha.4`, and that the release dispatch sets `allow_unacked`, which is the same waiver made deliberately at the press. Nothing was removed from the register and no row is reported as done.',
  userIntent:
    'The owner said plainly that the personal to-do rows will not be done for this version, did not want them deleted because later versions still owe them, and asked for them to be marked done-for-this-version or bypassed so the release can move on.',
  restorePlaybook: [
    'To put a row back in the queue, remove it from nothing — it is already listed: drop it from `HUMAN_REGISTER_BYPASS.except` instead, which re-waives it, and add it back to `except` to return it to the queue.',
    'To un-waive the whole pin, delete `HUMAN_REGISTER_BYPASS` and the two page imports; the gate then fails on the missing constant, which is the intended signal to re-derive the queue by hand rather than by memory.',
    'Never tick a row to clear the page: a tick is a claim that the work happened, and `release.yml` still prints the owner checks — the waiver is the `allow_unacked` setting at dispatch, not a tick.',
  ],
};
