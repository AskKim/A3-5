/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-537.
 * PART 2 — FOR AI / DEVELOPERS: Lazily resolved prose for one entry.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_537: ImprovementProse = {
  summary:
    '`docs/WIRING_GUIDE.md` introduced head pointers of the form `Wiring: docs/WIRING_GUIDE.md § 4 — …` in seven seam files and links to the guide from five READMEs. Nothing checked either, so renumbering a seam or moving the page would leave the pointers and links aiming at nothing. `scripts/audit-docs.ts` now has a seventh read-only check: it reads the guide\'s numbered `###` headings, validates every section number named after the guide path on a `Wiring:` line in a code file\'s first 40 lines, and resolves every Markdown link whose target contains `WIRING_GUIDE` from the linking README\'s own directory — including a `#anchor`, which must match a heading slug. The report line prints how many sections it parsed, so a guide whose headings changed shape is visible rather than silently validating nothing. Both failure modes were exercised before landing: a probe file pointing at a section number the guide does not define produced the "does not define" finding, and a temporary link to an invented anchor produced the "has no such heading" finding; the clean tree reports zero findings across 8 sections.',
  userIntent:
    'The wiring guide is only useful while its pointers land on real sections; the gate now fails the build when one stops doing that, instead of waiting for a reader to notice.',
  restorePlaybook: [
    'Keep the pointer form exact: one line beginning `Wiring:` that names `docs/WIRING_GUIDE.md`, then `§ <number>` for each section it means.',
    'Renumbering a guide section means updating every `Wiring:` pointer and any README link anchor in the same commit; the audit names the stale ones.',
    'The check reads only the first 40 lines of a code file, matching the PART 1 / PART 2 header scan: a pointer belongs in the head.',
    'The guide must keep its numbered `### <n>.` headings — the section set is parsed from them, and the report prints the count.',
  ],
};
