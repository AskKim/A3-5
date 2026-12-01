/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-317, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk. Moved here by S2 of `handoff-registry-prose-split`.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_317: ImprovementProse = {
  summary: 'Takes the last hand-edited file out of the registry write path: `scripts/registry-entries.ts` generates `entries/index.ts` (`NEW_ENTRIES`, spread by `improvementRegistry.ts` after the frozen parts) and the folder README, fails on a stale index, a duplicate id or an id a frozen part already holds, and renumbers and renames a colliding module on `--fix-ids`. `regen:entries` runs inside `regen:ledgers`, and `verify:entries` joins `verify` and its own CI step. Adds `.gitattributes` `merge=ours` for `IMPROVEMENTS.md`, `PROMPT_CHANGES.md` and `MODULES.md`, `scripts/install-git-hooks.mjs` (from `prepare`) to define the driver and `core.hooksPath=.githooks`, and `scripts/post-git-merge.sh` behind `post-merge`/`post-rewrite` to rebuild all three from the merged registry — a render conflict is regenerated rather than hand-resolved, and `verify` still fails when that never happened.',
  userIntent: 'Finish the per-entry write path: two chats still had to add their import and symbol to the one hand-maintained entries/index.ts, and every landing still hand-resolved the generated ledger, MODULES.md and the chunk budget.',
  restorePlaybook: [
    'Keep a new entry in its own `src/domain/improvements/entries/imp-<NNN>.ts` module and regenerate the index with `npm run regen:entries`; never edit `entries/index.ts` or append to a `registry-part-0N.ts` file by hand.',
    'Keep `.gitattributes` `merge=ours` on `IMPROVEMENTS.md`, `PROMPT_CHANGES.md` and `MODULES.md`, `scripts/install-git-hooks.mjs` on `prepare`, and the `post-merge` / `post-rewrite` hooks calling `scripts/post-git-merge.sh`, so a render conflict is regenerated instead of resolved.',
    'Keep `verify:entries` in `npm run verify` and in `.github/workflows/ci.yml`: a stale index must fail rather than silently drop an entry from the ledger.',
  ],
};
