/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-426, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_426: ImprovementProse = {
  summary:
    "`registry-part-05.ts` was the largest source file in the repository — 9,302 lines holding 240 completed fixes — and every chat that logged work had to append to that same file, which is exactly the merge-conflict magnet the per-file registry was introduced to remove (101 entries already live one-per-file). Batch 1 retires the ten lowest ids, IMP-069 … IMP-078, each into `entries/imp-NNN.ts` exporting `IMP_NNN: ImprovementEntry`, with the object moved verbatim, the id and every invariant unchanged and the existing `prose/imp-NNN.ts` left alone. The part file keeps its remaining 230 entries and its public surface, and its stale header (a fixed IMP-069…IMP-127 range) now says what it actually is: the entries that have not been retired yet. The point of doing this mechanically is that a move is provable rather than hopeful: `IMPROVEMENTS.md` is a render of the registry, so `npm run regen:ledgers` reported its generated region unchanged and `git diff --stat IMPROVEMENTS.md` stayed empty, while `verify:improvements`, `verify:entries`, `verify:modules`, `verify:inventory`, `verify:readmes`, `audit:docs` and `verify:dual-audience` all passed. `entries/index.ts` and its README, the ten inventory bullets and the inventory counts were regenerated from the files rather than typed. One gate had to be told a truth the move exposed: `verify:layers` counted IMP-075's pinned `import path from 'node:path';` string as an import of this module and failed a green tree, and the registry-data exemption in `audit-layers.ts` — which already covered the frozen parts and the prose modules — now names the one-file-per-entry modules too. The remaining 230 entries follow in slices of ten under `docs/plans/handoff-file-size.yaml`, which also records the four screen and domain targets that wait for an explicit request.",
  userIntent:
    'The owner asked which long files still needed work, then asked for those targets to be put into a handoff so they can be worked one by one, and for me to start on one.',
  restorePlaybook: [
    'To undo one migrated entry, delete `src/domain/improvements/entries/imp-NNN.ts` and paste its object back into `REGISTRY_PART_05`, then run `npm run regen:entries` and `npm run regen:ledgers`; the render must be unchanged again, which is the same proof that the move in the other direction was lossless.',
    'Never edit an entry while moving it: not the id, not the title, not an invariant, not a `files` path. If the ledger render changes, an entry or its prose was altered in transit — fix that rather than accepting the new render.',
    'Keep `prose/imp-NNN.ts` in place and untouched during the move; `verify:entries` fails when an entry has no prose module or when a prose module has no entry behind it.',
    'Add the inventory bullet for each migrated file before running `npx tsx scripts/verify-inventory.ts --write`, otherwise the counts and the bullet list disagree and the gate names the missing bullet.',
  ],
};
