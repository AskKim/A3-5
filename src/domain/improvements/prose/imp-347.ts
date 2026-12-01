/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-347, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk. Moved here by S2 of `handoff-registry-prose-split`.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_347: ImprovementProse = {
  summary: 'Adds the seam the lazy registry prose split needs, without moving any prose yet. `ImprovementProse` and `ImprovementProseMap` live in `improvements/types.ts`; `loadImprovementsProse()` resolves every entry\'s `summary`, `userIntent` and `restorePlaybook` asynchronously; and `formatImprovementsMarkdown` and `buildImprovementsRecoveryJson` accept that map as an optional third argument, reading prose from it instead of off the entry. The diagnostics panel\'s three ledger handlers (download Markdown, download recovery JSON, copy Markdown) now await the loader beside the existing rationale import. Scripts keep passing nothing, and a new test asserts the map renders a byte-identical ledger and recovery bundle, plus one prose record per entry — so S2 to S4 can move fields out of the entries and fail loudly if a single character changes.',
  userIntent: 'The synchronous render was the blocker the previous handoff recorded: prose cannot move behind a dynamic import while the ledger renderer reads it off the entry. Establish the contract first, prove it changes nothing, then move data.',
  restorePlaybook: [
    'Keep the map optional: a synchronous Node caller (regen-ledgers, verify-improvements) passes nothing today, and S2 gives it a disk reader rather than making the renderer async.',
    'Any new ledger renderer takes the same `ImprovementProseMap`; never read `summary`, `userIntent` or `restorePlaybook` off an entry inside a render path again.',
    'The byte-identity test is the gate for every later prose move: run it first when a slice relocates fields, because a change in whitespace there is a change in the generated ledger.',
  ],
};
